import { WORKSHEETS, CATEGORIES, BANDS, byId, catById, bandById, sheetFor, bestBand, offers, bandsOf, agesText } from './worksheets.js';
import { TRACKS } from './plans.js';
import { store, uid, hasWork } from './store.js';
import { HostSession, GuestSession, normalizeCode, formatCode, checkConnection, PROTOCOL } from './live.js';
import { renderWorksheet, esc, speakButton, speak } from './widgets.js';
import { progressHTML, noteCard, longDay, stampOf } from './progress.js';
import { kiteMark, kiteHero } from './art.js';

const $app = document.getElementById('app');
const $layer = document.getElementById('layer');
const params = new URLSearchParams(location.search);
const TRANSPORT = params.get('transport') === 'local' ? 'local' : 'peer';
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');

const KID_AVATARS = ['🦊', '🐼', '🐯', '🐨', '🦁', '🐸', '🐙', '🦄', '🐢', '🐧', '🐰', '🐶', '🐱', '🦖', '🐳', '🦉', '🐝', '🦋', '🐬', '🐻'];
const GROWNUP_AVATARS = ['🌻', '🌈', '⭐', '🍀', '🌙', '☀️', '🦉', '🐢', '🌳', '🪁'];
const TAG_COLORS = ['#E5484D', '#2E9BDB', '#3FA45B', '#7C5CE0', '#F28C28', '#E0559A', '#14A5A0'];
const HOST_COLOR = '#6B48D6';
const CHEERS = ['👍', '❤️', '😂', '🎉', '🤔', '🙌'];
const CONTENT_OPS = new Set(['field', 'stroke-start', 'stroke-pts', 'stroke-end', 'stamp', 'fill', 'undo', 'clear']);
const GEAR = '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M12 15.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z" fill="none" stroke="currentColor" stroke-width="2"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>';

const S = {
  role: null,            // null (working alone) | 'host' | 'guest'
  session: null,
  code: null,
  peers: [],
  admitted: new Set(),   // host: guest tokens let in this session
  knocks: new Map(),     // host: connId -> guest info waiting to join
  hostView: null,        // host: { cid, wsId } currently open
  view: null,            // the worksheet on screen: { wsId, cid?, rec, ctl, paper }
  focus: new Map(),      // peerId -> { ws, key } (soft locks on text fields)
  cursors: new Map(),    // peerId -> element
  liveAllowed: false,
  showAllAges: false,
  g: null,               // guest state
  vid: 0,                // host: which "view" is open; edits carry it so late ones can't land elsewhere
  prev: null,            // host: the view before this one, for edits still on their way
  onBreak: false,
  asks: new Map(),       // host: guest token -> name, asking for a break
  here: '',              // address of the page on screen
  scroll: new Map(),     // address -> scroll position, to come back to the same place
  find: '',
  childView: false,
};
let routeToken = 0;
let resumeCode = null;

// ── Small helpers ───────────────────────────────────────────────────
const go = (hash) => { if (location.hash === hash) route(); else location.hash = hash; };
const hostInfo = () => ({ name: store.meta.grownup.name || 'Grown-up', avatar: store.meta.grownup.avatar || '🌻', color: HOST_COLOR });
const me = () => (S.role === 'guest' ? S.g.me : { id: 'host', ...hostInfo() });
const peerById = (id) => S.peers.find((p) => p.id === id);
// The date where the person is, not in UTC.
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const setTitle = (t) => { document.title = t ? `${t} – Kite` : 'Kite – therapy worksheets for kids'; };
const slug = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'child';
const rot = (id) => (([...id].reduce((a, c) => a + c.charCodeAt(0), 0) % 5) - 2) * 0.7;
const minutesText = (m) => (typeof m === 'number' ? `About ${m} minutes` : m);

function toast(msg, kind = '', action = null) {
  let box = document.getElementById('toasts');
  if (!box) {
    box = document.createElement('div');
    box.id = 'toasts'; box.className = 'toasts';
    box.setAttribute('role', 'status'); box.setAttribute('aria-live', 'polite');
    $layer.appendChild(box);
  }
  const t = document.createElement('div');
  t.className = `toast ${kind}`;
  t.textContent = msg;
  if (action) {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'toast-btn'; b.textContent = action.label;
    b.addEventListener('click', () => { t.remove(); action.run(); });
    t.appendChild(b);
  }
  box.appendChild(t);
  setTimeout(() => t.remove(), action ? 60000 : kind === 'error' ? 8000 : 4000);
}

let openModal = null;
function modal(html, onMount, { onClose } = {}) {
  closeModal();
  const back = document.createElement('div');
  back.className = 'backdrop';
  back.innerHTML = `<div class="modal" role="dialog" aria-modal="true">${html}</div>`;
  $layer.appendChild(back);
  const box = back.firstElementChild;
  const prevFocus = document.activeElement;
  const head = box.querySelector('h2');
  if (head) { head.id = 'modal-title'; box.setAttribute('aria-labelledby', 'modal-title'); }
  $app.inert = true;
  const m = { box };
  const onKey = (e) => { if (e.key === 'Escape') m.close(); };
  m.close = (val) => {
    if (openModal !== m) return;
    openModal = null;
    $app.inert = false;
    back.remove();
    document.removeEventListener('keydown', onKey);
    prevFocus?.focus?.({ preventScroll: true });
    onClose?.(val);
  };
  document.addEventListener('keydown', onKey);
  // Close on a press that starts on the backdrop, not when a drag inside ends there.
  let downOnBack = false;
  back.addEventListener('pointerdown', (e) => { downOnBack = e.target === back; });
  back.addEventListener('click', (e) => {
    if ((e.target === back && downOnBack) || e.target.closest('[data-close]')) m.close();
  });
  openModal = m;
  onMount?.(box, m.close);
  (box.querySelector('[autofocus]') || box.querySelector('input:not([type=radio]),button'))?.focus();
  return m;
}
const closeModal = () => openModal?.close();

function confirmDialog({ title, body, yes = 'OK', no = 'Cancel', danger = false }) {
  return new Promise((resolve) => {
    modal(`<h2>${esc(title)}</h2><p>${esc(body)}</p>
      <div class="row-end"><button type="button" class="btn" data-close>${esc(no)}</button>
      <button type="button" class="btn ${danger ? 'danger' : 'primary'}" data-yes>${esc(yes)}</button></div>`,
    (box, close) => box.querySelector('[data-yes]').addEventListener('click', () => close(true)),
    { onClose: (v) => resolve(v === true) });
  });
}

function avatarPicker(list, current, name) {
  return `<div class="av-grid">${list.map((a) => `<label class="av"><input type="radio" name="${name}" value="${a}" ${a === current ? 'checked' : ''}><span>${a}</span></label>`).join('')}</div>`;
}

