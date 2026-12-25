// Renders a worksheet's blocks and wires up typing, drawing, checking, choosing and
// the games. Every change goes out through ctx.emit(op); the app applies it to the
// record and calls back into the controller (updateField, pad redraw) for local and
// remote edits alike.

import { findArea, areaPath } from './fill.js';
import { background, figure } from './art.js';

export const CRAYONS = [
  { c: '#1F2B4D', n: 'Pencil' }, { c: '#E5484D', n: 'Red' }, { c: '#F28C28', n: 'Orange' },
  { c: '#F7C531', n: 'Yellow' }, { c: '#3FA45B', n: 'Green' }, { c: '#2E9BDB', n: 'Blue' },
  { c: '#7C5CE0', n: 'Purple' }, { c: '#E0559A', n: 'Pink' }, { c: '#8A5A3B', n: 'Brown' },
];
// People come in many colors, so drawing yourself and your family needs these.
const SKIN = ['#FBE3D0', '#F3CBA5', '#DDA676', '#B97F50', '#8D5A34', '#5F3A20', '#3B2415', '#111111', '#8E96A8'];
const SIZES = [5, 12, 26];
const STAMP_SIZES = [56, 90, 140];
const STAMPS = ['⭐', '❤️', '😀', '😢', '😠', '😟', '😴', '🌈', '☀️', '🌧️', '⚡', '🐶', '🐱', '🦖', '🌸', '🏠', '👍', '🎵'];
export const MOODS = [{ e: '😀', t: 'Great' }, { e: '🙂', t: 'Good' }, { e: '😐', t: 'Okay' }, { e: '🙁', t: 'Not great' }, { e: '😢', t: 'Hard' }];
const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const THERMO = ['#7FC4EE', '#6BBBE0', '#69C08A', '#8CCB5E', '#C9CF45', '#F7C531', '#F6A93B', '#F28C28', '#EE6A3A', '#E5484D', '#D12F3E'];
const TOWER_CATS = {
  feelings: { name: 'Feelings', c: '#E0559A' }, me: { name: 'About me', c: '#F28C28' },
  people: { name: 'People', c: '#2E9BDB' }, fun: { name: 'Fun', c: '#3FA45B' }, wild: { name: 'Wild card', c: '#7C5CE0' },
};
const TOWER_MIX = ['feelings', 'me', 'people', 'fun', 'feelings', 'me', 'people', 'fun', 'wild'];
const TRAIL_KINDS = {
  feel: { name: 'Feelings', e: '💗', c: '#F6A5C8' }, think: { name: 'Thoughts', e: '💭', c: '#9AD0F2' },
  do: { name: 'Try it', e: '🤸', c: '#A5DDB0' }, share: { name: 'About us', e: '💬', c: '#FBC98A' },
  rest: { name: 'Rest cloud', e: '☁️', c: '#FFFFFF' }, lift: { name: 'Breeze', e: '🌬️', c: '#D9CCFB' },
};
// 28 spaces: start, 26 along the way, landing.
const TRAIL = ['start', 'share', 'feel', 'do', 'think', 'lift', 'share', 'feel', 'rest', 'do', 'think', 'share', 'feel', 'lift',
  'do', 'think', 'share', 'rest', 'feel', 'do', 'think', 'lift', 'share', 'feel', 'do', 'think', 'share', 'end'];
const BREATHS = [
  { name: 'Long out-breath', steps: [['in', 4], ['out', 6]] },
  { name: 'Square', steps: [['in', 4], ['hold', 4], ['out', 4], ['rest', 4]] },
];
const DG_KIND = { feeling: 'Feeling', coping: 'Coping skill', situation: 'Situation', thing: 'Picture' };

export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const sel = (k) => CSS.escape(k);
const canSpeak = 'speechSynthesis' in window;
let B = 'kid'; // age group of the worksheet being rendered

let speaking = '';
export function stopSpeaking() { if (canSpeak && speaking) { speaking = ''; speechSynthesis.cancel(); } }
// Tapping the same speaker again stops it.
export function speak(text) {
  if (!canSpeak) return;
  if (speaking === text && speechSynthesis.speaking) { stopSpeaking(); return; }
  speechSynthesis.cancel();
  speaking = text;
  const u = new SpeechSynthesisUtterance(text.replace(/[\u{1F300}-\u{1FAFF}☀-➿]/gu, ''));
  u.rate = 0.92;
  u.onend = () => { if (speaking === text) speaking = ''; };
  speechSynthesis.speak(u);
}

