// Local persistence. Everything lives in this browser (IndexedDB, with a localStorage
// fallback). Keys:
//   'meta'                                  the child list and settings
//   'rec/<childId>/<worksheetId>'           a worksheet's answers and drawings
//   'rec/<childId>/<worksheetId>@<time>'    an earlier copy, kept when a fresh one is started
//   'notes/<childId>'                       the grown-up's private notes
// Other tabs of Kite are told about every write, so two open tabs never overwrite each other.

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
export const hasWork = (r) => !!r && (Object.keys(r.fields || {}).length > 0
  || Object.values(r.strokes || {}).some((a) => a.length > 0));

const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const ID = /^[\w-]{1,40}$/;
const REC_KEY = /^rec\/([\w-]{1,40})\/([\w-]{1,60})(?:@(\d{1,16}))?$/;

// Backups are files, and files can be damaged or edited. Keep only what Kite understands.
function cleanClient(c) {
  if (!isObj(c) || !ID.test(c.id)) return null;
  const words = (o) => Object.fromEntries(Object.entries(isObj(o) ? o : {}).filter(([k, v]) => ID.test(k) && (v === 'done' || v === 'started')));
  const out = {
    id: c.id, name: String(c.name || 'Child').slice(0, 30),
    avatar: /[<>&"']/.test(String(c.avatar || '')) ? '🙂' : String(c.avatar || '🙂').slice(0, 12),
    created: +c.created || Date.now(), progress: words(c.progress), past: words(c.past),
  };
  if (['little', 'kid', 'teen'].includes(c.band)) out.band = c.band;
  if (Array.isArray(c.pins)) out.pins = c.pins.filter((p) => ID.test(p));
  if (isObj(c.plan)) {
    out.plan = {
      ...(ID.test(c.plan.track) ? { track: c.plan.track } : {}),
      start: /^\d{4}-\d\d-\d\d$/.test(c.plan.start) ? c.plan.start : '', every: +c.plan.every === 14 ? 14 : 7,
      marks: isObj(c.plan.marks) ? c.plan.marks : {},
    };
  }
  return out;
}
function cleanRecord(r) {
  if (!isObj(r)) return null;
  const fields = {};
  for (const [k, v] of Object.entries(isObj(r.fields) ? r.fields : {})) {
    if (['string', 'number', 'boolean'].includes(typeof v)) fields[k] = v;
  }
  const strokes = {};
  for (const [k, list] of Object.entries(isObj(r.strokes) ? r.strokes : {})) {
    if (Array.isArray(list)) strokes[k] = list.filter((s) => isObj(s) && (s.s || s.wipe || Array.isArray(s.p) || (Array.isArray(s.f) && s.f.every(Array.isArray))));
  }
  const out = { fields, strokes, status: ['done', 'started'].includes(r.status) ? r.status : 'new', updated: +r.updated || 0 };
  if (['little', 'kid', 'teen'].includes(r.band)) out.band = r.band;
  return out;
}
const cleanNotes = (list) => (Array.isArray(list) ? list : [])
  .filter((n) => isObj(n) && ID.test(n.id))
  .map((n) => ({ id: n.id, date: /^\d{4}-\d\d-\d\d$/.test(n.date) ? n.date : '', text: String(n.text || '').slice(0, 20000), updated: +n.updated || 0 }));

export const store = {
  meta: null,
  cache: new Map(),
  loaded: new Set(),
  timers: new Map(),
  notesCache: new Map(),
  onError: null,    // (error) => void, when a save fails
  onSaved: null,    // (key) => void
  onExternal: null, // (key) => void, when another tab changed something

  async init() {
    try { await openDB(); } catch { useLocal = true; }
    this.meta = (await kvGet('meta')) || {
      v: 1, grownup: { name: '', avatar: '🌻' }, clients: [],
    };
    navigator.storage?.persist?.().catch(() => {});
    try {
      this.channel = new BroadcastChannel('kite-store');
      this.channel.onmessage = ({ data }) => this._external(data);
    } catch { /* one tab at a time, then */ }
    const flush = () => this.flush();
    window.addEventListener('pagehide', flush);
    document.addEventListener('visibilitychange', () => { if (document.hidden) flush(); });
  },

  async saveMeta() {
    this._tell({ t: 'meta', meta: this.meta });
    try { await kvSet('meta', this.meta); } catch (e) { this.onError?.(e); }
  },

  _tell(msg) { try { this.channel?.postMessage(msg); } catch { /* not cloneable or closed */ } },
  _external(m) {
    if (!this.meta || !m) return;
    if (m.t === 'meta') { this.meta = m.meta; this.onExternal?.('meta'); }
    if (m.t === 'rec') {
      const mine = this.cache.get(m.k);
      if (this.timers.has(m.k)) return; // this tab has newer unsaved edits
      if (m.rec === null) this.cache.delete(m.k);
      else if (mine) { Object.keys(mine).forEach((k) => delete mine[k]); Object.assign(mine, m.rec); } else this.cache.set(m.k, m.rec);
      this.onExternal?.(m.k);
    }
    if (m.t === 'notes') { this.notesCache.set(m.cid, m.list); this.onExternal?.(`notes/${m.cid}`); }
  },
  async _put(k) {
    const rec = this.cache.get(k);
    if (!rec) return;
    try { await kvSet(k, rec); this._tell({ t: 'rec', k, rec }); this.onSaved?.(k); } catch (e) { console.warn('save failed', e); this.onError?.(e); }
  },

  get clients() { return this.meta.clients; },
  client(id) { return this.meta.clients.find((c) => c.id === id); },

  async addClient({ name, avatar }) {
    const c = { id: uid(), name, avatar, created: Date.now(), progress: {} };
    this.meta.clients.push(c);
    await this.saveMeta();
    return c;
  },

  async updateClient(id, patch) {
    const c = this.client(id);
    if (!c) return;
    Object.assign(c, patch);
    await this.saveMeta();
  },

  async deleteClient(id) {
    // Drop saves still waiting, or they'd bring the deleted work back.
    for (const [k, t] of this.timers) if (k.startsWith(`rec/${id}/`)) { clearTimeout(t); this.timers.delete(k); }
    this.meta.clients = this.meta.clients.filter((c) => c.id !== id);
    await this.saveMeta();
    for (const [k] of await kvEntries(`rec/${id}/`)) await kvDel(k);
    for (const k of [...this.cache.keys()]) if (k.startsWith(`rec/${id}/`)) this.cache.delete(k);
    await kvDel(`notes/${id}`);
    this.notesCache.delete(id);
    this.loaded.delete(id);
  },

  async loadClient(id) {
    if (this.loaded.has(id)) return;
    for (const [k, v] of await kvEntries(`rec/${id}/`)) {
      if (!this.cache.has(k) && v) this.cache.set(k, v);
    }
    this.loaded.add(id);
  },

  // ── Copies: earlier versions of a worksheet, newest first ──────────
  copies(cid, ws) {
    const prefix = `rec/${cid}/${ws}@`;
    return [...this.cache].filter(([k]) => k.startsWith(prefix))
      .map(([k, rec]) => ({ ts: +k.slice(prefix.length), rec }))
      .sort((a, b) => b.ts - a.ts);
  },
  copy(cid, ws, ts) { return this.cache.get(`rec/${cid}/${ws}@${ts}`); },

  // Keep the current copy with its date, and start an empty one.
  async startFresh(cid, ws) {
    const k = `rec/${cid}/${ws}`;
    const cur = this.cache.get(k);
    const c = this.client(cid);
    if (!c || !hasWork(cur)) return false;
    clearTimeout(this.timers.get(k)); this.timers.delete(k);
    let ts = cur.updated || Date.now();
    while (this.cache.has(`${k}@${ts}`)) ts++;
    this.cache.set(`${k}@${ts}`, cur);
    await this._put(`${k}@${ts}`);
    const next = emptyRecord();
    if (cur.band) next.band = cur.band;
    this.cache.set(k, next);
    await this._put(k);
    const { [ws]: was, ...progress } = c.progress || {};
    c.progress = progress;
    c.past = { ...(c.past || {}), [ws]: was === 'done' || c.past?.[ws] === 'done' ? 'done' : 'started' };
    await this.saveMeta();
    return true;
  },

  async deleteCopy(cid, ws, ts) {
    const k = `rec/${cid}/${ws}@${ts}`;
    this.cache.delete(k);
    await kvDel(k);
    this._tell({ t: 'rec', k, rec: null });
    const c = this.client(cid);
    if (c?.past?.[ws]) {
      const left = this.copies(cid, ws);
      if (!left.length) delete c.past[ws];
      else c.past[ws] = left.some((x) => x.rec.status === 'done') ? 'done' : 'started';
      await this.saveMeta();
    }
  },

  // ── Private notes ──────────────────────────────────────────────────
  async notes(cid) {
    if (!this.notesCache.has(cid)) this.notesCache.set(cid, (await kvGet(`notes/${cid}`)) || []);
    return this.notesCache.get(cid);
  },
  async saveNotes(cid, list) {
    this.notesCache.set(cid, list);
    try { await kvSet(`notes/${cid}`, list); this._tell({ t: 'notes', cid, list }); } catch (e) { this.onError?.(e); }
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
      this._put(k);
    }, 400));
  },

  // Save a record that isn't on screen any more, wherever it's now kept.
  touchRecord(rec, cid, ws) {
    if (this.cache.get(`rec/${cid}/${ws}`) === rec) { this.touch(cid, ws); return; }
    for (const [k, r] of this.cache) if (r === rec) { this._put(k); return; }
  },

  flush() {
    const keys = [...this.timers.keys()];
    for (const t of this.timers.values()) clearTimeout(t);
    this.timers.clear();
    return Promise.all(keys.map((k) => this._put(k)));
  },

  async exportData(cid = null, { notes: withNotes = true } = {}) {
    await this.flush();
    const entries = (await kvEntries(cid ? `rec/${cid}/` : 'rec/')).filter(([, v]) => v);
    const notes = withNotes ? await kvEntries(cid ? `notes/${cid}` : 'notes/') : [];
    const meta = cid
      ? { ...this.meta, clients: this.meta.clients.filter((c) => c.id === cid) }
      : this.meta;
    return {
      app: 'kite-worksheets', format: 2, exportedAt: new Date().toISOString(),
      meta, records: Object.fromEntries(entries),
      notes: Object.fromEntries(notes.map(([k, v]) => [k.slice('notes/'.length), v])),
    };
  },

  // Merge a backup: adds missing children; keeps whichever copy of a worksheet is newer.
  async importData(data) {
    if (!data || data.app !== 'kite-worksheets' || !isObj(data.meta) || !isObj(data.records)) {
      throw new Error('This file isn’t a Kite backup.');
    }
    await this.flush();
    let clients = 0; let records = 0;
    for (const raw of Array.isArray(data.meta.clients) ? data.meta.clients : []) {
      const c = cleanClient(raw);
      if (!c) continue;
      const mine = this.client(c.id);
      if (!mine) { this.meta.clients.push(c); clients++; } else {
        mine.progress = { ...c.progress, ...(mine.progress || {}) };
        mine.past = { ...c.past, ...(mine.past || {}) };
      }
    }
    for (const [k, raw] of Object.entries(data.records)) {
      const m = k.match(REC_KEY);
      const rec = m && cleanRecord(raw);
      const c = m && this.client(m[1]);
      if (!rec || !c) continue;
      const existing = this.cache.get(k) || (await kvGet(k));
      if (existing && (rec.updated || 0) <= (existing.updated || 0)) continue;
      await kvSet(k, rec);
      this.cache.set(k, rec);
      this._tell({ t: 'rec', k, rec });
      if (!m[3] && rec.status !== 'new') c.progress = { ...(c.progress || {}), [m[2]]: rec.status };
      records++;
    }
    for (const [cid, raw] of Object.entries(isObj(data.notes) ? data.notes : {})) {
      if (!this.client(cid)) continue;
      const byId = new Map((await this.notes(cid)).map((n) => [n.id, n]));
      for (const n of cleanNotes(raw)) if (!byId.has(n.id) || n.updated > byId.get(n.id).updated) byId.set(n.id, n);
      await this.saveNotes(cid, [...byId.values()]);
    }
    if (!this.meta.grownup.name && isObj(data.meta.grownup)) this.meta.grownup.name = String(data.meta.grownup.name || '').slice(0, 30);
    await this.saveMeta();
    return { clients, records };
  },

  async usage() {
    const est = await navigator.storage?.estimate?.();
    const persisted = await navigator.storage?.persisted?.();
    return { used: est?.usage, quota: est?.quota, persisted: !!persisted, backend: useLocal ? 'localStorage' : 'IndexedDB' };
  },
};