function download(name, data) {
  const blob = new Blob([JSON.stringify(data)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 3000);
}

// ── Connection help ─────────────────────────────────────────────────
const CONNECT_TIPS = `<ul class="plain tips">
  <li>Devices on different networks (a phone on cellular, a laptop on Wi-Fi) connect through a relay server. If that fails, putting both on the same Wi-Fi is the most reliable fix.</li>
  <li>Guest, school and clinic Wi-Fi often block devices from talking to each other. A home network or a phone hotspot that both devices join usually works.</li>
  <li>On a Mac, open System Settings, then Privacy &amp; Security, then Local Network, and switch on the browser you’re using (or the Claude app).</li>
  <li>Keep the grown-up’s Kite page open and the screen awake while the child joins.</li>
</ul>`;

function connectionHelp(open = false) {
  return `<details class="help" ${open ? 'open' : ''}><summary>Trouble connecting?</summary>
    ${CONNECT_TIPS}
    <button type="button" class="btn small" data-check>Check this device</button>
    <div class="check-out" data-check-out aria-live="polite"></div></details>`;
}

async function runCheck(btn) {
  const out = btn.parentElement.querySelector('[data-check-out]');
  btn.disabled = true; btn.textContent = 'Checking…';
  out.innerHTML = '';
  const r = await checkConnection();
  const line = (ok, good, bad) => `<li class="${ok ? 'ok' : 'bad'}"><span aria-hidden="true">${ok ? '✓' : '✗'}</span> ${ok ? good : bad}</li>`;
  out.innerHTML = `<ul class="check-list">
    ${line(r.service, 'Reaches the service that introduces the two devices', 'Can’t reach the service that introduces the two devices. Check the internet connection, or try another network.')}
    ${line(r.route, 'Can find a route to other devices', 'Can’t find a route to other devices. This network may block live connections.')}
    ${r.relay === null ? '' : line(r.relay, 'Relay server works, so devices on different networks can connect', 'Can’t reach the relay server. Devices on different networks may not connect.')}
  </ul><p class="hint">${r.service && r.route ? 'This device looks ready. If joining still fails, try putting both devices on the same Wi-Fi.' : 'Fix the item marked ✗, then try joining again.'}</p>`;
  btn.disabled = false; btn.textContent = 'Check again';
}

// ── Chrome ──────────────────────────────────────────────────────────
function presenceHTML() {
  const mine = me().id;
  return S.peers.filter((p) => p.id !== mine)
    .map((p) => `<span class="pav" style="--c:${p.color}" title="${esc(p.name)}"><span aria-hidden="true">${esc(p.avatar)}</span><span class="sr">${esc(p.name)}</span></span>`).join('');
}

function liveControl() {
  if (S.role === 'host') {
    const guests = S.peers.filter((p) => p.role === 'guest').length;
    return `<button type="button" class="live-pill" data-open-live aria-label="Live session ${formatCode(S.code)}, ${guests} joined">
      <span class="live-dot" aria-hidden="true"></span><span class="live-code">${formatCode(S.code)}</span>
      <span class="presence" data-presence>${presenceHTML()}</span></button>`;
  }
  if (S.liveAllowed) return '<button type="button" class="btn small on-felt" data-start-live>Start live session</button>';
  return '';
}

function topbar(crumbs = [], { live = false } = {}) {
  S.liveAllowed = live;
  return `<header class="topbar">
    <a class="brand" href="#/" aria-label="Kite home">${kiteMark(30)}<span>Kite</span></a>
    <nav class="crumbs" aria-label="Breadcrumb">${crumbs.map((c, i) => `<span class="crumb-sep" aria-hidden="true">/</span>${
      c.href && i < crumbs.length - 1 ? `<a href="${c.href}">${c.label}</a>` : `<span aria-current="page">${c.label}</span>`}`).join('')}</nav>
    <div class="top-right"><div data-live>${liveControl()}</div>
      <a class="icon-btn" href="#/settings" aria-label="Settings" title="Settings">${GEAR}</a></div>
  </header>`;
}

function refreshLive() {
  const el = $app.querySelector('[data-live]');
  if (el) el.innerHTML = liveControl();
  $app.querySelectorAll('[data-presence]').forEach((p) => { p.innerHTML = presenceHTML(); });
  const list = $layer.querySelector('[data-peerlist]');
  if (list) list.innerHTML = peerListHTML();
  S.view?.ctl?.refreshGames?.();
  renderDock();
}

function setView(v) {
  S.view?.ctl?.destroy();
  S.cursors.forEach((el) => el.remove());
  S.cursors.clear();
  S.view = v;
}

// ── Routing (therapist / parent side) ───────────────────────────────
const parts = () => location.hash.replace(/^#\/?/, '').split('/').filter(Boolean);

function route() {
  if (S.role === 'guest') return renderGuest();
  closeModal();
  flushNotes();
  if (S.here) S.scroll.set(S.here, window.scrollY);
  S.here = location.hash;
  const p = parts();
  const t = ++routeToken;
  window.scrollTo(0, 0);
  if (!(p[0] === 'kid' && byId[p[2]])) setChildView(false);
  if (p[0] === 'join') return renderJoin();
  if (p[0] === 'kids') return renderKids();
  if (p[0] === 'settings') return renderSettings();
  if (p[0] === 'kid' && p[1]) {
    const c = store.client(p[1]);
    if (!c) return go('#/kids');
    if (p[2] === 'plan') return renderPlan(c, t);
    if (p[2] === 'progress') return renderProgress(c, t);
    if (p[2] && byId[p[2]]) return renderSheetHost(c, byId[p[2]], t, +p[3] || null);
    return renderLibrary(c, t);
  }
  return renderHome();
}
const comeBack = () => window.scrollTo(0, S.scroll.get(S.here) || 0);

// Re-render the page without losing the person's place.
async function keepPlace(fn) {
  const y = window.scrollY;
  const el = document.activeElement;
  const sel = el && $app.contains(el) && (el.id ? `#${CSS.escape(el.id)}` : [...el.attributes].filter((a) => a.name.startsWith('data-') || ['name', 'value'].includes(a.name)).map((a) => `[${a.name}="${CSS.escape(a.value)}"]`).join(''));
  await fn();
  window.scrollTo(0, y);
  if (sel) $app.querySelector(sel)?.focus({ preventScroll: true });
}

function renderHome() {
  setView(null); setHostView(null); setTitle('');
  S.liveAllowed = false;
  $app.innerHTML = `<main class="home">
    <section class="hero">
      ${kiteHero()}
      <h1 class="wordmark">Kite</h1>
      <p class="lede">Therapy worksheets that a grown-up and a child fill in together. Type, draw and check boxes side by side on one screen, or live on two.</p>
      <div class="home-actions">
        <a class="btn big primary" href="#/kids">Open my worksheets</a>
        <a class="btn big" href="#/join">Join with a code</a>
      </div>
      <p class="fine">${WORKSHEETS.length} worksheets and games for ages 4 to 17, adapted from CBT, DBT, play therapy and mindfulness. Children’s work is saved in this browser and never uploaded.</p>
    </section>
  </main>`;
}

const bandOf = (c) => (c?.band && bandById[c.band] ? c.band : 'kid');
const bandLabel = (id) => `${bandById[id].name}, ${bandById[id].ages}`;

function nametag(c, i) {
  const prog = Object.values(c.progress || {});
  const done = prog.filter((s) => s === 'done').length;
  const going = prog.filter((s) => s === 'started').length;
  const meta = done || going ? `${done} done, ${going} in progress` : 'No worksheets yet';
  return `<a class="nametag" href="#/kid/${c.id}" style="--tag:${TAG_COLORS[i % TAG_COLORS.length]};--r:${rot(c.id)}deg">
    <span class="nt-hello">Hello, my name is</span>
    <span class="nt-body"><span class="nt-avatar" aria-hidden="true">${esc(c.avatar)}</span><span class="nt-name">${esc(c.name)}</span></span>
    <span class="nt-meta">${esc(bandLabel(bandOf(c)))}<br>${meta}</span></a>`;
}

function renderKids() {
  setView(null); setHostView(null); setTitle('Children');
  const kids = store.clients;
  $app.innerHTML = topbar([{ label: 'Children' }]) + `<main class="wrap">
    <div class="page-head"><h1>Who are we working with?</h1>
      <p>${kids.length ? 'Each child’s worksheets are saved separately on this device.' : 'Add the first child to get started. A first name or nickname is all Kite needs.'}</p></div>
    <div class="tags">
      ${kids.map((c, i) => nametag(c, i)).join('')}
      <button class="nametag add" type="button" data-add><span class="plus" aria-hidden="true">+</span>Add a child</button>
    </div>
    ${backupNote()}
  </main>`;
}

// Work lives only in this browser, so nudge now and then for a backup.
function backupNote() {
  const worked = store.clients.some((c) => Object.keys(c.progress || {}).length || Object.keys(c.past || {}).length);
  if (!worked) return '';
  const last = store.meta.lastBackup;
  const first = Math.min(...store.clients.map((c) => c.created || Date.now()));
  const days = Math.floor((Date.now() - (last || first)) / 864e5);
  if (days < 14) return '';
  return `<p class="backup-note">${last ? `Your last backup was ${days} days ago.` : 'You haven’t made a backup yet.'} This work is only in this browser.
    <button type="button" class="btn small on-felt" data-export-all>Download backup</button></p>`;
}

function childDialog(existing) {
  const pick = existing?.avatar || KID_AVATARS[Math.floor(Math.random() * KID_AVATARS.length)];
  const band = bandOf(existing);
  modal(`<h2>${existing ? `Edit ${esc(existing.name)}` : 'Add a child'}</h2>
    <form class="stack" data-childform>
      <label class="lbl" for="cname">First name or nickname</label>
      <input id="cname" class="input" name="name" maxlength="30" required autocomplete="off" value="${esc(existing?.name || '')}" autofocus>
      <p class="hint">Avoid full names. This name is shown to anyone who joins a live session.</p>
      <fieldset class="bands"><legend class="lbl">Age group</legend>
        <div class="band-opts">${BANDS.map((b) => `<label class="band-opt"><input type="radio" name="band" value="${b.id}" ${b.id === band ? 'checked' : ''}>
          <span><strong>${b.name}</strong><small>Ages ${b.ages}</small></span></label>`).join('')}</div>
        <p class="hint">Sets the wording and activities to fit the child’s age. You can switch any single worksheet too.</p>
      </fieldset>
      <fieldset class="avatars"><legend class="lbl">Pick a buddy</legend>${avatarPicker(KID_AVATARS, pick, 'avatar')}</fieldset>
      <div class="row-end">
        ${existing ? '<button type="button" class="btn danger push-left" data-delchild>Delete</button>' : ''}
        <button type="button" class="btn" data-close>Cancel</button>
        <button class="btn primary" type="submit">${existing ? 'Save' : 'Add child'}</button>
      </div>
    </form>`, (box, close) => {
    box.querySelector('form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const name = String(fd.get('name') || '').trim();
      if (!name) return;
      const avatar = String(fd.get('avatar') || pick);
      const chosen = bandById[fd.get('band')] ? String(fd.get('band')) : 'kid';
      close();
      if (existing) { await store.updateClient(existing.id, { name, avatar, band: chosen }); route(); } else {
        const c = await store.addClient({ name, avatar });
        await store.updateClient(c.id, { band: chosen });
        go(`#/kid/${c.id}`);
      }
    });
    box.querySelector('[data-delchild]')?.addEventListener('click', async () => {
      const ok = await confirmDialog({
        title: `Delete ${existing.name}?`, danger: true, yes: 'Delete',
        body: `This permanently removes ${existing.name} and all of their worksheets from this device. Download their work first if you need a copy.`,
      });
      if (!ok) return;
      await store.deleteClient(existing.id);
      toast(`${existing.name} deleted`);
      go('#/kids');
    });
  });
}

function statusSticker(st) {
  if (st === 'done') return '<span class="sc-status done"><span aria-hidden="true">★</span> Done</span>';
  if (st === 'started') return '<span class="sc-status going">In progress</span>';
  return '';
}

function kidHead(c, title) {
  const vals = Object.values(c.progress || {});
  return `<div class="kid-head">
    <span class="kid-avatar" aria-hidden="true">${esc(c.avatar)}</span>
    <div class="kid-title"><h1>${title}</h1>
      <p><span class="band-pill">${esc(bandLabel(bandOf(c)))}</span> ${vals.filter((s) => s === 'done').length} done, ${vals.filter((s) => s === 'started').length} in progress</p></div>
    <div class="kid-actions">
      <button type="button" class="btn small on-felt" data-edit>Edit</button>
      <button type="button" class="btn small on-felt" data-export>Download ${esc(c.name)}’s work</button>
    </div>
  </div>
  <nav class="lib-tabs" aria-label="View">
    ${[['', 'Worksheets'], ['/plan', 'Session plan'], ['/progress', 'Progress<span class="wide-only"> and notes</span>']].map(([path, label]) => `<a href="#/kid/${c.id}${path}" ${location.hash === `#/kid/${c.id}${path}` ? 'aria-current="page"' : ''}>${label}</a>`).join('')}
  </nav>`;
}

const isPinned = (c, id) => (c.pins || []).includes(id);
const pinButton = (c, w, title) => `<button type="button" class="pin" data-pin="${w.id}" aria-pressed="${isPinned(c, w.id)}" aria-label="Pin ${esc(title)}" title="${isPinned(c, w.id) ? 'Unpin' : 'Pin to the top'}"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M9 3h6l-1 6 4 4v2H6v-2l4-4z M12 15v6" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/></svg></button>`;

function sheetCard(c, w, band, status, other = false) {
  const s = sheetFor(w, band);
  const n = store.copies(c.id, w.id).length;
  const find = [s.title, s.approach, catById[w.cat].name, s.intro, s.guide.why].join(' ').toLowerCase();
  return `<div class="sheet-card ${other ? 'other-age' : ''}" data-find="${esc(find)}" style="--r:${rot(w.id)}deg;--cat:${catById[w.cat].color}">
    <span class="tape" aria-hidden="true"></span>
    <span class="sc-emoji" aria-hidden="true">${w.emoji}</span>
    <a class="sc-title" href="#/kid/${c.id}/${w.id}">${esc(s.title)}</a>
    <span class="sc-meta">${esc(agesText(bandsOf(w)))}${n ? `<br>${n} past ${n === 1 ? 'copy' : 'copies'}` : ''}</span>
    ${statusSticker(status)}${pinButton(c, w, s.title)}
  </div>`;
}

const miniCard = (c, id, band, st) => `<a class="s-item ${st || ''}" href="#/kid/${c.id}/${id}" style="--cat:${catById[byId[id].cat].color}">
  <span class="s-emoji" aria-hidden="true">${byId[id].emoji}</span><span class="s-title">${esc(sheetFor(byId[id], band).title)}</span>
  <span class="s-st">${st === 'done' ? '★ Done' : st === 'started' ? 'In progress' : 'Not started'}</span></a>`;

function shelf(c, band) {
  const prog = c.progress || {};
  const pins = (c.pins || []).filter((id) => byId[id]);
  const going = Object.keys(prog).filter((id) => prog[id] === 'started' && byId[id] && !pins.includes(id))
    .sort((a, b) => (store.record(c.id, b).updated || 0) - (store.record(c.id, a).updated || 0)).slice(0, 6);
  const part = (title, ids) => (ids.length ? `<div class="shelf-part"><h2>${title}</h2><div class="s-items">${ids.map((id) => miniCard(c, id, band, prog[id])).join('')}</div></div>` : '');
  const inner = part('Pinned', pins) + part('In progress', going);
  return inner ? `<section class="shelf" aria-label="Quick access">${inner}</section>` : '';
}

async function renderLibrary(c, t, { stay = false } = {}) {
  setView(null);
  await store.loadClient(c.id);
  if (t !== routeToken) return;
  setTitle(`${c.name}’s worksheets`);
  const prog = c.progress || {};
  const band = bandOf(c);
  const visible = (w) => S.showAllAges || offers(w, band);
  const hidden = WORKSHEETS.filter((w) => !offers(w, band)).length;
  $app.innerHTML = topbar([{ label: 'Children', href: '#/kids' }, { label: `${esc(c.avatar)} ${esc(c.name)}` }], { live: true }) + `
  <main class="wrap">
    ${kidHead(c, `${esc(c.name)}’s worksheets`)}
    ${shelf(c, band)}
    <div class="lib-tools">
      <label class="find"><span class="sr">Search worksheets</span><input class="input" type="search" data-find-box placeholder="Search: sleep, anger, DBT…" value="${esc(S.find)}" autocomplete="off"></label>
      ${hidden ? `<label class="toggle"><input type="checkbox" data-allages ${S.showAllAges ? 'checked' : ''}> Also show ${hidden} for other ages</label>` : ''}
      <nav class="cat-jump" aria-label="Jump to a topic">${CATEGORIES.filter((cat) => WORKSHEETS.some((w) => w.cat === cat.id && visible(w))).map((cat) => `<button type="button" class="jump" style="--cat:${cat.color}" data-jump="${cat.id}">${esc(cat.name)}</button>`).join('')}</nav>
    </div>
    ${CATEGORIES.map((cat) => {
      const list = WORKSHEETS.filter((w) => w.cat === cat.id && visible(w));
      if (!list.length) return '';
      return `<section class="cat" id="cat-${cat.id}" style="--cat:${cat.color}" aria-labelledby="h-${cat.id}">
        <h2 id="h-${cat.id}">${esc(cat.name)}</h2>
        <div class="sheets">${list.map((w) => sheetCard(c, w, band, prog[w.id], !offers(w, band))).join('')}</div></section>`;
    }).join('')}
    <p class="no-find" data-nofind role="status" hidden></p>
  </main>`;
  applyFind();
  setHostView(c, null);
  if (!stay) comeBack();
}

function applyFind() {
  const words = S.find.toLowerCase().split(/\s+/).filter(Boolean);
  let shown = 0;
  $app.querySelectorAll('.cat').forEach((sec) => {
    let n = 0;
    sec.querySelectorAll('.sheet-card').forEach((card) => { card.hidden = !words.every((w) => card.dataset.find.includes(w)); if (!card.hidden) n++; });
    sec.hidden = !n; shown += n;
  });
  const jump = $app.querySelector('.cat-jump');
  if (jump) jump.hidden = words.length > 0;
  const none = $app.querySelector('[data-nofind]');
  if (none) { none.hidden = shown > 0; none.textContent = shown ? '' : `No worksheets match “${S.find}”. Try a feeling, a topic or an approach, like “worry” or “CBT”.`; }
}

// ── Progress and notes ──────────────────────────────────────────────
async function renderProgress(c, t) {
  setView(null);
  await store.loadClient(c.id);
  const notes = await store.notes(c.id);
  if (t !== routeToken) return;
  setTitle(`${c.name}’s progress`);
  $app.innerHTML = topbar([{ label: 'Children', href: '#/kids' }, { label: `${esc(c.avatar)} ${esc(c.name)}`, href: `#/kid/${c.id}` }, { label: 'Progress and notes' }], { live: true }) + `
  <main class="wrap progress">
    ${kidHead(c, `${esc(c.name)}’s progress`)}
    ${progressHTML(c, bandOf(c), notes)}
  </main>`;
  setHostView(c, null);
  comeBack();
}

let noteSave = null; // { cid, list, timer }
function flushNotes() {
  if (!noteSave) return;
  clearTimeout(noteSave.timer);
  store.saveNotes(noteSave.cid, noteSave.list);
  noteSave = null;
}
async function editNotes(change, wait = 0) {
  const cid = S.hostView?.cid;
  if (!cid) return;
  const list = (await store.notes(cid)).slice();
  change(list);
  store.notesCache.set(cid, list);
  if (noteSave && noteSave.cid !== cid) flushNotes();
  clearTimeout(noteSave?.timer);
  noteSave = { cid, list, timer: setTimeout(flushNotes, wait) };
}

// ── Session plan ──// ── Session plan ────────────────────────────────────────────────────
function planFor(c) {
  const band = bandOf(c);
  const tracks = TRACKS.filter((tr) => !tr.bands || tr.bands.includes(band));
  const plan = { start: '', every: 7, ...(c.plan || {}) };
  const track = tracks.find((tr) => tr.id === plan.track) || tracks[0];
  const prog = c.progress || {};
  const sessions = track.sessions.map((s, i) => {
    const items = [...new Set(s.items
      .map((it) => (typeof it === 'string' ? it : it[band]))
      .filter((id) => id && byId[id] && offers(byId[id], band)))];
    const mark = plan.marks?.[track.id]?.[i];
    const worked = items.length > 0 && items.every((id) => prog[id] === 'done' || c.past?.[id] === 'done');
    return { ...s, items, mark, worked, skipped: mark === 'skip', done: mark === 'done' || mark === 'skip' || (worked && mark !== 'open') };
  });
  return { band, tracks, track, plan, sessions };
}

function sessionDate(plan, i) {
  if (!plan.start) return '';
  const d = new Date(`${plan.start}T12:00:00`);
  if (Number.isNaN(d.getTime())) return '';
  d.setDate(d.getDate() + i * (+plan.every || 7));
  return d.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
}

async function renderPlan(c, t, { stay = false } = {}) {
  setView(null);
  await store.loadClient(c.id);
  if (t !== routeToken) return;
  setTitle(`${c.name}’s session plan`);
  const { band, tracks, track, plan, sessions } = planFor(c);
  const prog = c.progress || {};
  const nextIdx = sessions.findIndex((s) => !s.done);
  const doneCount = sessions.filter((s) => s.done).length;
  $app.innerHTML = topbar([{ label: 'Children', href: '#/kids' }, { label: `${esc(c.avatar)} ${esc(c.name)}`, href: `#/kid/${c.id}` }, { label: 'Session plan' }], { live: true }) + `
  <main class="wrap">
    ${kidHead(c, `${esc(c.name)}’s session plan`)}
    <section class="plan-setup" aria-labelledby="plan-focus">
      <h2 id="plan-focus">Focus</h2>
      <div class="track-picker" role="radiogroup" aria-labelledby="plan-focus">
        ${tracks.map((tr) => `<label class="track ${tr.id === track.id ? 'on' : ''}"><input type="radio" name="track" value="${tr.id}" data-plan-track ${tr.id === track.id ? 'checked' : ''}>
          <strong>${esc(tr.name)}</strong><span>${esc(tr.about)}</span><small>${tr.sessions.length} sessions</small></label>`).join('')}
      </div>
      <div class="plan-dates">
        <label>First session <input class="input" type="date" data-plan-start value="${esc(plan.start)}"></label>
        <label>Meets <select class="input" data-plan-every>
          <option value="7" ${+plan.every === 7 ? 'selected' : ''}>Every week</option>
          <option value="14" ${+plan.every === 14 ? 'selected' : ''}>Every two weeks</option>
        </select></label>
      </div>
    </section>
    <p class="plan-summary">${doneCount === sessions.length ? `All ${sessions.length} sessions done. Time to celebrate, or pick a new focus.` : `${doneCount} of ${sessions.length} sessions done. Session ${nextIdx + 1} is up next.`}</p>
    <ol class="timeline">
      ${sessions.map((s, i) => {
        const date = sessionDate(plan, i);
        return `<li class="session ${s.done ? 'done' : ''} ${s.skipped ? 'skipped' : ''} ${i === nextIdx ? 'next' : ''}">
          <span class="s-num" aria-hidden="true">${s.skipped ? '–' : s.done ? '✓' : i + 1}</span>
          <div class="s-card">
            <div class="s-head"><h3>Session ${i + 1}: ${esc(s.title)}</h3>
              ${date ? `<span class="s-date">${esc(date)}</span>` : ''}${i === nextIdx ? '<span class="s-next">Up next</span>' : ''}${s.skipped ? '<span class="s-date">Skipped</span>' : s.done ? '<span class="sr">Done</span>' : ''}</div>
            <p class="s-goal">${esc(s.goal)}</p>
            <div class="s-items">${s.items.map((id) => miniCard(c, id, band, prog[id] || (c.past?.[id] === 'done' ? 'done' : ''))).join('')}</div>
            <p class="s-home"><strong>Between sessions.</strong> ${esc(s.home)}</p>
            ${s.note ? `<p class="s-note">${esc(s.note)}</p>` : ''}
            <div class="s-acts">${s.done
              ? `<button type="button" class="link-btn" data-mark="open" data-i="${i}">Reopen this session</button>`
              : `<button type="button" class="link-btn" data-mark="done" data-i="${i}">Mark session done</button><button type="button" class="link-btn" data-mark="skip" data-i="${i}">Skip it</button>`}</div>
          </div></li>`;
      }).join('')}
    </ol>
    <p class="plan-foot">This is a suggested order, not a protocol. Skip or repeat sessions to fit ${esc(c.name)}. A session finishes when its worksheets are done, or when you mark it done.</p>
  </main>`;
  setHostView(c, null);
  if (!stay) comeBack();
}

// The next unfinished worksheet in the child's chosen plan.
function nextInPlan(c, wsId) {
  if (!c.plan?.track) return null;
  const prog = c.progress || {};
  const { sessions, band } = planFor(c);
  const id = sessions.filter((s) => !s.done).flatMap((s) => s.items).find((x) => x !== wsId && prog[x] !== 'done');
  return id ? { id, title: sheetFor(byId[id], band).title } : null;
}

async function savePlan(patch) {
  const c = store.client(S.hostView?.cid);
  if (!c) return;
  await store.updateClient(c.id, { plan: { start: '', every: 7, ...(c.plan || {}), ...patch } });
  await keepPlace(() => renderPlan(c, routeToken, { stay: true }));
}

// ── Worksheets ──────────────────────────────────────────────────────
function sheetHead(s) {
  return `<header class="sheet-head">
    <span class="sh-emoji" aria-hidden="true">${s.emoji}</span>
    <div class="sh-text"><h1>${esc(s.title)}</h1><p class="sh-intro">${esc(s.intro)}${s.band === 'teen' ? '' : speakButton(s.intro)}</p></div>
  </header>`;
}

function guideNote(s, c, w, ts) {
  const open = matchMedia('(min-width: 1181px)').matches ? 'open' : '';
  const versions = BANDS.filter((b) => s.bands.includes(b.id));
  return `<aside class="note" aria-label="Notes for the grown-up"><details ${open}>
    <summary>For the grown-up</summary>
    ${versions.length > 1 ? `<div class="version" role="group" aria-label="Version for age group">
      <span class="vlabel">Version</span>
      ${versions.map((b) => `<button type="button" class="vbtn" data-band="${b.id}" aria-pressed="${b.id === s.band}" title="Ages ${b.ages}">${b.short}</button>`).join('')}
    </div>` : ''}
    <dl class="note-meta">
      <div><dt>Approach</dt><dd>${esc(s.approach)}</dd></div>
      <div><dt>Ages</dt><dd>${esc(agesText(s.bands))}</dd></div>
      <div><dt>Time</dt><dd>${esc(minutesText(s.minutes))}</dd></div>
    </dl>
    <p><strong>Why it helps.</strong> ${esc(s.guide.why)}</p>
    <p><strong>How to use it.</strong> ${esc(s.guide.how)}</p>
    ${copiesHTML(c, w, ts)}
  </details></aside>`;
}

function copiesHTML(c, w, ts) {
  const list = store.copies(c.id, w.id);
  if (!list.length) return '';
  const days = list.map((x) => x.rec.updated || x.ts);
  return `<div class="copies"><h2>Copies</h2><ul>
    <li><a href="#/kid/${c.id}/${w.id}" ${ts ? '' : 'aria-current="page"'}>Current copy</a></li>
    ${list.map((x) => `<li><a href="#/kid/${c.id}/${w.id}/${x.ts}" ${x.ts === ts ? 'aria-current="page"' : ''}>${esc(stampOf(x.rec.updated || x.ts, days))}${x.rec.status === 'done' ? ', done' : ''}</a></li>`).join('')}</ul></div>`;
}

const doneLabel = (rec) => (rec.status === 'done' ? '<span aria-hidden="true">★</span> Done' : 'Mark as done');

async function renderSheetHost(c, w, t, ts = null) {
  setView(null);
  await store.loadClient(c.id);
  if (t !== routeToken) return;
  const past = ts ? store.copy(c.id, w.id, ts) : null;
  if (ts && !past) { go(`#/kid/${c.id}/${w.id}`); return; }
  const rec = past || store.record(c.id, w.id);
  const sheet = sheetFor(w, bestBand(w, rec.band || bandOf(c)));
  setTitle(sheet.title);
  const when = past ? stampOf(rec.updated || ts, store.copies(c.id, w.id).map((x) => x.rec.updated || x.ts)) : '';
  $app.innerHTML = topbar([
    { label: 'Children', href: '#/kids' },
    { label: `${esc(c.avatar)} ${esc(c.name)}`, href: `#/kid/${c.id}` },
    { label: esc(sheet.title) },
  ], { live: true }) + `
  <main class="desk">
    <article class="paper sheet ${past ? 'is-past' : ''}" data-age="${sheet.band}" style="--cat:${catById[w.cat].color}">
      <p class="print-head">${esc(c.name)}, ${esc(when || longDay(rec.updated || Date.now()))}</p>
      ${past ? `<p class="past-note">Copy from ${esc(when)}. It’s kept as it was, so it can’t be changed.</p>` : ''}
      ${sheetHead(sheet)}
      <div class="blocks"></div>
      <footer class="sheet-foot">
        ${past ? `<a class="btn primary" href="#/kid/${c.id}/${w.id}">Go to the current copy</a>
        <button type="button" class="btn" data-print>Print</button>
        <button type="button" class="btn danger push-right" data-delcopy>Delete this copy</button>`
    : `<button type="button" class="btn ${rec.status === 'done' ? 'is-done' : 'primary'}" data-done title="${rec.status === 'done' ? 'Select to reopen' : ''}">${doneLabel(rec)}</button>
        <button type="button" class="btn" data-fresh ${hasWork(rec) ? '' : 'hidden'}>Start a fresh copy</button>
        <button type="button" class="btn" data-print>Print</button>
        <button type="button" class="btn" data-childview>Child view</button>
        <span class="saved-note" data-saved>Saved on this device as you go</span>
        <p class="next-up" data-nextup></p>`}
      </footer>
    </article>
    ${guideNote(sheet, c, w, ts)}
  </main>`;
  mountSheet(sheet, rec, { cid: c.id, past: !!past, ts });
  updateStatusUI();
  setHostView(c, w.id, { rec, ts, when });
}

function mountSheet(sheet, rec, extra = {}) {
  const paper = $app.querySelector('.paper.sheet');
  const blocks = paper.querySelector('.blocks');
  setView({ wsId: sheet.id, rec, paper, ctl: null, band: sheet.band, ...extra });
  const view = S.view;
  const c = extra.cid ? store.client(extra.cid) : null;
  view.ctl = renderWorksheet(blocks, sheet, {
    rec: () => rec,
    me: me(),
    emit: (op) => applyOp({ ...op, ws: sheet.id }, 'local'),
    onFocus: (key) => sendRaw({ type: 'focus', ws: sheet.id, key, by: me().id }),
    peers: () => (S.role ? S.peers : []),
    pair: () => (c ? [{ id: 'host', ...hostInfo() }, { id: 'kid', name: c.name, avatar: c.avatar, color: '#B85400' }] : null),
    act: (b, a, i = 0) => sendRaw({ type: 'act', ws: sheet.id, b, a, i, by: me().id }),
    wins: (peer) => me().id === 'host' || (peer.id !== 'host' && me().id < peer.id),
  });
  blocks.inert = !!extra.past;
  bindCursor(paper, sheet.id);
  for (const [by, f] of S.focus) {
    const p = peerById(by);
    if (p && f.ws === sheet.id) view.ctl.setLock(f.key, p);
  }
}

// Hide everything meant for the grown-up when handing the device to a child.
function setChildView(on) {
  if (S.childView === on) return;
  S.childView = on;
  document.body.classList.toggle('child-view', on);
  let b = document.getElementById('grownup-btn');
  if (on && !b) {
    b = document.createElement('button');
    b.id = 'grownup-btn'; b.type = 'button'; b.className = 'grownup-btn'; b.textContent = 'Grown-up';
    b.addEventListener('click', async () => {
      if (await confirmDialog({ title: 'Are you the grown-up?', body: 'This brings back your notes, the menu and the other children.', yes: 'Yes, show them', no: 'Go back' })) setChildView(false);
    });
    $layer.appendChild(b);
  } else if (!on) b?.remove();
}

function updateStatusUI() {
  const v = S.view;
  if (!v) return;
  const btn = $app.querySelector('[data-done]');
  if (btn) {
    btn.innerHTML = doneLabel(v.rec);
    btn.classList.toggle('is-done', v.rec.status === 'done');
    btn.classList.toggle('primary', v.rec.status !== 'done');
    btn.title = v.rec.status === 'done' ? 'Select to reopen' : '';
  }
  const fresh = $app.querySelector('[data-fresh]');
  if (fresh) fresh.hidden = !hasWork(v.rec);
  const up = $app.querySelector('[data-nextup]');
  if (up) {
    const next = v.rec.status === 'done' && v.cid ? nextInPlan(store.client(v.cid), v.wsId) : null;
    up.innerHTML = next ? `Next in the plan: <a href="#/kid/${v.cid}/${next.id}">${esc(next.title)}</a>` : '';
  }
  const note = $app.querySelector('[data-status]');
  if (note) note.innerHTML = v.rec.status === 'done' ? '<span aria-hidden="true">★</span> All done!' : '';
}

function renderSettings() {
  setView(null); setHostView(null); setTitle('Settings');
  const gu = store.meta.grownup;
  $app.innerHTML = topbar([{ label: 'Settings' }]) + `<main class="wrap narrow">
    <section class="panel">
      <h1>Settings</h1>
      <form class="stack" data-gform>
        <label class="lbl" for="gname">Your name in live sessions</label>
        <input id="gname" class="input" name="name" maxlength="30" placeholder="For example, Ms. Rivera" value="${esc(gu.name)}" autocomplete="off">
        <fieldset class="avatars"><legend class="lbl">Your picture</legend>${avatarPicker(GROWNUP_AVATARS, gu.avatar, 'gavatar')}</fieldset>
        <div><button class="btn primary" type="submit">Save</button></div>
      </form>
    </section>
    <section class="panel">
      <h2>Backup</h2>
      <p>Kite keeps children’s work in this browser only. Download a backup regularly. To move work to another device, download a backup here and restore it there.</p>
      <div class="row">
        <button type="button" class="btn" data-export-all>Download backup</button>
        <label class="btn file-btn">Restore from backup<input type="file" accept="application/json,.json" data-import></label>
      </div>
      <p class="hint">${store.meta.lastBackup ? `Last backup: ${esc(longDay(store.meta.lastBackup))}.` : 'No backup yet.'} <span data-usage></span></p>
      <p class="hint">Backups include your private notes, so keep the file somewhere safe.</p>
    </section>
    <section class="panel">
      <h2>Live sessions</h2>
      <p>Live sessions link two devices directly when they can, and through a relay server when they’re on different networks. The same Wi-Fi is still the most reliable.</p>
      ${connectionHelp(true)}
    </section>
    <section class="panel">
      <h2>Privacy</h2>
      <ul class="plain">
        <li>Kite has no accounts and no server. Children’s work stays on this device unless you download it or share a worksheet in a live session.</li>
        <li>Live sessions connect the two devices directly and are encrypted. A free public service (PeerJS) introduces the devices to each other, and when they’re on different networks a relay server (Metered) passes the encrypted connection along. Neither can read worksheet contents.</li>
        <li>You approve everyone who joins, and only the worksheet you have open is shared. Your private notes never are.</li>
        <li>Use first names or nicknames, and check your organization’s privacy requirements before using Kite with clients.</li>
      </ul>
    </section>
  </main>`;
  store.usage().then((u) => {
    const el = $app.querySelector('[data-usage]');
    if (!el) return;
    const mb = u.used != null ? `${(u.used / 1048576).toFixed(1)} MB used` : '';
    el.textContent = [mb, u.persisted ? 'Storage is protected from automatic clean-up' : 'Your browser may clear this storage if space runs low, so keep backups'].filter(Boolean).join('. ') + '.';
  });
}

// ── Applying changes (shared by local edits and the network) ────────
function sanitizeStroke(s) {
  const out = { id: String(s.id).slice(0, 60), by: String(s.by || '').slice(0, 40) };
  if (s.wipe) return { ...out, wipe: 1 };
  if (Array.isArray(s.f)) {
    return { ...out, c: /^#[0-9a-f]{6}$/i.test(s.c) ? s.c : '#1F2B4D', f: s.f.map((loop) => loop.map((n) => Math.round(n))) };
  }
  if (s.s) {
    return { ...out, s: String(s.s).slice(0, 8), x: +s.x || 0, y: +s.y || 0, size: Math.max(20, Math.min(200, +s.size || 80)) };
  }
  return {
    ...out, c: /^#[0-9a-f]{6}$/i.test(s.c) ? s.c : '#1F2B4D', w: Math.max(1, Math.min(120, +s.w || 8)), e: s.e ? 1 : 0,
    p: Array.isArray(s.p) ? s.p.slice(0, 2).map(Number) : [0, 0],
  };
}

function findStroke(arr, id) {
  for (let i = arr.length - 1; i >= 0; i--) if (arr[i].id === id) return arr[i];
  return null;
}

// Returns false if nothing changed, otherwise a number (previous point count for stroke-pts).
function mutate(rec, op) {
  switch (op.type) {
    case 'field':
      if (op.value === null || op.value === '' || op.value === false || op.value === undefined) delete rec.fields[op.key];
      else rec.fields[op.key] = op.value;
      return 0;
    case 'stroke-start':
    case 'fill':
    case 'stamp': {
      const arr = (rec.strokes[op.canvas] ||= []);
      if (arr.some((s) => s.id === op.stroke.id)) return false;
      arr.push(sanitizeStroke(op.stroke));
      return 0;
    }
    case 'stroke-pts': {
      const s = rec.strokes[op.canvas] && findStroke(rec.strokes[op.canvas], op.id);
      if (!s?.p) return false; // gone, or a sticker or fill
      const prev = s.p.length;
      if (prev > 40000) return false;
      for (const n of op.p) s.p.push(Math.round(n));
      return prev;
    }
    case 'stroke-end': return 0;
    case 'undo': {
      const arr = rec.strokes[op.canvas];
      const i = arr ? arr.findIndex((s) => s.id === op.id) : -1;
      if (i < 0) return false;
      arr.splice(i, 1);
      return 0;
    }
    case 'clear': {
      // Clearing leaves a marker, so Undo can bring the drawing back. Only the last one counts.
      const arr = (rec.strokes[op.canvas] ||= []);
      if (op.hard || !op.id) { rec.strokes[op.canvas] = []; return 0; }
      if (!arr.length || arr.some((s) => s.id === op.id)) return false;
      const was = arr.findLastIndex ? arr.findLastIndex((s) => s.wipe) : -1;
      if (was >= 0) arr.splice(0, was + 1);
      arr.push({ id: String(op.id).slice(0, 60), by: String(op.by || '').slice(0, 40), wipe: 1 });
      return 0;
    }
    case 'status': rec.status = op.status === 'done' ? 'done' : 'started'; return 0;
    default: return false;
  }
}

function reflect(op, prev) {
  const v = S.view;
  const ctl = v?.ctl;
  if (!ctl) return;
  switch (op.type) {
    case 'field': ctl.updateField(op.key, v.rec.fields[op.key]); break;
    case 'stroke-start': case 'stamp': case 'fill': ctl.pad(op.canvas)?.drawFrom(op.stroke.id, 0); break;
    case 'stroke-pts': ctl.pad(op.canvas)?.drawFrom(op.id, Math.max(0, prev / 2 - 1)); break;
    case 'undo': case 'clear': ctl.pad(op.canvas)?.redraw(); break;
    case 'status': updateStatusUI(); break;
    default:
  }
}

function applyOp(op, source, fromToken = null) {
  const v = S.view;
  if (!v || v.wsId !== op.ws || v.past) return false;
  const first = !hasWork(v.rec);
  const prev = mutate(v.rec, op);
  if (prev === false) return false;
  reflect(op, prev);
  if (S.role !== 'guest' && v.cid) {
    if (v.rec.status === 'new' && op.type !== 'stroke-end') v.rec.status = 'started';
    store.touch(v.cid, v.wsId);
    if (first) updateStatusUI();
    savedNote('Saving…');
  }
  if (source === 'local') transmit(op);
  else if (S.role === 'host') S.session.broadcast(op, fromToken);
  return true;
}

function savedNote(text, bad = false) {
  const el = $app.querySelector('[data-saved]');
  if (el && el.textContent !== text) { el.textContent = text; el.classList.toggle('bad', bad); }
}

// Outgoing: stroke points are batched; text is throttled per field.
const tx = { pts: null, ptsTimer: null, fieldTimers: new Map(), fieldPending: new Map() };
function flushPts() {
  clearTimeout(tx.ptsTimer); tx.ptsTimer = null;
  if (tx.pts) { const p = tx.pts; tx.pts = null; sendRaw(p); }
}
function transmit(op) {
  if (!S.session) return;
  if (op.type === 'stroke-pts') {
    if (tx.pts && tx.pts.id === op.id) tx.pts.p.push(...op.p);
    else { flushPts(); tx.pts = { ...op, p: op.p.slice() }; }
    if (!tx.ptsTimer) tx.ptsTimer = setTimeout(flushPts, 40);
    return;
  }
  if (op.type === 'field' && op.typing) {
    const k = `${op.ws}|${op.key}`;
    tx.fieldPending.set(k, op);
    if (!tx.fieldTimers.has(k)) {
      tx.fieldTimers.set(k, setTimeout(() => {
        tx.fieldTimers.delete(k);
        const o = tx.fieldPending.get(k); tx.fieldPending.delete(k);
        if (o) sendRaw(o);
      }, 120));
    }
    return;
  }
  flushPts();
  sendRaw(op);
}
function flushTx() {
  flushPts();
  for (const t of tx.fieldTimers.values()) clearTimeout(t);
  tx.fieldTimers.clear();
  for (const o of tx.fieldPending.values()) sendRaw(o);
  tx.fieldPending.clear();
}
function sendRaw(msg) {
  if (S.role === 'host') S.session.broadcast({ ...msg, vid: S.vid });
  else if (S.role === 'guest') {
    const g = S.g;
    // Work done while the connection is down is kept and sent on return.
    if (g.status === 'reconnecting') { if (CONTENT_OPS.has(msg.type) && g.queue.length < 5000) g.queue.push(msg); return; }
    S.session?.send?.({ ...msg, vid: g.vid });
  }
}

// ── Presence: soft locks and cursors ────────────────────────────────
function applyFocus(by, ws, key) {
  const prev = S.focus.get(by);
  const v = S.view;
  if (prev && v?.ctl && prev.ws === v.wsId) v.ctl.setLock(prev.key, null);
  if (key) S.focus.set(by, { ws, key }); else S.focus.delete(by);
  const p = peerById(by);
  if (key && p && v?.ctl && ws === v.wsId) v.ctl.setLock(key, p);
}

function bindCursor(paper, ws) {
  let last = 0;
  paper.addEventListener('pointermove', (e) => {
    if (!S.role) return;
    const now = performance.now();
    if (now - last < 50) return;
    last = now;
    const blk = e.target.closest('[data-b]');
    if (!blk || !paper.contains(blk)) return;
    const r = blk.getBoundingClientRect();
    sendRaw({ type: 'cursor', ws, by: me().id, b: blk.dataset.b, x: +((e.clientX - r.left) / r.width).toFixed(3), y: +((e.clientY - r.top) / r.height).toFixed(3) });
  });
  paper.addEventListener('pointerleave', () => { if (S.role) sendRaw({ type: 'cursor', ws, by: me().id, b: null }); });
}

function showCursor(by, ws, b, x, y) {
  const v = S.view;
  let el = S.cursors.get(by);
  if (!v || ws !== v.wsId || b == null) { if (el) el.hidden = true; return; }
  const blk = v.paper.querySelector(`[data-b="${CSS.escape(String(b))}"]`);
  const p = peerById(by);
  if (!blk || !p) return;
  if (!el) {
    el = document.createElement('div');
    el.className = 'cursor';
    el.setAttribute('aria-hidden', 'true');
    el.innerHTML = '<svg viewBox="0 0 20 20" width="22" height="22"><path d="M2 2 L17 9 L10 11 L7 18 Z" fill="currentColor" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/></svg><span class="tag"></span>';
    v.paper.appendChild(el);
    S.cursors.set(by, el);
  }
  el.style.color = p.color;
  const tag = el.querySelector('.tag');
  tag.textContent = p.name; tag.style.background = p.color;
  const pr = v.paper.getBoundingClientRect();
  const br = blk.getBoundingClientRect();
  el.style.left = `${br.left - pr.left + x * br.width}px`;
  el.style.top = `${br.top - pr.top + y * br.height}px`;
  el.hidden = false;
}

function dropPeer(token) {
  applyFocus(token, null, null);
  const el = S.cursors.get(token);
  if (el) { el.remove(); S.cursors.delete(token); }
}

// ── Hosting a live session ──────────────────────────────────────────
function setHostView(c, wsId, { rec = null, ts = null, when = '' } = {}) {
  flushTx(); // anything typed on the last page still belongs to it
  S.prev = S.hostView?.rec ? S.hostView : S.prev;
  S.vid = Math.max(S.vid + 1, Date.now());
  S.hostView = c ? { cid: c.id, wsId, rec, ts, when, vid: S.vid } : null;
  if (S.role === 'host') {
    S.focus.clear();
    S.session.broadcast({ type: 'view', ...viewPayload() });
  }
  renderDock();
}

function viewPayload() {
  const v = S.hostView;
  const c = v && store.client(v.cid);
  const base = { ws: null, client: null, vid: S.vid, onBreak: S.onBreak };
  if (!c) return base;
  base.client = { name: c.name, avatar: c.avatar };
  if (!v.wsId) return base;
  const doc = `${v.cid}/${v.wsId}/${v.ts || store.copies(v.cid, v.wsId).length}`; // same page after a reconnect?
  return { ...base, ws: v.wsId, doc, past: v.when, band: bestBand(byId[v.wsId], v.rec.band || bandOf(c)), record: v.rec };
}

function saveLive() {
  sessionStorage.setItem('kite.live', JSON.stringify({ code: S.code, tokens: [...S.admitted], transport: TRANSPORT }));
}

function liveError(e) {
  if (e?.code === 'taken') return 'Couldn’t get a room code. Try again in a moment.';
  return 'Couldn’t start a live session. Check your internet connection and try again.';
}

function nameDialog() {
  return new Promise((resolve) => {
    modal(`<h2>Before you start</h2>
      <form class="stack" data-nameform>
        <label class="lbl" for="hname">Your name, as the child will see it</label>
        <input id="hname" class="input" name="name" maxlength="30" placeholder="For example, Ms. Rivera" required autofocus autocomplete="off">
        <div class="row-end"><button type="button" class="btn" data-close>Cancel</button><button class="btn primary" type="submit">Start live session</button></div>
      </form>`, (box, close) => {
      box.querySelector('form').addEventListener('submit', async (e) => {
        e.preventDefault();
        const name = String(new FormData(e.target).get('name') || '').trim();
        if (!name) return;
        store.meta.grownup.name = name;
        await store.saveMeta();
        close(true);
      });
    }, { onClose: (v) => resolve(v === true) });
  });
}

async function startSession(resuming = false) {
  if (S.role === 'host') return openSessionModal();
  if (!resuming && !store.meta.grownup.name && !(await nameDialog())) return;
  const btn = $app.querySelector('[data-start-live]');
  if (btn) { btn.disabled = true; btn.textContent = 'Starting…'; }
  const sess = new HostSession(TRANSPORT, hostInfo(), {
    onKnock: (id, info) => {
      if (info.old) { toast(`${info.name}’s device has an older version of Kite open. Ask them to refresh the page and join again.`, 'error'); return; }
      if (S.admitted.has(info.token)) return admitGuest(id, info);
      S.knocks.set(id, info);
      renderKnocks();
    },
    onMessage: onGuestMessage,
    onPeers: (list) => { S.peers = list; refreshLive(); },
    onLinkFailed: () => toast(/Mac/.test(navigator.platform)
      ? 'A device found this session but couldn’t link up. On this Mac, open System Settings, then Privacy & Security, then Local Network, and switch on this browser.'
      : 'A device found this session but couldn’t link up. Try putting both on the same Wi-Fi.', 'error'),
    onLeave: (id, info, admitted) => {
      if (S.knocks.delete(id)) renderKnocks();
      if (info && admitted && !S.session?.peers().some((p) => p.id === info.token)) {
        dropPeer(info.token);
        if (S.asks.delete(info.token)) renderKnocks();
        S.session?.broadcast({ type: 'focus', ws: null, key: null, by: info.token });
        S.session?.broadcast({ type: 'cursor', ws: null, by: info.token, b: null });
        toast(`${info.name} left the session`);
      }
    },
  });
  try {
    const wanted = resumeCode;
    const code = await sess.start(wanted);
    S.session = sess; S.role = 'host'; S.code = code; S.peers = sess.peers();
    resumeCode = null;
    saveLive();
    refreshLive();
    keepAwake();
    if (resuming && wanted && wanted !== code) { toast(`The old room code couldn’t be used again. The new one is ${formatCode(code)}.`, 'error'); openSessionModal(); } else if (resuming) toast(`Live session ${formatCode(code)} is running again`);
    else openSessionModal();
  } catch (e) {
    console.warn(e);
    resumeCode = null;
    sessionStorage.removeItem('kite.live');
    if (btn) { btn.disabled = false; btn.textContent = 'Start live session'; }
    toast(liveError(e), 'error');
  }
}

function admitGuest(id, info) {
  S.admitted.add(info.token);
  S.knocks.delete(id);
  saveLive();
  flushTx();
  S.session.admit(id, { host: hostInfo(), view: viewPayload() });
  renderKnocks();
}

function onGuestMessage(token, msg) {
  if (CONTENT_OPS.has(msg.type)) {
    if (!validOp(msg)) return;
    if (msg.stroke) msg.stroke.by = token;
    const cur = S.hostView;
    if (msg.vid === S.vid && S.view && cur?.rec === S.view.rec) { applyOp(msg, 'remote', token); return; }
    // The grown-up has moved on (or the page is still opening). Save this to the
    // worksheet it was meant for, never to whatever is on screen now.
    const home = [cur, S.prev].find((v) => v?.rec && !v.ts && v.vid === msg.vid && v.wsId === msg.ws);
    if (home && mutate(home.rec, msg) !== false) {
      if (home.rec.status === 'new') home.rec.status = 'started';
      store.touchRecord(home.rec, home.cid, home.wsId);
    }
  } else if (msg.type === 'focus') {
    if (msg.vid !== S.vid) return;
    applyFocus(token, msg.ws, msg.key || null);
    S.session.broadcast(msg, token);
  } else if (msg.type === 'cursor') {
    if (msg.vid !== S.vid) return;
    showCursor(token, msg.ws, msg.b, msg.x, msg.y);
    S.session.broadcast(msg, token);
  } else if (msg.type === 'act') {
    if (msg.vid !== S.vid) return;
    S.view?.ctl?.act(msg.b, msg.a, msg.i);
    S.session.broadcast(msg, token);
  } else if (msg.type === 'react' && CHEERS.includes(msg.e)) {
    floatCheer(msg.e, peerById(token));
    S.session.broadcast({ type: 'react', e: msg.e, by: token }, token);
  } else if (msg.type === 'askbreak') {
    const p = peerById(token);
    if (p && !S.onBreak) { S.asks.set(token, p.name); renderKnocks(); }
  } else if (msg.type === 'ready') {
    const p = peerById(token);
    if (p && S.onBreak) toast(`${p.name} is ready to go on`);
  }
}

const KEY = /^(?!__)[\w.-]{1,80}$/;
function validOp(m) {
  if (typeof m.ws !== 'string') return false;
  if (m.type === 'field') {
    const v = m.value;
    return KEY.test(m.key)
      && (v === null || typeof v === 'boolean' || Number.isFinite(v) || (typeof v === 'string' && v.length <= 4000));
  }
  if (!KEY.test(m.canvas)) return false;
  if (m.type === 'stroke-pts') return typeof m.id === 'string' && Array.isArray(m.p) && m.p.length <= 6000 && m.p.every(Number.isFinite);
  if (m.type === 'fill') {
    const f = m.stroke?.f;
    return typeof m.stroke?.id === 'string' && Array.isArray(f) && f.length > 0 && f.length <= 300
      && f.every((loop) => Array.isArray(loop) && loop.length >= 6 && loop.length % 2 === 0 && loop.every(Number.isFinite))
      && f.reduce((n, loop) => n + loop.length, 0) <= 12000;
  }
  if (m.type === 'stroke-start' || m.type === 'stamp') {
    const st = m.stroke;
    return !!st && typeof st.id === 'string' && (typeof st.s === 'string' ? Number.isFinite(st.x) && Number.isFinite(st.y) : Array.isArray(st.p) && st.p.slice(0, 2).every(Number.isFinite));
  }
  return true;
}

// ── Together: cheers, breaks and "look here" ────────────────────────
function renderDock() {
  const others = S.peers.length > 1;
  const on = others && (S.role === 'host' || (S.role === 'guest' && S.g?.status === 'in'));
  let box = document.getElementById('dock');
  if (!on) { box?.remove(); return; }
  if (!box) {
    box = document.createElement('div');
    box.id = 'dock'; box.className = 'dock'; box.setAttribute('role', 'group'); box.setAttribute('aria-label', 'Together');
    $layer.appendChild(box);
  }
  const open = box.classList.contains('open');
  const host = S.role === 'host';
  const canLook = host && !!S.hostView?.wsId;
  const sig = `${open}${host}${canLook}${S.onBreak}`;
  if (box.dataset.sig === sig) return;
  box.dataset.sig = sig;
  box.innerHTML = `<button type="button" class="dock-btn" data-cheers aria-expanded="${open}" aria-label="Send a cheer" title="Send a cheer"><span aria-hidden="true">${open ? '✕' : '🙂'}</span></button>
    ${open ? CHEERS.map((e) => `<button type="button" class="dock-btn cheer" data-cheer="${e}" aria-label="Send ${e}">${e}</button>`).join('')
    : `${canLook ? '<button type="button" class="dock-btn wide" data-look title="Scroll the child’s screen to what you’re looking at"><span aria-hidden="true">👀</span> Look here</button>' : ''}
      ${host ? `<button type="button" class="dock-btn wide" data-break="${S.onBreak ? 'off' : 'on'}"><span aria-hidden="true">${S.onBreak ? '▶️' : '☁️'}</span> ${S.onBreak ? 'End break' : 'Take a break'}</button>`
    : '<button type="button" class="dock-btn wide" data-askbreak><span aria-hidden="true">✋</span> I need a break</button>'}`}`;
}

function floatCheer(e, from) {
  const el = document.createElement('div');
  el.className = 'cheer-float';
  el.style.left = `${12 + Math.random() * 76}vw`;
  el.innerHTML = `<span class="cf-e">${esc(e)}</span>${from ? `<span class="cf-n" style="--c:${from.color}">${esc(from.name)}</span>` : ''}`;
  $layer.appendChild(el);
  setTimeout(() => el.remove(), 2600);
}

function setBreak(on) {
  S.onBreak = on;
  S.asks.clear();
  sendRaw({ type: 'break', on });
  renderKnocks(); renderDock();
  if (on) toast('On a break. The child’s screen shows a calm page until you end it.');
}

// The child's calm page during a break.
function breakScreen(on) {
  let el = document.getElementById('break');
  if (!on) { if (el) { el.remove(); $app.inert = !!openModal; } return; }
  if (el) return;
  el = document.createElement('div');
  el.id = 'break'; el.className = 'break';
  el.innerHTML = `<div class="paper wait" role="dialog" aria-modal="true" aria-label="Break time"><div class="wait-art" aria-hidden="true">${kiteMark(84, 'bob')}</div>
    <h1>Break time</h1><p>Take all the time you need. Stretch, get some water or just watch the kite float.</p>
    <button type="button" class="btn primary" data-ready>I’m ready</button></div>`;
  $layer.appendChild(el);
  $app.inert = true;
  el.querySelector('button').focus();
}

// Scroll everyone else to the part of the worksheet in the middle of this screen.
function lookHere() {
  const blocks = [...(S.view?.paper?.querySelectorAll('[data-b]') || [])];
  if (!blocks.length) return;
  const mid = window.innerHeight * 0.42;
  const dist = (r) => (r.top <= mid && r.bottom >= mid ? 0 : Math.min(Math.abs(r.top - mid), Math.abs(r.bottom - mid)));
  const best = blocks.map((b) => [b, dist(b.getBoundingClientRect())]).sort((a, b) => a[1] - b[1])[0][0];
  sendRaw({ type: 'look', ws: S.view.wsId, b: best.dataset.b });
  flash(best);
}
function flash(el) { el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash'); setTimeout(() => el.classList.remove('flash'), 2200); }

// Keep screens on during a session; a sleeping phone drops the connection.
let wake = null;
async function keepAwake() {
  if (!S.role || document.hidden || (wake && !wake.released)) return;
  try { wake = await navigator.wakeLock?.request('screen'); } catch { /* not allowed or not supported */ }
}
const letSleep = () => { wake?.release?.().catch(() => {}); wake = null; };

function joinLink() {
  const extra = TRANSPORT === 'local' ? '&transport=local' : '';
  return `${location.origin}${location.pathname}?join=${normalizeCode(S.code)}${extra}`;
}

function qrSvg(text) {
  try {
    const q = window.qrcode(0, 'M');
    q.addData(text); q.make();
    return q.createSvgTag({ cellSize: 5, margin: 2, scalable: true, alt: 'QR code for the join link' });
  } catch { return ''; }
}

function peerListHTML() {
  return S.peers.map((p) => `<li><span class="pav" style="--c:${p.color}" aria-hidden="true">${esc(p.avatar)}</span>${esc(p.name)}${p.role === 'host' ? ' <span class="hint">(you)</span>' : ''}</li>`).join('');
}

function openSessionModal() {
  const link = joinLink();
  const qr = qrSvg(link);
  modal(`<h2>Live session</h2>
    <p>On the child’s device, open Kite and choose <strong>Join with a code</strong>, or scan the square with its camera.</p>
    <div class="session-code"><div class="code-big" aria-label="Room code ${formatCode(S.code)}">${formatCode(S.code)}</div>${qr ? `<div class="qr">${qr}</div>` : ''}</div>
    <div class="link-row"><input class="input" readonly value="${esc(link)}" aria-label="Join link"><button type="button" class="btn" data-copy>Copy link</button></div>
    <h3>In this session</h3>
    <ul class="peer-list" data-peerlist>${peerListHTML()}</ul>
    <p class="hint">Any network works; the same Wi-Fi is most reliable. You’ll be asked before anyone joins, and only the worksheet you have open is shared.</p>
    ${connectionHelp()}
    <div class="row-end"><button type="button" class="btn danger push-left" data-end>End session</button><button type="button" class="btn primary" data-close>Done</button></div>`,
  (box) => {
    box.querySelector('[data-copy]').addEventListener('click', async (e) => {
      try { await navigator.clipboard.writeText(link); e.target.textContent = 'Copied'; } catch {
        box.querySelector('.link-row input').select();
      }
    });
    box.querySelector('[data-end]').addEventListener('click', endSession);
    box.querySelector('[data-check]').addEventListener('click', (e) => runCheck(e.currentTarget));
  });
}

async function endSession() {
  const ok = await confirmDialog({
    title: 'End the live session?', danger: true, yes: 'End session',
    body: 'Everyone who joined will be disconnected. All the work is already saved on this device.',
  });
  if (!ok || S.role !== 'host') return;
  S.session.end();
  S.session = null; S.role = null; S.code = null; S.peers = [];
  S.admitted.clear(); S.knocks.clear(); S.focus.clear(); S.asks.clear(); S.onBreak = false;
  letSleep();
  S.cursors.forEach((el) => el.remove()); S.cursors.clear();
  if (S.view?.ctl) S.view.paper.querySelectorAll('.locked').forEach((w) => S.view.ctl.setLock(w.dataset.wrap, null));
  sessionStorage.removeItem('kite.live');
  renderKnocks();
  refreshLive();
  toast('Live session ended');
}

function renderKnocks() {
  let box = document.getElementById('knocks');
  if (!box) {
    box = document.createElement('div');
    box.id = 'knocks'; box.className = 'knocks';
    box.setAttribute('aria-live', 'assertive');
    $layer.appendChild(box);
  }
  box.innerHTML = [...S.knocks].map(([id, info]) => `<div class="knock" role="group" aria-label="${esc(info.name)} wants to join">
    <span class="k-av" aria-hidden="true">${esc(info.avatar)}</span>
    <span class="k-txt"><strong>${esc(info.name)}</strong> wants to join</span>
    <button type="button" class="btn small primary" data-admit="${esc(id)}">Let in</button>
    <button type="button" class="btn small" data-deny="${esc(id)}">Not now</button></div>`).join('')
    + [...S.asks].map(([id, name]) => `<div class="knock" role="group" aria-label="${esc(name)} needs a break">
    <span class="k-av" aria-hidden="true">✋</span><span class="k-txt"><strong>${esc(name)}</strong> needs a break</span>
    <button type="button" class="btn small primary" data-break="on">Take a break</button>
    <button type="button" class="btn small" data-askno="${esc(id)}">In a minute</button></div>`).join('');
}

// ── Joining as a guest ──────────────────────────────────────────────
function renderJoin(opts = {}) {
  setView(null); setTitle('Join');
  const code = opts.code ?? params.get('join') ?? '';
  let saved = {};
  try { saved = JSON.parse(localStorage.getItem('kite.kid') || '{}'); } catch {}
  $app.innerHTML = `<main class="center-desk"><form class="paper join" data-join novalidate>
    <a class="brand ink" href="#/">${kiteMark(28)}<span>Kite</span></a>
    <h1>Join a worksheet</h1>
    <label class="lbl" for="code">Room code</label>
    <input id="code" class="input code-input" name="code" value="${esc(formatCode(code))}" placeholder="OTTER-42" autocomplete="off" autocapitalize="characters" spellcheck="false" required ${code ? '' : 'autofocus'}>
    <label class="lbl" for="kname">Your first name</label>
    <input id="kname" class="input" name="name" maxlength="20" value="${esc(saved.name || '')}" autocomplete="off" required ${code ? 'autofocus' : ''}>
    <fieldset class="avatars"><legend class="lbl">Pick a buddy</legend>${avatarPicker(KID_AVATARS, saved.avatar || '🦊', 'avatar')}</fieldset>
    ${opts.error ? `<p class="form-error" role="alert">${esc(opts.error)}</p>` : ''}
    <button class="btn big primary" type="submit">Join</button>
    ${connectionHelp(opts.errorCode === 'ice' || opts.errorCode === 'network' || opts.errorCode === 'timeout')}
  </form></main>`;
  $app.querySelector(opts.error ? '#code' : (code ? '#kname' : '#code'))?.focus();
}

function joinError(e) {
  if (e?.code === 'notfound') return 'We couldn’t find that room code. Check it with your grown-up, and make sure their Kite page is still open.';
  if (e?.code === 'ice') return 'Found the session, but couldn’t link the two devices. Try putting both on the same Wi-Fi, then join again.';
  if (e?.code === 'nolib') return 'Live sessions couldn’t load. Check this device’s internet connection and try again.';
  return 'Couldn’t reach the live-session service. Check this device’s internet connection and try again.';
}

async function joinSession(code, name, avatar) {
  let token = sessionStorage.getItem('kite.token');
  if (!token) { token = uid(); sessionStorage.setItem('kite.token', token); }
  try { localStorage.setItem('kite.kid', JSON.stringify({ name, avatar })); } catch {}
  S.role = 'guest';
  S.g = { status: 'connecting', code, info: { token, name, avatar }, me: { id: token, name, avatar, color: '#F28C28' }, host: null, wsId: null, rec: null, client: null, retries: 0, queue: [], vid: 0, doc: null };
  sessionStorage.setItem('kite.guest', JSON.stringify({ code, name, avatar }));
  renderGuest();
  await connectGuest();
}

async function connectGuest() {
  const g = S.g;
  if (!g) return;
  const sess = new GuestSession(TRANSPORT, g.code, g.info, {
    onMessage: onHostMessage,
    onClose: onGuestClosed,
    onStage: (stage) => { if (S.g === g && g.status === 'connecting') { g.stage = stage; renderGuest(); } },
  });
  try {
    g.linking = true;
    await sess.connect();
    g.linking = false;
    if (S.g !== g) { sess.leave(); return; }
    S.session = sess;
    if (g.status === 'connecting') { g.status = 'knocking'; renderGuest(); } else if (g.status === 'reconnecting') banner('Waiting to be let back in…');
  } catch (e) {
    g.linking = false;
    if (S.g !== g) return;
    if (g.status === 'reconnecting') return scheduleReconnect();
    sessionStorage.removeItem('kite.guest');
    S.role = null; S.g = null; S.session = null;
    renderJoin({ code: g.code, error: joinError(e), errorCode: e?.code });
  }
}

function onGuestClosed() {
  const g = S.g;
  if (!g || ['ended', 'denied', 'lost', 'old'].includes(g.status)) return;
  if (g.status === 'reconnecting') { if (!g.linking) scheduleReconnect(); return; } // dropped again before being let back in
  if (g.status === 'knocking' || g.status === 'connecting') { g.status = 'lost'; renderGuest(); return; }
  flushTx();
  g.status = 'reconnecting';
  banner('Connection lost. You can keep going while we reconnect…');
  renderDock();
  scheduleReconnect();
}

function scheduleReconnect() {
  const g = S.g;
  if (!g) return;
  g.retries++;
  if (g.retries > 20) { g.status = 'lost'; banner(null); renderGuest(); return; }
  clearTimeout(g.retry);
  g.retry = setTimeout(() => { if (S.g === g && g.status === 'reconnecting' && !g.linking) connectGuest(); }, 2000);
}

function banner(text) {
  let el = document.getElementById('banner');
  if (!text) { el?.remove(); return; }
  if (!el) {
    el = document.createElement('div');
    el.id = 'banner'; el.className = 'banner'; el.setAttribute('role', 'status');
    $layer.appendChild(el);
  }
  el.textContent = text;
}

function onHostMessage(msg) {
  const g = S.g;
  if (!g) return;
  switch (msg.type) {
    case 'welcome':
      if (msg.v !== PROTOCOL) { g.status = 'old'; S.session?.leave(); banner(null); renderGuest(); return; }
      g.me.color = msg.you?.color || g.me.color;
      g.host = msg.host;
      g.status = 'in'; g.retries = 0;
      banner(null);
      keepAwake();
      applyView(msg.view || {}, true);
      break;
    case 'view': applyView(msg); break;
    case 'peers': S.peers = Array.isArray(msg.list) ? msg.list : []; refreshLive(); break;
    case 'focus': if (msg.vid === g.vid || !msg.key) applyFocus(msg.by, msg.ws, msg.key || null); break;
    case 'cursor': if (msg.vid === g.vid || msg.b == null) showCursor(msg.by, msg.ws, msg.b, msg.x, msg.y); break;
    case 'act': if (msg.vid === g.vid) S.view?.ctl?.act(msg.b, msg.a, msg.i); break;
    case 'react': if (CHEERS.includes(msg.e)) floatCheer(msg.e, peerById(msg.by)); break;
    case 'break': breakScreen(!!msg.on); break;
    case 'look': {
      const el = msg.vid === g.vid && S.view?.paper.querySelector(`[data-b="${CSS.escape(String(msg.b))}"]`);
      if (el) { el.scrollIntoView({ behavior: reduceMotion.matches ? 'auto' : 'smooth', block: 'center' }); flash(el); }
      break;
    }
    case 'status':
      if (S.view && msg.vid === g.vid) {
        S.view.rec.status = msg.status;
        updateStatusUI();
        if (msg.status === 'done') celebrate();
      }
      break;
    case 'denied': g.status = 'denied'; S.session?.leave(); sessionStorage.removeItem('kite.guest'); banner(null); renderGuest(); break;
    case 'end': g.status = 'ended'; S.session?.leave(); sessionStorage.removeItem('kite.guest'); letSleep(); banner(null); renderGuest(); break;
    default:
      if (CONTENT_OPS.has(msg.type) && msg.vid === g.vid) applyOp(msg, 'remote');
  }
}

function applyView(v, back = false) {
  flushTx(); // anything typed a moment ago belongs to the page it was typed on
  const g = S.g;
  const sameDoc = v.doc && v.doc === g.doc;
  if (!sameDoc) window.scrollTo(0, 0);
  const y = window.scrollY;
  g.wsId = v.ws && byId[v.ws] ? v.ws : null;
  g.vid = v.vid; g.doc = v.doc || null; g.past = v.past || '';
  g.band = bandById[v.band] ? v.band : 'kid';
  g.client = v.client || null;
  const r = v.record || {};
  g.rec = { fields: r.fields || {}, strokes: r.strokes || {}, status: r.status || 'new' };
  S.focus.clear();
  renderGuest();
  if (sameDoc) window.scrollTo(0, y);
  const waiting = g.queue; g.queue = [];
  if (back && sameDoc) waiting.forEach((op) => applyOp(op, 'local')); // done while the connection was down
  breakScreen(!!v.onBreak);
}

function guestBar() {
  const host = S.g.host;
  return `<header class="topbar guest">
    <span class="brand">${kiteMark(30)}<span>Kite</span></span>
    ${host ? `<span class="with">with <span aria-hidden="true">${esc(host.avatar)}</span> ${esc(host.name)}</span>` : ''}
    <div class="top-right"><span class="presence" data-presence>${presenceHTML()}</span>
      <button type="button" class="btn small on-felt" data-leave>Leave</button></div>
  </header>`;
}

function waitScreen(title, body = '', action = '') {
  setView(null);
  $app.innerHTML = guestBar() + `<main class="center-desk"><section class="paper wait">
    <div class="wait-art" aria-hidden="true">${kiteMark(72, 'bob')}</div>
    <h1>${title}</h1>${body ? `<p>${body}</p>` : ''}${action}</section></main>`;
}

function renderGuest() {
  renderDock();
  if (S.g?.status !== 'in') breakScreen(false);
  const g = S.g;
  if (!g) return go('#/');
  const hostName = g.host ? `${esc(g.host.avatar)} ${esc(g.host.name)}` : 'your grown-up';
  switch (g.status) {
    case 'old': return waitScreen('Time for a refresh', 'This device and your grown-up’s device have different versions of Kite. Refresh the page on both, then join again.', '<button type="button" class="btn primary" data-reload>Refresh this page</button>');
    case 'connecting':
      return waitScreen('Connecting…', g.stage === 'link'
        ? 'Found the session. Linking the two devices…<br><span class="slow-hint">Taking a while? Putting both devices on the same Wi-Fi usually helps.</span>'
        : 'Looking for the session…');
    case 'knocking': return waitScreen('Knock knock!', `Waiting for your grown-up to let you in, ${esc(g.info.name)}.`);
    case 'denied': return waitScreen('Not this time', 'Your grown-up didn’t let this one in. Check the room code and try again.', '<a class="btn primary" href="#/join" data-reset>Try again</a>');
    case 'ended': return waitScreen('All done for today', 'Great work! The session has ended.', '<a class="btn primary" href="#/" data-reset>Back to start</a>');
    case 'lost': return waitScreen('Lost the connection', 'We couldn’t reach the session. Ask your grown-up for the room code and join again.', '<a class="btn primary" href="#/join" data-reset>Join again</a>');
    case 'reconnecting': if (S.view) return; return waitScreen('Reconnecting…');
    default:
  }
  if (!g.wsId) return waitScreen(`${hostName} is picking a worksheet…`, 'It will open here in a moment.');
  const w = byId[g.wsId];
  const sheet = sheetFor(w, g.band);
  setTitle(sheet.title);
  $app.innerHTML = guestBar() + `<main class="desk solo">
    <article class="paper sheet ${g.past ? 'is-past' : ''}" data-age="${sheet.band}" style="--cat:${catById[w.cat].color}">
      ${g.past ? `<p class="past-note">From ${esc(g.past)}. We’re just looking at this one.</p>` : ''}
      ${sheetHead(sheet)}
      <div class="blocks"></div>
      <footer class="sheet-foot"><p class="status-note" data-status>${g.rec.status === 'done' ? '<span aria-hidden="true">★</span> All done!' : ''}</p></footer>
    </article>
  </main>`;
  mountSheet(sheet, g.rec, { past: !!g.past });
}

async function leaveSession() {
  const ok = await confirmDialog({ title: 'Leave the session?', body: 'You can join again with the same room code.', yes: 'Leave' });
  if (!ok) return;
  resetGuest();
  go('#/');
}

function resetGuest() {
  if (S.role !== 'guest') return;
  S.session?.leave();
  sessionStorage.removeItem('kite.guest');
  letSleep(); breakScreen(false);
  S.session = null; S.role = null; S.g = null; S.peers = [];
  S.focus.clear(); renderDock();
  banner(null);
  setView(null);
}

// ── Celebration when a worksheet is marked done ─────────────────────
function celebrate() {
  const foot = S.view?.paper?.querySelector('.sheet-foot');
  if (!foot) return;
  foot.scrollIntoView({ block: 'nearest' });
  const r = foot.getBoundingClientRect();
  const cx = r.left + Math.min(120, r.width / 2);
  const cy = r.top + r.height / 2;
  const sticker = document.createElement('div');
  sticker.className = 'great';
  sticker.setAttribute('aria-hidden', 'true');
  sticker.textContent = 'Great work!';
  sticker.style.left = `${cx}px`; sticker.style.top = `${cy - 40}px`;
  $layer.appendChild(sticker);
  setTimeout(() => sticker.remove(), 2200);
  if (reduceMotion.matches) return;
  const bits = ['⭐', '🌈', '💛', '🎉', '✨', '💜', '⭐', '🎈'];
  for (let i = 0; i < 18; i++) {
    const el = document.createElement('span');
    el.className = 'confetto'; el.setAttribute('aria-hidden', 'true');
    el.textContent = bits[i % bits.length];
    el.style.left = `${cx}px`; el.style.top = `${cy}px`;
    $layer.appendChild(el);
    const ang = (Math.PI * 2 * i) / 18 + Math.random() * 0.4;
    const dist = 110 + Math.random() * 120;
    el.animate([
      { transform: 'translate(-50%,-50%) scale(.4)', opacity: 1 },
      { transform: `translate(calc(-50% + ${Math.cos(ang) * dist}px), calc(-50% + ${Math.sin(ang) * dist - 60}px)) scale(1.1) rotate(${Math.random() * 120 - 60}deg)`, opacity: 1, offset: 0.7 },
      { transform: `translate(calc(-50% + ${Math.cos(ang) * dist * 1.1}px), calc(-50% + ${Math.sin(ang) * dist + 40}px)) scale(.9)`, opacity: 0 },
    ], { duration: 1300, easing: 'cubic-bezier(.2,.7,.3,1)' }).onfinish = () => el.remove();
  }
}

// ── Global events ───────────────────────────────────────────────────
function bindGlobal() {
  window.addEventListener('hashchange', route);

  $app.addEventListener('click', async (e) => {
    const t = e.target.closest('button, a');
    if (!t) return;
    if (t.matches('.sheet-head [data-say]')) { speak(t.dataset.say); return; }
    if (t.matches('[data-add]')) return childDialog(null);
    if (t.matches('[data-edit]')) return childDialog(store.client(S.hostView?.cid));
    if (t.matches('[data-export]')) {
      const c = store.client(S.hostView?.cid);
      if (!c) return;
      flushNotes();
      let notes = false;
      if ((await store.notes(c.id)).some((n) => n.text.trim())) {
        const pick = await notesDialog(c);
        if (pick === null) return;
        notes = pick;
      }
      download(`kite-${slug(c.name)}-${today()}.json`, await store.exportData(c.id, { notes }));
      return;
    }
    if (t.matches('[data-export-all]')) {
      flushNotes();
      download(`kite-backup-${today()}.json`, await store.exportData());
      store.meta.lastBackup = Date.now();
      await store.saveMeta();
      await keepPlace(async () => route());
      return;
    }
    if (t.matches('[data-pin]')) {
      const c = store.client(S.hostView?.cid);
      if (!c) return;
      const id = t.dataset.pin;
      await store.updateClient(c.id, { pins: isPinned(c, id) ? c.pins.filter((x) => x !== id) : [...(c.pins || []), id] });
      await keepPlace(() => renderLibrary(c, routeToken, { stay: true }));
      return;
    }
    if (t.matches('[data-mark]')) {
      const c = store.client(S.hostView?.cid);
      if (!c) return;
      const { track } = planFor(c);
      const marks = { ...(c.plan?.marks || {}) };
      marks[track.id] = { ...(marks[track.id] || {}), [t.dataset.i]: t.dataset.mark };
      return savePlan({ track: track.id, marks });
    }
    if (t.matches('[data-fresh]')) {
      const { cid, wsId } = S.view;
      const ok = await confirmDialog({ title: 'Start a fresh copy?', body: 'This one is kept with its date. You can open it any time from Copies in your notes, or from Progress and notes.', yes: 'Start fresh' });
      if (!ok || !(await store.startFresh(cid, wsId))) return;
      await renderSheetHost(store.client(cid), byId[wsId], routeToken);
      window.scrollTo(0, 0);
      toast('Fresh copy started. The last one is saved.');
      return;
    }
    if (t.matches('[data-delcopy]')) {
      const { cid, wsId, ts } = S.view;
      if (!(await confirmDialog({ title: 'Delete this copy?', danger: true, yes: 'Delete', body: 'This permanently removes this dated copy from this device.' }))) return;
      await store.deleteCopy(cid, wsId, ts);
      go(`#/kid/${cid}/${wsId}`);
      return;
    }
    if (t.matches('[data-childview]')) { setChildView(true); window.scrollTo(0, 0); return; }
    if (t.matches('[data-addnote]')) {
      const n = { id: uid(), date: today(), text: '', updated: Date.now() };
      await editNotes((list) => list.unshift(n));
      $app.querySelector('[data-notes]').insertAdjacentHTML('afterbegin', noteCard(n));
      $app.querySelector(`[data-note="${n.id}"] textarea`).focus();
      return;
    }
    if (t.matches('[data-delnote]')) {
      const li = t.closest('[data-note]');
      if (li.querySelector('textarea').value.trim() && !(await confirmDialog({ title: 'Delete this note?', body: 'This can’t be undone.', yes: 'Delete', danger: true }))) return;
      await editNotes((list) => { const i = list.findIndex((n) => n.id === li.dataset.note); if (i >= 0) list.splice(i, 1); });
      li.remove();
      return;
    }
    if (t.matches('[data-reload]')) { sessionStorage.removeItem('kite.guest'); location.reload(); return; }
    if (t.matches('[data-jump]')) {
      document.getElementById(`cat-${t.dataset.jump}`)?.scrollIntoView({ behavior: reduceMotion.matches ? 'auto' : 'smooth', block: 'start' });
      return;
    }
    if (t.matches('[data-print]')) { window.print(); return; }
    if (t.matches('[data-band]') && S.view?.cid && !S.view.past) {
      const rec = S.view.rec;
      rec.band = t.dataset.band;
      store.touch(S.view.cid, S.view.wsId);
      await keepPlace(() => renderSheetHost(store.client(S.view.cid), byId[S.view.wsId], routeToken));
      return;
    }
    if (t.matches('[data-check]')) { runCheck(t); return; }
    if (t.matches('[data-done]')) {
      const v = S.view;
      const next = v.rec.status === 'done' ? 'started' : 'done';
      applyOp({ type: 'status', ws: v.wsId, status: next }, 'local');
      if (next === 'done') celebrate();
      return;
    }
    if (t.matches('[data-start-live]')) return startSession();
    if (t.matches('[data-open-live]')) return openSessionModal();
    if (t.matches('[data-leave]')) return leaveSession();
    if (t.matches('[data-reset]')) { resetGuest(); }
  });

  $layer.addEventListener('click', (e) => {
    const a = e.target.closest('[data-admit]');
    if (a) { const info = S.knocks.get(a.dataset.admit); if (info) admitGuest(a.dataset.admit, info); return; }
    const cheersBtn = e.target.closest('[data-cheers]');
    if (cheersBtn) {
      document.getElementById('dock').classList.toggle('open');
      renderDock();
      document.querySelector('#dock button')?.focus();
      return;
    }
    const cheer = e.target.closest('[data-cheer]');
    if (cheer) { floatCheer(cheer.dataset.cheer, me()); sendRaw({ type: 'react', e: cheer.dataset.cheer, by: me().id }); return; }
    if (e.target.closest('[data-look]')) { lookHere(); return; }
    const br = e.target.closest('[data-break]');
    if (br) { setBreak(br.dataset.break === 'on'); return; }
    if (e.target.closest('[data-askbreak]')) { sendRaw({ type: 'askbreak', by: me().id }); toast('We told your grown-up you need a break.'); return; }
    const no = e.target.closest('[data-askno]');
    if (no) { S.asks.delete(no.dataset.askno); renderKnocks(); return; }
    if (e.target.closest('[data-ready]')) { sendRaw({ type: 'ready', by: me().id }); e.target.closest('[data-ready]').textContent = 'Great! Waiting for your grown-up…'; return; }
    const d = e.target.closest('[data-deny]');
    if (d) { S.knocks.delete(d.dataset.deny); S.session?.deny(d.dataset.deny); renderKnocks(); }
  });

  $app.addEventListener('submit', async (e) => {
    const f = e.target;
    if (f.matches('[data-join]')) {
      e.preventDefault();
      const fd = new FormData(f);
      const code = normalizeCode(fd.get('code'));
      const name = String(fd.get('name') || '').trim();
      if (!/^[A-Z]+\d+$/.test(code)) return renderJoin({ code, error: 'Type the room code your grown-up gave you, like OTTER-42.' });
      if (!name) return renderJoin({ code, error: 'Type your first name so your grown-up knows it’s you.' });
      joinSession(code, name, String(fd.get('avatar') || '🦊'));
    } else if (f.matches('[data-gform]')) {
      e.preventDefault();
      const fd = new FormData(f);
      store.meta.grownup.name = String(fd.get('name') || '').trim();
      store.meta.grownup.avatar = String(fd.get('gavatar') || '🌻');
      await store.saveMeta();
      if (S.role === 'host') { S.session.me = hostInfo(); S.session.broadcastPeers(); }
      toast('Settings saved');
    }
  });

  $app.addEventListener('input', (e) => {
    if (e.target.matches('[data-find-box]')) { S.find = e.target.value; applyFind(); return; }
    const li = e.target.closest('[data-note]');
    if (li) {
      const text = li.querySelector('[data-ntext]').value; const date = li.querySelector('[data-ndate]').value;
      editNotes((list) => { const i = list.findIndex((x) => x.id === li.dataset.note); if (i >= 0) list[i] = { ...list[i], text, date, updated: Date.now() }; }, 500);
      return;
    }
    if (e.target.matches('.code-input')) {
      const el = e.target;
      const v = el.value.toUpperCase().replace(/[^A-Z0-9-]/g, '');
      if (v !== el.value) el.value = v;
    }
  });

  $app.addEventListener('change', async (e) => {
    const el = e.target;
    if (el.matches('[data-allages]')) {
      S.showAllAges = el.checked;
      const c = store.client(S.hostView?.cid);
      if (c) await keepPlace(() => renderLibrary(c, routeToken, { stay: true }));
      return;
    }
    if (el.matches('[data-plan-track]')) return savePlan({ track: el.value });
    if (el.matches('[data-plan-start]')) return savePlan({ start: el.value });
    if (el.matches('[data-plan-every]')) return savePlan({ every: +el.value });
    if (!e.target.matches('[data-import]')) return;
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const res = await store.importData(JSON.parse(await file.text()));
      if (S.view === null) renderSettings();
      toast(`Restored ${res.clients} ${res.clients === 1 ? 'child' : 'children'} and ${res.records} ${res.records === 1 ? 'worksheet' : 'worksheets'}`);
    } catch (err) {
      toast(err.message || 'That file couldn’t be read.', 'error');
    }
    e.target.value = '';
  });

  // Chart points: show the value and date on hover, tap or keyboard focus.
  const tip = (e) => {
    const pt = e.target.closest?.('.pg-pt');
    $app.querySelectorAll('.pg-tip').forEach((x) => { x.hidden = true; });
    if (!pt) return;
    const plot = pt.closest('.pg-plot');
    const box = plot.querySelector('.pg-tip');
    box.innerHTML = `<strong>${esc(pt.dataset.tip)}</strong><br>${esc(pt.dataset.when)}`;
    box.hidden = false;
    const r = pt.getBoundingClientRect(); const pr = plot.getBoundingClientRect();
    box.style.left = `${Math.max(60, Math.min(pr.width - 60, r.left - pr.left + r.width / 2))}px`;
    box.style.top = `${r.top - pr.top + r.height / 2 - 12}px`;
  };
  $app.addEventListener('pointerover', tip);
  $app.addEventListener('focusin', tip);

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { flushNotes(); return; }
    keepAwake();
    if (S.g?.status === 'reconnecting') { S.g.retries = 0; if (!S.g.linking) connectGuest(); } // the phone just woke up
  });
  window.addEventListener('pagehide', () => { flushTx(); flushNotes(); });
}

