// Live sessions. The therapist's device hosts; children join with a room code.
// Transport is peer-to-peer WebRTC via PeerJS (its free public broker only introduces
// the two browsers; worksheet data flows directly between them, encrypted).
// A BroadcastChannel transport (?transport=local) lets two tabs talk for testing.

const PREFIX = 'kite-worksheets-v1-';
const ANIMALS = ['OTTER', 'PANDA', 'TIGER', 'KOALA', 'ZEBRA', 'LLAMA', 'MOOSE', 'SHARK', 'WHALE', 'EAGLE',
  'BUNNY', 'PUPPY', 'CAMEL', 'HIPPO', 'RHINO', 'SLOTH', 'GECKO', 'ROBIN', 'BISON', 'HORSE', 'GOOSE',
  'MOUSE', 'LEMUR', 'CRANE', 'FINCH', 'SQUID', 'TAPIR', 'OWLET'];
const GUEST_COLORS = ['#F28C28', '#2E9BDB', '#3FA45B', '#E0559A', '#E5484D'];

export const normalizeCode = (s) => String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
export const formatCode = (s) => {
  const n = normalizeCode(s);
  const m = n.match(/^([A-Z]+)(\d+)$/);
  return m ? `${m[1]}-${m[2]}` : n;
};
const newCode = () => ANIMALS[Math.floor(Math.random() * ANIMALS.length)] + (10 + Math.floor(Math.random() * 90));

const err = (code, message) => Object.assign(new Error(message || code), { code });

// ── Message chunking (WebRTC data channels cap message size) ─────────
const CHUNK = 12000;
function packer(sendRaw) {
  return (msg) => {
    const s = JSON.stringify(msg);
    if (s.length <= CHUNK) return sendRaw(msg);
    const id = Math.random().toString(36).slice(2);
    const n = Math.ceil(s.length / CHUNK);
    for (let i = 0; i < n; i++) sendRaw({ __c: id, i, n, d: s.slice(i * CHUNK, (i + 1) * CHUNK) });
  };
}
function unpacker(onMsg) {
  const bufs = new Map();
  return (raw) => {
    if (!raw || typeof raw !== 'object') return;
    if (!raw.__c) return onMsg(raw);
    let b = bufs.get(raw.__c);
    if (!b) { b = { parts: [], got: 0 }; bufs.set(raw.__c, b); }
    if (b.parts[raw.i] === undefined) { b.parts[raw.i] = raw.d; b.got++; }
    if (b.got === raw.n) {
      bufs.delete(raw.__c);
      try { onMsg(JSON.parse(b.parts.join(''))); } catch (e) { console.warn('bad message', e); }
    }
  };
}

// ── Transports ──────────────────────────────────────────────────────
class PeerTransport {
  host(code, h) {
    return new Promise((resolve, reject) => {
      if (!window.Peer) return reject(err('nolib', 'Live sessions could not load.'));
      let opened = false;
      const peer = new window.Peer(PREFIX + code.toLowerCase(), { debug: 1 });
      this.peer = peer;
      peer.on('open', () => { opened = true; resolve(); });
      peer.on('connection', (c) => {
        const conn = { id: c.connectionId, send: (m) => { if (c.open) c.send(m); }, close: () => c.close() };
        c.on('open', () => h.onConnect(conn));
        c.on('data', (d) => h.onData(conn, d));
        c.on('close', () => h.onClose(conn));
        c.on('error', () => h.onClose(conn));
      });
      peer.on('disconnected', () => {
        if (!peer.destroyed) setTimeout(() => { if (!peer.destroyed) peer.reconnect(); }, 1500);
      });
      peer.on('error', (e) => {
        if (!opened) {
          peer.destroy();
          reject(e.type === 'unavailable-id' ? err('taken') : err('network', e.message));
        } else h.onError?.(e);
      });
    });
  }

  join(code, h) {
    return new Promise((resolve, reject) => {
      if (!window.Peer) return reject(err('nolib', 'Live sessions could not load.'));
      let done = false;
      const finish = (fn, v) => { if (!done) { done = true; clearTimeout(timer); fn(v); } };
      const peer = new window.Peer({ debug: 1 });
      this.peer = peer;
      const timer = setTimeout(() => { peer.destroy(); finish(reject, err('timeout')); }, 20000);
      peer.on('open', () => {
        const c = peer.connect(PREFIX + code.toLowerCase(), { reliable: true, serialization: 'json' });
        c.on('open', () => finish(resolve, { send: (m) => { if (c.open) c.send(m); }, close: () => c.close() }));
        c.on('data', (d) => h.onData(d));
        c.on('close', () => { if (done) h.onClose(); });
        c.on('error', () => { if (done) h.onClose(); });
      });
      peer.on('error', (e) => {
        if (!done) { peer.destroy(); finish(reject, e.type === 'peer-unavailable' ? err('notfound') : err('network', e.message)); }
      });
    });
  }

  close() { try { this.peer?.destroy(); } catch {} }
}

class LocalTransport {
  host(code, h) {
    this.ch = new BroadcastChannel('kite-local-' + code);
    const conns = new Map();
    this.ch.onmessage = ({ data: m }) => {
      if (m.to !== 'host') return;
      if (m.kind === 'connect') {
        const conn = {
          id: m.from,
          send: (msg) => this.ch.postMessage({ to: m.from, from: 'host', kind: 'data', msg }),
          close: () => this.ch.postMessage({ to: m.from, from: 'host', kind: 'close' }),
        };
        conns.set(m.from, conn);
        this.ch.postMessage({ to: m.from, from: 'host', kind: 'accept' });
        h.onConnect(conn);
      } else if (m.kind === 'data' && conns.has(m.from)) h.onData(conns.get(m.from), m.msg);
      else if (m.kind === 'close' && conns.has(m.from)) { h.onClose(conns.get(m.from)); conns.delete(m.from); }
    };
    return Promise.resolve();
  }

