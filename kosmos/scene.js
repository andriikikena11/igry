// 3D-сцена. Два проходи: далекий (тіла, небо, орбіти; км) і близький (апарати, поверхня; м). Камера завжди в нулі.
const Scene3D = (() => {
  const { B, add, mul, dot, cross, len, unit, clamp, DEG, TAU } = Sim;
  const V = a => new THREE.Vector3(a[0], a[1], a[2]), X = [1, 0, 0];
  const mix = (a, b, k) => a + (b - a) * k, smooth = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
  let conL, conS, gl, far, near, cam, camN, sky, stars, trail, path, sunGlow, satPts, sunL, amb, host, api;
  let mapDist = 200, uref = null, lastBody = '', shift = 30, viewH = 60, crafts = new Map(), debris = [], grounds = {}, pad, ship, smoke, kidLines = [], target = null;
  const globes = {}, U = { sun: { value: new THREE.Vector3(1, 0, 0) }, cam: { value: new THREE.Vector3() }, time: { value: 0 }, res: { value: new THREE.Vector2(1, 1) }, RE: { value: 6371 }, pr: { value: 1 }, H: { value: 8.5 }, BETA: { value: new THREE.Vector3() }, tint: { value: new THREE.Vector3(1, 1, 1) } };
  const user = { chase: { yaw: -.5, pitch: .1, zoom: 1 }, map: { yaw: 0, pitch: .16, zoom: 1 }, eye: { yaw: 0, pitch: 0, zoom: 1, lo: -.6 } };

  const AIRG = 'uniform float RE,H;uniform vec3 BETA,tint,sun,cam;';
  // Небо: розсіяння вздовж променя через експоненційну атмосферу поточного тіла
  const skyMat = () => new THREE.ShaderMaterial({
    uniforms: U, side: THREE.BackSide, depthTest: false, depthWrite: false, transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `precision highp float;varying vec3 d;${AIRG}
    void main(){vec3 v=normalize(d),c=vec3(0.);float r=length(cam),b=-dot(cam,v),am=0.;vec3 S=vec3(0.);float lit=1.;
      if(H>0.){float hc=max(r-RE,0.);vec3 p=cam;float K=sqrt(6.2832*RE/H)*1.1;
        if(b>0.){float ht=max(sqrt(max(r*r-b*b,0.))-RE,0.);am=K*exp(-ht/H)*.5*(1.+tanh(1.2*b/sqrt(2.*RE*H)));p=cam+v*b;}
        else{float s=clamp(-b/r,0.,1.);am=exp(-hc/H)/(s+.50572*pow(6.07995+degrees(asin(s)),-1.6364));}
        float mu=dot(normalize(p),sun);lit=smoothstep(-.14,.18,mu);S=1.-exp(-BETA*am);c=(1.-exp(-S*2.5))*tint*lit;c+=vec3(1.,.42,.16)*smoothstep(.2,0.,abs(mu))*S.r*.5;}
      gl_FragColor=vec4(c,clamp(max(c.b,c.r)*1.4,0.,1.));}`
  });
  const tex = {}, loader = new THREE.TextureLoader(), blank = (r, g, b) => { const t = new THREE.DataTexture(new Uint8Array([r, g, b, 255]), 1, 1); t.needsUpdate = true; return t; };
  const NONE = blank(0, 0, 0);
  function load(f, cb) { if (!tex[f]) { tex[f] = { t: null, q: [] }; loader.load(f, t => { t.anisotropy = 8; t.wrapS = THREE.RepeatWrapping; tex[f].t = t; tex[f].q.forEach(q => q(t)); tex[f].q = []; }); } tex[f].t ? cb(tex[f].t) : tex[f].q.push(cb); }
  const rgb = h => new THREE.Color(h).convertLinearToSRGB(); // шейдери пишуть колір прямо на екран

  function earthMat() {
        const u = Object.assign({}, U, { sun: { value: new THREE.Vector3(1, 0, 0) }, cam: { value: new THREE.Vector3() }, day: { value: blank(14, 40, 78) }, night: { value: NONE }, cloud: { value: NONE } });
    const m = new THREE.ShaderMaterial({
      uniforms: u,
      vertexShader: 'varying vec3 n,p;varying vec2 t;void main(){t=uv;n=normalize(mat3(modelMatrix)*normal);p=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}',
      fragmentShader: `precision highp float;varying vec3 n,p;varying vec2 t;uniform sampler2D day,night,cloud;${AIRG}
      const vec3 BB=vec3(.046,.108,.265);void main(){vec3 N=normalize(n),v=normalize(p);float mu=dot(N,sun),lit=smoothstep(-.1,.2,mu);
        vec3 a=texture2D(day,t).rgb;float sea=smoothstep(.0,.12,a.b-a.r);
        float hc=length(cam)-6371.,cl=texture2D(cloud,t).r*smoothstep(8.,60.,hc);
        a=pow(a,vec3(.85))*1.15;
        vec3 h=normalize(sun-v);float sp=pow(max(dot(N,h),0.),90.)*sea*.55*(1.-cl);
        vec3 c=mix(a,vec3(.96),cl*.85)*(.03+1.05*pow(max(mu,0.),.75))+vec3(1.,.93,.8)*sp*lit;
        c+=texture2D(night,t).rgb*vec3(1.,.86,.6)*1.3*(1.-lit)*(1.-cl*.7);
        float cs=max(-dot(N,v),0.),am=min(1./(cs+.03),36.)*(1.-exp(-max(hc,.02)/8.5));
        vec3 T=exp(-BB*am*.55);
        c=c*T+(1.-exp(-(1.-exp(-BB*am))*1.5))*vec3(.8,.92,1.)*lit*.8;
        gl_FragColor=vec4(c,1.);}`
    });
    load('earth-day.jpg', t => { u.day.value = t; }); load('earth-night.jpg', t => { u.night.value = t; }); load('clouds.jpg', t => { u.cloud.value = t; });
    return m;
  }
  // Будь-яке інше тіло: справжня карта поверхні, освітлення Сонцем, серпанок і тінь кілець
  function globeMat(b) {
    const c = rgb(b.c[0]), u = { sunB: { value: new THREE.Vector3() }, map: { value: blank(c.r * 255, c.g * 255, c.b * 255) }, tintB: { value: rgb(b.id === 'titan' ? '#e8a63c' : '#ffffff') }, hz: { value: rgb(b.sky ? b.c[0] : '#000') }, air: { value: b.atm ? (b.id === 'venus' || b.id === 'titan' ? 1 : b.gas ? .45 : .5) : 0 }, sunny: { value: b.id === 'sun' ? 1 : 0 }, veil: { value: b.id === 'titan' ? .6 : b.id === 'venus' ? .35 : 0 }, veilC: { value: rgb(b.c[0]) }, gain: { value: { callisto: 1.6, umbriel: 1.5, ganymede: 1.7, ceres: 1.4, europa: 1.25 }[b.id] || 1.12 } };
    return new THREE.ShaderMaterial({ uniforms: u, transparent: true,
      vertexShader: 'varying vec3 n,p;varying vec2 t;void main(){t=uv;n=normalize(mat3(modelMatrix)*normal);p=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}',
      fragmentShader: `precision highp float;varying vec3 n,p;varying vec2 t;uniform vec3 sunB;uniform sampler2D map;uniform vec3 tintB,hz,veilC;uniform float air,sunny,veil,gain;
      void main(){vec3 N=normalize(n),v=normalize(p);float mu=dot(N,sunB),cs=max(-dot(N,v),0.);vec3 a=texture2D(map,t).rgb*tintB*gain;
        if(sunny>.5){gl_FragColor=vec4(mix(vec3(1.,.72,.3),a*1.25+.25,.5+.5*cs)*(.75+.5*cs),1.);return;}
        a=mix(a,veilC,veil);float l=mix(smoothstep(-.02,.06,mu)*pow(max(mu,0.),.7),smoothstep(-.15,.4,mu)*(.35+.65*max(mu,0.)),step(.01,air));
        vec3 c=a*(.022+1.12*l);c+=hz*air*pow(1.-cs,3.)*smoothstep(-.2,.35,mu)*.8;gl_FragColor=vec4(c,1.);}` });
  }
  // Рельєф: справжні висоти (LOLA, MOLA, MESSENGER, Magellan, Dawn, New Horizons, ETOPO), сітка густіша біля точки огляду
  const HM = {}; let relGeo;
  const REL = ['earth', 'moon', 'mars', 'mercury', 'venus', 'ceres', 'pluto'];
  function heights(id) {
    if (HM[id]) return HM[id]; const o = HM[id] = { a: null, tex: { value: NONE }, on: { value: 0 } }, im = new Image(); im.onload = () => { const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0); const d = x.getImageData(0, 0, 1024, 512).data, a = o.a = new Float32Array(1024 * 512), h = new Uint16Array(1024 * 512); for (let j = 0; j < 512; j++) for (let i = 0; i < 1024; i++) { const k = (j * 1024 + i) * 4, v = (d[k] * 256 + d[k + 1]) * 8 - 30000, n = (511 - j) * 1024 + i; a[n] = v; h[n] = THREE.DataUtils.toHalfFloat(v); } const T = new THREE.DataTexture(h, 1024, 512, THREE.RedFormat, THREE.HalfFloatType); T.wrapS = THREE.RepeatWrapping; T.magFilter = T.minFilter = THREE.LinearFilter; T.needsUpdate = true; o.tex.value = T; o.on.value = 1; if (api.onH) api.onH(id); }; im.src = 'maps/h/' + id + '.png'; return o;
  }
  // Висота, м: d — напрям у системі тіла
  function elev(id, d) { const o = REL.includes(id) && heights(id); if (!o || !o.a) return 0; const x = ((Math.atan2(-d[2], d[0]) / TAU + .5) * 1024 - .5 + 1024) % 1024, y = clamp((Math.asin(clamp(d[1], -1, 1)) / Math.PI + .5) * 512 - .5, 0, 510.99), i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, g = (p, q) => o.a[q * 1024 + p % 1024]; return (g(i, j) * (1 - u) + g(i + 1, j) * u) * (1 - v) + (g(i, j + 1) * (1 - u) + g(i + 1, j + 1) * u) * v; }
  function relief(id, g) {
    if (g.rel) return g.rel; if (!relGeo) { const N = 230, M = 200, p = [], I = []; for (let i = 0; i <= N; i++) for (let j = 0; j <= M; j++) p.push((i / N) ** 2.3, j / M * TAU, 0); for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const k = i * (M + 1) + j; I.push(k, k + M + 1, k + 1, k + 1, k + M + 1, k + M + 2); } relGeo = new THREE.BufferGeometry(); relGeo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); relGeo.setIndex(I); }
    const H = heights(id), m = id === 'earth' ? earthMat() : globeMat(B[id]), V3 = () => ({ value: new THREE.Vector3(1, 0, 0) }); Object.assign(m.uniforms, { hm: H.tex, hon: H.on, hx: { value: 3 }, Rm: { value: B[id].R }, F: V3(), E: V3(), S: V3() }); if (m.uniforms.veil) { m.uniforms.veil.value = 0; }
    m.transparent = true; m.side = THREE.DoubleSide; m.vertexShader = `varying vec3 n,p,dv,we;uniform sampler2D hm;uniform float hx,Rm,hon;uniform vec3 F,E,S;void main(){float a=position.x*3.14159;vec3 d=cos(a)*F+sin(a)*(cos(position.y)*E+sin(position.y)*S);dv=d;vec2 t=vec2(atan(-d.z,d.x)/6.2831853+.5,asin(clamp(d.y,-1.,1.))/3.14159265+.5);float h=textureLod(hm,t,0.).r*hx*hon;n=mat3(modelMatrix)*d;we=mat3(modelMatrix)*vec3(d.z,0.,-d.x);p=(modelMatrix*vec4(d*(Rm+h)*.001,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`;
    m.fragmentShader = m.fragmentShader.replace(/texture2D\(/g, 'TX(').replace('varying vec3 n,p;varying vec2 t;', `varying vec3 n,p,dv,we;uniform sampler2D hm;uniform float hx,Rm,hon;vec2 t,gx,gy;
      #define TX(s,q) textureGrad(s,q,gx,gy)
      vec3 RN(){vec3 d=normalize(dv),N0=normalize( n ),e=normalize(we),q=cross(N0,e);float c=max(.05,sqrt(1.-d.y*d.y));vec2 o=vec2(1./1024.,1./512.);float a=textureLod(hm,t+vec2(o.x,0.),0.).r-textureLod(hm,t-vec2(o.x,0.),0.).r,b=textureLod(hm,t+vec2(0.,o.y),0.).r-textureLod(hm,t-vec2(0.,o.y),0.).r;float k=hx*hon*1.6;return normalize(N0-e*(a*k/(2.*o.x*6.2831853*Rm*c))-q*(b*k/(2.*o.y*3.14159265*Rm)));}
      `).replace(/normalize\(n\)(?=[,;])/, 'RN()').replace('void main(){', 'void main(){{vec3 d=normalize(dv);t=vec2(atan(-d.z,d.x)/6.2831853+.5,asin(clamp(d.y,-1.,1.))/3.14159265+.5);gx=dFdx(t);gy=dFdy(t);gx.x-=floor(gx.x+.5);gy.x-=floor(gy.x+.5);}');
    if (id === 'earth') m.fragmentShader = m.fragmentShader.replace('float hc=length(cam)-6371.,', 'float hc=length(cam)-6371.;hc=noCl>.5?8.:hc;float ').replace('uniform sampler2D day', 'uniform float noCl;uniform sampler2D day'), m.uniforms.noCl = { value: 0 }; else { if (g.ball.material.uniforms.map.value.image) m.uniforms.map.value = g.ball.material.uniforms.map.value; m.uniforms.ok = 1; load('maps/hi/' + id + '.webp', t => { t.anisotropy = 8; t.wrapS = THREE.RepeatWrapping; m.uniforms.map.value = t; }); }
    const o = new THREE.Mesh(relGeo, m); o.frustumCulled = false; o.renderOrder = -3; g.add(o); return g.rel = o;
  }
  let hiGeo, loGeo;
  function globe(id) {
    if (globes[id]) return globes[id]; const b = B[id], g = new THREE.Group(); hiGeo = hiGeo || new THREE.SphereGeometry(1, 256, 160); loGeo = loGeo || new THREE.SphereGeometry(1, 128, 80);
    const m = new THREE.Mesh(id === 'earth' ? hiGeo : loGeo, id === 'earth' ? earthMat() : globeMat(b)); m.material.transparent = true; m.renderOrder = -3; const k = b.R / 1000; m.scale.setScalar(k); m.frustumCulled = false; g.add(m); g.ball = m;
    if (b.ring) { const r0 = b.ring[0] / 1000, r1 = b.ring[1] / 1000, rg = new THREE.RingGeometry(r0, r1, 160, 1), p = rg.attributes.position, uv = rg.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, (Math.hypot(p.getX(i), p.getY(i)) - r0) / (r1 - r0), .5); rg.rotateX(-Math.PI / 2); const rm = new THREE.MeshBasicMaterial({ transparent: true, side: THREE.DoubleSide, depthWrite: false, color: 0xf2e6cc }); load('maps/ring.webp', t => { rm.map = t; rm.needsUpdate = true; }); const r = new THREE.Mesh(rg, rm); r.renderOrder = -2; r.frustumCulled = false; g.add(r); g.ring = r; }
    far.add(g); return globes[id] = g;
  }

  // Стрічка сталої товщини в пікселях
  function ribbon(max, color, w, fade) {
    const g = new THREE.BufferGeometry(), n = max - 1, A = new Float32Array(n * 12), B = new Float32Array(n * 12), C = new Float32Array(n * 8), I = [];
    for (let i = 0; i < n; i++) { C.set([0, -1, 0, 1, 1, -1, 1, 1], i * 8); const k = i * 4; I.push(k, k + 1, k + 2, k + 2, k + 1, k + 3); }
    g.setAttribute('position', new THREE.BufferAttribute(A, 3)); g.setAttribute('b', new THREE.BufferAttribute(B, 3)); g.setAttribute('c', new THREE.BufferAttribute(C, 2)); g.setIndex(I);
    const m = new THREE.ShaderMaterial({
      uniforms: { res: U.res, col: { value: rgb(color) }, w: { value: w } }, transparent: true, depthWrite: false, side: THREE.DoubleSide,
      vertexShader: `attribute vec3 b;attribute vec2 c;uniform vec2 res;uniform float w;void main(){
        vec4 p=modelViewMatrix*vec4(position,1.),q=modelViewMatrix*vec4(b,1.);float nz=-.5;
        if(p.z>nz&&q.z<nz)p=mix(p,q,(p.z-nz)/(p.z-q.z));else if(q.z>nz&&p.z<nz)q=mix(q,p,(q.z-nz)/(q.z-p.z));
        p=projectionMatrix*p;q=projectionMatrix*q;vec2 d=(q.xy/q.w-p.xy/p.w)*res;d=length(d)>1e-4?normalize(d):vec2(1.,0.);
        vec4 o=c.x<.5?p:q;o.xy+=vec2(-d.y,d.x)*c.y*w/res*o.w;gl_Position=o;}`,
      fragmentShader: 'uniform vec3 col;void main(){gl_FragColor=vec4(col,.95);}'
    });
    const o = new THREE.Mesh(g, m); o.frustumCulled = false;
    o.set = pts => {
      const k = Math.min(pts.length - 1, n);
      for (let i = 0; i < k; i++) { const a = pts[i], z = pts[i + 1]; for (let j = 0; j < 4; j++) for (let x = 0; x < 3; x++) { A[i * 12 + j * 3 + x] = a[x]; B[i * 12 + j * 3 + x] = z[x]; } }
      g.attributes.position.needsUpdate = g.attributes.b.needsUpdate = true; g.setDrawRange(0, Math.max(0, k) * 6);
    };
    return o;
  }

  // Частина лінії, схована за Землею: напівпрозора
  const ghost = o => { const m = o.material.clone(); m.uniforms.res = U.res; m.depthFunc = THREE.GreaterDepth; m.fragmentShader = m.fragmentShader.replace('.95', '.32'); const g = new THREE.Mesh(o.geometry, m); g.frustumCulled = false; g.renderOrder = 3; o.add(g); };

  const std = (c, r = .55, m = .1) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m, side: THREE.DoubleSide });
  function cyl(r1, r2, h, y, mat, seg = 40, open) { const m = new THREE.Mesh(new THREE.CylinderGeometry(r2, r1, h, seg, 1, !!open), mat); m.position.y = y + h / 2; return m; }

  // Факел: на землі повітря стискає його в стовп із стрибками ущільнення, угорі він розходиться вшир і довшає, бо тиск навкруги падає.
  // Допалювання в повітрі, яке дає жовте світіння, згасає на 40–50 км: далі видно лише бліду прозору хмару газу
  function makeFlame(r, vac, fc) {
    const g = new THREE.CylinderGeometry(1, 1, 1, 32, 24, true); g.translate(0, -.5, 0);
    const m = new THREE.ShaderMaterial({
      uniforms: { ew: { value: 0 }, ab: { value: 1 }, cut: { value: 1e6 }, ex: { value: 0 }, th: { value: 1 }, r0: { value: r }, L: { value: 50 }, time: U.time, vac: { value: vac ? .35 : 0 }, C1: { value: new THREE.Vector3(...(fc || [[1, .93, .75]])[0]) }, C2: { value: new THREE.Vector3(...(fc || [0, [1, .42, .1]])[1]) } },
      transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
      vertexShader: `uniform float ew,cut,ex,r0,L,time,th;varying float s;varying vec3 n,w,q_;void main(){s=-position.y;
        float k=r0*(1.+.35*s-.9*s*s*(1.-ex)+ew*(1.-exp(-s*(4.5+ew*.25))));k*=1.+.05*sin(s*40.-time*60.);q_=vec3(position.x,s*L/(r0*(1.+ew*.8)),position.z);
        float ds=s*L*(.4+.6*th),ov=max(0.,ds-cut);k+=ov*(1.+.18*sin(atan(position.z,position.x)*9.+time*21.)+.12*sin(atan(position.z,position.x)*23.-time*37.));vec3 p=vec3(position.x*k,-min(ds,cut)+ov*.07,position.z*k);n=normalize(normalMatrix*mix(vec3(position.x,r0*(.35-1.8*s*(1.-ex)+ew*(4.5+ew*.25)*exp(-s*(4.5+ew*.25)))/(L*(.4+.6*th)),position.z),vec3(position.x*.6,1.,position.z*.6),smoothstep(0.,r0*.8,ov)));vec4 q=modelViewMatrix*vec4(p,1.);w=normalize(-q.xyz);gl_Position=projectionMatrix*q;}`,
      fragmentShader: `uniform float ew,ab,ex,time,th,vac;uniform vec3 C1,C2;varying float s;varying vec3 n,w,q_;
        float h3(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
        void main(){
        float e=pow(abs(dot(normalize(n),w)),mix(1.6,2.2,clamp(ew*.16,0.,1.))),wd=clamp(ew*.16,0.,1.),f=pow(1.-s,1.5+2.*wd)*mix(1.,.2,wd);float dia=.85+.15*sin(s*38.-time*4.);
        float pale=max(vac,(1.-ab)*.75);vec3 hot=mix(C1,vec3(.82,.86,1.),pale),cool=mix(mix(C2,C1*.8+C2*.2,ex*.35),vec3(.46,.5,.78),pale);float tb=n3(vec3(q_.x*2.2,q_.y*.55-time*13.,q_.z*2.2))*.6+n3(vec3(q_.x*5.,q_.y*1.5-time*24.,q_.z*5.))*.4;
        float a=e*f*mix(1.5,.4+.35*ab,ex)/(1.+ew*.07)*mix(1.,.3+1.35*tb,smoothstep(.08,.75,s)*(1.-.55*vac))*dia*step(.001,th)*(.35+.65*th);a+=e*smoothstep(.12,0.,s)*.9*step(.001,th);
        gl_FragColor=vec4(mix(hot,cool,smoothstep(0.,.55,s))*a,clamp(a*.7*ab*(1.-vac),0.,.85));}`
    });
    const o = new THREE.Mesh(g, m); o.frustumCulled = false; return o;
  }

  let MAT;
  const FCOL = { rp: [[1, .93, .72], [1, .4, .08]], ch4: [[.86, .88, 1], [.42, .36, .95]], lh: [[.95, .9, .95], [.72, .42, .5]], hy: [[1, .86, .7], [.85, .35, .2]], nh: [[.8, .85, 1], [.4, .45, .9]], sol: [[1, .97, .85], [1, .62, .25]] };
  // Блок ракети з тих самих деталей, що стоять в ангарі
  function stageMesh(x) {
    const g = new THREE.Group(), e = Parts.ENG[x.eng], vis = x.vis && x.vis.length ? x.vis : [{ k: 'tank', dia: x.dia, len: x.len, y: 0, f: e ? e.f : 'rp' }], core = vis.filter(v => !v.num); let fr = 0, fd = .5, nEng = 0, sol = 0;
    core.forEach((v, i) => { if (v.k === 'sep' && x.pig) return; const nb = core[i - 1], up = core[i + 1], w = v.k === 'solid' ? Object.assign({}, v, { flat: !!(up || x.up) && !x.sideB }) : v, m = Model.part(w, { below: nb ? nb.d2 || nb.dia : 0, above: up ? up.dia : x.up || 0, cover: up ? 0 : x.cov || 0, blk: x.dia, cv: x.cvd }); m.position.y = v.y; g.add(m); if (v.k === 'solid') { fr = Math.max(fr, v.dia * .4); fd = v.dia * .4; nEng++; sol = 1; } if (v.k === 'eng') { const en = Parts.ENG[v.eng]; if (v.hid) g.hid = 1; fr = Math.max(fr, Math.sqrt(v.n) * en.d / 2 * .85, en.d / 2); fd = en.d / 2; nEng += v.n; } });
    for (const v of vis) if (v.num) for (let i = 0; i < v.num; i++) { const a = i / v.num * TAU + (v.k === 'fin' ? 0 : .785), H = new THREE.Group(); H.add(Model.side(v.k, v.r, v.len)); H.position.set(Math.cos(a) * v.r, v.k === 'fin' ? Math.max(0, v.y - 1) : v.y + (v.k === 'legs' ? .3 : 0), Math.sin(a) * v.r); H.rotation.y = -a; if (v.k === 'legs') H.leg = 1; g.add(H); }
    const fl = makeFlame(Math.max(.15, fr), !!(e && e.v), FCOL[sol ? 'sol' : e ? e.f : 'hy']); fl.position.y = .1; fl.base = Math.max(5, Math.sqrt(Math.max(1, nEng)) * fd * 26); fl.vac = !!(e && e.v); g.add(fl); g.flame = fl; g.legL = x.land ? x.leg || 9 : 0; return g;
  }
  function payMesh(p, st) {
    const g = new THREE.Group(); let h = 0; const { L, U } = Parts.units(p), on = p.left === undefined ? null : U.slice(0, p.left); g.ys = []; (p.extra || []).filter(v => !v.num).forEach(v => { const m = Model.part(v); m.position.y = h; g.add(m); h += v.len; });
    for (const it of L) { // left: малюємо лише те, що ще не випустили
      const c = Parts.CAT[it.id] || {}, k = on ? on.filter(u => u.its.includes(it)).length : 1, m = Model.craft(it, on && c.count ? Object.assign({ left: k }, st) : st); m.position.y = h; if (p.piggy) m.rotation.y = Math.PI / 2; g.ys.push(h); if (k || c.bay) g.add(m); if (c.bay) { const q = Model.bay(on ? k : c.bay); q.scale.setScalar(m.k); q.position.y = h; q.door.position.y = Math.min(1, p.door || 0) * Model.BAY.h; g.add(q); g.bay = q; } h += m.h; }
    const ch = new THREE.Group(), cw = Math.min(9, Math.max(3.2, Math.sqrt((p.chute || 900) / 3) / 3.4)), top = h + cw * 3, one = (p.chute || 0) < 1300; if (p.chute) (one ? [0] : [-1, 0, 1]).forEach(k => { const w = one ? cw * 1.5 : cw, b = new Model.Bld(); b.sph(w, 0, 0, 0, 'cloth', '#fff', { tl: 1.3, seg: 48, hs: 12, fn: (i, G) => Math.floor((Math.atan2(G.attributes.position.getZ(i), G.attributes.position.getX(i)) / TAU + 1) * 16) % 2 ? '#e8662e' : '#f4f2ec' }); const c = b.mesh(); c.position.set(k * w * 1.2, top - Math.abs(k) * 2, 0); c.rotation.z = -k * .3; ch.add(c); for (let i = 0; i < 12; i++) { const a = i * TAU / 12; ch.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([V([0, h, 0]), V([k * w * 1.2 + Math.cos(a) * w * .95, top + w * .27 - Math.abs(k) * 2, Math.sin(a) * w * .95])]), MAT.line)); } }); g.add(ch); g.chute = ch; ch.visible = false; g.top = top + cw; g.h = h; return g;
  }
  const fairMesh = (f, half) => Model.fair(f, half);

  // Модель апарата будується заново, щойно змінюється його склад
  function craftKey(s) { const x = Sim.cur(s); return [s.uid, s.si, x && x.b ? x.b.n : 0, s.hasFair, s.pay ? s.pay.id : '', s.phase === 'pad', s.phase === 'landed', s.cap || 0].join(); }
  function buildCraft(s) {
    const g = new THREE.Group(); let y = 0; g.stages = [];
    for (let i = s.si; i < s.stages.length; i++) { const x = s.stages[i]; if (x.pay) continue; const nx = s.stages[i + 1], ne = nx && !nx.pay && (nx.vis || []).find(v => v.k === 'eng'), sp = (x.vis || []).find(v => v.k === 'sep'); { const nl = nx && !nx.pay ? ((nx.vis || []).find(v => !v.num && v.k === 'eng' && !v.hid) || {}).len || 0 : 0; x.cov = sp && nl ? Math.max(0, nl - Math.min(nl, sp.len * .96) - sp.len * .04) : 0; x.cvd = i > s.si; } x.up = nx && !nx.pay ? ((nx.vis || []).find(v => !v.num && v.k !== 'eng') || nx).dia : s.pay && s.pay.piggy ? (x.pig = 1, x.dia) : s.hasFair ? s.fair.dia : s.pay && s.pay.id ? s.pay.dia : sp ? sp.dia : 0; const m = stageMesh(x); m.position.y = y; g.add(m); g.stages.push(m);
      if (x.b) { g.side = []; x.b.sideB = 1; for (let j = 0; j < x.b.n; j++) { const k = stageMesh(x.b), a = j / x.b.n * TAU + (x.b.n > 2 ? Math.PI / x.b.n : 0), d = (x.dia + x.b.dia) / 2 + .15; k.position.set(Math.cos(a) * d, x.b.y || 0, Math.sin(a) * d); g.add(k); k.rotation.y = -a; g.side.push(k); } }
      y += x.len - (sp && ne ? Math.min(ne.len, sp.len * .96) : 0); }
    if (s.pay && s.pay.id) { const p = payMesh(s.pay, { fold: foldP(s), land: s.phase === 'landed', cap: s.cap }), sc = s.hasFair ? Math.min(1, s.fair.dia * .93 / Math.max(1, s.pay.dia || 2)) : 1; p.scale.setScalar(sc); p.position.y = y; g.add(p); g.pay = p; g.left = s.pay.left; if (s.pay.piggy && s.stages[s.si] && !s.stages[s.si].pay) { const T = s.stages[s.si].dia / 2 + 3; p.position.set(0, 2.2, -T); if (g.stages[0] && g.stages[0].hid) g.stages[0].flame.position.set(0, .3, -T); y -= p.h; } const px = s.stages[s.si]; if (px && px.pay) { const f = makeFlame(.3, true, FCOL.hy); f.base = 6; f.vac = 1; p.add(f); f.position.y = .2; g.stages.push({ flame: f }); } if (s.hasFair) { const f0 = Object.assign({}, s.fair, { len: Math.max(s.fair.len * .75, p.h * sc * 1.12 + s.fair.dia * .45) }); g.fl = f0.len; g.fair = [0, 1].map(k => { const f = fairMesh(f0, k); f.position.y = y; g.add(f); return f; }); y += f0.len; } else y += p.h; }
    if (s.phase === 'landed' && s.body !== 'earth' && !s.sci && g.pay && s.pay.legs && !s.pay.crew && !/rover|percy|luno|curio/.test(s.pay.id)) { const b = new Model.Bld(); b.box(1.1, .7, .9, 0, .35, 0, 'foil', '#e0b04a').box(1.12, .06, .92, 0, .68, 0, 'metal', '#c4c9ca'); g.crate = b.mesh(); g.crate.position.set((s.pay.dia || 3) * .42, g.pay.position.y + g.pay.h * .45, 0); g.add(g.crate); }
    g.h = Math.max(2.5, y); g.key = craftKey(s); return g;
  }
  const foldP = s => s.hasFair || s.phase === 'pad' || s.si < s.stages.length - 1 && !s.seen['orb' + s.body] || !s.pay.crew && !s.pay.legs && !s.pay.cargo && !!s.stages[s.si] && !s.stages[s.si].pay && !s.pay.dep;
  // Щойно щось випустили, стос на ракеті зменшується
  function swapPay(g, s) { const o = g.pay, p = payMesh(s.pay, { fold: foldP(s), land: s.phase === 'landed' }); p.scale.copy(o.scale); p.position.copy(o.position); g.remove(o); o.traverse(x => { if (x.geometry) x.geometry.dispose(); }); g.add(p); g.pay = p; g.left = s.pay.left; }
  function craft(s) { let g = crafts.get(s.uid); if (g && g.pay && s.pay && g.left !== s.pay.left && g.key === craftKey(s)) swapPay(g, s); if (!g || g.key !== craftKey(s)) { const old = g ? g.h : 0; if (g) near.remove(g); g = buildCraft(s); g.old = old; crafts.set(s.uid, g); near.add(g); } return g; }

  // ---- Поверхні ----
  function disc(Rm, max) {
    const rings = 90, seg = 96, P = [0, 0, 0], I = [], q = max / 120000; for (let i = 1; i <= rings; i++) { const d = 12 * Math.min(1, q * 8) * Math.pow(max / (12 * Math.min(1, q * 8)), i / rings); for (let j = 0; j < seg; j++) { const a = j / seg * TAU; P.push(d * Math.cos(a), Math.sqrt(Rm * Rm - d * d) - Rm, d * Math.sin(a)); } }
    for (let j = 0; j < seg; j++) I.push(0, 1 + (j + 1) % seg, 1 + j); for (let i = 0; i < rings - 1; i++) for (let j = 0; j < seg; j++) { const a = 1 + i * seg + j, b = 1 + i * seg + (j + 1) % seg; I.push(a, b, a + seg, b, b + seg, a + seg); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); return g;
  }
  const VERT = 'varying vec3 q,e;void main(){q=position;vec4 m=modelViewMatrix*vec4(position,1.);e=m.xyz;gl_Position=projectionMatrix*m;}';
  // Земля біля апарата: справжні висоти NASA, берегова лінія й колір місцевості, дрібні деталі з шуму
  const vn = (x, y) => { const f = (a, b) => { const q = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return q - Math.floor(q); }, i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, U = u * u * (3 - 2 * u), W = v * v * (3 - 2 * v); return (f(i, j) * (1 - U) + f(i + 1, j) * U) * (1 - W) + (f(i, j + 1) * (1 - U) + f(i + 1, j + 1) * U) * W; };
  function earthGround() {
    const RG = 104, SG = 120, g = new THREE.BufferGeometry(), N = 1 + RG * SG, P = new Float32Array(N * 3), A = new Float32Array(N * 2), I = [];
    for (let j = 0; j < SG; j++) I.push(0, 1 + (j + 1) % SG, 1 + j); for (let i = 0; i < RG - 1; i++) for (let j = 0; j < SG; j++) { const a = 1 + i * SG + j, b = 1 + i * SG + (j + 1) % SG; I.push(a, b, a + SG, b, b + SG, a + SG); }
    g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('aw', new THREE.BufferAttribute(A, 2)); g.setIndex(I);
    const u = { day: { value: NONE }, sunL: { value: new THREE.Vector3() }, alt: { value: 0 }, lat: { value: 0 }, lon: { value: 0 }, land: { value: new THREE.Vector3(.36, .4, .22) }, base: { value: 1 } }; load('earth-day.jpg', t => u.day.value = t);
    const mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ side: THREE.DoubleSide, transparent: true, depthWrite: true, uniforms: u,
      vertexShader: 'attribute vec2 aw;varying vec3 q,e,N;varying vec2 w;void main(){q=position;N=normal;w=aw;vec4 m=modelViewMatrix*vec4(position,1.);e=m.xyz;gl_Position=projectionMatrix*m;}',
      fragmentShader: `precision highp float;varying vec3 q,e,N;varying vec2 w;uniform sampler2D day;uniform vec3 sunL,land;uniform float alt,lat,lon,base;
      float h(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
      float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
      float fb(vec2 p){return n(p)*.5+n(p*2.1+7.)*.25+n(p*4.3+3.)*.15+n(p*9.1)*.1;}
      void main(){float d=length(q.xz),D=length(e),la=lat-q.z/6371000.,lo=lon+q.x/(6371000.*max(.05,cos(lat)));
        vec3 t=pow(texture2D(day,vec2(lo/6.2831853+.5,la/3.14159265+.5)).rgb,vec3(.85))*1.15;
        float lod=clamp(D/9000.,0.,1.),f1=mix(fb(q.xz/90.),.5,lod),f2=fb(q.xz/700.),c=(w.x+(fb(q.xz/2600.)-.5)*.34*smoothstep(0.,1500.,d)-.5)*9000.;
        vec3 nn=normalize(N);float st=smoothstep(.94,.72,nn.y);
        vec3 ld=land*mix(vec3(.82,.9,.78),vec3(1.16,1.08,1.05),smoothstep(.35,.65,f2))*(.72+.56*f1);
        ld=mix(ld,vec3(.42,.39,.35)*(.8+.4*f1),st);ld=mix(ld,vec3(.92,.95,.98),smoothstep(-500.,500.,w.y-5300.*max(0.,cos(abs(lat)*1.15))-600.*(f2-.5))*(1.-st*.6));
        vec3 sea=mix(vec3(.10,.36,.42),vec3(.04,.17,.30),smoothstep(0.,2500.,c))*(.9+.2*f1);
        vec3 near=mix(ld,vec3(.80,.74,.58),smoothstep(-260.,-60.,c));near=mix(near,sea,smoothstep(-14.,14.,c));near=mix(near,vec3(.93),smoothstep(26.,0.,abs(c-18.*f1-8.))*(1.-lod));
        near=mix(near,vec3(.56,.56,.54)*(.9+.2*f1),smoothstep(74.,70.,d)*base);float road=smoothstep(9.,7.,abs(q.z))*step(q.x,0.)*step(-2500.,q.x)*base;near=mix(near,vec3(.50,.50,.48),road);
        vec3 col=mix(near,t,smoothstep(14000.,60000.,d));float L=max(dot(nn,sunL),0.);col*=(.30+.95*mix(L,max(sunL.y,0.),smoothstep(30000.,80000.,d)))*smoothstep(-.16,.1,sunL.y)+.03;
        float a=max(alt,20.)/8500.,am=D/8500.*(1.-exp(-a))/a;vec3 S=1.-exp(-vec3(.046,.108,.265)*am*1.2);
        col=col*exp(-vec3(.046,.108,.265)*am*.6)+(1.-exp(-S*2.2))*vec3(.86,.94,1.)*.92*smoothstep(-.1,.2,sunL.y);gl_FragColor=vec4(col,smoothstep(115000.,45000.,d)*smoothstep(140000.,60000.,alt));}` }));
    const G = { u, max: 120000, mesh, set(a) {
      const la = Math.asin(clamp(a[1], -1, 1)) / DEG, lo = Math.atan2(-a[2], a[0]) / DEG, Rm = B.earth.R, cl = Math.max(.05, Math.cos(la * DEG)), E0 = Earth.elev(la, lo); G.la = la; G.lo = lo; G.sea = Earth.water(la, lo) > .5; let lo1 = 1e9, hi1 = -1e9; for (let k = 0; k < 10; k++) { const e = Earth.elev(la + Math.sin(k * 2.4) * .35, lo + Math.cos(k * 2.4) * .35 / cl); lo1 = Math.min(lo1, e); hi1 = Math.max(hi1, e); } const rough = Math.min(1500, (hi1 - lo1) * .85 + E0 * .06);
      for (let i = 0; i < N; i++) { const k = i ? Math.floor((i - 1) / SG) : 0, ag = i ? (i - 1) % SG / SG * TAU : 0, d = i ? 14 * Math.pow(120000 / 14, (k + 1) / RG) : 0, x = d * Math.cos(ag), z = d * Math.sin(ag), pla = la - z / Rm / DEG, plo = lo + x / (Rm * cl) / DEG, w = Earth.water(pla, plo), e = Earth.elev(pla, plo), fl = smooth(1300, 9000, d), rd = 1 - Math.abs(vn(x / 5200 + la * 9, z / 5200 + lo * 9) * 2 - 1), dt = (rd * rd * .62 + vn(x / 1700, z / 1700) * .28 + vn(x / 600, z / 600) * .1 - .3) * rough * smooth(.5, .2, w);
        P[i * 3] = x; P[i * 3 + 2] = z; P[i * 3 + 1] = Math.sqrt(Rm * Rm - d * d) - Rm + (w > .5 ? Math.min(0, -E0) * fl * .5 : (e - E0 + dt) * fl); A[i * 2] = d < 1500 ? (G.sea ? 1 : Math.min(w, .22)) : G.sea ? w : mix(Math.min(w, .22), w, smooth(1500, 7000, d)); A[i * 2 + 1] = e + dt; }
      g.attributes.position.needsUpdate = g.attributes.aw.needsUpdate = true; g.computeVertexNormals(); const c = Earth.ground(la, lo); u.land.value.set(...c); } };
    return G;
  }
  // Поверхня інших тіл. Висота рахується однаково у відеокарті й у JS, тож астронавт ходить по справжньому рельєфу.
  // A, C — кольори ґрунту, E — інший матеріал; cr — кратери, rk — каміння, rip — дюни, pol — плити, crk — хребти й тріщини, hill — пагорби
  const TER = { moon: ['#77736d', '#a5a19a', '#c9c5bd', 1, .5, 0, 0, 0, 1], mercury: ['#6b625a', '#948a7f', '#c2b8aa', 1.1, .5, 0, 0, 0, .9], mars: ['#9c5532', '#c5825a', '#5d3a2a', .35, .75, 1, 0, 0, .8], venus: ['#7a5b3a', '#a27a4d', '#4a3622', .04, .3, 0, 1, 0, .5], titan: ['#8a6331', '#b38843', '#5a3f20', .04, .85, .5, 0, 0, .5], io: ['#c7b04e', '#e6dc9a', '#a8502a', .03, .35, 0, 0, .3, .7], europa: ['#c4b49f', '#eae6dc', '#8a5a3c', .1, .25, 0, 0, 1, .4], ganymede: ['#7d7468', '#b5aea2', '#d9d6cf', .7, .4, 0, 0, .7, .6], callisto: ['#4f473e', '#7c7266', '#cfcac0', 1.2, .5, 0, 0, 0, .7], enceladus: ['#d6e0e6', '#f6fafc', '#9fc3d6', .35, .25, 0, 0, .8, .4], pluto: ['#c9b7a0', '#efe6d8', '#7d4a33', .25, .25, 0, .7, .2, .8], charon: ['#77716c', '#a09a95', '#7a4a3c', .8, .4, 0, 0, .4, .8], triton: ['#c4ada5', '#e6dad3', '#7d6a66', .2, .25, 0, .5, .5, .5], ceres: ['#55524e', '#7e7a75', '#e2e4e6', 1, .5, 0, 0, 0, .8], phobos: ['#5f564e', '#887d72', '#a59a8e', 1.2, .6, 0, 0, 0, .8], deimos: ['#7a6e62', '#a0937f', '#b5a994', .7, .5, 0, 0, 0, .6] };
  const HT = `uniform vec2 off,cc;uniform float zc,cr,sc,rip,pol,crk,hill;
      float h(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
      float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
      float crat(vec2 p){vec2 i=floor(p),f=fract(p);float s=0.;for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++){vec2 g=vec2(x,y),o=vec2(h(i+g),h(i+g+17.3))*.8+.1;float r=.07+.3*pow(h(i+g+5.7),3.),d=length(g+o-f)/r;s+=r*(d<1.?(d*d-1.)*.62+.3*d*d*d*d:.3*exp(-(d-1.)*3.2));}return s;}
      vec2 vor(vec2 p){vec2 i=floor(p),f=fract(p);float a=9.,b=9.,id=0.;for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++){vec2 g=vec2(x,y),o=vec2(h(i+g),h(i+g+17.3));float d=length(g+o-f);if(d<a){b=a;a=d;id=h(i+g+3.1);}else if(d<b)b=d;}return vec2(b-a,id);}
      float ht(vec2 p,float D){float z=0.;for(int i=0;i<4;i++){float s=(i==0?875.:i==1?175.:i==2?35.:7.)*sc,w=smoothstep(s*140.,s*30.,D);if(w>0.)z+=w*s*((i==0?.3:i==1?.38:.5)*cr*crat(p/s)+.13*n(p/s*2.3+float(i)*9.));}
        z+=700.*sc*hill*(n(p/(5200.*sc))+.45*n(p/(2100.*sc)))*.45;
        if(rip>0.)z+=rip*(2.2*pow(1.-abs(n(p/62.)*2.-1.),2.)+.07*sin(p.x*2.1+3.*n(p/6.))*smoothstep(160.,30.,D));
        if(pol>0.){vec2 v=vor(p/3.4);z+=pol*(.22*v.y+.16*smoothstep(0.,.14,v.x))*smoothstep(300.,60.,D);}
        if(crk>0.){float a=abs(n(p/(420.*sc))-.5),b=abs(n(p/(130.*sc)+31.)-.5);z+=crk*sc*(24.*smoothstep(.07,.02,a)-20.*smoothstep(.02,0.,a)+6.*smoothstep(.06,.015,b)-5.*smoothstep(.015,0.,b));}
        return z;}
      float H0(vec2 q,float D){float l=length(q-cc);return (ht(q+off,D)-zc)*(.3*smoothstep(4.,17.,l)+.7*smoothstep(22.,420.,l));}`;
  // Ті самі формули в JS з точністю відеокарти
  const fr = Math.fround, frac = x => fr(x - Math.floor(x)), hsh = (x, y) => { let a = frac(fr(fr(x) * fr(.1031))), b = frac(fr(fr(y) * fr(.1030))); const d = fr(fr(a * fr(b + fr(33.33))) + fr(b * fr(a + fr(33.33)))); a = fr(a + d); b = fr(b + d); return frac(fr(fr(a + b) * a)); };
  const nz = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, U = u * u * (3 - 2 * u), W = v * v * (3 - 2 * v); return mix(mix(hsh(i, j), hsh(i + 1, j), U), mix(hsh(i, j + 1), hsh(i + 1, j + 1), U), W); };
  const crj = (x, y) => { const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j; let s = 0; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) { const ox = hsh(i + a, j + b) * .8 + .1, oy = hsh(i + a + 17.3, j + b + 17.3) * .8 + .1, r = .07 + .3 * hsh(i + a + 5.7, j + b + 5.7) ** 3, d = Math.hypot(a + ox - fx, b + oy - fy) / r; s += r * (d < 1 ? (d * d - 1) * .62 + .3 * d ** 4 : .3 * Math.exp(-(d - 1) * 3.2)); } return s; };
  const vorj = (x, y) => { const i = Math.floor(x), j = Math.floor(y); let A = 9, C = 9, id = 0; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) { const d = Math.hypot(a + hsh(i + a, j + b) - (x - i), b + hsh(i + a + 17.3, j + b + 17.3) - (y - j)); if (d < A) { C = A; A = d; id = hsh(i + a + 3.1, j + b + 3.1); } else if (d < C) C = d; } return [C - A, id]; };
  function htj(u, x, y, D) { const v = k => u[k].value, sc = v('sc'); let z = 0; [875, 175, 35, 7].forEach((q, i) => { const s = q * sc, w = smooth(s * 140, s * 30, D); if (w > 0) z += w * s * ((i === 0 ? .3 : i === 1 ? .38 : .5) * v('cr') * crj(x / s, y / s) + .13 * nz(x / s * 2.3 + i * 9, y / s * 2.3 + i * 9)); }); z += 700 * sc * v('hill') * (nz(x / (5200 * sc), y / (5200 * sc)) + .45 * nz(x / (2100 * sc), y / (2100 * sc))) * .45;
    if (v('rip') > 0) z += v('rip') * (2.2 * (1 - Math.abs(nz(x / 62, y / 62) * 2 - 1)) ** 2 + .07 * Math.sin(x * 2.1 + 3 * nz(x / 6, y / 6)) * smooth(160, 30, D)); if (v('pol') > 0) { const q = vorj(x / 3.4, y / 3.4); z += v('pol') * (.22 * q[1] + .16 * smooth(0, .14, q[0])) * smooth(300, 60, D); }
    if (v('crk') > 0) { const a = Math.abs(nz(x / (420 * sc), y / (420 * sc)) - .5), b = Math.abs(nz(x / (130 * sc) + 31, y / (130 * sc) + 31) - .5); z += v('crk') * sc * (24 * smooth(.07, .02, a) - 20 * smooth(.02, 0, a) + 6 * smooth(.06, .015, b) - 5 * smooth(.015, 0, b)); } return z; }
  let discG = null;
  function rockGround(b) {
    const max = Math.min(120000, b.R * .3), T = TER[b.id] || (() => { const g = b.gc || b.c, ice = /ice|crack/.test(b.kind); return [g[0], g[1], '#e6eaec', .8, .4, 0, 0, ice ? .4 : 0, .7]; })();
    const f = v => ({ value: v }), u = { map: f(NONE), has: f(0), off: f(new THREE.Vector2(3000, 7000)), cc: f(new THREE.Vector2()), c0: f(new THREE.Vector2()), zc: f(0), sunL: f(new THREE.Vector3()), alt: f(0), lat: f(0), lon: f(0), mx: f(max), A: f(rgb(T[0])), C: f(rgb(T[1])), E3: f(rgb(T[2])), Rm: f(b.R), H: f(b.atm ? b.atm.H : 0), beta: f(V(b.air || [0, 0, 0])), tint: f(V(b.sky || [0, 0, 0])), cr: f(T[3]), rk: f(T[4]), rip: f(T[5]), pol: f(T[6]), crk: f(T[7]), hill: f(T[8]), sc: f(Math.min(1, b.R / 3e5)) };
    load('maps/' + b.id + '.webp', t => { u.map.value = t; u.has.value = 1; });
    if (!discG) { const rings = 150, seg = 128, P = [0, 0, 0], I = []; for (let i = 1; i <= rings; i++) for (let j = 0; j < seg; j++) { const a = (j + (i % 2) * .5) / seg * TAU, d = Math.pow(i / rings, 1) ; P.push(Math.cos(a), d, Math.sin(a)); } for (let j = 0; j < seg; j++) I.push(0, 1 + (j + 1) % seg, 1 + j); for (let i = 0; i < rings - 1; i++) for (let j = 0; j < seg; j++) { const a = 1 + i * seg + j, c = 1 + i * seg + (j + 1) % seg; I.push(a, c, a + seg, c, c + seg, a + seg); } discG = new THREE.BufferGeometry(); discG.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); discG.setIndex(I); }
    const LIT = `vec3 air(vec3 col,float D){if(H>0.){float a=max(alt,20.)/H,am=min(D,Rm*.3)/H*(1.-exp(-a))/a;vec3 S=1.-exp(-beta*am*1.2);col=col*exp(-beta*am*.7)+(1.-exp(-S*2.2))*tint*.9*smoothstep(-.1,.25,sunL.y);}return col;}`;
    const mesh = new THREE.Mesh(discG, new THREE.ShaderMaterial({ side: THREE.DoubleSide, transparent: true, depthWrite: true, uniforms: u,
      vertexShader: `precision highp float;varying vec3 q,e;uniform vec2 c0;uniform float mx,Rm,alt;${HT}
      void main(){float r0=max(.5,alt*.02),d=position.y<=0.?0.:r0*pow(mx/r0,position.y);vec2 p=vec2(position.x,position.z)*d+c0;float D=max(length(p-c0),alt),r2=dot(p,p);q=vec3(p.x,H0(p,D)*smoothstep(mx,mx*.4,d)-r2/(2.*Rm)*(1.+r2/(4.*Rm*Rm)),p.y);vec4 m=modelViewMatrix*vec4(q,1.);e=m.xyz;gl_Position=projectionMatrix*m;}`,
      fragmentShader: `precision highp float;varying vec3 q,e;uniform sampler2D map;uniform vec3 sunL,A,C,E3,beta,tint;uniform vec2 c0;uniform float alt,lat,lon,mx,has,Rm,H,rk;${HT}${LIT}
      void main(){float d=length(q.xz),D=length(e),E=max(.03,D*.0022);vec2 p=q.xz+off;float D2=max(length(q.xz-c0),alt),z=ht(p,D2),g0=smoothstep(14.,2.,D)*.012*n(p*34.)+smoothstep(60.,6.,D)*.05*n(p*7.);
        vec3 N=normalize(vec3(z-ht(p+vec2(E,0),D2),E,z-ht(p+vec2(0,E),D2)));vec2 mg=vec2(n(p*23.)-n(p*23.+vec2(.6,0.)),n(p*23.)-n(p*23.+vec2(0.,.6)))*smoothstep(22.,2.,D)*.5+vec2(n(p*4.)-n(p*4.+vec2(.5,0.)),n(p*4.)-n(p*4.+vec2(0.,.5)))*smoothstep(90.,8.,D)*.5;N=normalize(N+vec3(mg.x,0.,mg.y));
        vec3 t=texture2D(map,vec2((lon+q.x/(Rm*max(.05,cos(lat))))/6.2831853+.5,(lat-q.z/Rm)/3.14159265+.5)).rgb*1.12;
        float m1=n(p/(640.*sc))*.55+n(p/(47.*sc))*.3+n(p/3.)*.15;vec3 g=mix(A,C,smoothstep(.28,.72,m1));g=mix(g,E3,smoothstep(.62,.8,n(p/(210.*sc)+71.))*.55);g*=.86+.28*n(p*2.3)*smoothstep(120.,10.,D)+.14*n(p*19.)*smoothstep(14.,1.5,D);
        if(crk>0.){float a=abs(n(p/(420.*sc))-.5);g=mix(g,E3,smoothstep(.06,.0,a)*.7*crk);}if(pol>0.){vec2 v=vor(p/3.4);float w=smoothstep(220.,40.,D);g*=mix(1.,.8+.35*v.y,w*pol);g*=mix(1.,smoothstep(0.,.05,v.x)*.6+.4,w*pol);}
        float pb=vor(p*3.1).x;g*=1.-.35*rk*smoothstep(.0,.0,pb)*0.;g=mix(g,g*(.42+dot(t,vec3(.6))),has*.6);
        vec3 col=mix(g,t,has*smoothstep(mx*.12,mx*.5,d));float mu=max(dot(N,sunL),0.),vw=max(dot(N,-normalize(e)),.02);float lf=H>0.?.34:.05,ls=mu/(mu+.55*vw+.12)*1.25;float k=mix(H>0.?pow(mu,.85):mix(mu,ls,.6),max(sunL.y,0.),smoothstep(mx*.2,mx*.6,d));col*=lf*max(.25,smoothstep(-.1,.3,sunL.y))+1.12*k;
        gl_FragColor=vec4(air(col,D),smoothstep(mx*.98,mx*.5,d)*smoothstep(mx*1.6,mx*.7,alt));}` }));
    // Каміння: сітка клітинок навколо камери, місце й розмір кожного каменя зі сталого шуму
    const geo = (() => { const g = new THREE.IcosahedronGeometry(1, 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = .72 + .3 * Math.sin(x * 3.1 + 1) * Math.sin(y * 2.7 + 2) + .16 * Math.sin(z * 6.3 + x * 5); p.setXYZ(i, x * k * 1.15, y * k * .72, z * k); } for (let i = 0; i < p.count; i++) { const q = new THREE.Vector3(p.getX(i), p.getY(i) * 1.5, p.getZ(i)).normalize(); g.attributes.normal.setXYZ(i, q.x, q.y, q.z); } return g; })();
    const rocks = [[2.2, 40, .05, .3], [11, 34, .22, 1.25]].map(([S, N, a, z]) => { const g = new THREE.InstancedBufferGeometry(), I = new Float32Array(N * N * 2); g.setAttribute('position', geo.attributes.position); g.setAttribute('normal', geo.attributes.normal); for (let i = 0; i < N * N; i++) { I[i * 2] = i % N - N / 2; I[i * 2 + 1] = (i / N | 0) - N / 2; } g.setAttribute('ci', new THREE.InstancedBufferAttribute(I, 2)); g.instanceCount = N * N; const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: Object.assign({ S: f(S), ra: f(a), rz: f(z), rg: f(S * N / 2) }, u),
      vertexShader: `precision highp float;attribute vec2 ci;varying vec3 w,e,o;varying float hh;uniform vec2 c0;uniform float S,ra,rz,rg,rk,Rm;${HT}void main(){vec2 c=floor((c0+off)/S)+ci;float r1=h(c+2.7),r2=h(c+9.1),r3=h(c+31.7);vec2 p=(c+vec2(r1,r2)*.9)*S-off;float D=length(p-c0),s=mix(ra,rz,pow(r3,5.))*step(r2,rk)*smoothstep(rg,rg*.7,D)*smoothstep(3.,5.,length(p-cc));float a=r1*6.28,ca=cos(a),sa=sin(a);vec3 v=position;v.y*=.7+.7*r2;v=vec3(v.x*ca+v.z*sa,v.y,v.z*ca-v.x*sa);vec3 nn=normal;nn=vec3(nn.x*ca+nn.z*sa,nn.y,nn.z*ca-nn.x*sa);w=normalize(nn);o=v*3.+r1*20.;hh=v.y;vec3 P=vec3(p.x,H0(p,max(D,1.)),p.y)+v*s+vec3(0.,s*.25,0.);vec4 m=modelViewMatrix*vec4(P,1.);e=m.xyz;gl_Position=projectionMatrix*m;}`,
      fragmentShader: `precision highp float;varying vec3 w,e,o;varying float hh;uniform vec3 sunL,A,C,beta,tint;uniform float alt,H,Rm;float h(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}${LIT}void main(){float x=n(o.xy*1.7)*.5+n(o.zy*4.1)*.3+n(o.xz*9.)*.2;vec3 N=normalize(w+(x-.5)*.9);vec3 c=mix(A*.85,C*1.1,x)*mix(.7,1.05,smoothstep(-.6,.1,hh));float k=max(dot(N,sunL),0.);c*=(H>0.?.36:.05)*max(.25,smoothstep(-.1,.3,sunL.y))+1.12*k;gl_FragColor=vec4(air(c,length(e)),1.);}` })); m.frustumCulled = false; mesh.add(m); return m; });
    return { u, max, mesh, rocks };
  }
  function buildPad() {
    const padObj = pad = new THREE.Group();
    const steel = std(0x77828a, .6, .4), red = std(0xb8321f, .6), conc = std(0x9b9c98, .9), wht = std(0xe8e9e6);
    const box = (w, h, d, x, y, z, m) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); padObj.add(b); return b; };
    [[-5, -5], [5, -5], [-5, 5], [5, 5]].forEach(([x, z]) => box(3, 4, 3, x, -2.2, z, conc)); box(14, .8, 3, 0, -.5, 5, conc); box(14, .8, 3, 0, -.5, -5, conc);
    const tx = -14, th = 84; 
    [[-3, -3], [3, -3], [-3, 3], [3, 3]].forEach(([x, z]) => box(.7, th, .7, tx + x, th / 2, z, steel));
    for (let y = 6; y < th; y += 7) {
      [[0, -3, 6, .35], [0, 3, 6, .35], [-3, 0, .35, 6], [3, 0, .35, 6]].forEach(([x, z, w, d]) => box(w, .4, d, tx + x, y, z, steel));
      [-3, 3].forEach((z, i) => { const b = box(.28, 9.2, .28, tx, y + 3.5, z, steel); b.rotation.z = (i ? 1 : -1) * .71; });
    }
    [22, 46, 60].forEach(y => box(8.6, 1.3, 1.6, tx + 7.4, y, 0, red)); box(.4, 14, .4, tx, th + 7, 0, red);
    [[60, 50], [60, -50], [-62, 50], [-62, -50]].forEach(([x, z]) => { const m = cyl(.7, .25, 100, 0, steel, 8); m.position.x = x; m.position.z = z; padObj.add(m); });
    [[-90, 60], [-104, 70]].forEach(([x, z]) => { const b = new THREE.Mesh(new THREE.SphereGeometry(7, 28, 18), wht); b.position.set(x, 8, z); padObj.add(b); });
    box(46, 26, 30, -330, 13, -60, wht); box(46.4, 5, 30.4, -330, 18, -60, red); box(30, 9, 16, -260, 4.5, 70, wht);
    near.add(pad);
    // Морська платформа
    ship = new THREE.Group(); const dk = std(0x33393c, .8), D = (w, h, d, x, y, z, m) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); ship.add(b); };
    D(56, 3, 92, 0, -1.5, 0, dk); D(56, .3, 1, 0, .1, 45, wht); D(56, .3, 1, 0, .1, -45, wht); [[-20, 40], [20, 40], [-20, -40], [20, -40]].forEach(([x, z]) => D(8, 4, 6, x, 2, z, z > 0 ? wht : steel));
    const ring = new THREE.Mesh(new THREE.RingGeometry(13, 14.2, 60), new THREE.MeshBasicMaterial({ color: 0xf1f2f0 })); ring.rotation.x = -Math.PI / 2; ring.position.y = .08; ship.add(ring); [1, -1].forEach(k => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 22), ring.material); m.rotation.set(-Math.PI / 2, 0, k * .785); m.position.y = .08; ship.add(m); }); near.add(ship);
    lz = new THREE.Group(); { const c = new THREE.Mesh(new THREE.CircleGeometry(44, 48), std(0x6f7472, .9)); c.rotation.x = -Math.PI / 2; c.position.y = .1; lz.add(c); [30, 13].forEach(q => { const m = new THREE.Mesh(new THREE.RingGeometry(q - 1.4, q, 56), ring.material); m.rotation.x = -Math.PI / 2; m.position.y = .16; lz.add(m); }); [1, -1].forEach(k => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 24), ring.material); m.rotation.set(-Math.PI / 2, 0, k * .785); m.position.y = .17; lz.add(m); }); } near.add(lz);
    arms = new THREE.Group(); [0, 1].forEach(() => { const g = new THREE.Group(), m = new THREE.Mesh(new THREE.BoxGeometry(19, 2.2, 1.1), MAT.dark); m.position.x = 9.5; g.add(m); g.position.x = -14; arms.add(g); }); near.add(arms);
    sea = new THREE.Group(); { const d = new THREE.Mesh(new THREE.BoxGeometry(120, 6, 90), dk); d.position.y = -2.85; sea.add(d); [[-45, -32], [45, -32], [-45, 32], [45, 32]].forEach(([x, z]) => { const p = cyl(6, 6, 26, -30, wht, 20); p.position.x = x; p.position.z = z; sea.add(p); }); } near.add(sea);
    // Дим
    const N = 420, sg = new THREE.BufferGeometry(); smoke = { N, i: 0, p: new Float32Array(N * 3), v: new Float32Array(N * 3), a: new Float32Array(N * 2), acc: 0 };
    sg.setAttribute('position', new THREE.BufferAttribute(smoke.p, 3)); sg.setAttribute('a', new THREE.BufferAttribute(smoke.a, 2));
    smoke.o = new THREE.Points(sg, new THREE.ShaderMaterial({
      uniforms: { res: U.res }, transparent: true, depthWrite: false,
      vertexShader: 'attribute vec2 a;uniform vec2 res;varying float k;void main(){k=a.x;vec4 m=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*m;gl_PointSize=a.x<=0.?0.:min(a.y*res.y*1.2/max(1.,-m.z),400.);}',
      fragmentShader: 'varying float k;void main(){vec2 p=gl_PointCoord*2.-1.;float r=dot(p,p);if(r>1.||k<=0.)discard;float l=.78+.2*(-p.y*.6-p.x*.4);gl_FragColor=vec4(vec3(l,l*.985,l*.96),(1.-r)*(1.-r)*min(k*1.4,.62));}'
    })); smoke.o.frustumCulled = false; near.add(smoke.o);
  }

  function init(el) {
    host = el; gl = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' }); gl.autoClear = false; gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFSoftShadowMap; Model.init(gl); gl.setClearColor(0x05080c); el.prepend(gl.domElement);
    MAT = { white: std(0xf1f2f0), dark: std(0x1d2326, .6), red: std(0xd42a14), steel: std(0x8d979b, .35, .7), steel2: std(0xc3cacd, .32, .55), bell: std(0x6d767a, .35, .7), orange: std(0xd9813c, .75), gold: std(0xd0a648, .35, .6), panel: std(0x1b2f63, .3, .4), tile: std(0x23282b, .85), olive: std(0xcfd6bd), mesh: new THREE.MeshStandardMaterial({ color: 0x2b3236, roughness: .7, wireframe: false }), chute: std(0xe8662e, .9), line: new THREE.LineBasicMaterial({ color: 0xdddddd }) };
    far = new THREE.Scene(); near = new THREE.Scene(); cam = new THREE.PerspectiveCamera(45, 1, 1, 1e6); camN = new THREE.PerspectiveCamera(45, 1, 1, 3e5);
    sky = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), skyMat()); sky.renderOrder = -5; sky.frustumCulled = false;
    { const sp = [], sc = [], sz = []; for (let i = 0; i < Sky.N; i++) { const m = Sky.mag(i), k = clamp(1.35 - m * .15, .34, 1); sp.push(...Sky.dir(i)); sc.push(...Sky.col(Sky.ci(i)).map(x => x * k)); sz.push(clamp(7.2 - m * 1.05, 1.9, 9)); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3)); g.setAttribute('c', new THREE.Float32BufferAttribute(sc, 3)); g.setAttribute('z', new THREE.Float32BufferAttribute(sz, 1));
      stars = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: { k: U.pr }, transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: 'attribute vec3 c;attribute float z;uniform float k;varying vec3 w;void main(){w=c;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_PointSize=z*k;}', fragmentShader: 'varying vec3 w;void main(){float r=length(gl_PointCoord*2.-1.);gl_FragColor=vec4(w*smoothstep(1.,.25,r),1.);}' })); stars.renderOrder = -6; stars.frustumCulled = false;
      const L = [], LI = {}; for (const k in Sky.con) { LI[k] = [L.length / 3]; Sky.con[k].seg.forEach(s => { for (let i = 1; i < s.length; i++) { const a = Sky.dir(s[i - 1]), b = Sky.dir(s[i]), d = unit(add(b, a, -1)), l = len(add(b, a, -1)), h = Math.min(.012, l * .2); L.push(...add(a, d, h), ...add(b, d, -h)); } }); LI[k].push(L.length / 3); } const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(L, 3)); const mk = (c, o) => { const m = new THREE.LineSegments(lg.clone(), new THREE.LineBasicMaterial({ color: c, transparent: true, opacity: o, depthTest: false, depthWrite: false })); m.renderOrder = -5.9; m.frustumCulled = false; m.visible = false; far.add(m); return m; }; conL = mk(0x7fb2d9, .5); conS = mk(0xffd45c, 1); conS.LI = LI; }
    const cv = document.createElement('canvas'); cv.width = cv.height = 128; const c = cv.getContext('2d'), gr = c.createRadialGradient(64, 64, 0, 64, 64, 64);[[0, '#fff'], [.07, '#fffbe8'], [.13, 'rgba(255,226,160,.55)'], [.35, 'rgba(255,190,110,.14)'], [1, 'rgba(255,170,90,0)']].forEach(x => gr.addColorStop(...x)); c.fillStyle = gr; c.fillRect(0, 0, 128, 128);
    sunGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(cv), blending: THREE.AdditiveBlending, depthTest: false, depthWrite: false, transparent: true, sizeAttenuation: false })); sunGlow.renderOrder = -4;
    satPts = new THREE.Points(new THREE.BufferGeometry(), new THREE.PointsMaterial({ size: 3.4, sizeAttenuation: false, color: 0x9be7b0, transparent: true })); satPts.frustumCulled = false; satPts.geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(1500), 3));
    trail = ribbon(1500, '#ffffff', 3); path = ribbon(300, '#ffd9c9', 2); ghost(path); path.renderOrder = 1; trail.renderOrder = 2; far.add(stars, sky, sunGlow, satPts, path, trail);
    for (let i = 0; i < 11; i++) { const l = ribbon(132, '#6d8590', 1.3); l.visible = false; l.material.fragmentShader = l.material.fragmentShader.replace('.95', '.75'); kidLines.push(l); far.add(l); }
    near.add(amb = new THREE.AmbientLight(0xb8cbe0, .85)); sunL = new THREE.DirectionalLight(0xfff3e0, 3.4); near.add(sunL, sunL.target); sunL.castShadow = true; sunL.shadow.mapSize.set(1024, 1024); sunL.shadow.bias = -.0008; sunL.shadow.normalBias = .06; buildPad();
    blob = new THREE.Mesh(new THREE.CircleGeometry(1, 32), new THREE.MeshBasicMaterial({ color: 0, transparent: true, opacity: .42, depthWrite: false })); blob.renderOrder = -1; near.add(blob);
    { const N = 150, q = new Float32Array(N * 3); for (let i = 0; i < N; i++) { const a = Math.random() * 6.283, z = Math.random() * 2 - 1, k = Math.sqrt(1 - z * z), v = .3 + Math.random() * .7; q.set([k * Math.cos(a) * v, z * v, k * Math.sin(a) * v], i * 3); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(q, 3)); boom = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: { T: { value: 9 }, S: { value: 40 }, res: U.res }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: 'uniform float T,S;uniform vec2 res;void main(){vec4 m=modelViewMatrix*vec4(position*S*(1.-exp(-T*1.6))*1.6,1.);gl_Position=projectionMatrix*m;gl_PointSize=min(500.,S*.55*(.5+T)*res.y/max(1.,-m.z));}', fragmentShader: 'uniform float T;void main(){float r=length(gl_PointCoord*2.-1.);float a=smoothstep(1.,0.,r)*max(0.,1.-T/3.2);gl_FragColor=vec4(mix(vec3(1.,.92,.6),vec3(.9,.25,.05),clamp(T*.8,0.,1.))*a*.5,1.);}' })); boom.frustumCulled = false; near.add(boom); }
    planR = ribbon(400, '#ffb84d', 2.4); ghost(planR); far.add(planR);
    const pts = new Map(); let pd = 0, tap0 = null; const zr = () => api.exOn ? api.exZ || [.05, 6e4] : api.main === 'map' ? [2e-4, 3e3] : api.main === 'eye' ? [.04, 2.2] : [.15, 14];
    el.addEventListener('pointerdown', e => { if (e.target.closest('button')) return; if (e.isPrimary) pts.clear(); pts.set(e.pointerId, [e.clientX, e.clientY]); tap0 = pts.size === 1 ? [e.clientX, e.clientY, Date.now()] : null; try { el.setPointerCapture(e.pointerId); } catch (_) { } pd = 0; });
    { const off = () => { pts.clear(); pd = 0; }; addEventListener('blur', off); addEventListener('visibilitychange', off); addEventListener('pagehide', off); const tc = e => { if (!e.touches.length) off(); }; addEventListener('touchend', tc, { passive: true, capture: true }); addEventListener('touchcancel', tc, { passive: true, capture: true }); }
    el.addEventListener('pointermove', e => { const p = pts.get(e.pointerId); if (!p) return; const u = api.exOn ? api.exU : user[api.main]; if (!u) return; if (tap0 && Math.hypot(e.clientX - tap0[0], e.clientY - tap0[1]) > 9) tap0 = null; if (pts.size === 1) { const k = api.exOn ? api.exK || 1 : 1; u.yaw -= (e.clientX - p[0]) * .008 * k; u.pitch = clamp(u.pitch + (e.clientY - p[1]) * .006 * k, u.lo || -1.5, 1.5); } p[0] = e.clientX; p[1] = e.clientY; if (pts.size === 2) { const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pd) u.zoom = clamp(u.zoom * (pd / d) ** (api.main === 'map' || api.exOn ? 1.5 : 1), ...zr()); pd = d; } });
    ['pointerup', 'pointercancel'].forEach(k => el.addEventListener(k, e => { pts.delete(e.pointerId); pd = 0; if (k === 'pointerup' && tap0 && Date.now() - tap0[2] < 450 && api.tap) api.tap(e.clientX, e.clientY); tap0 = null; }));
    el.addEventListener('wheel', e => { e.preventDefault(); const u = api.exOn ? api.exU : user[api.main]; u.zoom = clamp(u.zoom * Math.exp(e.deltaY * (api.main === 'map' ? .002 : .0012)), ...zr()); }, { passive: false });
  }
  // Висота ґрунту біля апарата, м
  const hgt = (x, z) => { const G = api.G; if (!G || !G.u.cc) return 0; const c = G.u.cc.value, o = G.u.off.value; return (htj(G.u, c.x + x + o.x, c.y + z + o.y, 1) - G.u.zc.value) * (.3 * smooth(4, 17, Math.hypot(x, z)) + .7 * smooth(22, 420, Math.hypot(x, z))); };
  let blob, dropLift = 0, lz, arms, sea, boom, planR; const ll = a => [Math.asin(clamp(a[1], -1, 1)) / DEG, Math.atan2(-a[2], a[0]) / DEG];
  const clearDebris = () => { debris.forEach(d => near.remove(d.o)); debris = []; };
  function reset() { if (heatOn) { Heat.drop(); Blast.drop(); Jet.drop(); } debris.forEach(d => near.remove(d.o)); debris = []; crafts.forEach(g => near.remove(g)); crafts.clear(); smoke.a.fill(0); uref = null; mapDist = 200; lastBody = ''; user.map = { yaw: 0, pitch: .16, zoom: 1 }; user.chase = { yaw: -.5, pitch: .1, zoom: 1 }; if (api.main === 'eye') api.main = 'chase'; shift = 0; }

  function orbitPts(s, o) {
    const out = [], e = o.e, n = 280, lim0 = B[s.body].soi;
    if (o.closed) { const b = o.a * Math.sqrt(1 - e * e); for (let i = 0; i <= n; i++) { const y = i <= n / 2 ? i / (n / 2) : (n - i) / (n / 2), g = (.04 * y + .96 * y * y * y) * Math.PI, A = i <= n / 2 ? o.E + g : o.E + TAU - g; out.push(mul(add(mul(o.P, o.a * (Math.cos(A) - e)), o.Q, b * Math.sin(A)), .001)); } }
    else { const p = o.a * (1 - e * e), rm = Math.min(lim0 * 1.02, 1e14), lm = Math.acos(clamp((p / rm - 1) / e, -1, 1)), a0 = o.nu; for (let i = 0; i <= n; i++) { const nu = a0 + (lm - a0) * i / n, r = p / (1 + e * Math.cos(nu)); if (!(r > 0) || r > rm * 1.1) continue; out.push(mul(add(mul(o.P, r * Math.cos(nu)), o.Q, r * Math.sin(nu)), .001)); } }
    return out;
  }
  function look(c, w) { c.position.set(0, 0, 0); c.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(V(w.right), V(w.up), V(w.back))); }
  function orbitCam(a, b, u, yaw, pitch) { const h = add(mul(a, Math.cos(yaw)), b, Math.sin(yaw)), back = add(mul(h, Math.cos(pitch)), u, Math.sin(pitch)), right = unit(cross(u, h)), up = cross(back, right); return { back, right, up }; }

  let pkV = 0, hotV = 0, exH = 0, exO = null; const vw0 = 0; // під час входу камера трохи забігає вперед, щоб було видно щит
  function chaseView(s, asp, dt) {
    const f = Sim.frame(s), d = s.nose, g = craft(s), alt = Math.max(0, len(s.r) - B[s.body].R);
    if (g.old) { if (g.old > g.h) shift -= g.old - g.h; g.old = 0; } const chu = s.chute && s.phase === 'fly', wantH = chu ? g.pay ? g.pay.top * 1.15 : 56 : g.h; if (!shift) { shift = g.h * .5; viewH = wantH; } const WK = s.bk && !s.bk.ex && !s.bk.join, WR = WK && s.bk.hit === 1 ? 13 : WK ? Math.max(1.2, s.bk.L[0].R || 2) * 2.1 : 0; const k = 1 - Math.exp(-dt * 2); shift = mix(shift, WK ? 0 : chu ? (g.pay ? g.pay.top * .45 : 23) : g.h * .5, k); viewH = mix(viewH, WK ? WR : wantH, k);
    const BC = heatOn && s.bk && s.bk.ex ? Blast.cam(s) : null; if (BC) { exH = exH ? mix(exH, BC.H, 1 - Math.exp(-dt * 2.6)) : Math.max(BC.H * .55, g.h); exO = exO ? add(exO, add(BC.off, exO, -1), 1 - Math.exp(-dt * 3)) : BC.off; viewH = exH; } else { exH = 0; exO = null; } const z = user.chase, EV = api.eva && api.gf && s.phase === 'landed' ? api.eva : null, D = EV ? (EV.kind === 'astro' ? 6.5 : 9) * z.zoom / Math.min(1, asp * 1.15) : Math.max(WK ? 7 : 12, viewH * 1.85 + (WK ? 2.5 : 6)) * z.zoom / Math.min(1, asp * 1.15), OPV = api.op && api.op.view && g.pay ? Math.max(13, g.pay.h * 3.4 + 7) * z.zoom / Math.min(1, asp * 1.15) : 0, tgt = EV ? evaPos(api.gf, EV, 1.1) : BC ? exO : mul(d, OPV ? g.pay.position.y + g.pay.h * .55 : shift), hq = hotV = mix(hotV, s.phase === 'fly' && dot(s.v, s.r) < 0 && !vw0 && (s.heat || 0) > 2.5e4 ? 1 : 0, 1 - Math.exp(-dt * .7)), pq = pkV = mix(pkV, api.peek > 0 ? 1 : 0, 1 - Math.exp(-dt * 1.6)), c = orbitCam(mul(s.n, -1), f.h, f.up, z.yaw + hq * .75 + pq * .35, z.pitch - pq * .62 - hq * (s.pay && s.pay.wings || s.wk === 'steel' || s.wk === 'tile' ? .55 : .1));
    if (s.dk || s.phase === 'docked') { const a = mul(d, -1), q = orbitCam(a, cross(f.up, a), f.up, z.yaw + .95, z.pitch + .22), D2 = (s.dk ? g.h * 2.4 + 14 : Math.max(34, g.h * 3.4)) * z.zoom; Object.assign(c, q, { off: add(mul(d, g.h * (s.dk ? .8 : 1)), q.back, D2) }); return Object.assign(c, { pos: add(mul(s.r, .001), c.off, .001) }); }
    let off = add(tgt, c.back, OPV || D); const low = dot(off, f.up) + alt; const TF = api.gf && s.body !== 'earth' && alt < 400 ? hgt(dot(off, api.gf.east), dot(off, api.gf.south)) - alt * 0 : 0, flo = (() => { let m = Math.max(EV ? .9 : 2.5, TF + (EV ? 1 : 2.2)); if (EV || !(api.gf && s.body !== 'earth' && alt < 400)) return m; const e = dot(off, api.gf.east), q = dot(off, api.gf.south), L = Math.hypot(e, q), h0 = Math.max(alt, 0) + 1; m = Math.max(m, TF + 2.2 + L * .06); for (const [i, j] of [[.12, 0], [-.12, 0], [0, .12], [0, -.12]]) m = Math.max(m, hgt(e + i * L, q + j * L) + 2.2); for (const k of [.3, .45, .6, .75, .88]) m = Math.max(m, h0 + (hgt(e * k, q * k) + 1.5 + L * k * .02 - h0) / k); return Math.min(m, D * .85); })(); if (low < flo) { off = add(off, f.up, flo - low); c.back = unit(add(off, tgt, -1)); c.right = unit(cross(f.up, c.back)); c.up = cross(c.back, c.right); }
    if (EV) { const F = api.gf, k = add(mul(c.back, -1), F.up, dot(c.back, F.up)), q = unit(k); api.fwd = [dot(q, F.east), dot(q, F.south)]; } return Object.assign(c, { off, pos: add(mul(s.r, .001), off, .001) });
  }
  // Очима людини на поверхні. api.eye: { u — точка в системі тіла, body }. Екран телефона займає близько 28° поля зору, тож розмір справжній
  let eyeG = null, heatOn = 0;
  function eyeView(s, asp) {
    const b = B[s.body], O = Sim.siteFrame(b, api.eye.u, s.t), g = craft(s), q0 = add(O.r, s.r, -1), hh = s.body !== 'earth' && api.gf ? hgt(dot(q0, api.gf.east), dot(q0, api.gf.south)) : 0, off = add(q0, O.up, hh + 3), c0 = mul(s.nose, g.h * .5), z = user.eye;
    let back = unit(add(off, c0, -1)), right = unit(cross(O.up, back)), up = cross(back, right); if (z.yaw || z.pitch) { back = Sim.rot(Sim.rot(back, O.up, z.yaw * z.zoom * .5), right, -z.pitch * z.zoom * .5); right = unit(cross(O.up, back)); up = cross(back, right); }
    return { back, right, up, off, pos: add(mul(s.r, .001), off, .001), fov: clamp((asp > 1 ? 19 : 28) * z.zoom, 1.2, 62), dist: len(off) };
  }
  function mapView(s, o, dt) {
    const b = B[s.body], RK = b.R / 1000, up = unit(s.r), rk = mul(s.r, .001), L = len(rk), alt = L - RK, k = s.body === 'sun' ? 1 : smooth(-.7 * RK, -.05 * RK, o.pe / 1000), ap = o.closed ? Math.min(o.ap, b.soi === Infinity ? 1e15 : b.soi) / 1000 : L * .9;
    let big = 3.1 * Math.max(RK + ap, L); if (target && B[target].p === s.body && B[target].a < 30 * o.a) big = Math.max(big, 2.7 * B[target].a / 1000); else if (target && s.body !== 'sun' && B[B[target].p] && B[target].p !== 'sun' && B[B[target].p].id === s.body) big = big;
    if (s.phase === 'landed' && s.body !== 'earth') big = 3.4 * RK;
    const want = Math.exp(mix(Math.log(clamp(3.4 * Math.max(ap, alt, RK * .005), RK * .016, RK * 1.4)), Math.log(big), s.phase === 'landed' ? 1 : k));
    if (lastBody !== s.body) { lastBody = s.body; uref = null; mapDist = want * 1.6; setLines(s); user.map.zoom = 1; }
    mapDist = Math.exp(mix(Math.log(mapDist), Math.log(want), 1 - Math.exp(-dt * 1.6))); uref = uref ? unit(add(mul(up, 1 - k), uref, k + .0001)) : up;
    const n = unit(add(s.n, uref, -dot(s.n, uref))), z = user.map, c = orbitCam(mul(n, s.body === 'sun' ? 1 : -1), mul(cross(n, uref), s.body === 'sun' ? -1 : 1), uref, z.yaw, clamp(z.pitch + .42 * k, -1.5, 1.5)), cen = mul(o.P, o.closed ? -o.a * o.e / 1000 : 0), foc = add(mul(rk, 1 - k), cen, k * smooth(.15 * RK, 1.4 * RK, ap) * (target && B[target].p === s.body ? .3 : 1));
    let pos = add(foc, c.back, mapDist * z.zoom); const rr = len(pos); if (rr < RK * 1.002) pos = mul(pos, RK * 1.002 / rr);
    return Object.assign(c, { pos });
  }
  function setLines(s) { const kids = B[s.body].kids; kidLines.forEach((l, i) => { l.on = kids[i]; if (!l.on) return; const P = B[l.on].period, p = []; for (let j = 0; j <= 128; j++) p.push(mul(Sim.rel(l.on, s.t + P * j / 128).r, .001)); l.set(p); }); }

  const spinQ = new THREE.Quaternion(), YQ = new THREE.Quaternion();
  // Розставляє планети й супутники навколо поточного центрального тіла
  function placeBodies(s, vw, h) {
    const b = B[s.body], ab = Sim.abs(s.body, s.t).r, list = [s.body, ...b.kids]; if (b.p) { list.push(b.p); B[b.p].kids.forEach(k => k !== s.body && list.push(k)); if (B[b.p].p) list.push(B[b.p].p); }
    Object.values(globes).forEach(g => g.visible = false); api.bodies = [];
    for (const id of list) {
      const a = id === s.body ? [0, 0, 0] : mul(add(Sim.abs(id, s.t).r, ab, -1), .001), p = add(a, vw.pos, -1), d = len(p), px = B[id].R / 1000 / d * h * 1.2; api.bodies.push({ id, r: a, px }); if (px < .5 && id !== s.body) continue;
      const g = globe(id); g.visible = true; g.position.set(...p); YQ.setFromAxisAngle(new THREE.Vector3(0, 1, 0), Sim.spinAngle(B[id], s.t)); spinQ.setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.atan2(B[id].pole[2], B[id].pole[1])); g.quaternion.copy(spinQ); g.ball.quaternion.copy(YQ); g.ball.renderOrder = -3 - d * 1e-10; if (g.ring) g.ring.renderOrder = g.ball.renderOrder + 1e-6; const rl = api.rel && api.rel.id === id && heights(id).a ? relief(id, g) : null; g.ball.visible = !rl; if (g.rel) g.rel.visible = !!rl; if (rl) { const w = rl.material.uniforms, F = api.rel.F, e = unit(Math.abs(F[1]) > .95 ? cross([1, 0, 0], F) : cross([0, 1, 0], F)), q = cross(F, e); rl.quaternion.copy(YQ); w.F.value.set(...F); w.E.value.set(...e); w.S.value.set(...q); w.hx.value = api.rel.hx; if (w.noCl) w.noCl.value = api.rel.place ? 1 : 0; if (id === 'venus') w.air.value = api.rel.place ? .15 : 1; }
      const su = id === 'sun' ? [1, 0, 0] : api.exOn && api.sunP && api.sunP[0] === id ? api.sunP[1] : unit(mul(add(ab, mul(a, 1000)), -1)); for (const u of rl ? [g.ball.material.uniforms, rl.material.uniforms] : [g.ball.material.uniforms]) if (id === 'earth') { u.sun.value.set(...su); u.cam.value.set(...mul(p, -1)); } else { u.sunB.value.set(...su); if (id !== 'sun' && !u.ok) { u.ok = 1; load('maps/' + id + '.webp', t => u.map.value = t); } if (id === 'sun' && !u.ok) { u.ok = 1; load('maps/sun.webp', t => u.map.value = t); } }
    }
    const sd = mul(add(ab, mul(vw.pos, 1000)), -1), sl = len(sd), su = unit(sd), rr = dot(vw.pos, vw.pos) - dot(vw.pos, su) ** 2; sunGlow.visible = !(dot(vw.pos, su) < 0 && rr < (b.R / 1000) ** 2 && s.body !== 'sun'); sunGlow.position.set(...su); const q = clamp(.9 * Math.sqrt(Sim.AU / sl), .08, 1.6); sunGlow.scale.setScalar(s.body === 'sun' && B.sun.R / sl * h > 6 ? B.sun.R / sl * 9 : q);
    const here = api.exOn && api.sunP ? api.sunP[1] : unit(mul(add(ab, s.r), -1)); U.sun.value.set(...(s.body === 'sun' ? su : here)); return here;
  }

  // Збій в одному ефекті (дим, вогонь, жар) не має гасити ні ракету, ні гру: ефект починає спочатку
  const fx = (M, f) => { try { f(); } catch (e) { M.drop(); if (M.err !== String(e)) console.error(M.err = String(e), e); } };
  function draw(vw, rect, H, s, isMap, ships) {
    const a = rect.w / rect.h, b = B[s.body], RK = b.R / 1000; gl.setViewport(rect.x, H - rect.y - rect.h, rect.w, rect.h); gl.setScissor(rect.x, H - rect.y - rect.h, rect.w, rect.h); gl.setScissorTest(true); gl.clear(true, true, true); U.res.value.set(rect.w, rect.h);
    const cr = len(vw.pos), hgt = Math.max(.003, cr - RK), here = placeBodies(s, vw, rect.h);
    cam.fov = s.sky ? 62 * s.sky : isMap ? 42 : vw.fov || 45; cam.aspect = a; cam.near = isMap ? Math.max(RK * 1e-5, hgt * .15) : Math.max(.01, hgt * .2); cam.far = 6e10; if (!isMap || api.exOn) { const lf = rect.h * (api.exOn ? .24 : api.eva ? .1 : (api.lift || 0) - (api.op && api.op.tk !== undefined ? .13 : 0)); cam.setViewOffset(rect.w, rect.h, 0, lf, rect.w, rect.h); camN.setViewOffset(rect.w, rect.h, 0, lf, rect.w, rect.h); } else { cam.clearViewOffset(); camN.clearViewOffset(); } cam.updateProjectionMatrix(); look(cam, vw); cam.updateMatrixWorld();
    const sr = cam.near * 3; sky.scale.setScalar(sr); stars.scale.setScalar(sr); U.pr.value = gl.getPixelRatio(); conL.scale.setScalar(sr); conS.scale.setScalar(sr); conL.visible = !!api.cons; conS.visible = !!api.conSel; if (api.conSel) { const q = conS.LI[api.conSel]; conS.geometry.setDrawRange(q[0], q[1] - q[0]); } sunGlow.position.multiplyScalar(sr);
    U.cam.value.set(...vw.pos); U.RE.value = RK; const am = b.atm; U.H.value = am ? (b.id === 'earth' ? 8.5 : am.H / 1000) : 0; if (am) { U.BETA.value.set(...b.air); U.tint.value.set(...b.sky); } sky.visible = !!am && !s.sky;
    const o = mul(vw.pos, -1);[path, trail, planR, satPts, ...kidLines].forEach(x => x.position.set(...o)); path.visible = trail.visible = satPts.visible = isMap; planR.visible = isMap && !!(api.plan && api.plan.length && api.planBody === s.body); kidLines.forEach(l => { l.visible = isMap && !!l.on; if (l.on) { l.material.uniforms.col.value.copy(rgb(l.on === target ? '#ff8a66' : '#8aa3ae')); l.material.uniforms.w.value = l.on === target ? 2.2 : 1.2; } });
    { const O = vw.fov ? unit(vw.pos) : null; stars.visible = !O || !am || b.id !== 'earth' || dot(O, here) < -.1; } gl.render(far, cam); stars.visible = true;
    if (!isMap) {
      camN.fov = vw.fov || 45; camN.aspect = a; camN.near = vw.fov ? clamp(len(vw.off) * .002, 1.5, 40) : Math.max(api.eva ? .15 : .3, len(vw.off) * .03); camN.far = 4e5; camN.updateProjectionMatrix(); camN.quaternion.copy(cam.quaternion); const c = mul(vw.off, -1);
      crafts.forEach(g => g.visible = false); ships.forEach(x => { if (x.body !== s.body) return; const g = craft(x), rel = x === s ? [0, 0, 0] : add(x.r, s.r, -1); if (len(rel) > 60e3) return; g.visible = !x.gone; pose(x, g); g.position.set(...add(add(rel, c), x.nose, g.lift || 0)); });
      if (api.op && api.op.g) { const o = api.op, F = api.gf; if (o.root === 'ground' && F) { if (o.g.parent !== near) near.add(o.g); o.g.position.set(...add(c, evaPos(F, { x: o.at[0], y: api.hgt(...o.at), z: o.at[1] }))); o.g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(V(F.east), V(F.up), V(F.south))); } else if (o.root === 'craft') { const g = crafts.get(o.s.uid); if (g && o.g.parent !== g) g.add(o.g); } }
      debris.forEach(d => d.o.position.set(...add(c, d.p))); if (api.boomP) boom.position.set(...add(add(c, api.boomP), s.nose, 12)); grd(s, c, here); { const g = s.fake ? { h: s.fh } : craft(s), R = Math.max(9, g.h * .62), m = add(c, s.nose, g.h * .5), S = sunL.shadow.camera; sunL.target.position.set(...m); sunL.position.set(...add(m, here, 400)); S.left = S.bottom = -R; S.right = S.top = R; S.near = 1; S.far = 900; S.updateProjectionMatrix(); } Model.space(b.atm && len(s.r) - b.R < b.atm.top ? 1 : .42); stations(s, c); evaPose(s, c); amb.intensity = .55 * b.atm && len(s.r) - b.R < b.atm.top ? 1 : .45;
      if (!eyeG) { eyeG = new THREE.Sprite(new THREE.SpriteMaterial({ map: sunGlow.material.map, color: 0xffd9a0, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })); near.add(eyeG); }
      eyeG.visible = !!vw.fov && s.phase === 'fly' && (Sim.burning(s) || s.heat > 3e4); if (eyeG.visible) { const D = len(vw.off), px = 2 * D * Math.tan(vw.fov * Math.PI / 360) / rect.h, g = craft(s); eyeG.position.set(...add(c, s.nose, -g.h * .12)); eyeG.scale.setScalar(Math.max(g.h * .5, px * 11)); }
      { if (!heatOn) { heatOn = 1; Heat.init(near); Blast.init(near); Jet.init(near); } const g = craft(s), cr0 = Sim.cur(s), dia = Math.max(1, cr0 && !cr0.pay ? cr0.dia : 0, s.pay && s.pay.id ? s.pay.dia || 0 : 0); if (s.bk && !s.bk.join && s.phase === 'fly') g.visible = false; if (s.phase === 'end' && s.bk) g.visible = false;  fx(Heat, () => Heat.frame(s, g, c, { sl: s.si === 0 && s.stages && s.stages[0] ? s.stages[0].len : 0, sun: here, dt: api.dt || .016, run: api.run, eye: !!vw.fov, pxAt: 2 * Math.tan(camN.fov * Math.PI / 360) / rect.h, H: rect.h, dia })); const sv = V(here).transformDirection(camN.matrixWorldInverse); const day = clamp(dot(here, unit(s.r)) * 4 + .6, .04, 1), GF = api.gf && Sim.siteFrame(b, Sim.spaceToFixed(b, unit(s.r), s.t), s.t), jd = api.run ? api.sd : 0; camN.updateMatrixWorld(); fx(Jet, () => Jet.frame(s, c, { dt: jd, rdt: api.dt || .016, F: GF, day, q: Blast.q, gh: craft(s).h, sunV0: here, src: (() => { const L = [], w = new THREE.Vector3(), x = cr0, fu = y => !y ? 'hy' : y.solid || (y.vis || []).some(v => v.k === 'solid') ? 'sol' : ((y.vis || []).find(v => v.k === 'tank') || { f: 'hy' }).f, put = (m, y) => { const f = m && m.flame; if (!f || !f.visible) return; f.getWorldPosition(w); L.push({ o: [w.x - g.position.x, w.y - g.position.y, w.z - g.position.z], L: f.material.uniforms.L.value, R: Math.max(.35, (y && y.dia || 3) * .5), f: fu(y) }); }; if (s.phase !== 'fly' || !g.visible) return L; g.updateWorldMatrix(true, true); if (x && !x.pay) { put(g.stages[0], x); (g.side || []).forEach(m => put(m, x.b)); } return L; })(), fl: (() => { const f = g.stages && g.stages[0] && g.stages[0].flame; return f ? f.material.uniforms.L.value : 20; })(), home: s.kind === 'ship' && pad.visible && s.met < 60, sea: ship.visible || !!(api.G && api.G.sea) })); fx(Blast, () => Blast.frame(s, c, { h: g.h, dia, rdt: api.dt, gu: GF && len(s.r) - B[s.body].R < 4e4 ? [...GF.up, dot(GF.up, add(c, add(GF.r, s.r, -1)))] : [0, 1, 0, -1e9], dt: api.run ? api.sd : s.phase === 'end' ? api.dt : 0, view: mul(unit(vw.off), 1), sunV: [sv.x, sv.y, sv.z], day: clamp(dot(here, unit(s.r)) * 4 + (len(s.r) - B[s.body].R > 5e4 ? 1 : .6), .04, 1) })); }
      gl.clearDepth(); gl.render(near, camN);
    }
  }
  // Станції та інші цілі поруч
  function tailM() { const G = new THREE.Group(); [[70, 9, [.45, .7, 1]], [48, 17, [1, .86, .62]]].forEach(([L, w, c]) => { const g = new THREE.CylinderGeometry(w, 2.6, L, 48, 40, true); g.translate(0, L / 2, 0); G.add(new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { T: { value: 0 }, k: { value: 1 }, L: { value: L }, C: { value: new THREE.Vector3(...c) } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, vertexShader: 'varying float h;varying vec3 n,w;varying vec2 q;uniform float L;void main(){h=position.y/L;q=uv;n=normalize(normalMatrix*vec3(position.x,0.,position.z));vec4 v=modelViewMatrix*vec4(position,1.);w=normalize(-v.xyz);gl_Position=projectionMatrix*v;}', fragmentShader: 'varying float h;varying vec3 n,w;varying vec2 q;uniform float T,k;uniform vec3 C;void main(){float e=pow(abs(dot(n,w)),1.8),s=.75+.25*sin(q.x*75.4+sin(h*9.-T*2.)*1.5)*sin(q.x*188.+h*5.);gl_FragColor=vec4(C*e*s*k*pow(1.-h,1.6)*smoothstep(0.,.05,h),1.);}' }))); }); const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: sunGlow.material.map, color: 0x9fd0e8, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, depthTest: false })); sp.scale.setScalar(26); G.add(sp); return G; }
  const stnM = {}; function stations(s, c) { for (const k in stnM) stnM[k].visible = false; for (const q of api.stn || []) { const rel = add(q.r, s.r, -1); if (q.body !== s.body || len(rel) > 9e4) continue; if (api.op && len(rel) < 400 && String(q.id).startsWith('sat:')) continue; let g = stnM[q.id]; if (!g) { if (q.sb) { g = stnM[q.id] = new THREE.Group(); g.add(g.k = Small.mesh(q.sb)); if (Small.BY[q.sb].q < 5.5 && /comet|inter/.test(Small.BY[q.sb].kind) && q.sb !== 'oumua') g.add(g.tail = tailM()); } else if (q.mu) { g = stnM[q.id] = new THREE.Group(); const o = q.mu.startsWith('rk:') ? Draw.whole(Parts.READY.find(r => r.name === q.mu.slice(3))) : Model.craft({ id: q.mu, look: q.look, dia: Parts.CAT[q.mu].dia, len: Parts.CAT[q.mu].len, kind: 'pay' }, { land: /^(percy|curio|dragonfly|franklin|luno)$/.test(q.mu) ? 1 : 0 }), bx = new THREE.Box3().setFromObject(o), c0 = bx.getCenter(new THREE.Vector3()); o.position.sub(c0); g.add(o); } else g = stnM[q.id] = Model.station(q.look); near.add(g); } g.visible = true; const a = q.ax || unit(q.v), n = q.ax ? unit(cross([0, 1, 0], a)) : unit(cross(q.r, q.v)); g.position.set(...add(rel, c)); if (q.mu) { const a = unit(q.r), n = unit(cross(q.r, q.v)); g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(V(n), V(a), V(cross(n, a)))); continue; } if (q.sb) { const u = Small.BY[q.sb]; g.quaternion.identity(); g.k.rotation.y = (s.t / (u.rot * 3600) + (performance.now() / 6e4)) % 1 * TAU; if (g.tail) { const r = len(q.r) / Sim.AU, k = smooth(4.5, .9, r); g.tail.visible = k > .02; const w = unit(q.r), dl = unit(add(w, unit(q.v), -.45)); g.tail.children.forEach((o, i) => { if (i < 2) { o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), V(i ? dl : w)); o.scale.set(1, .4 + k, 1); o.material.uniforms.k.value = k * (i ? .5 : .6); o.material.uniforms.T.value = U.time.value; } else { o.material.opacity = k * .3; } }); } continue; } g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(V(n), V(a), V(cross(n, a)))); } }
  // Астронавт або ровер на поверхні; координати відносно апарата: x — схід, z — південь
  let evaM = {}, flagO = null; const evaPos = (F, e, dy = 0) => add(add(mul(F.east, e.x), F.south, e.z), F.up, e.y + dy);
  function evaPose(s, c) {
    for (const k in evaM) evaM[k].visible = false; if (flagO) flagO.visible = false; const F = api.gf, f = s.flag; if (!F) return; const put = (o, x, y, z, h) => { o.visible = true; o.position.set(...add(c, evaPos(F, { x, y, z }))); const q = [Math.sin(h), Math.cos(h)], d = add(mul(F.east, q[0]), F.south, q[1]); o.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(V(cross(F.up, d)), V(F.up), V(d))); };
    if (f && s.phase === 'landed') { flagO = flagO || Model.flagM(); if (!flagO.parent) near.add(flagO); put(flagO, f.x, api.hgt(f.x, f.z), f.z, .4); } const e = api.eva; if (!e) return; const o = evaM[e.kind] = evaM[e.kind] || (e.kind === 'astro' ? Model.astro() : e.kind === 'luno' ? Model.luna() : Model.rover()); if (!o.parent) near.add(o); put(o, e.x, e.y, e.z, e.h - (e.kind === 'astro' ? 0 : Math.PI / 2)); if (o.legs) o.legs.forEach((l, i) => { l.rotation.x = (e.air ? .5 : Math.sin(e.st * 6 + i * Math.PI) * .55 * Math.min(1, e.sp)); });
  }
  function pose(s, g) {
    if (g.crate) g.crate.visible = !s.sci && s.crate !== 0;
    if (g.pay && g.pay.bay) g.pay.bay.door.position.y = Math.min(1, s.pay && s.pay.door || 0) * Model.BAY.h;
    const d = s.nose; let x = cross(d, s.n); x = len(x) < 1e-3 ? unit(cross(d, [0, 1, 0])) : unit(x); g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(V(x), V(d), V(cross(x, d))));
    const b = B[s.body], alt = len(s.r) - b.R, on = Sim.burning(s), pr = Sim.press(b, alt), ex = 1 - Math.min(1, pr), c = Sim.cur(s);
    const f = (fl, on, th) => { fl.visible = on; const u = fl.material.uniforms; u.ex.value = fl.vac ? 1 : ex * ex; u.th.value = Math.min(1, .25 + th * .75); { const pq = Math.max(pr, 1e-7), wd = fl.vac ? 1 + 9 * ex * ex : Math.min(20, Math.max(1, Math.pow(.7 / pq, .33))); u.ew.value = wd - 1; u.ab.value = fl.vac ? 0 : Math.min(1, Math.max(0, (Math.log10(pq) + 3.1) / 1.6)); u.L.value = fl.base * (fl.vac ? .55 : 1.2 * (1 + .5 * (wd - 1))); } u.cut.value = alt < 900 && s.phase === 'fly' && dot(d, unit(s.r)) > .3 ? Math.max(.25, alt / dot(d, unit(s.r)) + .15) : 1e6; };
    g.stages.forEach((m, i) => f(m.flame, on && i === 0 && c && c.prop > 0, s.throttle)); if (g.side) g.side.forEach(m => f(m.flame, on && c.b && c.b.prop > 0, 1));
    if (g.pay) g.pay.chute.visible = !!s.chute && s.phase === 'fly'; const leg = s.phase === 'landed' || (s.phase === 'fly' && c && c.land && alt < 350 && dot(s.v, s.r) < 0 && s.met > 30) ? 1 : 0; g.k = mix(g.k || 0, leg, s.phase === 'landed' ? 1 : .06); g.lift = 0; if (g.stages[0] && g.stages[0].children && c && c.land) { const L = g.stages[0].legL || Math.min(9, c.len * .4); g.stages[0].children.forEach(o => { if (o.leg) o.rotation.z = -1.95 * g.k; }); g.lift = Math.max(0, L * .37 - .6) * g.k; }
  }
  // Поверхня під апаратом
  function grd(s, c, here) {
    const b = B[s.body], alt = Math.max(0, len(s.r) - b.R), E = s.body === 'earth'; Object.values(grounds).forEach(g => g.mesh.visible = false); pad.visible = ship.visible = blob.visible = lz.visible = arms.visible = sea.visible = false; api.gf = null; smoke.o.visible = false; if (b.gas || b.id === 'sun') return;
    const max = Math.min(120000, E ? 120000 : b.R * .3); if (alt > max * 1.6) return; const G = grounds[b.id] = grounds[b.id] || (E ? earthGround() : rockGround(b)); if (!G.mesh.parent) { G.mesh.frustumCulled = false; G.mesh.renderOrder = -2; near.add(G.mesh); }
    const sub = Sim.spaceToFixed(b, unit(s.r), s.t), site = s.padSite, ang = (p, q) => Math.acos(clamp(dot(p, q), -1, 1)) * b.R; let home = false;
    if (E) { let a = G.a; home = !!site && ang(sub, site) < 90e3; if (home) a = site; else if (s.tgt && ang(sub, s.tgt) < 60e3) a = s.tgt; else if (!a || ang(sub, a) > (alt < 100e3 ? 24e3 : 90e3)) a = sub; if (a !== G.a || G.ok !== Earth.ok) { G.a = a; G.ok = Earth.ok; G.set(a); } }
    else if (!G.a || ang(sub, G.a) > max * .2) { if (G.a && G.u.off) { const F = Sim.siteFrame(b, G.a, 0), q = mul(add(Sim.fixedToSpace(b, sub, 0), F.up, -1), b.R); G.u.off.value.x = (G.u.off.value.x + dot(q, F.east) + 6e4) % 6e4; G.u.off.value.y = (G.u.off.value.y + dot(q, F.south) + 6e4) % 6e4; } G.a = sub; }
    const F = Sim.siteFrame(b, G.a, s.t), rel = add(F.r, s.r, -1), u = G.u, Q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(V(F.east), V(F.up), V(F.south)));
    G.mesh.visible = true; G.mesh.position.set(...add(rel, c)); G.mesh.quaternion.copy(Q); u.sunL.value.set(dot(F.east, here), dot(F.up, here), dot(F.south, here)); u.alt.value = api.main === 'eye' ? Math.min(alt, 300) : alt; u.lat.value = Math.asin(clamp(G.a[1], -1, 1)); u.lon.value = Math.atan2(-G.a[2], G.a[0]); if (u.base) u.base.value = home && !G.sea ? 1 : 0; if (u.cc) { const lx = -dot(rel, F.east), lz0 = -dot(rel, F.south), ev = api.eva || { x: 0, z: 0 }; u.cc.value.set(lx, lz0); u.c0.value.set(lx + ev.x, lz0 + ev.z); u.zc.value = htj(u, lx + u.off.value.x, lz0 + u.off.value.y, alt); G.rocks.forEach(r => r.visible = alt < 260); G.mesh.renderOrder = alt < 260 ? 0 : -2; } api.G = G; api.Ga = alt; lz.visible = arms.visible = sea.visible = false;
    if (E && home) { pad.visible = len(rel) < 14000 || api.main === 'eye'; pad.position.copy(G.mesh.position); pad.quaternion.copy(Q); if (G.sea) { sea.visible = pad.visible; sea.position.copy(pad.position); sea.quaternion.copy(Q); } }
    const S2 = Sim.siteFrame(b, sub, s.t), r2 = add(mul(S2.up, b.R), s.r, -1), Q2 = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(V(S2.east), V(S2.up), V(S2.south))); let deck = false;
    const put = (o, tg) => { const T = Sim.siteFrame(b, tg, s.t), p = add(T.r, s.r, -1); if (len(p) > 60e3) return; o.visible = true; o.position.set(...add(add(p, c), T.up, .02)); o.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(V(T.east), V(T.up), V(T.south))); };
    if (E) { const bo = api.ships.find(x => x.kind === 'booster' && x.how); if (bo && bo.tgt && bo.phase !== 'end' || bo && bo.gone && bo.tgt) { if (bo.how === 'sea') { put(ship, bo.tgt); deck = true; } else if (bo.how === 'pad') put(lz, bo.tgt); }
      if (home && s.ret === 'pad') put(lz, Sim.siteOff(site, -900, 260)); if (home && pad.visible && (s.ret === 'tower' || bo && bo.how === 'tower')) { arms.visible = true; arms.position.copy(pad.position); arms.quaternion.copy(Q); const x = bo && bo.how === 'tower' ? bo : null, top = x ? craft(x).h : 60, hb = x ? len(x.r) - b.R : 1e5; arms.children.forEach((m, i) => { m.position.y = 34 + top * .9; m.rotation.y = (i ? 1 : -1) * (x && hb < 34 + top * .35 + 6 ? (x.stages[0].dia > 6 ? .3 : .13) : .75); }); }
      if (s.kind === 'ship' && !s.bk && !home && alt < 60e3 && s.met > 900 && Earth.water(...ll(sub)) > .5) { ship.visible = true; ship.position.set(...add(add(r2, c), S2.up, .02)); ship.quaternion.copy(Q2); deck = true; } }
    const sy = dot(here, S2.up); if (sy > .05 && alt < 900 && !s.bk) { blob.visible = true; const g = craft(s), sh = add(mul(here, -1), S2.up, sy), sl = len(sh), wd = Math.max(1.3, (Sim.cur(s) ? Sim.cur(s).dia : 3) * .55), L = Math.min(260, g.h * sl / sy) * .5 + wd, dx = unit(sl > .01 ? sh : S2.east); const m = new THREE.Matrix4().makeBasis(V(dx), V(cross(S2.up, dx)), V(S2.up)); blob.quaternion.setFromRotationMatrix(m); blob.scale.set(L, wd, 1); blob.position.set(...add(add(add(r2, c), S2.up, deck ? .35 : .25), sh, (alt + g.h * .5) / sy)); blob.material.opacity = .45 * clamp(1 - alt / 900, 0, 1); }
    api.gf = F; smoke.o.visible = true; smoke.o.position.copy(G.mesh.position); smoke.o.quaternion.copy(Q); if (smoke.a0 !== G.a) { smoke.a0 = G.a; smoke.a.fill(0); }
  }

  function toScreen(p, vw, rect, R0) {
    const q = V(add(p, vw.pos, -1)), v = q.clone().applyMatrix4(cam.matrixWorldInverse); if (v.z > 0) return null; const d = [q.x, q.y, q.z], L = len(d), u = mul(d, 1 / L), b = -dot(vw.pos, u), rr = dot(vw.pos, vw.pos) - b * b, hid = b > 0 && rr < (R0 * .9994) ** 2 && b - Math.sqrt(R0 * R0 - rr) < L - R0 * .001;
    v.applyMatrix4(cam.projectionMatrix); if (Math.abs(v.x) > 1 || Math.abs(v.y) > 1) return null; return [rect.x + (v.x + 1) / 2 * rect.w, rect.y + (1 - v.y) / 2 * rect.h, hid];
  }
  function event(e, s) {
    if (e.blast) { if (heatOn) Blast.start(s, e); return; } if (e.tile) { if (s.Tw > 700) api.peek = 6; const va = Sim.airspeed(s), F = len(va) > 1 ? mul(unit(va), -1) : mul(s.nose, -1), g0 = crafts.get(s.uid); for (let i = 0; i < e.tile * 2 && g0; i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(.42, .1, .42), new THREE.MeshStandardMaterial({ color: i % 2 ? 0xe9e7df : 0x17191b, roughness: .8, emissive: 0xff5a1c, emissiveIntensity: s.Tw > 800 ? .8 : 0 })), h = new THREE.Group(); h.add(m); near.add(h); debris.push({ o: h, p: add(mul(s.nose, g0.h * (.3 + .4 * Math.random())), F, -2), v: add(mul(F, 26 + Math.random() * 30), s.n, Math.random() * 14 - 7), spin: 6, age: 30, uid: s.uid }); } } if (e.shatter === 2 && heatOn) Blast.start(s, { P: 40, f: 'hy', small: 1 }); const g = crafts.get(s.uid), d = s.nose; if (!g) return; const put = (o, p, v, spin) => { const h = new THREE.Group(); h.add(o); h.quaternion.copy(g.quaternion); near.add(h); debris.push({ o: h, p, v, spin, age: 0, uid: s.uid }); };
    if (e.kind === 'sep' && e.st && !e.back) { const m = stageMesh(e.st); m.flame.visible = false; m.position.y = -e.st.len / 2; put(m, mul(d, e.up ? e.st.len / 2 - e.up : -e.st.len / 2 - 1), mul(d, -7), .07); }
    if (e.kind === 'bsep' && e.st) for (let i = e.back ? 1 : 0; i < e.n; i++) { const m = stageMesh(e.st), y = Sim.sideAt(s, e.st, e.cd, i, e.n); m.flame.visible = false; m.position.y = -e.st.len / 2; put(m, add(y.o, d, e.st.len / 2 + e.st.y), add(mul(d, -7), y.u, 6), .07); }
    if (e.kind === 'fair' && s.fair) [0, 1].forEach(i => { const f = fairMesh(Object.assign({}, s.fair, { len: g.fl || s.fair.len }), i), x = cross(d, s.n); f.position.y = -(g.fl || s.fair.len) / 2; put(f, mul(d, g.h - (g.fl || s.fair.len) / 2), add(mul(x, i ? 9 : -9), d, -1), i ? .5 : -.5); });
  }

  // Вільний огляд: камера без корабля біля будь-якого тіла або апарата
  const exU = { sky: { yaw: 0, pitch: 0, zoom: 1 }, place: { yaw: .3, pitch: .6, zoom: 1 }, body: { yaw: .4, pitch: .3, zoom: 1 }, sat: { yaw: .6, pitch: .25, zoom: 1 } };
  function explore(a) {
    const { ex, t } = a, w = host.clientWidth, h = host.clientHeight, full = { x: 0, y: 0, w, h }, S = ex.sat, b = B[S ? S.body : ex.body], RK = b.R / 1000, up0 = [0, 1, 0]; target = null; api.exU = S ? exU.sat : ex.sky ? exU.sky : ex.place ? exU.place : exU.body; api.exT = t; api.exC = null;
    const f = { fake: 1, uid: 'ex', body: b.id, t, met: 0, phase: 'x', stages: [], si: 0, throttle: 0, events: [], seen: {}, pay: null, nose: up0, n: up0, fh: ex.size || 4, r: S ? S.r : mul([1, 0, 0], b.R * 1.4), v: S ? S.v : [0, 0, -1] }, z = api.exU, out = { bodies: [] }; api.ships = []; api.eva = null; api.plan = null; api.stn = S ? [S] : []; boom.visible = false; debris.forEach(d => d.o.visible = false); trail.set([]); satPts.geometry.setDrawRange(0, 0);
    if (lastBody !== 'x' + b.id) { lastBody = 'x' + b.id; setLines(f); } if (host.clientWidth && gl.domElement.width !== Math.floor(w * Math.min(devicePixelRatio || 1, api.pr || 2))) { gl.setPixelRatio(Math.min(devicePixelRatio || 1, api.pr || 2)); gl.setSize(w, h, false); }
    api.rel = null; api.sunP = null; api.exK = 1; api.exZ = S ? [.2, 40] : null; api.exU.lo = 0; api.cons = !!ex.cons; api.conSel = ex.con || null;
    const scr = c => { for (const q of api.bodies) { if (S && q.id === b.id && q.px > h) continue; const p = toScreen(q.r, c, full, q.id === b.id ? 0 : RK); if (p) out.bodies.push([q.id, p, q.px]); } for (const q of a.extra || []) { const p = toScreen(q.r, c, full, RK); if (p && !p[2]) out.bodies.push([q.id, p, 4]); } if (ex.cons) { out.cons = []; for (const k in Sky.con) { const p = toScreen(add(c.pos, Sky.con[k].c, 1e11), c, full, RK); if (p && !p[2]) out.cons.push([k, p]); } if (ex.con) { out.stars = []; for (const i of Sky.con[ex.con].stars.slice(0, 7)) { const p = toScreen(add(c.pos, Sky.dir(i), 1e11), c, full, RK); if (p && !p[2]) out.stars.push([i, p]); } } } return out; };
    if (ex.sky) { const e = Sim.abs('earth', t).r, c = orbitCam([1, 0, 0], [0, 0, -1], up0, z.yaw, z.pitch); api.exZ = [.18, 1.9]; api.exK = z.zoom * .8; c.pos = add([0, 0, 0], unit(e), 6e9); path.set([]); f.sky = z.zoom; draw(c, full, h, f, true, []); path.visible = false; out.bodies = []; return scr(c); }
    if (S) { const sn = S.body === 'sun', u = sn ? up0 : unit(S.r), e = sn ? [1, 0, 0] : unit(cross(up0, u)), c = orbitCam(e, cross(u, e), u, z.yaw, z.pitch), D = f.fh * 2.1 * z.zoom / Math.min(1, w / h * 1.15); c.off = mul(c.back, D); c.pos = add(mul(S.r, .001), c.off, .001); api.exC = { c, RK, id: b.id, h, w }; path.set([]); draw(c, full, h, f, false, []); return scr(c); }
    const hx = ex.hx || 3, R3 = REL.includes(b.id);
    if (ex.place) { const P = ex.place, d0 = Sim.latlon(P.la * DEG, P.lo * DEG), up = unit(Sim.fixedToSpace(b, d0, t)), hh = R3 ? elev(b.id, d0) : 0, C = mul(up, RK + hh * hx / 1000), e = unit(cross(up0, up)), nn = cross(up, e); z.lo = .05; if (z.pitch < .05) z.pitch = .05; const D0 = P.km * 2.2 / Math.min(1, w / h * 1.15), c = orbitCam(mul(nn, -1), e, up, z.yaw, z.pitch); api.exZ = [Math.min(.4, 60 / D0), RK * 3 / D0]; let pos = add(C, c.back, D0 * z.zoom); const pf = unit(Sim.spaceToFixed ? Sim.spaceToFixed(b, unit(pos), t) : unit(pos)), mn = RK + (R3 ? elev(b.id, pf) * hx / 1000 : 0) + Math.max(3, D0 * z.zoom * .02); if (len(pos) < mn) pos = mul(pos, mn / len(pos)); c.pos = pos; if (R3) api.rel = { id: b.id, F: d0, hx, place: 1 }; api.sunP = [b.id, unit(add(add(mul(e, .8), up, .62), nn, .25))]; path.set([]); draw(c, full, h, f, true, []); path.visible = false; const o = scr(c); o.bodies = o.bodies.filter(q => q[0] !== b.id); return o; }
    const c = orbitCam([1, 0, 0], [0, 0, -1], up0, z.yaw, z.pitch), D = Math.max(RK * 1.015, RK * (ex.k || 3.6) * z.zoom / Math.min(1, w / h * 1.1)); c.pos = mul(c.back, D); api.exK = clamp((D / RK - 1) * .55, .015, 1); if (b.id !== 'sun') api.exZ = [1.015 / (ex.k || 3.6) * Math.min(1, w / h * 1.1), 6e4]; if (R3) api.rel = { id: b.id, F: unit(Sim.spaceToFixed(b, c.back, t)), hx }; api.exC = { c, RK, id: b.id, h, w }; path.set(ex.path || []); draw(c, full, h, f, true, []); path.visible = false; return scr(c);
  }
  // Точка поверхні під пальцем
  function pick(x, y) { const E = api.exC; if (!E) return null; const v = new THREE.Vector3(x / E.w * 2 - 1, 1 - y / E.h * 2, .5).unproject(cam), d = unit([v.x, v.y, v.z]), p = E.c.pos, k = -dot(p, d), q = dot(p, p) - k * k; if (k < 0 || q > E.RK ** 2) return null; const u = unit(add(p, d, k - Math.sqrt(E.RK ** 2 - q))), g = unit(Sim.spaceToFixed(B[E.id], u, api.exT)); return { la: Math.asin(g[1]) / DEG, lo: Math.atan2(-g[2], g[0]) / DEG }; }
  function frame(a) {
    const { s, o, trailPts, ships, sats, dt, simDt } = a, w = host.clientWidth, h = host.clientHeight; if (!w || !h) return {}; target = a.target && a.target !== 'stars' ? a.target : null;
    const pr = Math.min(devicePixelRatio || 1, api.pr || 2); if (gl.domElement.width !== Math.floor(w * pr) || gl.domElement.height !== Math.floor(h * pr)) { gl.setPixelRatio(pr); gl.setSize(w, h, false); }
    if (api.peek > 0) api.peek -= dt; api.ships = ships; api.dt = dt; api.run = simDt > 0; api.sd = simDt; api.stn = a.stn || []; U.time.value = (U.time.value + dt) % 1000; boom.material.uniforms.T.value += dt; boom.visible = boom.material.uniforms.T.value < 3.2 && !!api.boomS; if (api.boomS) { const p = api.boomS.uid === s.uid ? [0, 0, 0] : add(api.boomS.r, s.r, -1); api.boomP = p; } const alt = len(s.r) - B[s.body].R, sd = Math.min(simDt, 5);
    const T = Sim.power(s, 0).T / Math.max(1, Sim.mass(s)); debris = debris.filter(q => { q.age += sd; if (q.uid === s.uid) q.v = add(q.v, s.nose, -T * sd); q.p = add(q.p, q.v, sd); q.o.rotateX(q.spin * sd); if (q.age > 60 || len(q.p) > 6000 || simDt > 5) { near.remove(q.o); return false; } return true; });
    const F = api.gf; if (F) { // дим і пил біля поверхні
      const rel = add(s.r, F.r, -1), loc = [dot(rel, F.east), dot(rel, F.up), dot(rel, F.south)], dl = [dot(s.nose, F.east), dot(s.nose, F.up), dot(s.nose, F.south)], c = Sim.cur(s), air = B[s.body].atm, big = c ? Math.sqrt(c.vac * (c.b ? 1 + c.b.n : 1) / 8e6) : 1, kk = clamp(big, .25, 3);
      for (let i = 0; i < smoke.N; i++) if (smoke.a[i * 2] > 0) { smoke.a[i * 2] -= sd / (api.main === 'eye' ? 40 : 14); smoke.a[i * 2 + 1] += sd * 5; const k = Math.exp(-sd * .7); for (let x = 0; x < 3; x++) { smoke.p[i * 3 + x] += smoke.v[i * 3 + x] * sd; smoke.v[i * 3 + x] *= k; } }
      smoke.o.geometry.attributes.position.needsUpdate = smoke.o.geometry.attributes.a.needsUpdate = true; }
    path.set(s.phase === 'pad' || s.phase === 'end' || s.phase === 'landed' ? [] : orbitPts(s, o)); if (api.plan !== api.plan0) { api.plan0 = api.plan; planR.set(api.plan || []); } trail.set(trailPts.concat([mul(s.r, .001)]));
    let sn = 0; const sa = satPts.geometry.attributes.position; for (const q of sats) { if (q.body !== s.body || sn >= 480) continue; const k = Sim.kepler(q.r, q.v, s.t - q.t, B[q.body].mu), n = unit(cross(k.r, k.v)); for (let i = 0; i < Math.max(1, q.count) && sn < 500; i++) { const p = i ? Sim.rot(k.r, n, -i * .05) : k.r; sa.setXYZ(sn++, p[0] / 1000, p[1] / 1000, p[2] / 1000); } } sa.needsUpdate = true; satPts.geometry.setDrawRange(0, sn);
    const full = { x: 0, y: 0, w, h }, big = api.main === 'map', mv = mapView(s, o, dt), cv = api.main === 'eye' && api.eye ? eyeView(s, w / h) : chaseView(s, w / h, dt), out = { bodies: [] }, R0 = B[s.body].R / 1000;
    const mk = r => { const k = q => mul(q, .001); out.rk = toScreen(k(s.r), mv, r, R0); if (s.phase === 'fly') { if (o.closed && o.ap > 0) out.ap = toScreen(k(mul(o.P, -o.ra)), mv, r, R0); if (o.pe > 0 && (o.closed || o.toPe > 0)) out.pe = toScreen(k(mul(o.P, o.rp)), mv, r, R0); } if (big) for (const q of api.bodies) { const p = toScreen(q.r, mv, r, q.id === s.body ? 0 : R0); if (p) out.bodies.push([q.id, p, q.px]); } if (big) for (const q of a.extra || []) { const p = toScreen(q.r, mv, r, R0); if (p) out.bodies.push([q.id, p, 4]); } };
    if (big) { draw(mv, full, h, s, true, ships); mk(full); } else { draw(cv, full, h, s, false, ships); if (s.tgt && s.phase === 'fly') { const T = Sim.siteFrame(B.earth, s.tgt, s.t); out.tg = toScreen(mul(add(T.r, T.up, s.hold || 0), .001), cv, full, 0); } for (const q of a.extra || []) if (q.near) { const p = toScreen(add(q.r, [0, 0, 0]), cv, full, 0); if (p) out.bodies.push([q.id, p, 0]); } }
    return out;
  }
  const height = x => craft(x).h;
  api = { get cam() { return user.chase; }, op: null, craftOf: s => crafts.get(s.uid), ships: [], height, main: 'chase', eye: null, eva: null, explore, pick, elev, heights, REL, exU: exU.body, exs: exU, hgt, init, frame, event, reset, clearDebris, user, bodies: [] };
  return api;
})();