function notesDialog(c) {
  return new Promise((resolve) => {
    modal(`<h2>Include your private notes?</h2><p>You have notes about ${esc(c.name)}. Leave them out if this file is for the family.</p>
      <div class="row-end"><button type="button" class="btn push-left" data-close>Cancel</button><button type="button" class="btn" data-with>Include notes</button><button type="button" class="btn primary" data-without>Leave them out</button></div>`,
    (box, close) => {
      box.querySelector('[data-with]').addEventListener('click', () => close(true));
      box.querySelector('[data-without]').addEventListener('click', () => close(false));
    }, { onClose: (v) => resolve(typeof v === 'boolean' ? v : null) });
  });
}

// ── Offline use and updates ─────────────────────────────────────────
// The service worker keeps one complete version of Kite on the device and swaps to a
// new one as a whole, so pages never mix old and new files.
async function startWorker() {
  if (!('serviceWorker' in navigator) || (location.hostname === 'localhost' && !params.has('sw'))) return;
  let swapping = false;
  const swap = (w) => { swapping = true; flushTx(); store.flush(); w.postMessage('activate'); };
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (swapping) location.reload(); });
  try {
    const reg = await navigator.serviceWorker.register('sw.js');
    const offer = (w) => {
      if (!navigator.serviceWorker.controller) return; // first visit: nothing to replace
      if (performance.now() < 5000 && !S.role && !openModal) { swap(w); return; }
      toast('A new version of Kite is ready.', '', { label: 'Refresh', run: () => swap(w) });
    };
    if (reg.waiting) offer(reg.waiting);
    reg.addEventListener('updatefound', () => {
      const w = reg.installing;
      w?.addEventListener('statechange', () => { if (w.state === 'installed') offer(w); });
    });
    setInterval(() => reg.update().catch(() => {}), 60 * 60 * 1000);
  } catch (e) { console.warn('offline copy unavailable', e); }
}