  join(code, h) {
    return new Promise((resolve, reject) => {
      const id = Math.random().toString(36).slice(2);
      this.ch = new BroadcastChannel('kite-local-' + code);
      this.id = id;
      const timer = setTimeout(() => reject(err('notfound')), 2500);
      this.ch.onmessage = ({ data: m }) => {
        if (m.to !== id) return;
        if (m.kind === 'accept') {
          clearTimeout(timer);
          resolve({ send: (msg) => this.ch.postMessage({ to: 'host', from: id, kind: 'data', msg }), close: () => this.close() });
        } else if (m.kind === 'data') h.onData(m.msg);
        else if (m.kind === 'close') h.onClose();
      };
      this.ch.postMessage({ to: 'host', from: id, kind: 'connect' });
    });
  }

  close() {
    try { if (this.id) this.ch.postMessage({ to: 'host', from: this.id, kind: 'close' }); this.ch?.close(); } catch {}
  }
}

const makeTransport = (kind) => (kind === 'local' ? new LocalTransport() : new PeerTransport());

// ── Host session ────────────────────────────────────────────────────
export class HostSession {
  constructor(kind, me, h) {
    this.kind = kind;
    this.me = me; // { name, avatar, color }
    this.h = h;   // onKnock(connId, info), onMessage(token, msg), onPeers(list)
    this.guests = new Map(); // connId -> guest
    this.colorIx = 0;
  }

  async start(preferred) {
    const attempts = preferred ? [preferred, preferred, preferred, null, null, null] : [null, null, null, null, null];
    let lastErr;
    for (const pref of attempts) {
      const code = pref || newCode();
      this.transport = makeTransport(this.kind);
      try {
        await this.transport.host(code, {
          onConnect: (conn) => this._connect(conn),
          onData: (conn, raw) => this.guests.get(conn.id)?.recv(raw),
          onClose: (conn) => this._close(conn),
        });
        this.code = code;
        return code;
      } catch (e) {
        lastErr = e;
        if (e.code !== 'taken') throw e;
        if (pref) await new Promise((r) => setTimeout(r, 1500));
      }
    }
    throw lastErr;
  }

  _connect(conn) {
    const g = { conn, admitted: false, info: null };
    g.send = packer((m) => conn.send(m));
    g.recv = unpacker((msg) => this._recv(conn.id, msg));
    this.guests.set(conn.id, g);
  }

  _recv(id, msg) {
    const g = this.guests.get(id);
    if (!g) return;
    if (msg.type === 'hello') {
      g.info = {
        token: String(msg.token || id).slice(0, 40),
        name: String(msg.name || 'Guest').slice(0, 30),
        avatar: String(msg.avatar || '🙂').slice(0, 8),
      };
      this.h.onKnock(id, g.info);
      return;
    }
    if (!g.admitted) return;
    msg.by = g.info.token; // never trust the sender's own claim
    this.h.onMessage(g.info.token, msg, id);
  }

  admit(id, payload) {
    const g = this.guests.get(id);
    if (!g) return;
    // A returning guest (same token) replaces their old connection.
    for (const [otherId, o] of this.guests) {
      if (otherId !== id && o.info?.token === g.info.token) { o.conn.close(); this.guests.delete(otherId); }
    }
    g.admitted = true;
    g.color = GUEST_COLORS[this.colorIx++ % GUEST_COLORS.length];
    g.send({ type: 'welcome', you: { id: g.info.token, color: g.color }, ...payload });
    this.broadcastPeers();
  }

  deny(id) {
    const g = this.guests.get(id);
    if (!g) return;
    g.send({ type: 'denied' });
    setTimeout(() => g.conn.close(), 300);
    this.guests.delete(id);
  }

  _close(conn) {
    const g = this.guests.get(conn.id);
    this.guests.delete(conn.id);
    if (g?.admitted) this.broadcastPeers();
    this.h.onLeave?.(conn.id, g?.info, !!g?.admitted);
  }

  peers() {
    const list = [{ id: 'host', role: 'host', ...this.me }];
    for (const g of this.guests.values()) {
      if (g.admitted) list.push({ id: g.info.token, role: 'guest', name: g.info.name, avatar: g.info.avatar, color: g.color });
    }
    return list;
  }

  broadcastPeers() {
    const list = this.peers();
    this.broadcast({ type: 'peers', list });
    this.h.onPeers(list);
  }

  broadcast(msg, exceptToken = null) {
    for (const g of this.guests.values()) {
      if (g.admitted && g.info.token !== exceptToken) g.send(msg);
    }
  }

  end() {
    this.broadcast({ type: 'end' });
    setTimeout(() => this.transport?.close(), 400);
  }
}

// ── Guest session ───────────────────────────────────────────────────
export class GuestSession {
  constructor(kind, code, info, h) {
    this.kind = kind;
    this.code = normalizeCode(code);
    this.info = info; // { token, name, avatar }
    this.h = h;       // onMessage(msg), onClose()
  }

  async connect() {
    this.transport = makeTransport(this.kind);
    const recv = unpacker((msg) => this.h.onMessage(msg));
    const conn = await this.transport.join(this.code, {
      onData: recv,
      onClose: () => { if (!this.closed) this.h.onClose(); },
    });
    this.send = packer((m) => conn.send(m));
    this.send({ type: 'hello', ...this.info });
  }

  leave() {
    this.closed = true;
    this.transport?.close();
  }
}
