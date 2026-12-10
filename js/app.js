import { WORKSHEETS, CATEGORIES, BANDS, byId, catById, bandById, sheetFor, bestBand, offers, bandsOf, agesText } from './worksheets.js';
import { TRACKS } from './plans.js';
import { store, uid } from './store.js';
import { HostSession, GuestSession, normalizeCode, formatCode, checkConnection } from './live.js';
import { renderWorksheet, esc, speakButton, speak } from './widgets.js';
import { kiteMark, kiteHero } from './art.js';

const $app = document.getElementById('app');
const $layer = document.getElementById('layer');
const params = new URLSearchParams(location.search);
const TRANSPORT = params.get('transport') === 'local' ? 'local' : 'peer';
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');

const KID_AVATARS = ['🦊', '🐼', '🐯', '🐨', '🦁', '🐸', '🐙', '🦄', '🐢', '🐧', '🐰', '🐶', '🐱', '🦖', '🐳', '🦉', '🐝', '🦋', '🐬', '🐻'];
const GROWNUP_AVATARS = ['🌻', '🌈', '⭐', '🍀', '🌙', '☀️', '🦉', '🐢', '🌳', '🪁'];
const TAG_COLORS = ['#E5484D', '#2E9BDB', '#3FA45B', '#7C5CE0', '#F28C28', '#E0559A', '#14A5A0'];
const HOST_COLOR = '#7C5CE0';
const CONTENT_OPS = new Set(['field', 'stroke-start', 'stroke-pts', 'stroke-end', 'stamp', 'undo', 'clear']);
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
};
let routeToken = 0;
let resumeCode = null;

// ── Small helpers ───────────────────────────────────────────────────
const go = (hash) => { if (location.hash === hash) route(); else location.hash = hash; };
const hostInfo = () => ({ name: store.meta.grownup.name || 'Grown-up', avatar: store.meta.grownup.avatar || '🌻', color: HOST_COLOR });
const me = () => (S.role === 'guest' ? S.g.me : { id: 'host', ...hostInfo() });
const peerById = (id) => S.peers.find((p) => p.id === id);
const today = () => new Date().toISOString().slice(0, 10);
const slug = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'child';
const rot = (id) => (([...id].reduce((a, c) => a + c.charCodeAt(0), 0) % 5) - 2) * 0.7;
const minutesText = (m) => (typeof m === 'number' ? `About ${m} minutes` : m);

