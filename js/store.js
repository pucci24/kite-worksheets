// Local persistence. Everything lives in this browser (IndexedDB, with a localStorage
// fallback). Keys: 'meta' for the child list and settings, 'rec/<childId>/<worksheetId>'
// for each worksheet's answers and drawings.

const DB_NAME = 'kite-worksheets';
const STORE = 'kv';
let dbPromise = null;
let useLocal = false;

function openDB() {
  if (!dbPromise) {
    dbPromise = new Promise((resolve, reject) => {
      if (!('indexedDB' in window)) return reject(new Error('no indexedDB'));
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => req.result.createObjectStore(STORE);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }
  return dbPromise;
}

function tx(mode, fn) {
  return openDB().then((db) => new Promise((resolve, reject) => {
    const t = db.transaction(STORE, mode);
    const out = fn(t.objectStore(STORE));
    t.oncomplete = () => resolve(out && 'result' in out ? out.result : undefined);
    t.onerror = () => reject(t.error);
    t.onabort = () => reject(t.error);
  }));
}

const LS = 'kite:';
async function kvGet(key) {
  if (useLocal) { const v = localStorage.getItem(LS + key); return v ? JSON.parse(v) : undefined; }
  return tx('readonly', (s) => s.get(key));
}
async function kvSet(key, val) {
  if (useLocal) { localStorage.setItem(LS + key, JSON.stringify(val)); return; }
  return tx('readwrite', (s) => { s.put(val, key); });
}
async function kvDel(key) {
  if (useLocal) { localStorage.removeItem(LS + key); return; }
  return tx('readwrite', (s) => { s.delete(key); });
}
async function kvEntries(prefix) {
  if (useLocal) {
    const out = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k.startsWith(LS + prefix)) out.push([k.slice(LS.length), JSON.parse(localStorage.getItem(k))]);
    }
    return out;
  }
  const range = IDBKeyRange.bound(prefix, prefix + '￿');
  const [keys, vals] = await Promise.all([
    tx('readonly', (s) => s.getAllKeys(range)),
    tx('readonly', (s) => s.getAll(range)),
  ]);
  return keys.map((k, i) => [k, vals[i]]);
}

export const uid = () => Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-4);

export const emptyRecord = () => ({ fields: {}, strokes: {}, status: 'new', updated: 0 });

export const store = {
  meta: null,
  cache: new Map(),
  loaded: new Set(),
  timers: new Map(),

  async init() {
    try { await openDB(); } catch { useLocal = true; }
    this.meta = (await kvGet('meta')) || {
      v: 1, grownup: { name: '', avatar: '🌻' }, clients: [],
    };
    navigator.storage?.persist?.().catch(() => {});
    const flush = () => this.flush();
    window.addEventListener('pagehide', flush);
    document.addEventListener('visibilitychange', () => { if (document.hidden) flush(); });
  },

  saveMeta() { return kvSet('meta', this.meta); },

  get clients() { return this.meta.clients; },
  client(id) { return this.meta.clients.find((c) => c.id === id); },

  async addClient({ name, avatar }) {
    const c = { id: uid(), name, avatar, created: Date.now(), progress: {} };
    this.meta.clients.push(c);
    await this.saveMeta();
    return c;
  },

  async updateClient(id, patch) {
    Object.assign(this.client(id), patch);
    await this.saveMeta();
  },

  async deleteClient(id) {
    this.meta.clients = this.meta.clients.filter((c) => c.id !== id);
    await this.saveMeta();
    const entries = await kvEntries(`rec/${id}/`);
    for (const [k] of entries) { await kvDel(k); this.cache.delete(k); }
    this.loaded.delete(id);
  },

  async loadClient(id) {
    if (this.loaded.has(id)) return;
    for (const [k, v] of await kvEntries(`rec/${id}/`)) {
      if (!this.cache.has(k)) this.cache.set(k, v);
    }
    this.loaded.add(id);
  },

  record(cid, ws) {
    const k = `rec/${cid}/${ws}`;
    let r = this.cache.get(k);
    if (!r) { r = emptyRecord(); this.cache.set(k, r); }
    return r;
  },

  // Mark a record changed; writes are batched.
  touch(cid, ws) {
    const k = `rec/${cid}/${ws}`;
    const r = this.cache.get(k);
    if (!r) return;
    r.updated = Date.now();
    const c = this.client(cid);
    if (c && c.progress?.[ws] !== r.status && r.status !== 'new') {
      c.progress = { ...(c.progress || {}), [ws]: r.status };
      this.saveMeta();
    }
    clearTimeout(this.timers.get(k));
    this.timers.set(k, setTimeout(() => {
      this.timers.delete(k);
      kvSet(k, this.cache.get(k)).catch((e) => console.warn('save failed', e));
    }, 400));
  },

  flush() {
    for (const [k, t] of this.timers) {
      clearTimeout(t);
      kvSet(k, this.cache.get(k)).catch(() => {});
    }
    this.timers.clear();
  },

  async exportData(cid = null) {
    this.flush();
    const prefix = cid ? `rec/${cid}/` : 'rec/';
    const entries = await kvEntries(prefix);
    const meta = cid
      ? { ...this.meta, clients: this.meta.clients.filter((c) => c.id === cid) }
      : this.meta;
    return {
      app: 'kite-worksheets', format: 1, exportedAt: new Date().toISOString(),
      meta, records: Object.fromEntries(entries),
    };
  },

  // Merge a backup: adds missing children; keeps whichever copy of a worksheet is newer.
  async importData(data) {
    if (!data || data.app !== 'kite-worksheets' || !data.meta || !data.records) {
      throw new Error('This file isn’t a Kite backup.');
    }
    let clients = 0; let records = 0;
    for (const c of data.meta.clients || []) {
      const mine = this.client(c.id);
      if (!mine) { this.meta.clients.push({ progress: {}, ...c }); clients++; } else {
        mine.progress = { ...(c.progress || {}), ...(mine.progress || {}) };
      }
    }
    for (const [k, rec] of Object.entries(data.records)) {
      if (!k.startsWith('rec/')) continue;
      const existing = this.cache.get(k) || (await kvGet(k));
      if (!existing || (rec.updated || 0) > (existing.updated || 0)) {
        await kvSet(k, rec);
        this.cache.set(k, rec);
        const [, cid, ws] = k.split('/');
        const c = this.client(cid);
        if (c && rec.status && rec.status !== 'new') c.progress = { ...(c.progress || {}), [ws]: rec.status };
        records++;
      }
    }
    await this.saveMeta();
    return { clients, records };
  },

  async usage() {
    const est = await navigator.storage?.estimate?.();
    const persisted = await navigator.storage?.persisted?.();
    return { used: est?.usage, quota: est?.quota, persisted: !!persisted, backend: useLocal ? 'localStorage' : 'IndexedDB' };
  },
};