// ── Start ───────────────────────────────────────────────────────────
async function boot() {
  await store.init();
  history.scrollRestoration = 'manual';
  let warned = 0;
  store.onSaved = () => savedNote('Saved on this device');
  store.onError = () => {
    savedNote('Not saved', true);
    if (Date.now() - warned < 20000) return;
    warned = Date.now();
    toast('Kite couldn’t save to this browser. Free up some space, or download a backup from Settings now.', 'error');
  };
  // Another Kite tab changed something: show it, unless that would interrupt typing.
  store.onExternal = (k) => {
    if (S.role === 'guest') return;
    const p = parts();
    if (S.view?.cid && k === `rec/${S.view.cid}/${S.view.wsId}` && !S.view.past) { S.view.ctl.refreshAll(); updateStatusUI(); }
    else if (k === 'meta' && p[0] === 'kids' && !openModal) keepPlace(async () => renderKids());
  };
  bindGlobal();
  if (params.get('join') && !location.hash) history.replaceState(null, '', `${location.search}#/join`);
  let saved = null;
  try { saved = JSON.parse(sessionStorage.getItem('kite.live') || 'null'); } catch {}
  route();
  let was = null;
  try { was = JSON.parse(sessionStorage.getItem('kite.guest') || 'null'); } catch {}
  const invited = normalizeCode(params.get('join') || '');
  if (was?.code && (!invited || invited === was.code)) {
    joinSession(was.code, was.name, was.avatar); // the child's page was reloaded mid-session
  } else if (invited) {
    // Opening a join link means this tab is joining, not hosting.
    sessionStorage.removeItem('kite.live');
  } else if (saved?.code && saved.transport === TRANSPORT) {
    resumeCode = saved.code;
    S.admitted = new Set(saved.tokens || []);
    startSession(true);
  }
  startWorker();
}

boot();