function toast(msg, kind = '') {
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
  box.appendChild(t);
  setTimeout(() => t.remove(), 4000);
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
  const m = { box };
  const onKey = (e) => { if (e.key === 'Escape') m.close(); };
  m.close = (val) => {
    if (openModal !== m) return;
    openModal = null;
    back.remove();
    document.removeEventListener('keydown', onKey);
    prevFocus?.focus?.({ preventScroll: true });
    onClose?.(val);
  };
  document.addEventListener('keydown', onKey);
  back.addEventListener('click', (e) => {
    if (e.target === back || e.target.closest('[data-close]')) m.close();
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
}

function setView(v) {
  S.view?.ctl?.destroy();
  S.cursors.forEach((el) => el.remove());
  S.cursors.clear();
  S.view = v;
}

// ── Routing (therapist / parent side) ───────────────────────────────
function route() {
  if (S.role === 'guest') return renderGuest();
  const parts = location.hash.replace(/^#\/?/, '').split('/').filter(Boolean);
  const t = ++routeToken;
  window.scrollTo(0, 0);
  if (parts[0] === 'join') return renderJoin();
  if (parts[0] === 'kids') return renderKids();
  if (parts[0] === 'settings') return renderSettings();
  if (parts[0] === 'kid' && parts[1]) {
    const c = store.client(parts[1]);
    if (!c) return go('#/kids');
    if (parts[2] === 'plan') return renderPlan(c, t);
    if (parts[2] && byId[parts[2]]) return renderSheetHost(c, byId[parts[2]], t);
    return renderLibrary(c, t);
  }
  return renderHome();
}

function renderHome() {
  setView(null); setHostView(null);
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
// Which age-group version of a worksheet to show for this child.
const effectiveBand = (c, ws) => bestBand(ws, store.record(c.id, ws.id).band || bandOf(c));

function nametag(c, i) {
  const prog = Object.values(c.progress || {});
  const done = prog.filter((s) => s === 'done').length;
  const going = prog.filter((s) => s === 'started').length;
  const meta = done || going ? `${done} done, ${going} in progress` : 'No worksheets yet';
  return `<a class="nametag" href="#/kid/${c.id}" style="--tag:${TAG_COLORS[i % TAG_COLORS.length]};--r:${rot(c.id)}deg">
    <span class="nt-hello">Hello, my name is</span>
    <span class="nt-body"><span class="nt-avatar" aria-hidden="true">${c.avatar}</span><span class="nt-name">${esc(c.name)}</span></span>
    <span class="nt-meta">${esc(bandLabel(bandOf(c)))}<br>${meta}</span></a>`;
}

function renderKids() {
  setView(null); setHostView(null);
  const kids = store.clients;
  $app.innerHTML = topbar([{ label: 'Children' }]) + `<main class="wrap">
    <div class="page-head"><h1>Who are we working with?</h1>
      <p>${kids.length ? 'Each child’s worksheets are saved separately on this device.' : 'Add the first child to get started. A first name or nickname is all Kite needs.'}</p></div>
    <div class="tags">
      ${kids.map((c, i) => nametag(c, i)).join('')}
      <button class="nametag add" type="button" data-add><span class="plus" aria-hidden="true">+</span>Add a child</button>
    </div>
  </main>`;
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
    <span class="kid-avatar" aria-hidden="true">${c.avatar}</span>
    <div class="kid-title"><h1>${title}</h1>
      <p><span class="band-pill">${esc(bandLabel(bandOf(c)))}</span> ${vals.filter((s) => s === 'done').length} done, ${vals.filter((s) => s === 'started').length} in progress</p></div>
    <div class="kid-actions">
      <button type="button" class="btn small on-felt" data-edit>Edit</button>
      <button type="button" class="btn small on-felt" data-export>Download ${esc(c.name)}’s work</button>
    </div>
  </div>
  <nav class="lib-tabs" aria-label="View">
    <a href="#/kid/${c.id}" ${location.hash.endsWith('/plan') ? '' : 'aria-current="page"'}>Worksheets</a>
    <a href="#/kid/${c.id}/plan" ${location.hash.endsWith('/plan') ? 'aria-current="page"' : ''}>Session plan</a>
  </nav>`;
}

function sheetCard(c, w, band, status, other = false) {
  const s = sheetFor(w, band);
  return `<a class="sheet-card ${other ? 'other-age' : ''}" href="#/kid/${c.id}/${w.id}" style="--r:${rot(w.id)}deg;--cat:${catById[w.cat].color}">
    <span class="tape" aria-hidden="true"></span>
    <span class="sc-emoji" aria-hidden="true">${w.emoji}</span>
    <span class="sc-title">${esc(s.title)}</span>
    <span class="sc-meta">${esc(agesText(bandsOf(w)))}</span>
    ${statusSticker(status)}
  </a>`;
}

async function renderLibrary(c, t) {
  setView(null);
  await store.loadClient(c.id);
  if (t !== routeToken) return;
  const prog = c.progress || {};
  const band = bandOf(c);
  const visible = (w) => S.showAllAges || offers(w, band);
  const hidden = WORKSHEETS.filter((w) => !offers(w, band)).length;
  $app.innerHTML = topbar([{ label: 'Children', href: '#/kids' }, { label: `${c.avatar} ${esc(c.name)}` }], { live: true }) + `
  <main class="wrap">
    ${kidHead(c, `${esc(c.name)}’s worksheets`)}
    <div class="lib-tools">
      <nav class="cat-jump" aria-label="Jump to a topic">${CATEGORIES.filter((cat) => WORKSHEETS.some((w) => w.cat === cat.id && visible(w))).map((cat) => `<button type="button" class="jump" style="--cat:${cat.color}" data-jump="${cat.id}">${esc(cat.name)}</button>`).join('')}</nav>
      ${hidden ? `<label class="toggle"><input type="checkbox" data-allages ${S.showAllAges ? 'checked' : ''}> Also show ${hidden} for other ages</label>` : ''}
    </div>
    ${CATEGORIES.map((cat) => {
      const list = WORKSHEETS.filter((w) => w.cat === cat.id && visible(w));
      if (!list.length) return '';
      return `<section class="cat" id="cat-${cat.id}" style="--cat:${cat.color}" aria-labelledby="h-${cat.id}">
        <h2 id="h-${cat.id}">${esc(cat.name)}</h2>
        <div class="sheets">${list.map((w) => sheetCard(c, w, band, prog[w.id], !offers(w, band))).join('')}</div></section>`;
    }).join('')}
  </main>`;
  setHostView(c, null);
}

// ── Session plan ────────────────────────────────────────────────────
function planFor(c) {
  const band = bandOf(c);
  const tracks = TRACKS.filter((tr) => !tr.bands || tr.bands.includes(band));
  const plan = { start: '', every: 7, ...(c.plan || {}) };
  const track = tracks.find((tr) => tr.id === plan.track) || tracks[0];
  const prog = c.progress || {};
  const sessions = track.sessions.map((s) => {
    const items = [...new Set(s.items
      .map((it) => (typeof it === 'string' ? it : it[band]))
      .filter((id) => id && byId[id] && offers(byId[id], band)))];
    return { ...s, items, done: items.length > 0 && items.every((id) => prog[id] === 'done') };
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

async function renderPlan(c, t) {
  setView(null);
  await store.loadClient(c.id);
  if (t !== routeToken) return;
  const { band, tracks, track, plan, sessions } = planFor(c);
  const prog = c.progress || {};
  const nextIdx = sessions.findIndex((s) => !s.done);
  const doneCount = sessions.filter((s) => s.done).length;
  $app.innerHTML = topbar([{ label: 'Children', href: '#/kids' }, { label: `${c.avatar} ${esc(c.name)}`, href: `#/kid/${c.id}` }, { label: 'Session plan' }], { live: true }) + `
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
        return `<li class="session ${s.done ? 'done' : ''} ${i === nextIdx ? 'next' : ''}">
          <span class="s-num" aria-hidden="true">${s.done ? '✓' : i + 1}</span>
          <div class="s-card">
            <div class="s-head"><h3>Session ${i + 1}: ${esc(s.title)}</h3>
              ${date ? `<span class="s-date">${esc(date)}</span>` : ''}${i === nextIdx ? '<span class="s-next">Up next</span>' : ''}${s.done ? '<span class="sr">Done</span>' : ''}</div>
            <p class="s-goal">${esc(s.goal)}</p>
            <div class="s-items">${s.items.map((id) => {
              const w = byId[id];
              const st = prog[id];
              return `<a class="s-item ${st || ''}" href="#/kid/${c.id}/${id}" style="--cat:${catById[w.cat].color}">
                <span class="s-emoji" aria-hidden="true">${w.emoji}</span><span class="s-title">${esc(sheetFor(w, band).title)}</span>
                <span class="s-st">${st === 'done' ? '★ Done' : st === 'started' ? 'In progress' : 'Not started'}</span></a>`;
            }).join('')}</div>
            <p class="s-home"><strong>Between sessions.</strong> ${esc(s.home)}</p>
            ${s.note ? `<p class="s-note">${esc(s.note)}</p>` : ''}
          </div></li>`;
      }).join('')}
    </ol>
    <p class="plan-foot">This is a suggested order, not a protocol. Skip, repeat or reorder sessions to fit ${esc(c.name)}, and mark worksheets done to move the plan along.</p>
  </main>`;
  setHostView(c, null);
}

async function savePlan(patch) {
  const c = store.client(S.hostView?.cid);
  if (!c) return;
  await store.updateClient(c.id, { plan: { start: '', every: 7, ...(c.plan || {}), ...patch } });
  const y = window.scrollY;
  await renderPlan(c, routeToken);
  window.scrollTo(0, y);
}

// ── Worksheets ──────────────────────────────────────────────────────
function sheetHead(s) {
  return `<header class="sheet-head">
    <span class="sh-emoji" aria-hidden="true">${s.emoji}</span>
    <div class="sh-text"><h1>${esc(s.title)}</h1><p class="sh-intro">${esc(s.intro)}${s.band === 'teen' ? '' : speakButton(s.intro)}</p></div>
  </header>`;
}

function guideNote(s) {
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
  </details></aside>`;
}

const doneLabel = (rec) => (rec.status === 'done' ? '<span aria-hidden="true">★</span> Done' : 'Mark as done');

async function renderSheetHost(c, w, t) {
  setView(null);
  await store.loadClient(c.id);
  if (t !== routeToken) return;
  const rec = store.record(c.id, w.id);
  const sheet = sheetFor(w, effectiveBand(c, w));
  $app.innerHTML = topbar([
    { label: 'Children', href: '#/kids' },
    { label: `${c.avatar} ${esc(c.name)}`, href: `#/kid/${c.id}` },
    { label: esc(sheet.title) },
  ], { live: true }) + `
  <main class="desk">
    <article class="paper sheet" data-age="${sheet.band}" style="--cat:${catById[w.cat].color}">
      ${sheetHead(sheet)}
      <div class="blocks"></div>
      <footer class="sheet-foot">
        <button type="button" class="btn ${rec.status === 'done' ? 'is-done' : 'primary'}" data-done title="${rec.status === 'done' ? 'Select to reopen' : ''}">${doneLabel(rec)}</button>
        <button type="button" class="btn" data-print>Print</button>
        <span class="saved-note">Saved on this device as you go</span>
      </footer>
    </article>
    ${guideNote(sheet)}
  </main>`;
  mountSheet(sheet, rec, { cid: c.id });
  setHostView(c, w.id);
}

function mountSheet(sheet, rec, extra = {}) {
  const paper = $app.querySelector('.paper.sheet');
  setView({ wsId: sheet.id, rec, paper, ctl: null, band: sheet.band, ...extra });
  const view = S.view;
  view.ctl = renderWorksheet(paper.querySelector('.blocks'), sheet, {
    rec: () => rec,
    me: me(),
    emit: (op) => applyOp({ ...op, ws: sheet.id }, 'local'),
    onFocus: (key) => sendRaw({ type: 'focus', ws: sheet.id, key, by: me().id }),
    peers: () => (S.role ? S.peers : []),
  });
  bindCursor(paper, sheet.id);
  for (const [by, f] of S.focus) {
    const p = peerById(by);
    if (p && f.ws === sheet.id) view.ctl.setLock(f.key, p);
  }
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
  const note = $app.querySelector('[data-status]');
  if (note) note.innerHTML = v.rec.status === 'done' ? '<span aria-hidden="true">★</span> All done!' : '';
}

function renderSettings() {
  setView(null); setHostView(null);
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
      <p class="hint" data-usage></p>
    </section>
    <section class="panel">
      <h2>Live sessions</h2>
      <p>Live sessions link two devices directly when they can, and through a relay server when they’re on different networks. The same Wi-Fi is still the most reliable.</p>
      ${connectionHelp(true)}
    </section>
    <section class="panel">
      <h2>Privacy</h2>
      <ul class="plain">
        <li>Kite has no accounts and no server. Children’s work never leaves this device unless you download it.</li>
        <li>Live sessions connect the two devices directly and are encrypted. A free public service (PeerJS) introduces the devices to each other, and when they’re on different networks a relay server (Metered) passes the encrypted connection along. Neither can read worksheet contents.</li>
        <li>You approve everyone who joins, and only the worksheet you have open is shared.</li>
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
    case 'stamp': {
      const arr = (rec.strokes[op.canvas] ||= []);
      if (arr.some((s) => s.id === op.stroke.id)) return false;
      arr.push(sanitizeStroke(op.stroke));
      return 0;
    }
    case 'stroke-pts': {
      const s = rec.strokes[op.canvas] && findStroke(rec.strokes[op.canvas], op.id);
      if (!s || s.s) return false;
      const prev = s.p.length;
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
    case 'clear': rec.strokes[op.canvas] = []; return 0;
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
    case 'stroke-start': case 'stamp': ctl.pad(op.canvas)?.drawFrom(op.stroke.id, 0); break;
    case 'stroke-pts': ctl.pad(op.canvas)?.drawFrom(op.id, Math.max(0, prev / 2 - 1)); break;
    case 'undo': case 'clear': ctl.pad(op.canvas)?.redraw(); break;
    case 'status': updateStatusUI(); break;
    default:
  }
}

function applyOp(op, source, fromToken = null) {
  const v = S.view;
  if (!v || v.wsId !== op.ws) return false;
  const prev = mutate(v.rec, op);
  if (prev === false) return false;
  reflect(op, prev);
  if (S.role !== 'guest' && v.cid) {
    if (v.rec.status === 'new' && op.type !== 'stroke-end') v.rec.status = 'started';
    store.touch(v.cid, v.wsId);
  }
  if (source === 'local') transmit(op);
  else if (S.role === 'host') S.session.broadcast(op, fromToken);
  return true;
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
function sendRaw(msg) {
  if (S.role === 'host') S.session.broadcast(msg);
  else if (S.role === 'guest' && S.session?.send) S.session.send(msg);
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
function setHostView(c, wsId) {
  S.hostView = c ? { cid: c.id, wsId } : null;
  if (S.role === 'host') {
    S.focus.clear();
    S.session.broadcast({ type: 'view', ...viewPayload() });
  }
}

function viewPayload() {
  const v = S.hostView;
  const c = v && store.client(v.cid);
  if (!c) return { ws: null, client: null };
  const client = { name: c.name, avatar: c.avatar };
  if (!v.wsId) return { ws: null, client };
  return { ws: v.wsId, client, band: effectiveBand(c, byId[v.wsId]), record: store.record(v.cid, v.wsId) };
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
        S.session?.broadcast({ type: 'focus', ws: null, key: null, by: info.token });
        S.session?.broadcast({ type: 'cursor', ws: null, by: info.token, b: null });
        toast(`${info.name} left the session`);
      }
    },
  });
  try {
    const code = await sess.start(resumeCode);
    S.session = sess; S.role = 'host'; S.code = code; S.peers = sess.peers();
    resumeCode = null;
    saveLive();
    refreshLive();
    if (resuming) toast(`Live session ${formatCode(code)} is running again`);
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
  S.session.admit(id, { host: hostInfo(), view: viewPayload() });
  renderKnocks();
}

