// Зв'язок гравців: зашифровані повідомлення через безплатні публічні вузли MQTT. Ключ народжується з коду кімнати, код у мережу не йде.
window.Relay = (() => {
  if (!window.nacl) return null; const N = window.nacl, TE = new TextEncoder(), TD = new TextDecoder(), hex = a => [...a].map(x => x.toString(16).padStart(2, '0')).join('');
  const URLS = window.__relays || ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt', 'wss://test.mosquitto.org:8081/mqtt'], AB = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const newCode = () => [...N.randomBytes(12)].map(i => AB[i & 31]).join(''), rid = n => hex(N.randomBytes(n || 6)), norm = s => { const m = String(s || '').toUpperCase().match(/(?:^|[^A-Z0-9])([A-Z2-9]{4})[\s\-‐-―]*([A-Z2-9]{4})[\s\-‐-―]*([A-Z2-9]{4})(?![A-Z0-9])/); return m ? m[1] + m[2] + m[3] : ''; };
  class Link { // один вузол: MQTT 3.1.1, якість 0
    constructor(url, topic, msg, up) { Object.assign(this, { url, topic, msg, onUp: up, wait: 1000, up: false }); this.open(); }
    open() {
      if (this.dead) return; clearTimeout(this.tm); let w; try { w = this.ws = new WebSocket(this.url, 'mqtt'); } catch (_) { return this.retry(); } w.binaryType = 'arraybuffer'; let buf = new Uint8Array(0); const to = setTimeout(() => w.readyState !== 1 && w.close(), 9000); this.heard = Date.now();
      w.onopen = () => this.pkt(16, [0, 4, 77, 81, 84, 84, 4, 2, 0, 40, ...this.str('ko' + rid(8))]);
      w.onmessage = e => { const a = new Uint8Array(e.data), b = new Uint8Array(buf.length + a.length); b.set(buf); b.set(a, buf.length); buf = b; this.heard = Date.now(); if (buf.length > 4e5) return w.close(); for (;;) { let i = 1, L = 0, k = 1, c; if (buf.length < 2) return; do { if (i >= buf.length) return; c = buf[i++]; L += (c & 127) * k; k *= 128; } while (c & 128); if (buf.length < i + L) return; const h = buf[0], p = buf.slice(i, i + L); buf = buf.slice(i + L); if (h >> 4 === 2) { if (p[1]) return w.close(); this.up = true; this.wait = 1000; this.pkt(130, [0, 1, ...this.str(this.topic + '/#'), 0]); this.onUp(); } else if (h >> 4 === 3) { const n = p[0] * 256 + p[1]; this.msg(p.slice(2 + n + (h >> 1 & 3 ? 2 : 0))); } } };
      w.onclose = () => { clearTimeout(to); clearInterval(this.pi); this.up = false; this.onUp(); this.retry(); }; clearInterval(this.pi); this.pi = setInterval(() => { if (this.up) Date.now() - this.heard > 6e4 ? w.close() : this.pkt(192, []); }, 2e4);
    }
    retry() { if (this.dead) return; clearTimeout(this.tm); this.tm = setTimeout(() => this.open(), this.wait); this.wait = Math.min(this.wait * 2, 2e4); }
    kick() { if (this.up && Date.now() - this.heard < 25e3) return; const w = this.ws; this.wait = 1000; if (w) { w.onclose = w.onmessage = w.onopen = null; try { w.close(); } catch (_) { } } clearInterval(this.pi); this.up = false; this.open(); }
    str(s) { const b = TE.encode(s); return [b.length >> 8, b.length & 255, ...b]; }
    pkt(h, b) { const l = []; let n = b.length; do { let x = n % 128; n = n / 128 | 0; if (n) x |= 128; l.push(x); } while (n); const o = new Uint8Array(1 + l.length + b.length); o[0] = h; o.set(l, 1); o.set(b, 1 + l.length); try { this.ws.send(o); } catch (_) { } }
    pub(t, data, keep) { if (!this.up) return; const h = this.str(this.topic + '/' + t), b = new Uint8Array(h.length + data.length); b.set(h); b.set(data, h.length); this.pkt(keep ? 49 : 48, b); }
    close() { this.dead = true; clearTimeout(this.tm); clearInterval(this.pi); if (this.ws) { this.ws.onclose = null; this.ws.close(); } }
  }
  class Room {
    constructor(code, pid, on, stat) { let k = TE.encode('persha-osoba:' + code); for (let i = 0; i < 1500; i++) k = N.hash(k); this.key = k.slice(0, 32); const topic = 'pershaosoba/' + hex(k.slice(32, 48)); Object.assign(this, { code, pid, on, seen: new Set() }); this.links = URLS.map(u => new Link(u, topic, d => this.recv(d), stat)); this.vis = () => { if (!document.hidden) this.links.forEach(l => l.kick()); }; document.addEventListener('visibilitychange', this.vis); addEventListener('online', this.vis); }
    get up() { return this.links.some(l => l.up); }
    send(topic, o, keep) { o.id = this.pid; o.mid = rid(6); const s = TE.encode(JSON.stringify(o)); if (s.length > 5e4) return; const n = N.randomBytes(24), b = N.secretbox(s, n, this.key), a = new Uint8Array(24 + b.length); a.set(n); a.set(b, 24); this.links.forEach(l => l.pub(this.pid + '/' + topic, a, keep)); }
    recv(d) { if (this.dead || d.length < 41 || d.length > 6e4) return; const b = N.secretbox.open(d.slice(24), d.slice(0, 24), this.key); if (!b) return; let o; try { o = JSON.parse(TD.decode(b)); } catch (_) { return; } if (!o || typeof o !== 'object' || !/^[0-9a-f]{12}$/.test(o.id) || o.id === this.pid || this.seen.has(o.mid)) return; this.seen.add(o.mid); if (this.seen.size > 900) this.seen = new Set([...this.seen].slice(-400)); this.on(o); }
    leave() { this.links.forEach(l => l.pub(this.pid + '/s', new Uint8Array(0), true)); setTimeout(() => this.close(), 400); }
    close() { this.dead = true; document.removeEventListener('visibilitychange', this.vis); removeEventListener('online', this.vis); this.links.forEach(l => l.close()); }
  }
  return { Room, newCode, norm, rid };
})();