// Small deterministic random generator so every device shuffles the same way.
function rng(seed) {
  let a = (seed >>> 0) || 1;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function shuffle(list, seed) {
  const r = rng(seed);
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
const newSeed = () => 1 + Math.floor(Math.random() * 1e9);

const ICON = {
  speak: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9H4z" fill="currentColor"/><path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
  undo: '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M9 7H4V2M4.5 7A8 8 0 1 1 4 13" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  redo: '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M15 7h5V2M19.5 7A8 8 0 1 0 20 13" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  trash: '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  bucket: '<svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true"><path d="M19.6 13.2c1.3 2 2 3.2 2 4.2a2 2 0 0 1-4 0c0-1 .7-2.2 2-4.2z" fill="var(--pick)" stroke="#1F2B4D" stroke-width="1.4"/><path d="M10.2 4.2l8.6 8.6-7.4 7.4a2 2 0 0 1-2.8 0l-5.8-5.8a2 2 0 0 1 0-2.8z" fill="#fff" stroke="#1F2B4D" stroke-width="2" stroke-linejoin="round"/><path d="M3.6 13h15l-7.2 7.2a2 2 0 0 1-2.8 0l-5.8-5.8c-.4-.4-.4-1 .8-1.4z" fill="var(--pick)"/><path d="M10.2 4.2l8.6 8.6-7.4 7.4a2 2 0 0 1-2.8 0l-5.8-5.8a2 2 0 0 1 0-2.8zM10.2 4.2L7.6 1.6" fill="none" stroke="#1F2B4D" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/></svg>',
  eraser: '<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path d="M3 16l9-9 6 6-6 6H6z" fill="#F7A9C4" stroke="#1F2B4D" stroke-width="2" stroke-linejoin="round"/><path d="M12 7l3-3 6 6-3 3" fill="#fff" stroke="#1F2B4D" stroke-width="2" stroke-linejoin="round"/><path d="M12 20h9" stroke="#1F2B4D" stroke-width="2" stroke-linecap="round"/></svg>',
};

export const speakButton = (text) => (canSpeak
  ? `<button type="button" class="speak" data-say="${esc(text)}" aria-label="Read aloud" title="Read aloud">${ICON.speak}</button>` : '');
// Little kids get every question read aloud; teens get none.
const qSpeak = (text) => (B === 'little' && text ? speakButton(text) : '');

// ── Block templates ─────────────────────────────────────────────────
function textField(key, label, lines, placeholder, cls = '') {
  const id = `f-${key}`;
  const tag = lines > 1
    ? `<textarea id="${esc(id)}" class="ruled" rows="${lines}" style="--lines:${lines}" data-k="${esc(key)}" data-kind="text" placeholder="${esc(placeholder || '')}"></textarea>`
    : `<input id="${esc(id)}" class="ruled" type="text" data-k="${esc(key)}" data-kind="text" placeholder="${esc(placeholder || '')}" autocomplete="off">`;
  return `<div class="field ${cls}" data-wrap="${esc(key)}">
    ${label ? `<label class="q" for="${esc(id)}">${esc(label)}</label>${qSpeak(label)}` : ''}
    ${tag}<span class="lock-tag" aria-live="polite"></span></div>`;
}

const qLabel = (text, id = '') => `<div class="q" ${id ? `id="${esc(id)}"` : ''}>${esc(text)}${qSpeak(text)}</div>`;

function drawArea(key, aspect, bg, label) {
  return `<div class="draw-area" data-canvas="${esc(key)}" data-aspect="${aspect}">
    <div class="stage" style="aspect-ratio:${aspect}">${background(bg, aspect)}<canvas aria-label="${esc(label)} drawing area" role="img"></canvas></div>
    <div class="tools">
      <div class="crayon-box" role="group" aria-label="Crayon color">
        ${CRAYONS.map((c) => `<button type="button" class="crayon" style="--c:${c.c}" data-color="${c.c}" aria-pressed="false" aria-label="${c.n}" title="${c.n}"><span></span></button>`).join('')}
      </div>
      <div class="tool-group" role="group" aria-label="Size">
        ${SIZES.map((s, i) => `<button type="button" class="tool size" data-size="${i}" aria-pressed="${i === 1}" aria-label="${['Thin', 'Medium', 'Thick'][i]}"><span style="--d:${6 + i * 6}px"></span></button>`).join('')}
      </div>
      <div class="tool-group" role="group" aria-label="Tools">
        <button type="button" class="tool" data-tool="fill" aria-pressed="false" aria-label="Fill bucket" title="Fill bucket: tap an area to color it in">${ICON.bucket}</button>
        <button type="button" class="tool" data-tool="eraser" aria-pressed="false" aria-label="Eraser" title="Eraser">${ICON.eraser}</button>
        <button type="button" class="tool" data-tool="stamp" aria-pressed="false" aria-label="Stickers" title="Stickers"><span class="emoji-ico">⭐</span></button>
        <button type="button" class="tool" data-more aria-expanded="false" aria-label="Skin and hair colors" title="Skin and hair colors"><span class="skin-ico"></span></button>
        <button type="button" class="tool" data-act="undo" aria-label="Undo my last mark" title="Undo my last mark">${ICON.undo}</button>
        <button type="button" class="tool" data-act="redo" aria-label="Redo" title="Redo" disabled>${ICON.redo}</button>
        <button type="button" class="tool" data-act="clear" aria-label="Clear drawing" title="Clear drawing">${ICON.trash}</button>
      </div>
    </div>
    <div class="skin-tray" hidden role="group" aria-label="Skin and hair colors">${SKIN.map((c, i) => `<button type="button" class="swatch" style="--c:${c}" data-color="${c}" aria-pressed="false" aria-label="${i < 7 ? `Skin or hair color ${i + 1}` : i === 7 ? 'Black' : 'Gray'}"></button>`).join('')}</div>
    <div class="stamp-tray" hidden role="group" aria-label="Pick a sticker">${STAMPS.map((s, i) => `<button type="button" class="stamp" data-stamp="${s}" aria-pressed="${i === 0}">${s}</button>`).join('')}</div>
  </div>`;
}

const T = {
  prompt: (b, id) => `<div class="blk prompt" data-b="${id}"><p>${esc(b.text)}</p>${B === 'teen' ? '' : speakButton(b.text)}</div>`,

  heading: (b, id) => `<h2 class="blk heading" data-b="${id}">${esc(b.text)}</h2>`,

  callout: (b, id) => `<div class="blk callout ${esc(b.tone || 'info')}" data-b="${id}" role="note"><p>${esc(b.text)}</p></div>`,

  text: (b, id) => `<div class="blk" data-b="${id}">${textField(b.key, b.label, b.lines || 1, b.placeholder)}</div>`,

  fields: (b, id) => `<div class="blk fields" data-b="${id}" style="--cols:${b.cols || 2}">
    ${b.items.map((it) => textField(it.key, it.label, 1, it.placeholder)).join('')}</div>`,

  list: (b, id) => `<div class="blk list" data-b="${id}">
    ${qLabel(b.label)}
    <div class="list-items">${Array.from({ length: b.count }, (_, i) => {
      const lab = b.labels?.[i] || (b.numbered ? `${i + 1}.` : '');
      return `<div class="list-item">${lab ? `<span class="li-label">${esc(lab)}</span>` : '<span class="li-dot" aria-hidden="true"></span>'}
        ${textField(`${b.key}.${i}`, '', 1, b.placeholder, 'inline')}</div>`;
    }).join('')}</div></div>`,

  checklist: (b, id) => `<div class="blk checklist" data-b="${id}" style="--cols:${b.cols || 2}">
    ${qLabel(b.label)}
    <div class="checks">
      ${b.items.map((it, i) => `<label class="check">
        <input type="checkbox" data-k="${esc(`${b.key}.${i}`)}" data-kind="check">
        <span class="box" aria-hidden="true"></span>
        <span class="ct">${it.e ? `<span class="ce" aria-hidden="true">${it.e}</span>` : ''}${esc(it.t)}</span></label>`).join('')}
      ${Array.from({ length: b.own || 0 }, (_, j) => `<div class="check own">
        <label class="own-box"><input type="checkbox" data-k="${esc(`${b.key}.oc${j}`)}" data-kind="check" aria-label="Check my own idea ${j + 1}"><span class="box" aria-hidden="true"></span></label>
        ${textField(`${b.key}.ot${j}`, '', 1, 'My own idea', 'inline')}</div>`).join('')}
    </div></div>`,

  choice: (b, id) => `<div class="blk choice" data-b="${id}">
    ${qLabel(b.label, `q-${b.key}`)}
    <div class="chips ${b.options.some((o) => o.sub) ? 'tall' : ''}" role="group" aria-labelledby="q-${esc(b.key)}">
      ${b.options.map((o, i) => {
        const inner = `<span class="e" aria-hidden="true">${o.e}</span><span class="t">${esc(o.t)}</span>${o.sub ? `<span class="s">${esc(o.sub)}</span>` : ''}`;
        return b.multi
          ? `<button type="button" class="chip" data-k="${esc(`${b.key}.${i}`)}" data-kind="toggle" aria-pressed="false">${inner}</button>`
          : `<button type="button" class="chip" data-k="${esc(b.key)}" data-kind="choice" data-v="${i}" aria-pressed="false">${inner}</button>`;
      }).join('')}
    </div></div>`,

  sort: (b, id) => `<div class="blk sort" data-b="${id}">
    ${qLabel(b.label)}
    <div class="sort-rows">${b.items.map((text, i) => `<div class="sort-row" role="group" aria-label="${esc(text)}">
      <span class="sort-text">${esc(text)}${qSpeak(text)}</span>
      <span class="sort-opts">${b.options.map((o, j) => `<button type="button" class="sort-opt" data-k="${esc(`${b.key}.${i}`)}" data-kind="choice" data-v="${j}" aria-pressed="false"><span aria-hidden="true">${o.e}</span> ${esc(o.t)}</button>`).join('')}</span>
    </div>`).join('')}</div></div>`,

  bingo: (b, id) => `<div class="blk bingo" data-b="${id}" data-bingo="${esc(b.key)}" data-cols="${b.cols}">
    ${qLabel(b.label)}
    <div class="bingo-grid" style="--cols:${b.cols}">${b.items.map((it, i) => `<button type="button" class="bingo-cell" data-k="${esc(`${b.key}.${i}`)}" data-kind="toggle" aria-pressed="false"><span class="e" aria-hidden="true">${it.e}</span><span class="t">${esc(it.t)}</span></button>`).join('')}</div>
    <p class="bingo-win" aria-live="polite"></p></div>`,

  scale: (b, id) => {
    const ends = b.ends ? `<div class="scale-ends"><span>${esc(b.ends[0])}</span><span>${esc(b.ends[1])}</span></div>` : '';
    if (B === 'little') {
      // Little kids: five bubbles that grow, instead of numbers.
      return `<div class="blk scale" data-b="${id}">${qLabel(b.label, `q-${b.key}`)}
        <div class="bubbles" role="group" aria-labelledby="q-${esc(b.key)}">${[1, 2, 3, 4, 5].map((v) => `<button type="button" class="bubble" style="--s:${26 + v * 11}px" data-k="${esc(b.key)}" data-kind="scale" data-v="${v}" aria-pressed="false" aria-label="${v} of 5"></button>`).join('')}</div>${ends}</div>`;
    }
    const vals = [];
    for (let v = b.min; v <= b.max; v++) vals.push(v);
    if (b.style === 'thermo') {
      return `<div class="blk scale" data-b="${id}">${qLabel(b.label, `q-${b.key}`)}
        <div class="thermo" role="group" aria-labelledby="q-${esc(b.key)}">
          <span class="bulb" data-bulb="${esc(b.key)}" aria-hidden="true"></span>
          <div class="tube">${vals.map((v, i) => `<button type="button" class="seg" style="--c:${THERMO[Math.round(i * (THERMO.length - 1) / (vals.length - 1))]}" data-k="${esc(b.key)}" data-kind="scale" data-v="${v}" aria-pressed="false" aria-label="${v}"><span>${v}</span></button>`).join('')}</div>
        </div>${ends}</div>`;
    }
    return `<div class="blk scale" data-b="${id}">${qLabel(b.label, `q-${b.key}`)}
      <div class="dots" role="group" aria-labelledby="q-${esc(b.key)}">${vals.map((v) => `<button type="button" class="dot" data-k="${esc(b.key)}" data-kind="scale" data-v="${v}" aria-pressed="false">${v}</button>`).join('')}</div>${ends}</div>`;
  },

  draw: (b, id) => `<div class="blk draw" data-b="${id}">${qLabel(b.label)}${drawArea(b.key, b.aspect, b.bg, b.label)}</div>`,

  table: (b, id) => {
    const rows = Array.from({ length: b.rows }, (_, r) => r);
    const order = b.ladder ? rows.slice().reverse() : rows;
    const tmpl = (b.ladder ? '3.2rem ' : '') + b.cols.map((c) => (c.w || (c.type === 'text' ? 'minmax(8rem, 1fr)' : '6.5rem'))).join(' ');
    return `<div class="blk table ${b.ladder ? 'ladder' : ''}" data-b="${id}">
      ${qLabel(b.label)}
      <div class="tbl-scroll"><div class="tbl" style="grid-template-columns:${tmpl}" role="table">
        <div class="tr th" role="row">${b.ladder ? '<span role="columnheader" class="rung-h">Step</span>' : ''}${b.cols.map((c) => `<span role="columnheader">${esc(c.t)}</span>`).join('')}</div>
        ${order.map((r) => `<div class="tr" role="row">${b.ladder ? `<span class="rung" role="cell">${r + 1}</span>` : ''}${b.cols.map((c, ci) => {
          const k = `${b.key}.${r}.${ci}`;
          if (c.type === 'check') return `<span role="cell" class="td center"><label class="check solo"><input type="checkbox" data-k="${esc(k)}" data-kind="check" aria-label="${esc(c.t)}, row ${r + 1}"><span class="box" aria-hidden="true"></span></label></span>`;
          const num = c.type === 'num';
          return `<span role="cell" class="td"><span class="field inline" data-wrap="${esc(k)}"><input class="ruled ${num ? 'num' : ''}" type="text" ${num ? 'inputmode="numeric" maxlength="3"' : ''} data-k="${esc(k)}" data-kind="text" aria-label="${esc(c.t)}, row ${r + 1}" autocomplete="off"><span class="lock-tag"></span></span></span>`;
        }).join('')}</div>`).join('')}
      </div></div></div>`;
  },

  row: (b, id) => `<div class="blk-row" data-b="${id}">${b.blocks.map((c, j) => render(c, `${id}.${j}`)).join('')}</div>`,

  moodweek: (b, id) => `<div class="blk moodweek" data-b="${id}">${qLabel(b.label)}
    <div class="mw" role="table">
      ${DAYS.map((d, di) => `<div class="mw-row" role="row"><span class="mw-day" role="rowheader">${d}</span>
        <span class="mw-faces" role="group" aria-label="${d}">${MOODS.map((m, mi) => `<button type="button" class="face" data-k="${esc(`${b.key}.${di}`)}" data-kind="choice" data-v="${mi}" aria-pressed="false" aria-label="${m.t}" title="${m.t}">${m.e}</button>`).join('')}</span></div>`).join('')}
    </div></div>`,

  breathe: (b, id) => `<div class="blk breathe" data-b="${id}" data-rounds="${b.rounds || 5}">
    <div class="balloon-wrap"><svg class="balloon" viewBox="0 0 120 160" aria-hidden="true">
      <path d="M60,8 C92,8 108,36 108,62 C108,96 82,118 64,124 L60,124 C40,118 12,96 12,62 C12,36 28,8 60,8 Z" fill="#E0559A" stroke="#1F2B4D" stroke-width="3"/>
      <path d="M38,34 C30,42 28,52 29,60" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".7"/>
      <path d="M54,124 L66,124 L62,132 L58,132 Z" fill="#E0559A" stroke="#1F2B4D" stroke-width="2.5" stroke-linejoin="round"/>
      <path d="M60,132 C52,142 68,148 58,158" fill="none" stroke="#1F2B4D" stroke-width="2.5" stroke-linecap="round"/></svg></div>
    <div class="breathe-side">
      <p class="breathe-say" aria-live="polite">Press start, then breathe along with the balloon.</p>
      <p class="breathe-count"></p>
      ${B === 'little' ? '' : `<div class="breathe-kinds" role="group" aria-label="Breathing pattern">${BREATHS.map((p, i) => `<button type="button" class="vbtn" data-pattern="${i}" aria-pressed="${i === 0}">${p.name}</button>`).join('')}</div>`}
      <button type="button" class="btn primary" data-breathe>Start</button>
    </div></div>`,

  guided: (b, id) => `<div class="blk guided" data-b="${id}" data-guided>
    <div class="gd-face" aria-hidden="true">${b.steps[0].e}</div>
    <div class="gd-main">
      <p class="gd-count">${b.steps.length} steps, about ${Math.max(1, Math.round(b.steps.reduce((n, x) => n + x.s, 0) / 60))} minutes</p>
      <p class="gd-say" aria-live="polite">${esc(b.ready || 'Get comfortable, then press start.')}</p>
      <div class="gd-bar" aria-hidden="true"><span></span></div>
      <div class="game-actions"><button type="button" class="btn primary" data-gd="start">Start</button>
        <button type="button" class="btn" data-gd="next" hidden>Next step</button>
        ${canSpeak ? `<label class="gd-aloud"><input type="checkbox" data-gd-aloud ${B === 'little' ? 'checked' : ''}> Read each step aloud</label>` : ''}</div>
    </div></div>`,

  figure: (b, id) => `<div class="blk figure" data-b="${id}">${figure(b.art)}</div>`,

  drawguess: (b, id) => `<div class="blk game dg" data-b="${id}" data-game="drawguess" data-key="${esc(b.key)}">
    <div class="game-bar"><p class="game-status" aria-live="polite"></p><div class="game-actions"></div></div>
    <div class="dg-card"></div>
    ${drawArea(`${b.key}.canvas`, 1.5, 'blank', 'Draw and guess')}
    ${textField(`${b.key}.guess`, B === 'teen' ? 'Guess' : 'Your guess', 1, 'Type a guess')}
  </div>`,

  charades: (b, id) => `<div class="blk game dg" data-b="${id}" data-game="charades" data-key="${esc(b.key)}">
    <div class="game-bar"><p class="game-status" aria-live="polite"></p><div class="game-actions"></div></div>
    <div class="dg-card"></div>
  </div>`,

  trail: (b, id) => `<div class="blk game trail" data-b="${id}" data-game="trail" data-key="${esc(b.key)}">
    <div class="game-bar"><p class="game-status" aria-live="polite"></p><div class="game-actions"></div></div>
    <div class="trail-board"></div>
    <div class="tt-card trail-card" aria-live="polite"></div>
    <ul class="tt-legend">${Object.values(TRAIL_KINDS).map((k) => `<li><span style="--c:${k.c}"></span>${k.e} ${k.name}</li>`).join('')}</ul>
  </div>`,

  tower: (b, id) => `<div class="blk game tt" data-b="${id}" data-game="tower" data-key="${esc(b.key)}">
    <div class="tt-wrap">
      <div class="tower-col"><div class="tower" role="group" aria-label="Tower blocks"></div><p class="tt-rule hint"></p></div>
      <div class="tt-side">
        <div class="tt-card" aria-live="polite"></div>
        <ul class="tt-legend">${Object.values(TOWER_CATS).map((c) => `<li><span style="--c:${c.c}"></span>${c.name}</li>`).join('')}</ul>
        <div class="game-actions"></div>
      </div>
    </div>
  </div>`,

  match: (b, id) => `<div class="blk game fm" data-b="${id}" data-game="match" data-key="${esc(b.key)}">
    <div class="game-bar"><p class="game-status" aria-live="polite"></p><div class="game-actions"><button type="button" class="btn small" data-g="new">New game</button></div></div>
    <div class="fm-grid" style="--cols:${b.pairs.length * 2 > 12 ? 4 : b.pairs.length * 2 > 9 ? 4 : 3}"></div>
    <p class="fm-prompt" aria-live="polite"></p>
  </div>`,
};

function render(b, id) {
  const fn = T[b.type];
  return fn ? fn(b, id) : '';
}

// ── Drawing ─────────────────────────────────────────────────────────
class DrawPad {
  constructor(root, key, aspect, ctx) {
    this.root = root; this.key = key; this.ctx = ctx;
    this.W = 1000; this.H = Math.round(1000 / aspect);
    this.stage = root.querySelector('.stage');
    this.canvas = root.querySelector('canvas');
    this.g = this.canvas.getContext('2d');
    this.color = CRAYONS.find((c) => c.c === ctx.me.color)?.c || CRAYONS[0].c;
    this.size = 1; this.tool = 'pen'; this.stampChar = STAMPS[0];
    this.cur = null;
    this.redoStack = [];
    this.bindTools();
    this.bindPointer();
    this.ro = new ResizeObserver(() => this.resize());
    this.ro.observe(this.stage);
  }

  get strokes() {
    const r = this.ctx.rec();
    return (r.strokes[this.key] ||= []);
  }

  resize() {
    const w = this.stage.clientWidth;
    if (!w) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    this.canvas.width = Math.round(w * dpr);
    this.canvas.height = Math.round(w * dpr * this.H / this.W);
    this.scale = (w * dpr) / this.W;
    this.redraw();
  }

  redraw() {
    const g = this.g;
    this.layers = null;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, this.canvas.width, this.canvas.height);
    g.setTransform(this.scale, 0, 0, this.scale, 0, 0);
    const list = this.strokes;
    let from = 0; // nothing before the last "clear" shows
    for (let i = list.length - 1; i >= 0; i--) if (list[i].wipe) { from = i + 1; break; }
    for (let i = from; i < list.length; i++) this.paint(list[i], 0);
  }

  drawFrom(id, fromPt) {
    const s = this.strokes.find((x) => x.id === id);
    if (!s || !this.scale) return;
    this.g.setTransform(this.scale, 0, 0, this.scale, 0, 0);
    this.layers?.fills.setTransform(this.scale, 0, 0, this.scale, 0, 0);
    this.layers?.lines.setTransform(this.scale, 0, 0, this.scale, 0, 0);
    this.paint(s, fromPt);
  }

  paint(s, fromPt) {
    if (s.f) { this.paintFill(s); return; }
    this.mark(this.g, s, fromPt);
    if (this.layers) {
      this.mark(this.layers.lines, s, fromPt);
      if (s.e) this.mark(this.layers.fills, s, fromPt); // the eraser takes off color too
    }
  }

  // Fills live on their own layer under the lines, so a new color fully covers the old
  // one and tucks under the crayon edge. The layers are only made once there's a fill.
  paintFill(s) {
    const { width, height } = this.canvas;
    const layer = () => { const c = document.createElement('canvas'); c.width = width; c.height = height; return c.getContext('2d'); };
    if (!this.layers) {
      this.layers = { fills: layer(), lines: layer() };
      this.layers.lines.drawImage(this.canvas, 0, 0);
    }
    const { fills, lines } = this.layers;
    const path = areaPath(s.f);
    fills.setTransform(this.scale, 0, 0, this.scale, 0, 0);
    lines.setTransform(this.scale, 0, 0, this.scale, 0, 0);
    fills.fillStyle = s.c; fills.strokeStyle = s.c;
    fills.lineWidth = 5; fills.lineJoin = 'round';
    fills.fill(path, 'evenodd'); fills.stroke(path);
    lines.save();
    lines.globalCompositeOperation = 'destination-out'; // crayon being colored over
    lines.fill(path, 'evenodd');
    lines.restore();
    const g = this.g;
    g.save();
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, width, height);
    g.drawImage(fills.canvas, 0, 0); g.drawImage(lines.canvas, 0, 0);
    g.restore();
  }

  mark(g, s, fromPt) {
    if (s.s) {
      g.save();
      g.globalCompositeOperation = 'source-over';
      g.font = `${s.size}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`;
      g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(s.s, s.x, s.y);
      g.restore();
      return;
    }
    if (!s.p) return;
    const p = s.p; const n = p.length / 2;
    g.save();
    g.globalCompositeOperation = s.e ? 'destination-out' : 'source-over';
    g.strokeStyle = s.c; g.fillStyle = s.c;
    g.lineWidth = s.w; g.lineCap = 'round'; g.lineJoin = 'round';
    if (n === 1) {
      g.beginPath(); g.arc(p[0], p[1], s.w / 2, 0, Math.PI * 2); g.fill();
    } else {
      const start = Math.max(0, Math.min(fromPt, n - 2));
      g.beginPath(); g.moveTo(p[start * 2], p[start * 2 + 1]);
      for (let i = start + 1; i < n; i++) g.lineTo(p[i * 2], p[i * 2 + 1]);
      g.stroke();
    }
    g.restore();
  }

  // The printed outlines as a picture, without labels or the dotted grid, so color
  // stops at lines but runs behind words.
  printed() {
    this.printedImg ||= new Promise((resolve) => {
      const svg = this.stage.querySelector('svg.bg');
      if (!svg?.childElementCount) { resolve(null); return; }
      const copy = svg.cloneNode(true);
      copy.querySelectorAll('text, [fill^="url("]').forEach((el) => el.remove());
      copy.setAttribute('width', this.W); copy.setAttribute('height', this.H);
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(new XMLSerializer().serializeToString(copy))}`;
    });
    return this.printedImg;
  }

  async fillAt(id, x, y) {
    const img = await this.printed();
    if (!this.canvas.width) return;
    const { W, H, color } = this;
    // Already this color here, so there's nothing to do (a double tap, usually).
    const px = this.g.getImageData(Math.min(this.canvas.width - 1, Math.round(x * this.scale)), Math.min(this.canvas.height - 1, Math.round(y * this.scale)), 1, 1).data;
    if (px[3] === 255 && [1, 3, 5].every((i, n) => Math.abs(parseInt(color.slice(i, i + 2), 16) - px[n]) < 3)) return;
    const flat = document.createElement('canvas');
    flat.width = W; flat.height = H;
    const g = flat.getContext('2d', { willReadFrequently: true });
    g.fillStyle = '#fff'; g.fillRect(0, 0, W, H);
    if (img) g.drawImage(img, 0, 0, W, H);
    g.globalCompositeOperation = 'multiply';
    g.drawImage(this.canvas, 0, 0, W, H);
    const f = findArea(g.getImageData(0, 0, W, H).data, W, H, x, y);
    if (!f) return;
    this.ctx.emit({ type: 'fill', canvas: this.key, stroke: { id, by: this.ctx.me.id, c: color, f } });
  }

  pos(e) {
    const r = this.canvas.getBoundingClientRect();
    return [
      Math.round(Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)) * this.W),
      Math.round(Math.max(0, Math.min(1, (e.clientY - r.top) / r.height)) * this.H),
    ];
  }

  bindPointer() {
    const cv = this.canvas;
    cv.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      if (this.cur) return; // a second finger or a resting palm
      e.preventDefault();
      this.redoStack = []; this.syncRedo();
      const [x, y] = this.pos(e);
      const id = this.newId();
      if (this.tool === 'stamp') {
        this.ctx.emit({ type: 'stamp', canvas: this.key, stroke: { id, by: this.ctx.me.id, s: this.stampChar, x, y, size: STAMP_SIZES[this.size] } });
        return;
      }
      if (this.tool === 'fill') { this.fillAt(id, x, y); return; }
      cv.setPointerCapture?.(e.pointerId);
      const eraser = this.tool === 'eraser';
      this.cur = { id, pointer: e.pointerId };
      this.ctx.emit({
        type: 'stroke-start', canvas: this.key,
        stroke: { id, by: this.ctx.me.id, c: this.color, w: eraser ? SIZES[this.size] * 3 : SIZES[this.size], e: eraser ? 1 : 0, p: [x, y] },
      });
    });
    const move = (e) => {
      if (!this.cur || e.pointerId !== this.cur.pointer) return;
      const events = e.getCoalescedEvents ? e.getCoalescedEvents() : [e];
      const pts = [];
      for (const ev of (events.length ? events : [e])) pts.push(...this.pos(ev));
      this.ctx.emit({ type: 'stroke-pts', canvas: this.key, id: this.cur.id, p: pts });
    };
    const end = (e) => {
      if (!this.cur || e.pointerId !== this.cur.pointer) return;
      this.ctx.emit({ type: 'stroke-end', canvas: this.key, id: this.cur.id });
      this.cur = null;
    };
    cv.addEventListener('pointermove', move);
    cv.addEventListener('pointerup', end);
    cv.addEventListener('pointercancel', end);
    cv.addEventListener('lostpointercapture', end);
  }

  bindTools() {
    const r = this.root;
    const crayons = r.querySelectorAll('.crayon, .swatch');
    const skinTray = r.querySelector('.skin-tray');
    const moreBtn = r.querySelector('[data-more]');
    moreBtn.addEventListener('click', () => { skinTray.hidden = !skinTray.hidden; moreBtn.setAttribute('aria-expanded', String(!skinTray.hidden)); });
    const setColor = (c) => {
      this.color = c;
      r.style.setProperty('--pick', c); // the paint in the bucket
      crayons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.color === c && (this.tool === 'pen' || this.tool === 'fill'))));
    };
    const setTool = (t) => {
      this.tool = t;
      r.querySelectorAll('[data-tool]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.tool === t)));
      r.querySelector('.stamp-tray').hidden = t !== 'stamp';
      this.stage.dataset.tool = t;
      if (t === 'fill') this.printed(); // have it ready for the first tap
      setColor(this.color);
    };
    crayons.forEach((b) => b.addEventListener('click', () => { if (this.tool !== 'fill') setTool('pen'); setColor(b.dataset.color); }));
    r.querySelectorAll('[data-size]').forEach((b) => b.addEventListener('click', () => {
      this.size = +b.dataset.size;
      r.querySelectorAll('[data-size]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    }));
    r.querySelectorAll('[data-tool]').forEach((b) => b.addEventListener('click', () => setTool(this.tool === b.dataset.tool ? 'pen' : b.dataset.tool)));
    r.querySelectorAll('[data-stamp]').forEach((b) => b.addEventListener('click', () => {
      this.stampChar = b.dataset.stamp;
      r.querySelectorAll('[data-stamp]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    }));
    this.redoBtn = r.querySelector('[data-act="redo"]');
    r.querySelector('[data-act="undo"]').addEventListener('click', () => {
      const mine = this.strokes.filter((s) => s.by === this.ctx.me.id);
      const last = mine[mine.length - 1];
      if (!last) return;
      this.redoStack.push(JSON.parse(JSON.stringify(last)));
      this.ctx.emit({ type: 'undo', canvas: this.key, id: last.id });
      this.syncRedo();
    });
    this.redoBtn.addEventListener('click', () => {
      const s = this.redoStack.pop();
      if (s?.wipe) this.ctx.emit({ type: 'clear', canvas: this.key, id: s.id, by: s.by });
      else if (s?.s) this.ctx.emit({ type: 'stamp', canvas: this.key, stroke: s });
      else if (s?.f) this.ctx.emit({ type: 'fill', canvas: this.key, stroke: s });
      else if (s) {
        this.ctx.emit({ type: 'stroke-start', canvas: this.key, stroke: { ...s, p: s.p.slice(0, 2) } });
        for (let i = 2; i < s.p.length; i += 4000) this.ctx.emit({ type: 'stroke-pts', canvas: this.key, id: s.id, p: s.p.slice(i, i + 4000) });
        this.ctx.emit({ type: 'stroke-end', canvas: this.key, id: s.id });
      }
      this.syncRedo();
    });
    // Clearing can be undone, so it doesn't need an "are you sure".
    r.querySelector('[data-act="clear"]').addEventListener('click', () => {
      if (!this.strokes.length || this.strokes[this.strokes.length - 1].wipe) return;
      this.redoStack = []; this.syncRedo();
      this.ctx.emit({ type: 'clear', canvas: this.key, id: this.newId(), by: this.ctx.me.id });
    });
    setTool('pen');
  }

  newId() { return `${this.ctx.me.id.slice(0, 6)}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`; }
  syncRedo() { if (this.redoBtn) this.redoBtn.disabled = !this.redoStack.length; }

  destroy() { this.ro.disconnect(); }
}

// ── Breathing guide and guided steps ────────────────────────────────
// Both run on every screen in a live session: starting or stopping one tells the
// others through ctx.act, and each screen keeps its own time from there.
const BREATH_SAY = {
  in: 'Breathe in through your nose…', out: 'Breathe out slowly, like letting air out of a balloon…',
  hold: 'Hold it gently…', rest: 'Rest before the next breath…',
};
function bindBreathe(root, ctx) {
  const btn = root.querySelector('[data-breathe]');
  const say = root.querySelector('.breathe-say');
  const count = root.querySelector('.breathe-count');
  const balloon = root.querySelector('.balloon');
  const kinds = root.querySelectorAll('[data-pattern]');
  const ROUNDS = +root.dataset.rounds || 5;
  const id = root.dataset.b;
  let timers = [];
  let running = false;
  let pattern = 0;
  const setPattern = (i) => { pattern = BREATHS[i] ? i : 0; kinds.forEach((k) => k.setAttribute('aria-pressed', String(+k.dataset.pattern === pattern))); };
  const stop = (msg) => {
    timers.forEach(clearTimeout); timers = []; running = false;
    btn.textContent = 'Start again';
    balloon.style.transitionDuration = '1.2s';
    balloon.style.transform = 'scale(.62)';
    say.textContent = msg || 'Press start, then breathe along with the balloon.';
    count.textContent = '';
  };
  const run = () => {
    timers.forEach(clearTimeout); timers = [];
    running = true; btn.textContent = 'Stop';
    let t = 0;
    for (let r = 0; r < ROUNDS; r++) {
      for (const [kind, secs] of BREATHS[pattern].steps) {
        timers.push(setTimeout(() => {
          say.textContent = BREATH_SAY[kind];
          if (kind === 'in' || kind === 'out') {
            balloon.style.transitionDuration = `${secs}s`;
            balloon.style.transform = kind === 'in' ? 'scale(1)' : 'scale(.62)';
          }
        }, t));
        for (let i = 1; i <= secs; i++) timers.push(setTimeout(() => { count.textContent = String(kind === 'out' ? secs - i + 1 : i); }, t + (i - 1) * 1000));
        t += secs * 1000;
      }
    }
    timers.push(setTimeout(() => stop(`Nice breathing! ${ROUNDS} slow breaths. How does your body feel?`), t));
  };
  balloon.style.transform = 'scale(.62)';
  btn.addEventListener('click', () => {
    if (running) { stop(); ctx.act?.(id, 'stop'); } else { run(); ctx.act?.(id, 'go', pattern); }
  });
  kinds.forEach((k) => k.addEventListener('click', () => {
    setPattern(+k.dataset.pattern);
    if (running) { run(); ctx.act?.(id, 'go', pattern); }
  }));
  return {
    id,
    act: (a, i) => { if (a === 'go') { setPattern(i); run(); } else if (running) stop(); },
    destroy: () => timers.forEach(clearTimeout),
  };
}

function bindGuided(root, b, ctx) {
  const id = root.dataset.b;
  const face = root.querySelector('.gd-face');
  const say = root.querySelector('.gd-say');
  const countEl = root.querySelector('.gd-count');
  const bar = root.querySelector('.gd-bar span');
  const startBtn = root.querySelector('[data-gd=start]');
  const nextBtn = root.querySelector('[data-gd=next]');
  const aloud = root.querySelector('[data-gd-aloud]');
  let timer = 0; let at = -1;
  const finish = (msg) => {
    clearTimeout(timer); at = -1; stopSpeaking();
    startBtn.textContent = 'Start again'; nextBtn.hidden = true;
    bar.style.transitionDuration = '0s'; bar.style.width = '0';
    face.textContent = b.steps[0].e; face.classList.remove('squeeze');
    say.textContent = msg; countEl.textContent = '';
  };
  const go = (i) => {
    clearTimeout(timer);
    if (i >= b.steps.length) return finish(b.done || 'All done. How does your body feel now?');
    at = i;
    const st = b.steps[i];
    startBtn.textContent = 'Stop'; nextBtn.hidden = false;
    face.textContent = st.e; face.classList.toggle('squeeze', !!st.tight);
    say.textContent = st.t; countEl.textContent = `Step ${i + 1} of ${b.steps.length}`;
    bar.style.transitionDuration = '0s'; bar.style.width = '0';
    void bar.offsetWidth;
    bar.style.transitionDuration = `${st.s}s`; bar.style.width = '100%';
    if (aloud?.checked) { stopSpeaking(); speak(st.t); }
    timer = setTimeout(() => go(i + 1), st.s * 1000);
    return undefined;
  };
  startBtn.addEventListener('click', () => {
    if (at >= 0) { finish('Stopped. Start again whenever you’re ready.'); ctx.act?.(id, 'stop'); } else { go(0); ctx.act?.(id, 'go', 0); }
  });
  nextBtn.addEventListener('click', () => { const i = at + 1; go(i); ctx.act?.(id, 'go', i); });
  return { id, act: (a, i) => { if (a === 'go') go(i); else if (at >= 0) finish('Stopped. Start again whenever you’re ready.'); }, destroy: () => clearTimeout(timer) };
}

// ── Games ───────────────────────────────────────────────────────────
// Game state lives in ordinary fields under the game's key, so it syncs and saves
// like any answer. Each game re-renders from the record when its fields change.

function gameDrawGuess(el, b, ctx, set) {
  const key = b.key;
  const acting = b.type === 'charades';
  const statusEl = el.querySelector('.game-status');
  const actions = el.querySelector('.game-actions');
  const cardEl = el.querySelector('.dg-card');
  let peeking = false;
  const f = () => ctx.rec().fields;

  const nextRound = () => {
    const fields = f();
    const round = fields[`${key}.round`] || 0;
    const ids = ctx.peers().map((p) => p.id);
    const cur = fields[`${key}.drawer`];
    let drawer = ctx.me.id;
    if (round > 0 && ids.length > 1) drawer = ids[(Math.max(0, ids.indexOf(cur)) + 1) % ids.length];
    let card;
    do { card = Math.floor(Math.random() * b.deck.length); } while (b.deck.length > 1 && card === fields[`${key}.card`]);
    if (!acting) { ctx.emit({ type: 'clear', canvas: `${key}.canvas`, hard: true }); set(`${key}.guess`, null); }
    set(`${key}.shown`, false);
    set(`${key}.drawer`, drawer);
    set(`${key}.card`, card);
    set(`${key}.round`, round + 1);
  };

  el.addEventListener('click', (e) => {
    const t = e.target.closest('[data-g]');
    if (!t) return;
    if (t.dataset.g === 'start' || t.dataset.g === 'next') nextRound();
    else if (t.dataset.g === 'show') set(`${key}.shown`, true);
    else if (t.dataset.g === 'got') { set(`${key}.got`, (f()[`${key}.got`] || 0) + 1); set(`${key}.shown`, true); }
    else if (t.dataset.g === 'peek') { peeking = !peeking; renderNow(); }
  });

  function renderNow() {
    const fields = f();
    const round = fields[`${key}.round`] || 0;
    const card = b.deck[fields[`${key}.card`]];
    const drawer = fields[`${key}.drawer`];
    const shown = !!fields[`${key}.shown`];
    const peers = ctx.peers();
    const solo = peers.length < 2;
    const iDraw = solo || drawer === ctx.me.id;
    const drawerName = peers.find((p) => p.id === drawer)?.name || 'The drawer';
    if (!round || !card) {
      statusEl.textContent = acting ? 'Pick a secret card to start.' : 'Draw a secret card to start.';
      actions.innerHTML = `<button type="button" class="btn primary small" data-g="start">${acting ? 'Pick a card' : 'Draw a card'}</button>`;
      cardEl.innerHTML = '';
      return;
    }
    const doing = acting ? 'acting' : 'drawing';
    const got = fields[`${key}.got`] || 0;
    statusEl.textContent = `${solo ? `Round ${round}. Take turns ${doing}.` : iDraw ? `Round ${round}: you’re ${doing}.` : `Round ${round}: ${drawerName} is ${doing}.`}${got ? ` ${got} guessed together!` : ''}`;
    actions.innerHTML = shown
      ? '<button type="button" class="btn primary small" data-g="next">Next round</button>'
      : '<button type="button" class="btn small primary" data-g="got">Guessed it!</button><button type="button" class="btn small" data-g="show">Show the answer</button>';
    if (shown) {
      const prompt = (b.prompts?.[card.k] || '').replaceAll('{w}', card.w.toLowerCase());
      cardEl.innerHTML = `<div class="dg-reveal"><span class="dg-kind">${esc(DG_KIND[card.k] || 'Card')}</span>
        <strong class="dg-word">${card.e ? `<span aria-hidden="true">${card.e}</span> ` : ''}${esc(card.w)}</strong>
        ${prompt ? `<p class="dg-talk">${esc(prompt)}${B === 'teen' ? '' : speakButton(prompt)}</p>` : ''}</div>`;
    } else if (iDraw) {
      const visible = solo ? peeking : true;
      cardEl.innerHTML = `<div class="dg-secret mine"><span class="dg-kind">Your secret card</span>
        ${visible ? `<strong class="dg-word">${card.e ? `<span aria-hidden="true">${card.e}</span> ` : ''}${esc(card.w)}</strong>` : '<strong class="dg-word hidden-word">• • • • •</strong>'}
        ${solo ? `<button type="button" class="btn small" data-g="peek" aria-pressed="${peeking}">${peeking ? 'Hide card' : 'Peek at card'}</button>` : ''}
        <span class="hint">${acting ? 'Act it out with your face and body. No talking!' : 'Draw it without words or letters.'}</span></div>`;
    } else {
      cardEl.innerHTML = `<div class="dg-secret"><span class="dg-kind">Secret card</span><strong class="dg-word">🤫</strong>
        <span class="hint">${esc(drawerName)} has a secret card. What are they ${doing}?</span></div>`;
    }
  }
  let raf = 0;
  const renderSoon = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(renderNow); };
  return { render: renderSoon, renderNow, onField: (k) => { if (k === `${key}.round`) peeking = false; renderSoon(); } };
}

// Talk Tower follows stacking rules instead of chance. Rows of three blocks
// alternate direction. A row holds up everything above it only while the
// combined weight above sits over the blocks it still has: keeping the middle
// block, or both outside blocks, is enough; a lone edge block or an empty row
// is not. Pulled blocks go on top, like the real game.
const TOWER_U = 30;          // pixels per block width
const TOWER_H = 0.62;        // block height, in block widths
const ISO_C = 0.866;
const ISO_S = 0.5;

function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => Math.round(amt >= 0 ? v + (255 - v) * amt : v * (1 + amt)));
  return `rgb(${ch.join(',')})`;
}

// For every row, compare the centre of the weight above it with the span of
// the blocks it still has. Returns the first row that gives way, or how close
// the tower came (risk 0 = centred, 1 = at the edge).
export function analyzeTower(rows) {
  let worst = { risk: 0, row: -1, dir: 0 };
  for (let r = 0; r < rows.length - 1; r++) {
    let mass = 0;
    let moment = 0;
    for (let k = r + 1; k < rows.length; k++) {
      const sameDirection = (k - r) % 2 === 0; // blocks across this row's direction sit centred
      rows[k].forEach((blk, p) => { if (blk != null) { mass++; if (sameDirection) moment += p - 1; } });
    }
    if (!mass) continue;
    const present = [0, 1, 2].filter((p) => rows[r][p] != null);
    if (!present.length) return { fallen: true, kind: 'empty', row: r, dir: 0 };
    const lo = Math.min(...present) - 1.5;
    const hi = Math.max(...present) - 0.5;
    const c = moment / mass;
    const mid = (lo + hi) / 2;
    const dir = c < mid ? -1 : 1;
    if (c <= lo + 1e-9 || c >= hi - 1e-9) {
      return { fallen: true, kind: present.length === 1 && present[0] !== 1 ? 'edge' : 'lean', row: r, dir, edge: dir < 0 ? lo : hi };
    }
    const risk = Math.abs(c - mid) / ((hi - lo) / 2);
    if (risk > worst.risk) worst = { risk, row: r, dir, edge: dir < 0 ? lo : hi };
  }
  return { fallen: false, ...worst };
}

// Fallen blocks drop straight down onto the table: gravity, a small settle, done.
function dropBlocks(towerEl) {
  const blocks = [...towerEl.querySelectorAll('.fallen-block')];
  if (!blocks.length || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  blocks.forEach((g) => {
    const fx = +g.dataset.fx; const fy = +g.dataset.fy;
    const ms = Math.round(260 + Math.sqrt(Math.max(0, -fy)) * 34);
    g.animate([
      { transform: `translate(${fx}px, ${fy}px)`, easing: 'cubic-bezier(.45, 0, .9, .55)' },
      { transform: 'translate(0, 0)', offset: 0.88, easing: 'ease-out' },
      { transform: 'translate(0, -3px)', offset: 0.94, easing: 'ease-in' },
      { transform: 'translate(0, 0)' },
    ], { duration: ms, delay: +g.dataset.order * 45, fill: 'backwards' });
  });
}

function gameTower(el, b, ctx, set) {
  const key = b.key;
  const N = 18;
  const towerEl = el.querySelector('.tower');
  const ruleEl = el.querySelector('.tt-rule');
  const cardEl = el.querySelector('.tt-card');
  const actions = el.querySelector('.game-actions');
  const f = () => ctx.rec().fields;
  let note = '';
  let lastSig = '';
  let refocus = null; // keyboard players keep their place after a pull

  const initial = () => Array.from({ length: N / 3 }, (_, r) => [r * 3, r * 3 + 1, r * 3 + 2]);
  const encode = (rows) => rows.map((row) => row.map((x) => (x == null ? '.' : x.toString(36))).join('')).join('|');
  const decode = (s) => (typeof s === 'string' && /^[0-9a-h.|]+$/.test(s)
    ? s.split('|').map((row) => [...row].map((ch) => (ch === '.' ? null : parseInt(ch, 36))))
    : initial());
  const catsFor = (seed) => { const r = rng(seed); return Array.from({ length: N }, () => TOWER_MIX[Math.floor(r() * TOWER_MIX.length)]); };
  const decksFor = (seed) => {
    const d = {};
    Object.keys(b.questions).forEach((c, i) => { d[c] = shuffle(b.questions[c], seed + i * 101); });
    return d;
  };
  const questionFor = (seed, id, n) => {
    const cat = catsFor(seed)[id];
    const list = decksFor(seed)[cat] || [];
    return { cat, q: list.length ? list[(n + id) % list.length] : '' };
  };
  const blocked = (rows, r) => {
    const top = rows.length - 1;
    if (r === top) return 'top';
    if (r === top - 1 && rows[top].some((x) => x == null)) return 'below';
    return '';
  };

  function pull(id) {
    const fields = f();
    if (fields[`${key}.fallen`]) return;
    const rows = decode(fields[`${key}.s`]);
    const r = rows.findIndex((row) => row.includes(id));
    if (r < 0) return;
    const why = blocked(rows, r);
    if (why) { note = why; renderNow(true); return; }
    note = '';
    rows[r][rows[r].indexOf(id)] = null;
    refocus = rows[r].find((x) => x != null) ?? id;
    let result = analyzeTower(rows); // can it stand with the block out?
    if (!result.fallen) {
      const top = rows[rows.length - 1];
      if (top.every((x) => x != null)) rows.push([null, id, null]);
      else top[[1, 0, 2].find((p) => top[p] == null)] = id;
      result = analyzeTower(rows); // and with it placed on top?
    }
    const n = fields[`${key}.n`] || 0;
    set(`${key}.s`, encode(rows));
    set(`${key}.last`, id);
    set(`${key}.n`, n + 1);
    if (result.fallen) {
      set(`${key}.why`, `${result.kind}:${result.row}:${result.dir}`);
      set(`${key}.fallen`, true);
    }
  }

  el.addEventListener('click', (e) => {
    const blk = e.target.closest('[data-brick]');
    if (blk) { pull(+blk.dataset.brick); return; }
    const g = e.target.closest('[data-g]');
    if (g?.dataset.g === 'rebuild') {
      note = '';
      set(`${key}.s`, null);
      set(`${key}.last`, null);
      set(`${key}.n`, null);
      set(`${key}.why`, null);
      set(`${key}.fallen`, false);
      set(`${key}.seed`, newSeed());
    }
  });
  el.addEventListener('keydown', (e) => {
    const blk = e.target.closest?.('[data-brick]');
    if (blk && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); pull(+blk.dataset.brick); }
  });

  function towerSVG(rows, cats, fallen, whyCode) {
    const R = rows.length;
    const U = TOWER_U;
    const TABLE = 3.6; // half-width of the table top, in block widths
    const W = Math.round(2 * TABLE * 2 * ISO_C * U + 24);
    const cx = W / 2;
    const cy = 18 + Math.max(1.5 * U + R * TOWER_H * U, TABLE * U);
    const H = Math.round(cy + TABLE * U + 0.35 * U + 14);
    const P = (x, y, z) => [cx + (x - z) * ISO_C * U, cy + (x + z) * ISO_S * U - y * U];
    const pt = (x, y, z) => P(x, y, z).map((v) => v.toFixed(1)).join(',');
    const box = (x0, x1, y0, y1, z0, z1, color, attrs = '') => `<g ${attrs}>
      <polygon points="${[pt(x0, y0, z1), pt(x1, y0, z1), pt(x1, y1, z1), pt(x0, y1, z1)].join(' ')}" fill="${shade(color, -0.04)}"/>
      <polygon points="${[pt(x1, y0, z0), pt(x1, y1, z0), pt(x1, y1, z1), pt(x1, y0, z1)].join(' ')}" fill="${shade(color, 0.16)}"/>
      <polygon points="${[pt(x0, y1, z0), pt(x1, y1, z0), pt(x1, y1, z1), pt(x0, y1, z1)].join(' ')}" fill="${shade(color, 0.42)}"/></g>`;
    // Footprint of a block: even rows run along x, odd rows along z.
    const extent = (r, p) => {
      const off = p - 1;
      return r % 2 === 0 ? { x0: -1.48, x1: 1.48, z0: off - 0.47, z1: off + 0.47 } : { x0: off - 0.47, x1: off + 0.47, z0: -1.48, z1: 1.48 };
    };

    const state = analyzeTower(rows);
    let breakRow = -1; let tipDeg = 0; let pivot = [cx, cy]; let axis = 'x'; let dir = 1;
    if (fallen && whyCode) {
      const [kind, rowS, dirS] = String(whyCode).split(':');
      breakRow = +rowS;
      if (kind === 'empty') { axis = 'x'; dir = 1; } else { axis = breakRow % 2 === 0 ? 'z' : 'x'; dir = +dirS || 1; }
    } else if (!fallen && state.risk > 0.35 && state.row >= 0) {
      breakRow = state.row;
      const alongZ = breakRow % 2 === 0;
      pivot = P(0, (breakRow + 1) * TOWER_H, 0);
      tipDeg = (alongZ ? -state.dir : state.dir) * (0.8 + Math.min(4, (state.risk - 0.35) * 8));
    }

    const top = R - 1;
    const items = []; // tower blocks, in build order: bottom row up, back to front
    const pile = [];  // fallen blocks: { layer, depth, svg }
    const blockAttrs = (id, r, p, locked) => {
      const where = r % 2 === 0 ? ['back', 'middle', 'front'][p] : ['left', 'middle', 'right'][p];
      const label = `${TOWER_CATS[cats[id]].name} block, row ${r + 1}, ${where}${locked && !fallen ? ', can’t be pulled yet' : ''}`;
      return `class="tblock ${locked ? 'locked' : ''}" data-brick="${id}" role="button" tabindex="${fallen ? -1 : 0}" aria-label="${esc(label)}"`;
    };

    // The table, with the remaining height of the tower stump recorded for landing.
    const CELL = 0.25;
    const N_CELLS = Math.round((2 * TABLE) / CELL);
    const heights = new Float32Array(N_CELLS * N_CELLS);
    const cellRange = (a0, a1) => [Math.max(0, Math.floor((a0 + TABLE) / CELL)), Math.min(N_CELLS - 1, Math.ceil((a1 + TABLE) / CELL) - 1)];
    const stamp = (e, yTop) => {
      const [i0, i1] = cellRange(e.x0, e.x1); const [k0, k1] = cellRange(e.z0, e.z1);
      for (let i = i0; i <= i1; i++) for (let k = k0; k <= k1; k++) heights[i * N_CELLS + k] = Math.max(heights[i * N_CELLS + k], yTop);
    };
    const restOn = (e) => {
      const [i0, i1] = cellRange(e.x0, e.x1); const [k0, k1] = cellRange(e.z0, e.z1);
      let h = 0;
      for (let i = i0; i <= i1; i++) for (let k = k0; k <= k1; k++) h = Math.max(h, heights[i * N_CELLS + k]);
      return h;
    };

    let upper = '';
    for (let r = 0; r <= top; r++) {
      rows[r].forEach((id, p) => {
        if (id == null) return;
        const e = extent(r, p);
        const y0 = r * TOWER_H + 0.015; const y1 = (r + 1) * TOWER_H - 0.015;
        const c = TOWER_CATS[cats[id]].c;
        if (!fallen || r <= breakRow) {
          const g = box(e.x0, e.x1, y0, y1, e.z0, e.z1, c, blockAttrs(id, r, p, fallen || !!blocked(rows, r)));
          if (!fallen && breakRow >= 0 && r > breakRow) upper += g;
          else items.push(g);
          if (fallen) stamp(e, y1);
        }
      });
    }

    // Blocks above the row that gave way fall straight down from where they were,
    // landing on the table (or each other) a little toward the side the tower tipped.
    if (fallen) {
      let order = 0;
      for (let r = breakRow + 1; r <= top; r++) {
        rows[r].forEach((id, p) => {
          if (id == null) return;
          const rnd = rng(id * 7919 + r * 131 + 17);
          const e = extent(r, p);
          // Higher blocks land further out. Each tries a few spots near there and
          // settles where it can lie lowest, so the pile spreads out flat.
          const reach = (r - breakRow) / Math.max(1, top - breakRow);
          const want = 0.8 + reach * 2.2;
          const cx0 = (e.x0 + e.x1) / 2; const cz0 = (e.z0 + e.z1) / 2;
          const lim = (a0, a1, d) => Math.max(-TABLE - a0, Math.min(TABLE - a1, d));
          let re = null; let best = Infinity;
          for (let t = 0; t < 16; t++) {
            const along = dir * (want + (rnd() - 0.4) * 1.6);
            const across = (rnd() - 0.5) * 5.6;
            const tx = axis === 'x' ? along : across; const tz = axis === 'z' ? along : across;
            const dx = lim(e.x0, e.x1, tx - cx0); const dz = lim(e.z0, e.z1, tz - cz0);
            const cand = { x0: e.x0 + dx, x1: e.x1 + dx, z0: e.z0 + dz, z1: e.z1 + dz };
            const ca = axis === 'x' ? (cand.x0 + cand.x1) / 2 : (cand.z0 + cand.z1) / 2;
            const score = restOn(cand) * 4 + Math.abs(ca - dir * want) * 0.35;
            if (score < best) { best = score; re = cand; }
          }
          const y0 = restOn(re); const y1 = y0 + TOWER_H - 0.03;
          stamp(re, y1);
          const from = P((e.x0 + e.x1) / 2, r * TOWER_H, (e.z0 + e.z1) / 2);
          const to = P((re.x0 + re.x1) / 2, y0, (re.z0 + re.z1) / 2);
          const g = box(re.x0, re.x1, y0, y1, re.z0, re.z1, TOWER_CATS[cats[id]].c, blockAttrs(id, r, p, true));
          pile.push({
            layer: y0, depth: (re.x0 + re.x1) / 2 + (re.z0 + re.z1) / 2,
            svg: `<g class="fallen-block" data-fx="${(from[0] - to[0]).toFixed(1)}" data-fy="${(from[1] - to[1]).toFixed(1)}" data-order="${order++}">${g}</g>`,
          });
        });
      }
    }

    // Pile: lower layers first, then back to front. Pieces lying behind the stump draw before it.
    pile.sort((a, b2) => (a.layer - b2.layer) || (a.depth - b2.depth));
    const behind = pile.filter((pc) => pc.depth < -1.6 && pc.layer < 0.01).map((pc) => pc.svg).join('');
    const rest = pile.filter((pc) => !(pc.depth < -1.6 && pc.layer < 0.01)).map((pc) => pc.svg).join('');
    const table = box(-TABLE, TABLE, -0.32, 0, -TABLE, TABLE, '#C8A27C');
    const base = box(-1.8, 1.8, 0, 0.06, -1.8, 1.8, '#1F2B4D');
    const sway = upper
      ? `<g class="upper sway" style="transform-origin:${pivot[0].toFixed(1)}px ${pivot[1].toFixed(1)}px;--a:${tipDeg.toFixed(2)}deg;--p:${(2.4 - Math.min(1.3, state.risk)).toFixed(2)}s">${upper}</g>` : '';
    return { svg: `<svg viewBox="0 0 ${W} ${H}" style="max-width:${W}px">${table}${base}${behind}${items.join('')}${rest}${sway}</svg>`, risk: state.risk };
  }

  const reason = (code) => {
    if (!code) return '';
    const [kind, rowS] = String(code).split(':');
    const row = +rowS + 1;
    if (B === 'little') return 'A row didn’t have enough blocks to hold up the tower.';
    if (kind === 'empty') return `Row ${row} had no blocks left to hold up the rows above it.`;
    if (kind === 'edge') return `Row ${row} was down to one block on the edge, so the rows above tipped over.`;
    return `The weight above row ${row} leaned past the blocks holding it up.`;
  };

  function renderNow(force) {
    const fields = f();
    const seed = fields[`${key}.seed`] || 1;
    const rows = decode(fields[`${key}.s`]);
    const fallen = !!fields[`${key}.fallen`];
    const why = fields[`${key}.why`];
    const cats = catsFor(seed);
    const sig = `${seed}|${encode(rows)}|${fallen}|${why}`;
    let risk = analyzeTower(rows).risk;
    if (sig !== lastSig || force === true) {
      const freshFall = fallen && lastSig !== '' && !lastSig.includes('|true|');
      const out = towerSVG(rows, cats, fallen, why);
      const hadFocus = towerEl.contains(document.activeElement) ? document.activeElement.dataset.brick : null;
      towerEl.innerHTML = out.svg;
      if (hadFocus != null) towerEl.querySelector(`[data-brick="${refocus ?? hadFocus}"]`)?.focus({ preventScroll: true });
      refocus = null;
      if (freshFall) dropBlocks(towerEl);
      risk = out.risk;
      lastSig = sig;
    }
    ruleEl.textContent = B === 'little'
      ? 'Keep the middle block, or both side blocks, in every row. Pulled blocks go on top.'
      : 'A row holds up the tower while it keeps its middle block, or both outside blocks. Pulled blocks go on top, and the top row can’t be pulled.';
    const last = fields[`${key}.last`];
    const n = fields[`${key}.n`] || 0;
    let html = '';
    if (last != null && n > 0) {
      const { cat, q } = questionFor(seed, last, n - 1);
      const c = TOWER_CATS[cat];
      html += `<span class="tt-cat" style="--c:${c.c}">${c.name}</span><p class="tt-q">${esc(q)}</p>${B === 'teen' ? '' : speakButton(q)}`;
    } else {
      html += '<p class="tt-q muted">Tap any block below the top row to pull it out and read its question.</p>';
    }
    if (fallen) html += `<p class="tt-crash"><strong>Crash!</strong> ${esc(reason(why))} Answer the last question, then rebuild.</p>`;
    else if (note) html += `<p class="tt-note">${note === 'top' ? 'Blocks in the top row can’t be pulled. Try one lower down.' : 'Finish the top row first: pull a block from lower down.'}</p>`;
    else if (risk >= 0.6) html += '<p class="tt-note wobble">The tower is getting wobbly. Choose carefully!</p>';
    cardEl.innerHTML = html;
    actions.innerHTML = `<button type="button" class="btn small ${fallen ? 'primary' : ''}" data-g="rebuild">${fallen ? 'Rebuild the tower' : 'Start over'}</button>
      <span class="hint">${n} ${n === 1 ? 'block' : 'blocks'} pulled</span>`;
  }
  let raf = 0;
  const renderSoon = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => renderNow()); };
  return { render: renderSoon, renderNow, onField: () => { renderSoon(); } };
}

function gameMatch(el, b, ctx, set) {
  const key = b.key;
  const grid = el.querySelector('.fm-grid');
  const statusEl = el.querySelector('.game-status');
  const promptEl = el.querySelector('.fm-prompt');
  const n = b.pairs.length * 2;
  const f = () => ctx.rec().fields;
  let flipBack = null; // timer that turns a wrong pair back over
  const faceUp = () => { const fl = f(); const up = []; for (let p = 0; p < n; p++) if (fl[`${key}.f.${p}`] && !fl[`${key}.m.${p}`]) up.push(p); return up; };
  const turnBack = () => { clearTimeout(flipBack); flipBack = null; faceUp().forEach((p) => set(`${key}.f.${p}`, false)); };
  const order = (seed) => shuffle(Array.from({ length: n }, (_, i) => i), seed);
  const pairOf = (card) => Math.floor(card / 2);

  el.addEventListener('click', (e) => {
    const fields = f();
    const g = e.target.closest('[data-g]');
    if (g?.dataset.g === 'new') {
      clearTimeout(flipBack);
      for (let p = 0; p < n; p++) {
        if (fields[`${key}.f.${p}`]) set(`${key}.f.${p}`, false);
        if (fields[`${key}.m.${p}`]) set(`${key}.m.${p}`, false);
      }
      set(`${key}.last`, null);
      set(`${key}.moves`, null);
      set(`${key}.seed`, newSeed());
      return;
    }
    const cardBtn = e.target.closest('[data-pos]');
    if (!cardBtn) return;
    const pos = +cardBtn.dataset.pos;
    if (fields[`${key}.m.${pos}`] || fields[`${key}.f.${pos}`]) return;
    let up = faceUp();
    if (up.length >= 2) { turnBack(); up = []; } // don't wait for the last pair to turn over
    set(`${key}.f.${pos}`, true);
    if (up.length === 1) {
      const deck = order(fields[`${key}.seed`] || 7);
      const other = up[0];
      set(`${key}.moves`, (fields[`${key}.moves`] || 0) + 1);
      if (pairOf(deck[other]) === pairOf(deck[pos])) {
        set(`${key}.m.${other}`, true);
        set(`${key}.m.${pos}`, true);
        set(`${key}.last`, pairOf(deck[pos]));
      } else {
        clearTimeout(flipBack);
        flipBack = setTimeout(turnBack, 1100);
      }
    }
  });

  function face(card) {
    const pair = b.pairs[pairOf(card)];
    const side = card % 2 ? pair.b : pair.a;
    if (B === 'little') return `<span class="fm-emoji">${esc(side)}</span><span class="fm-label">${esc(pair.t)}</span>`;
    if (B === 'teen') return card % 2 ? `<span class="fm-def">${esc(side)}</span>` : `<span class="fm-word">${esc(side)}</span>`;
    return card % 2 ? `<span class="fm-word">${esc(side)}</span>` : `<span class="fm-emoji">${esc(side)}</span>`;
  }

  let shownSeed = null;
  function renderNow() {
    const fields = f();
    const seed = fields[`${key}.seed`] || 7;
    const deck = order(seed);
    if (seed !== shownSeed) {
      shownSeed = seed;
      grid.innerHTML = deck.map((_, pos) => `<button type="button" class="fm-card" data-pos="${pos}">
        <span class="fm-inner"><span class="fm-back" aria-hidden="true"></span><span class="fm-front"></span></span></button>`).join('');
    }
    let matched = 0;
    deck.forEach((card, pos) => {
      const el2 = grid.children[pos];
      const isMatched = !!fields[`${key}.m.${pos}`];
      const isUp = isMatched || !!fields[`${key}.f.${pos}`];
      if (isMatched) matched++;
      const front = el2.querySelector('.fm-front');
      if (isUp) front.innerHTML = face(card);
      else if (front.innerHTML) setTimeout(() => { if (!el2.classList.contains('up')) front.innerHTML = ''; }, 350); // after it turns
      el2.classList.toggle('up', isUp);
      el2.classList.toggle('matched', isMatched);
      el2.setAttribute('aria-label', isUp ? `Card: ${b.pairs[pairOf(card)].t}${isMatched ? ', matched' : ''}` : `Card ${pos + 1}, face down`);
    });
    // If whoever turned the last pair has gone, turn it back for them.
    if (faceUp().length < 2) { clearTimeout(flipBack); flipBack = null; } else if (!flipBack) flipBack = setTimeout(turnBack, 2600);
    const moves = fields[`${key}.moves`] || 0;
    const done = matched === n;
    statusEl.textContent = done ? `All matched in ${moves} turns!` : `${matched / 2} of ${b.pairs.length} pairs found`;
    const last = fields[`${key}.last`];
    const pair = last != null ? b.pairs[last] : null;
    const line = pair && b.prompt ? b.prompt.replaceAll('{t}', pair.t.toLowerCase()) : '';
    promptEl.innerHTML = line ? `${esc(line)}${B === 'teen' ? '' : speakButton(line)}` : '';
  }
  let raf = 0;
  const renderSoon = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(renderNow); };
  return { render: renderSoon, renderNow, onField: renderSoon, destroy: () => clearTimeout(flipBack) };
}

// Kite Trail: a board game everyone wins. Roll, fly along the string, and answer or
// do what the space says. It ends when every kite has landed.
function gameTrail(el, b, ctx, set) {
  const key = b.key;
  const LAST = TRAIL.length - 1;
  const COLS = 7;
  const boardEl = el.querySelector('.trail-board');
  const statusEl = el.querySelector('.game-status');
  const actions = el.querySelector('.game-actions');
  const cardEl = el.querySelector('.trail-card');
  const f = () => ctx.rec().fields;
  const DOT = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
  const spot = (i) => {
    const row = Math.floor(i / COLS);
    const inRow = i % COLS;
    const col = row % 2 ? COLS - 1 - inRow : inRow;
    return [90 + col * 136.6, 560 - row * 155 + Math.sin(col * 1.15 + row) * 26];
  };
  // One device: the grown-up and the child take turns. Live: everyone has a kite.
  const seats = () => {
    const live = ctx.peers();
    const list = live.length > 1 ? live : ctx.pair?.() || [{ id: 'host', name: 'Grown-up', avatar: '🌻', color: '#7C5CE0' }, { id: 'kid', name: 'Child', avatar: '🙂', color: '#B85400' }];
    return list.slice(0, 4).map((p, i) => ({ ...p, seat: i }));
  };
  const at = (seat) => Math.max(0, Math.min(LAST, f()[`${key}.p${seat}`] || 0));
  const shown = new Map(); // seat -> space currently drawn at
  let lastRoll = null;

  const turnSeat = (list) => {
    const want = f()[`${key}.turn`] ?? (list.length > 1 ? 1 : 0); // the child goes first
    for (let i = 0; i < list.length; i++) { const s = (want + i) % list.length; if (at(s) < LAST) return s; }
    return -1;
  };

  function roll() {
    const list = seats();
    const seat = turnSeat(list);
    if (seat < 0) return;
    const n = 1 + Math.floor(Math.random() * 6);
    const hit = Math.min(LAST, at(seat) + n);
    const to = TRAIL[hit] === 'lift' ? Math.min(LAST, hit + 3) : hit;
    const count = (f()[`${key}.n`] || 0) + 1;
    if (!f()[`${key}.seed`]) set(`${key}.seed`, newSeed());
    set(`${key}.p${seat}`, to);
    set(`${key}.who`, seat);
    set(`${key}.via`, hit === to ? null : hit);
    set(`${key}.die`, n);
    set(`${key}.turn`, (seat + 1) % list.length);
    set(`${key}.n`, count);
  }
  el.addEventListener('click', (e) => {
    const g = e.target.closest('[data-g]')?.dataset.g;
    if (g === 'roll') roll();
    if (g === 'again') {
      for (let i = 0; i < 4; i++) set(`${key}.p${i}`, null);
      ['who', 'via', 'die', 'turn', 'n'].forEach((k) => set(`${key}.${k}`, null));
      set(`${key}.seed`, newSeed());
    }
  });

  const pts = Array.from({ length: TRAIL.length }, (_, i) => spot(i));
  const line = pts.map(([x, y], i) => {
    if (!i) return `M${x.toFixed(0)},${y.toFixed(0)}`;
    const [px, py] = pts[i - 1];
    if (i % COLS) return `Q${((px + x) / 2).toFixed(0)},${((py + y) / 2 - 8).toFixed(0)} ${x.toFixed(0)},${y.toFixed(0)}`;
    const out = x > 500 ? 62 : -62; // round the bend at the end of a row
    return `C${(px + out).toFixed(0)},${py.toFixed(0)} ${(x + out).toFixed(0)},${y.toFixed(0)} ${x.toFixed(0)},${y.toFixed(0)}`;
  }).join(' ');
  boardEl.innerHTML = `<svg viewBox="0 0 1000 650" role="img" aria-label="Board with ${TRAIL.length} spaces from the ground up to the clouds">
    <rect width="1000" height="650" rx="22" fill="#DDF1FC"/>
    <path d="M0,628 Q250,588 500,616 T1000,604 V628 Q1000,650 978,650 H22 Q0,650 0,628 Z" fill="#9BD3A4"/>
    <g fill="#fff"><ellipse cx="420" cy="42" rx="74" ry="20"/><ellipse cx="462" cy="30" rx="44" ry="20"/><ellipse cx="884" cy="336" rx="60" ry="16" opacity=".8"/></g>
    <path d="${line}" fill="none" stroke="#1F2B4D" stroke-width="5" stroke-dasharray="2 13" stroke-linecap="round"/>
    ${TRAIL.map((k, i) => {
    const [x, y] = pts[i];
    if (k === 'start') return `<g transform="translate(${x} ${y})"><circle r="46" fill="#F7C531" stroke="#1F2B4D" stroke-width="4"/><text y="8" text-anchor="middle" class="tr-word">Start</text></g>`;
    if (k === 'end') return `<g transform="translate(${x} ${y})"><circle r="52" fill="#F7C531" stroke="#1F2B4D" stroke-width="4"/><text y="17" text-anchor="middle" font-size="50">🌞</text></g>`;
    const t = TRAIL_KINDS[k];
    return `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)})"><circle r="40" fill="${t.c}" stroke="#1F2B4D" stroke-width="3.5"/><text y="13" text-anchor="middle" font-size="37">${t.e}</text></g>`;
  }).join('')}
    <g class="kites"></g></svg>`;
  const kites = boardEl.querySelector('.kites');

  function placeKites(list) {
    const here = new Map();
    list.forEach((p) => { const i = at(p.seat); here.set(i, [...(here.get(i) || []), p.seat]); });
    const offset = (seat, i) => { const all = here.get(i) || [seat]; return (all.indexOf(seat) - (all.length - 1) / 2) * 44; };
    const pos = (seat, i) => { const [x, y] = pts[i]; return `translate(${(x + offset(seat, at(seat))).toFixed(1)}px, ${(y - 30).toFixed(1)}px)`; };
    const sig = list.map((p) => `${p.id}${p.avatar}${p.color}`).join();
    if (kites.dataset.sig !== sig) {
      kites.dataset.sig = sig;
      kites.innerHTML = list.map((p) => `<g class="tr-kite" data-seat="${p.seat}"><path d="M0,-46 L30,-8 L0,38 L-30,-8 Z" fill="${esc(p.color)}" stroke="#1F2B4D" stroke-width="4" stroke-linejoin="round"/><circle cy="-8" r="20" fill="#fff"/><text y="3" text-anchor="middle" font-size="28">${esc(p.avatar)}</text></g>`).join('');
      shown.clear();
    }
    const via = f()[`${key}.via`];
    list.forEach((p) => {
      const k = kites.children[p.seat];
      const to = at(p.seat);
      const from = shown.get(p.seat);
      shown.set(p.seat, to);
      k.style.transform = pos(p.seat, to);
      if (from == null || to <= from || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      const steps = [];
      const walkTo = via != null && f()[`${key}.who`] === p.seat ? via : to;
      for (let i = from; i <= walkTo; i++) steps.push(pos(p.seat, i));
      if (walkTo !== to) steps.push(steps[steps.length - 1], pos(p.seat, to));
      k.animate(steps.map((transform) => ({ transform, easing: 'ease-in-out' })), { duration: 230 * (steps.length - 1) });
    });
  }

  function renderNow() {
    const fields = f();
    const list = seats();
    const live = ctx.peers().length > 1;
    const seat = turnSeat(list);
    const n = fields[`${key}.n`] || 0;
    const die = fields[`${key}.die`];
    placeKites(list);
    const who = list[fields[`${key}.who`]];
    if (seat < 0) statusEl.textContent = 'Every kite has landed. You all made it!';
    else {
      const p = list[seat];
      statusEl.textContent = live && p.id === ctx.me.id ? 'Your turn!' : `${p.name}’s turn`;
    }
    const canRoll = seat >= 0 && (!live || list[seat].id === ctx.me.id || ctx.me.id === 'host');
    const dieSVG = `<svg class="die ${die !== lastRoll?.die || n !== lastRoll?.n ? 'fresh' : ''}" viewBox="0 0 60 60" width="46" height="46" role="img" aria-label="${die ? `Rolled ${die}` : 'Die'}"><rect x="3" y="3" width="54" height="54" rx="12" fill="#fff" stroke="#1F2B4D" stroke-width="4"/>${(DOT[die] || []).map((d) => `<circle cx="${15 + (d % 3) * 15}" cy="${15 + Math.floor(d / 3) * 15}" r="5.2" fill="#1F2B4D"/>`).join('')}</svg>`;
    const rollFocused = actions.contains(document.activeElement);
    actions.innerHTML = `${dieSVG}${seat < 0 ? '' : `<button type="button" class="btn primary" data-g="roll" ${canRoll ? '' : 'disabled'}>Roll</button>`}
      ${n ? `<button type="button" class="btn small" data-g="again">${seat < 0 ? 'Play again' : 'Start over'}</button>` : ''}`;
    if (rollFocused) actions.querySelector('button:not(:disabled)')?.focus({ preventScroll: true });
    lastRoll = { die, n };
    if (!n || !who) {
      cardEl.innerHTML = `<p class="tt-q muted">${B === 'little' ? 'Roll and fly your kite up to the sun!' : 'Roll to fly your kite along the string. Do what the space says, then pass the turn. The game ends when everyone lands, so nobody loses.'}</p>`;
      return;
    }
    const space = at(who.seat);
    const kind = TRAIL[space];
    const seed = fields[`${key}.seed`] || 1;
    let html = '';
    if (fields[`${key}.via`] != null) html += '<p class="tt-note">🌬️ A breeze lifts the kite three spaces ahead!</p>';
    if (kind === 'end') html += `<p class="tt-q">${esc(who.avatar)} ${esc(who.name)} landed!</p><p>${esc(b.landing)}</p>${B === 'teen' ? '' : speakButton(b.landing)}`;
    else {
      const t = TRAIL_KINDS[kind];
      const q = kind === 'rest' ? b.rest : shuffle(b.cards[kind], seed + kind.length * 37)[n % b.cards[kind].length];
      html += `<span class="tt-cat" style="--c:${t.c}">${t.e} ${t.name}, for ${esc(who.name)}</span><p class="tt-q">${esc(q)}</p>${B === 'teen' ? '' : speakButton(q)}`;
    }
    cardEl.innerHTML = html;
  }
  let raf = 0;
  const renderSoon = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(renderNow); };
  return { render: renderSoon, renderNow, onField: renderSoon };
}

const GAMES = { drawguess: gameDrawGuess, charades: gameDrawGuess, tower: gameTower, match: gameMatch, trail: gameTrail };

// ── Public: render a worksheet into a container ─────────────────────
export function renderWorksheet(host, ws, ctx) {
  // ws: a worksheet already resolved for one age group (sheetFor)
  // ctx: { rec: () => record, me: {id,color,name}, emit(op), onFocus(key|null), peers(),
  //        pair?() players when sharing one device, act?(blockId, action, n) to run a
  //        timer on every screen, wins?(peer) who keeps a box both people tapped at once }
  B = ws.band || 'kid';
  host.innerHTML = ws.blocks.map((b, i) => render(b, String(i))).join('');
  host.dataset.age = B;
  const pads = new Map();
  const cleanups = [];
  const watchers = []; // { prefix, fn }
  const set = (key, value) => ctx.emit({ type: 'field', key, value });

  host.querySelectorAll('[data-canvas]').forEach((el) => {
    pads.set(el.dataset.canvas, new DrawPad(el, el.dataset.canvas, +el.dataset.aspect, ctx));
  });
  const timed = [
    ...[...host.querySelectorAll('.breathe')].map((el) => bindBreathe(el, ctx)),
    ...[...host.querySelectorAll('[data-guided]')].map((el) => bindGuided(el, blockAt(ws.blocks, el.dataset.b), ctx)),
  ];
  timed.forEach((t) => cleanups.push(t.destroy));

  const games = [];
  host.querySelectorAll('[data-game]').forEach((el) => {
    const b = findBlock(ws.blocks, el.dataset.key);
    const g = GAMES[el.dataset.game](el, b, ctx, set);
    games.push(g);
    if (g.destroy) cleanups.push(g.destroy);
    watchers.push({ prefix: `${b.key}.`, fn: g.onField });
    g.renderNow();
  });

  host.querySelectorAll('[data-bingo]').forEach((el) => {
    const key = el.dataset.bingo;
    const cols = +el.dataset.cols;
    const winEl = el.querySelector('.bingo-win');
    const check = () => {
      const fl = ctx.rec().fields;
      const on = (r, c) => !!fl[`${key}.${r * cols + c}`];
      let lines = 0;
      for (let r = 0; r < cols; r++) if ([...Array(cols).keys()].every((c) => on(r, c))) lines++;
      for (let c = 0; c < cols; c++) if ([...Array(cols).keys()].every((r) => on(r, c))) lines++;
      if ([...Array(cols).keys()].every((i) => on(i, i))) lines++;
      if ([...Array(cols).keys()].every((i) => on(i, cols - 1 - i))) lines++;
      el.classList.toggle('won', lines > 0);
      winEl.textContent = lines ? `Bingo!${lines > 1 ? ` ${lines} lines!` : ''}` : '';
    };
    watchers.push({ prefix: `${key}.`, fn: check });
    check();
  });

  host.addEventListener('click', (e) => {
    const say = e.target.closest('[data-say]');
    if (say) { speak(say.dataset.say); return; }
    const btn = e.target.closest('button[data-kind]');
    if (!btn) return;
    const key = btn.dataset.k;
    const cur = ctx.rec().fields[key];
    if (btn.dataset.kind === 'toggle') ctx.emit({ type: 'field', key, value: !cur });
    else {
      const v = +btn.dataset.v;
      ctx.emit({ type: 'field', key, value: cur === v ? null : v });
    }
  });

  // The box this person is writing in. It's theirs until they leave it or pause for a
  // while, so a box someone tapped and forgot doesn't stay locked for the other person.
  let writing = null;
  let idle = 0;
  const release = () => { clearTimeout(idle); if (writing !== null) { writing = null; ctx.onFocus(null); } };
  const keepClaim = () => { clearTimeout(idle); idle = setTimeout(release, 20000); };
  const claim = (key) => { writing = key; ctx.onFocus(key); keepClaim(); };
  cleanups.push(() => clearTimeout(idle));

  const autosize = (el) => {
    if (el.tagName !== 'TEXTAREA') return;
    el.style.height = 'auto';
    el.style.height = `${el.scrollHeight}px`;
  };

  host.addEventListener('input', (e) => {
    const el = e.target;
    if (el.dataset.kind !== 'text') return;
    autosize(el);
    if (writing !== el.dataset.k) claim(el.dataset.k); else keepClaim();
    ctx.emit({ type: 'field', key: el.dataset.k, value: el.value, typing: true });
  });
  host.addEventListener('change', (e) => {
    const el = e.target;
    if (el.dataset.kind === 'check') ctx.emit({ type: 'field', key: el.dataset.k, value: el.checked });
  });
  host.addEventListener('focusin', (e) => { if (e.target.dataset?.kind === 'text' && !e.target.readOnly) claim(e.target.dataset.k); });
  host.addEventListener('focusout', (e) => { if (e.target.dataset?.kind === 'text') release(); });

  function updateField(key, value) {
    host.querySelectorAll(`[data-k="${sel(key)}"]`).forEach((el) => {
      const kind = el.dataset.kind;
      if (kind === 'text') {
        const text = value ?? '';
        if (writing !== key && el.value !== String(text)) {
          const caret = document.activeElement === el ? el.selectionStart : null;
          el.value = text; autosize(el);
          if (caret !== null) el.setSelectionRange(Math.min(caret, el.value.length), Math.min(caret, el.value.length));
        }
      } else if (kind === 'check') el.checked = !!value;
      else if (kind === 'toggle') el.setAttribute('aria-pressed', String(!!value));
      else if (kind === 'choice') el.setAttribute('aria-pressed', String(value !== null && value !== undefined && +el.dataset.v === value));
      else if (kind === 'scale') {
        const v = +el.dataset.v;
        const has = value !== null && value !== undefined;
        el.setAttribute('aria-pressed', String(has && v === value));
        el.classList.toggle('on', has && v <= value);
      }
    });
    const bulb = host.querySelector(`[data-bulb="${sel(key)}"]`);
    if (bulb) {
      const seg = host.querySelector(`.seg[data-k="${sel(key)}"][aria-pressed="true"]`);
      bulb.style.background = seg ? seg.style.getPropertyValue('--c') : '';
    }
    for (const w of watchers) if (key.startsWith(w.prefix)) w.fn(key);
  }

  function setLock(key, peer) {
    const wrap = host.querySelector(`[data-wrap="${sel(key)}"]`);
    if (!wrap) return;
    const input = wrap.querySelector('[data-kind="text"]');
    const tag = wrap.querySelector('.lock-tag');
    if (peer && writing === key && ctx.wins?.(peer)) return; // both tapped at once; this side keeps it
    if (peer) {
      if (writing === key) release();
      wrap.classList.add('locked');
      wrap.style.setProperty('--peer', peer.color);
      tag.textContent = `${peer.name} is writing…`;
      input.readOnly = true;
    } else {
      wrap.classList.remove('locked');
      tag.textContent = '';
      input.readOnly = false;
    }
  }

  // Initial values
  const keys = new Set([...host.querySelectorAll('[data-k]')].map((el) => el.dataset.k));
  const fields = ctx.rec().fields;
  keys.forEach((k) => updateField(k, fields[k]));
  host.querySelectorAll('textarea').forEach(autosize);

  return {
    updateField,
    setLock,
    pad: (key) => pads.get(key),
    redrawAll: () => pads.forEach((p) => p.redraw()),
    refreshGames: () => games.forEach((g) => g.render()),
    refreshAll: () => { keys.forEach((k) => updateField(k, ctx.rec().fields[k])); pads.forEach((p) => p.redraw()); games.forEach((g) => g.render()); },
    act: (id, a, i) => timed.find((t) => t.id === String(id))?.act(a, +i || 0),
    destroy: () => { stopSpeaking(); pads.forEach((p) => p.destroy()); cleanups.forEach((f) => f()); },
  };
}

function findBlock(blocks, key) {
  for (const b of blocks) {
    if (b.key === key) return b;
    if (b.blocks) { const f = findBlock(b.blocks, key); if (f) return f; }
  }
  return null;
}

// Finds a block from its position, like "3" or "3.1" inside a row.
function blockAt(blocks, id) {
  return String(id).split('.').reduce((b, i) => (b.blocks || b)[+i], blocks);
}