function onGuestMessage(token, msg) {
  if (CONTENT_OPS.has(msg.type)) {
    if (!validOp(msg)) return;
    if (msg.stroke) msg.stroke.by = token;
    applyOp(msg, 'remote', token);
  } else if (msg.type === 'focus') {
    applyFocus(token, msg.ws, msg.key || null);
    S.session.broadcast(msg, token);
  } else if (msg.type === 'cursor') {
    showCursor(token, msg.ws, msg.b, msg.x, msg.y);
    S.session.broadcast(msg, token);
  }
}

function validOp(m) {
  if (typeof m.ws !== 'string') return false;
  if (m.type === 'field') {
    const v = m.value;
    return typeof m.key === 'string' && m.key.length < 80
      && (v === null || typeof v === 'boolean' || Number.isFinite(v) || (typeof v === 'string' && v.length <= 4000));
  }
  if (typeof m.canvas !== 'string') return false;
  if (m.type === 'stroke-pts') return typeof m.id === 'string' && Array.isArray(m.p) && m.p.length <= 6000 && m.p.every(Number.isFinite);
  if (m.type === 'stroke-start' || m.type === 'stamp') return !!m.stroke && typeof m.stroke.id === 'string';
  return true;
}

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
  S.admitted.clear(); S.knocks.clear(); S.focus.clear();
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
    <button type="button" class="btn small" data-deny="${esc(id)}">Not now</button></div>`).join('');
}

// ── Joining as a guest ──────────────────────────────────────────────
function renderJoin(opts = {}) {
  setView(null);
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
  S.g = { status: 'connecting', code, info: { token, name, avatar }, me: { id: token, name, avatar, color: '#F28C28' }, host: null, wsId: null, rec: null, client: null, retries: 0 };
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
    await sess.connect();
    if (S.g !== g) { sess.leave(); return; }
    S.session = sess;
    if (g.status === 'connecting') { g.status = 'knocking'; renderGuest(); } else if (g.status === 'reconnecting') banner('Waiting to be let back in…');
  } catch (e) {
    if (S.g !== g) return;
    if (g.status === 'reconnecting') return scheduleReconnect();
    S.role = null; S.g = null; S.session = null;
    renderJoin({ code: g.code, error: joinError(e), errorCode: e?.code });
  }
}

function onGuestClosed() {
  const g = S.g;
  if (!g || ['ended', 'denied', 'lost', 'reconnecting'].includes(g.status)) return;
  if (g.status === 'knocking' || g.status === 'connecting') { g.status = 'lost'; renderGuest(); return; }
  g.status = 'reconnecting';
  banner('Connection lost. Reconnecting…');
  scheduleReconnect();
}

function scheduleReconnect() {
  const g = S.g;
  if (!g) return;
  g.retries++;
  if (g.retries > 20) { g.status = 'lost'; banner(null); renderGuest(); return; }
  setTimeout(() => { if (S.g === g && g.status === 'reconnecting') connectGuest(); }, 2000);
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
      g.me.color = msg.you?.color || g.me.color;
      g.host = msg.host;
      g.status = 'in'; g.retries = 0;
      banner(null);
      applyView(msg.view || {});
      break;
    case 'view': applyView(msg); break;
    case 'peers': S.peers = Array.isArray(msg.list) ? msg.list : []; refreshLive(); break;
    case 'focus': applyFocus(msg.by, msg.ws, msg.key || null); break;
    case 'cursor': showCursor(msg.by, msg.ws, msg.b, msg.x, msg.y); break;
    case 'status':
      if (S.view && S.view.wsId === msg.ws) {
        S.view.rec.status = msg.status;
        updateStatusUI();
        if (msg.status === 'done') celebrate();
      }
      break;
    case 'denied': g.status = 'denied'; S.session?.leave(); renderGuest(); break;
    case 'end': g.status = 'ended'; S.session?.leave(); banner(null); renderGuest(); break;
    default:
      if (CONTENT_OPS.has(msg.type)) applyOp(msg, 'remote');
  }
}

function applyView(v) {
  const g = S.g;
  if (g.wsId !== (v.ws || null)) window.scrollTo(0, 0);
  g.wsId = v.ws && byId[v.ws] ? v.ws : null;
  g.band = bandById[v.band] ? v.band : 'kid';
  g.client = v.client || null;
  const r = v.record || {};
  g.rec = { fields: r.fields || {}, strokes: r.strokes || {}, status: r.status || 'new' };
  S.focus.clear();
  renderGuest();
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
  const g = S.g;
  if (!g) return go('#/');
  const hostName = g.host ? `${esc(g.host.avatar)} ${esc(g.host.name)}` : 'your grown-up';
  switch (g.status) {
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
  $app.innerHTML = guestBar() + `<main class="desk solo">
    <article class="paper sheet" data-age="${sheet.band}" style="--cat:${catById[w.cat].color}">
      ${sheetHead(sheet)}
      <div class="blocks"></div>
      <footer class="sheet-foot"><p class="status-note" data-status>${g.rec.status === 'done' ? '<span aria-hidden="true">★</span> All done!' : ''}</p></footer>
    </article>
  </main>`;
  mountSheet(sheet, g.rec);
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
  S.session = null; S.role = null; S.g = null; S.peers = [];
  S.focus.clear();
  banner(null);
  setView(null);
}

// ── Celebration when a worksheet is marked done ─────────────────────
function celebrate() {
  const foot = S.view?.paper?.querySelector('.sheet-foot');
  if (!foot) return;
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
      if (c) download(`kite-${slug(c.name)}-${today()}.json`, await store.exportData(c.id));
      return;
    }
    if (t.matches('[data-export-all]')) { download(`kite-backup-${today()}.json`, await store.exportData()); return; }
    if (t.matches('[data-jump]')) {
      document.getElementById(`cat-${t.dataset.jump}`)?.scrollIntoView({ behavior: reduceMotion.matches ? 'auto' : 'smooth', block: 'start' });
      return;
    }
    if (t.matches('[data-print]')) { window.print(); return; }
    if (t.matches('[data-band]') && S.view?.cid) {
      const rec = S.view.rec;
      rec.band = t.dataset.band;
      store.touch(S.view.cid, S.view.wsId);
      const y = window.scrollY;
      await renderSheetHost(store.client(S.view.cid), byId[S.view.wsId], routeToken);
      window.scrollTo(0, y);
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
      if (c) await renderLibrary(c, routeToken);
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
      toast(`Restored ${res.clients} ${res.clients === 1 ? 'child' : 'children'} and ${res.records} ${res.records === 1 ? 'worksheet' : 'worksheets'}`);
    } catch (err) {
      toast(err.message || 'That file couldn’t be read.', 'error');
    }
    e.target.value = '';
  });
}

// ── Start ───────────────────────────────────────────────────────────
async function boot() {
  await store.init();
  bindGlobal();
  if (params.get('join') && !location.hash) history.replaceState(null, '', `${location.search}#/join`);
  let saved = null;
  try { saved = JSON.parse(sessionStorage.getItem('kite.live') || 'null'); } catch {}
  route();
  if (params.get('join')) {
    // Opening a join link means this tab is joining, not hosting.
    sessionStorage.removeItem('kite.live');
  } else if (saved?.code && saved.transport === TRANSPORT) {
    resumeCode = saved.code;
    S.admitted = new Set(saved.tokens || []);
    startSession(true);
  }
}

boot();
