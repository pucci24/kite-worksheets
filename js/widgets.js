// Renders a worksheet's blocks and wires up typing, drawing, checking and choosing.
// Every change goes out through ctx.emit(op); the app applies it to the record and
// calls back into the controller (updateField, canvas redraw) for local and remote edits.

import { background, figure } from './art.js';

export const CRAYONS = [
  { c: '#1F2B4D', n: 'Pencil' }, { c: '#E5484D', n: 'Red' }, { c: '#F28C28', n: 'Orange' },
  { c: '#F7C531', n: 'Yellow' }, { c: '#3FA45B', n: 'Green' }, { c: '#2E9BDB', n: 'Blue' },
  { c: '#7C5CE0', n: 'Purple' }, { c: '#E0559A', n: 'Pink' }, { c: '#8A5A3B', n: 'Brown' },
];
const SIZES = [5, 12, 26];
const STAMP_SIZES = [56, 90, 140];
const STAMPS = ['⭐', '❤️', '😀', '😢', '😠', '😟', '🌈', '☀️', '🌧️', '⚡', '🐶', '🌸'];
const MOODS = [{ e: '😀', t: 'Great' }, { e: '🙂', t: 'Good' }, { e: '😐', t: 'Okay' }, { e: '🙁', t: 'Not great' }, { e: '😢', t: 'Hard' }];
const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const THERMO = ['#7FC4EE', '#6BBBE0', '#69C08A', '#8CCB5E', '#C9CF45', '#F7C531', '#F6A93B', '#F28C28', '#EE6A3A', '#E5484D', '#D12F3E'];

export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const sel = (k) => CSS.escape(k);
const canSpeak = 'speechSynthesis' in window;

export function speak(text) {
  if (!canSpeak) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text.replace(/[\u{1F300}-\u{1FAFF}☀-➿]/gu, ''));
  u.rate = 0.92;
  speechSynthesis.speak(u);
}

const ICON = {
  speak: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9H4z" fill="currentColor"/><path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
  undo: '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M9 7H4V2M4.5 7A8 8 0 1 1 4 13" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  trash: '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  eraser: '<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path d="M3 16l9-9 6 6-6 6H6z" fill="#F7A9C4" stroke="#1F2B4D" stroke-width="2" stroke-linejoin="round"/><path d="M12 7l3-3 6 6-3 3" fill="#fff" stroke="#1F2B4D" stroke-width="2" stroke-linejoin="round"/><path d="M12 20h9" stroke="#1F2B4D" stroke-width="2" stroke-linecap="round"/></svg>',
};

export const speakButton = (text) => canSpeak
  ? `<button type="button" class="speak" data-say="${esc(text)}" aria-label="Read aloud" title="Read aloud">${ICON.speak}</button>` : '';

// ── Block templates ─────────────────────────────────────────────────
function textField(key, label, lines, placeholder, cls = '') {
  const id = `f-${key}`;
  const tag = lines > 1
    ? `<textarea id="${esc(id)}" class="ruled" rows="${lines}" style="--lines:${lines}" data-k="${esc(key)}" data-kind="text" placeholder="${esc(placeholder || '')}"></textarea>`
    : `<input id="${esc(id)}" class="ruled" type="text" data-k="${esc(key)}" data-kind="text" placeholder="${esc(placeholder || '')}" autocomplete="off">`;
  return `<div class="field ${cls}" data-wrap="${esc(key)}">
    ${label ? `<label class="q" for="${esc(id)}">${esc(label)}</label>` : ''}
    ${tag}<span class="lock-tag" aria-live="polite"></span></div>`;
}

const T = {
  prompt: (b, id) => `<div class="blk prompt" data-b="${id}"><p>${esc(b.text)}</p>${speakButton(b.text)}</div>`,

  heading: (b, id) => `<h2 class="blk heading" data-b="${id}">${esc(b.text)}</h2>`,

  text: (b, id) => `<div class="blk" data-b="${id}">${textField(b.key, b.label, b.lines || 1, b.placeholder)}</div>`,

  fields: (b, id) => `<div class="blk fields" data-b="${id}" style="--cols:${b.cols || 2}">
    ${b.items.map((it) => textField(it.key, it.label, 1, it.placeholder)).join('')}</div>`,

  list: (b, id) => `<div class="blk list" data-b="${id}">
    <div class="q">${esc(b.label)}</div>
    <div class="list-items">${Array.from({ length: b.count }, (_, i) => {
      const lab = b.labels?.[i] || (b.numbered ? `${i + 1}.` : '');
      return `<div class="list-item">${lab ? `<span class="li-label">${esc(lab)}</span>` : '<span class="li-dot" aria-hidden="true"></span>'}
        ${textField(`${b.key}.${i}`, '', 1, b.placeholder, 'inline')}</div>`;
    }).join('')}</div></div>`,

  checklist: (b, id) => `<div class="blk checklist" data-b="${id}" style="--cols:${b.cols || 2}">
    <div class="q">${esc(b.label)}</div>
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
    <div class="q" id="q-${esc(b.key)}">${esc(b.label)}</div>
    <div class="chips ${b.options.some((o) => o.sub) ? 'tall' : ''}" role="group" aria-labelledby="q-${esc(b.key)}">
      ${b.options.map((o, i) => b.multi
        ? `<button type="button" class="chip" data-k="${esc(`${b.key}.${i}`)}" data-kind="toggle" aria-pressed="false"><span class="e" aria-hidden="true">${o.e}</span><span class="t">${esc(o.t)}</span>${o.sub ? `<span class="s">${esc(o.sub)}</span>` : ''}</button>`
        : `<button type="button" class="chip" data-k="${esc(b.key)}" data-kind="choice" data-v="${i}" aria-pressed="false"><span class="e" aria-hidden="true">${o.e}</span><span class="t">${esc(o.t)}</span>${o.sub ? `<span class="s">${esc(o.sub)}</span>` : ''}</button>`).join('')}
    </div></div>`,

  scale: (b, id) => {
    const vals = [];
    for (let v = b.min; v <= b.max; v++) vals.push(v);
    const ends = b.ends ? `<div class="scale-ends"><span>${esc(b.ends[0])}</span><span>${esc(b.ends[1])}</span></div>` : '';
    if (b.style === 'thermo') {
      return `<div class="blk scale" data-b="${id}"><div class="q" id="q-${esc(b.key)}">${esc(b.label)}</div>
        <div class="thermo" role="group" aria-labelledby="q-${esc(b.key)}">
          <span class="bulb" data-bulb="${esc(b.key)}" aria-hidden="true"></span>
          <div class="tube">${vals.map((v, i) => `<button type="button" class="seg" style="--c:${THERMO[Math.round(i * (THERMO.length - 1) / (vals.length - 1))]}" data-k="${esc(b.key)}" data-kind="scale" data-v="${v}" aria-pressed="false" aria-label="${v}"><span>${v}</span></button>`).join('')}</div>
        </div>${ends}</div>`;
    }
    return `<div class="blk scale" data-b="${id}"><div class="q" id="q-${esc(b.key)}">${esc(b.label)}</div>
      <div class="dots" role="group" aria-labelledby="q-${esc(b.key)}">${vals.map((v) => `<button type="button" class="dot" data-k="${esc(b.key)}" data-kind="scale" data-v="${v}" aria-pressed="false">${v}</button>`).join('')}</div>${ends}</div>`;
  },

  draw: (b, id) => `<div class="blk draw" data-b="${id}" data-canvas="${esc(b.key)}">
    <div class="q">${esc(b.label)}</div>
    <div class="stage" style="aspect-ratio:${b.aspect}">${background(b.bg, b.aspect)}<canvas aria-label="${esc(b.label)} drawing area" role="img"></canvas></div>
    <div class="tools">
      <div class="crayon-box" role="group" aria-label="Crayon color">
        ${CRAYONS.map((c) => `<button type="button" class="crayon" style="--c:${c.c}" data-color="${c.c}" aria-pressed="false" aria-label="${c.n}" title="${c.n}"><span></span></button>`).join('')}
      </div>
      <div class="tool-group" role="group" aria-label="Size">
        ${SIZES.map((s, i) => `<button type="button" class="tool size" data-size="${i}" aria-pressed="${i === 1}" aria-label="${['Thin', 'Medium', 'Thick'][i]}"><span style="--d:${6 + i * 6}px"></span></button>`).join('')}
      </div>
      <div class="tool-group" role="group" aria-label="Tools">
        <button type="button" class="tool" data-tool="eraser" aria-pressed="false" aria-label="Eraser" title="Eraser">${ICON.eraser}</button>
        <button type="button" class="tool" data-tool="stamp" aria-pressed="false" aria-label="Stickers" title="Stickers"><span class="emoji-ico">⭐</span></button>
        <button type="button" class="tool" data-act="undo" aria-label="Undo my last mark" title="Undo my last mark">${ICON.undo}</button>
        <button type="button" class="tool" data-act="clear" aria-label="Clear drawing" title="Clear drawing">${ICON.trash}</button>
      </div>
      <div class="clear-confirm" hidden>Clear the whole drawing? <button type="button" class="btn small danger" data-act="clear-yes">Clear</button> <button type="button" class="btn small" data-act="clear-no">Keep it</button></div>
    </div>
    <div class="stamp-tray" hidden role="group" aria-label="Pick a sticker">${STAMPS.map((s, i) => `<button type="button" class="stamp" data-stamp="${s}" aria-pressed="${i === 0}">${s}</button>`).join('')}</div>
  </div>`,

  table: (b, id) => {
    const rows = Array.from({ length: b.rows }, (_, r) => r);
    const order = b.ladder ? rows.slice().reverse() : rows;
    const tmpl = (b.ladder ? '3.2rem ' : '') + b.cols.map((c) => (c.type === 'text' ? 'minmax(8rem, 1fr)' : '6.5rem')).join(' ');
    return `<div class="blk table ${b.ladder ? 'ladder' : ''}" data-b="${id}">
      <div class="q">${esc(b.label)}</div>
      <div class="tbl-scroll"><div class="tbl" style="grid-template-columns:${tmpl}" role="table">
        <div class="tr th" role="row">${b.ladder ? '<span role="columnheader" class="rung-h">Step</span>' : ''}${b.cols.map((c) => `<span role="columnheader">${esc(c.t)}</span>`).join('')}</div>
        ${order.map((r) => `<div class="tr" role="row">${b.ladder ? `<span class="rung" role="cell">${r + 1}</span>` : ''}${b.cols.map((c, ci) => {
          const k = `${b.key}.${r}.${ci}`;
          if (c.type === 'check') return `<span role="cell" class="td center"><label class="check solo"><input type="checkbox" data-k="${esc(k)}" data-kind="check" aria-label="${esc(c.t)}, row ${r + 1}"><span class="box" aria-hidden="true"></span></label></span>`;
          const num = c.type === 'num';
          return `<span role="cell" class="td"><span class="field inline" data-wrap="${esc(k)}"><input class="ruled ${num ? 'num' : ''}" type="text" ${num ? 'inputmode="numeric" maxlength="2"' : ''} data-k="${esc(k)}" data-kind="text" aria-label="${esc(c.t)}, row ${r + 1}" autocomplete="off"><span class="lock-tag"></span></span></span>`;
        }).join('')}</div>`).join('')}
      </div></div></div>`;
  },

  row: (b, id) => `<div class="blk-row" data-b="${id}">${b.blocks.map((c, j) => render(c, `${id}.${j}`)).join('')}</div>`,

  moodweek: (b, id) => `<div class="blk moodweek" data-b="${id}"><div class="q">${esc(b.label)}</div>
    <div class="mw" role="table">
      ${DAYS.map((d, di) => `<div class="mw-row" role="row"><span class="mw-day" role="rowheader">${d}</span>
        <span class="mw-faces" role="group" aria-label="${d}">${MOODS.map((m, mi) => `<button type="button" class="face" data-k="${esc(`${b.key}.${di}`)}" data-kind="choice" data-v="${mi}" aria-pressed="false" aria-label="${m.t}" title="${m.t}">${m.e}</button>`).join('')}</span></div>`).join('')}
    </div></div>`,

  breathe: (b, id) => `<div class="blk breathe" data-b="${id}">
    <div class="balloon-wrap"><svg class="balloon" viewBox="0 0 120 160" aria-hidden="true">
      <path d="M60,8 C92,8 108,36 108,62 C108,96 82,118 64,124 L60,124 C40,118 12,96 12,62 C12,36 28,8 60,8 Z" fill="#E0559A" stroke="#1F2B4D" stroke-width="3"/>
      <path d="M38,34 C30,42 28,52 29,60" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".7"/>
      <path d="M54,124 L66,124 L62,132 L58,132 Z" fill="#E0559A" stroke="#1F2B4D" stroke-width="2.5" stroke-linejoin="round"/>
      <path d="M60,132 C52,142 68,148 58,158" fill="none" stroke="#1F2B4D" stroke-width="2.5" stroke-linecap="round"/></svg></div>
    <div class="breathe-side">
      <p class="breathe-say" aria-live="polite">Press start, then breathe along with the balloon.</p>
      <p class="breathe-count"></p>
      <button type="button" class="btn primary" data-breathe>Start</button>
    </div></div>`,

  figure: (b, id) => `<div class="blk figure" data-b="${id}">${figure(b.art)}</div>`,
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
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, this.canvas.width, this.canvas.height);
    g.setTransform(this.scale, 0, 0, this.scale, 0, 0);
    for (const s of this.strokes) this.paint(s, 0);
  }

  drawFrom(id, fromPt) {
    const s = this.strokes.find((x) => x.id === id);
    if (!s || !this.scale) return;
    this.g.setTransform(this.scale, 0, 0, this.scale, 0, 0);
    this.paint(s, fromPt);
  }

  paint(s, fromPt) {
    const g = this.g;
    if (s.s) {
      g.save();
      g.globalCompositeOperation = 'source-over';
      g.font = `${s.size}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`;
      g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(s.s, s.x, s.y);
      g.restore();
      return;
    }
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
      e.preventDefault();
      const [x, y] = this.pos(e);
      const id = `${this.ctx.me.id.slice(0, 6)}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`;
      if (this.tool === 'stamp') {
        this.ctx.emit({ type: 'stamp', canvas: this.key, stroke: { id, by: this.ctx.me.id, s: this.stampChar, x, y, size: STAMP_SIZES[this.size] } });
        return;
      }
      cv.setPointerCapture(e.pointerId);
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
  }

  bindTools() {
    const r = this.root;
    const crayons = r.querySelectorAll('.crayon');
    const setColor = (c) => {
      this.color = c;
      crayons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.color === c && this.tool === 'pen')));
    };
    const setTool = (t) => {
      this.tool = t;
      r.querySelectorAll('[data-tool]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.tool === t)));
      r.querySelector('.stamp-tray').hidden = t !== 'stamp';
      this.stage.dataset.tool = t;
      setColor(this.color);
    };
    crayons.forEach((b) => b.addEventListener('click', () => { this.tool = 'pen'; setTool('pen'); setColor(b.dataset.color); }));
    r.querySelectorAll('[data-size]').forEach((b) => b.addEventListener('click', () => {
      this.size = +b.dataset.size;
      r.querySelectorAll('[data-size]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    }));
    r.querySelectorAll('[data-tool]').forEach((b) => b.addEventListener('click', () => setTool(this.tool === b.dataset.tool ? 'pen' : b.dataset.tool)));
    r.querySelectorAll('[data-stamp]').forEach((b) => b.addEventListener('click', () => {
      this.stampChar = b.dataset.stamp;
      r.querySelectorAll('[data-stamp]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    }));
    const confirmBox = r.querySelector('.clear-confirm');
    r.querySelector('[data-act="undo"]').addEventListener('click', () => {
      const mine = this.strokes.filter((s) => s.by === this.ctx.me.id);
      const last = mine[mine.length - 1];
      if (last) this.ctx.emit({ type: 'undo', canvas: this.key, id: last.id });
    });
    r.querySelector('[data-act="clear"]').addEventListener('click', () => { confirmBox.hidden = false; });
    r.querySelector('[data-act="clear-no"]').addEventListener('click', () => { confirmBox.hidden = true; });
    r.querySelector('[data-act="clear-yes"]').addEventListener('click', () => {
      confirmBox.hidden = true;
      this.ctx.emit({ type: 'clear', canvas: this.key });
    });
    setTool('pen');
  }

  destroy() { this.ro.disconnect(); }
}

// ── Breathing guide (local to each screen) ──────────────────────────
function bindBreathe(root) {
  const btn = root.querySelector('[data-breathe]');
  const say = root.querySelector('.breathe-say');
  const count = root.querySelector('.breathe-count');
  const balloon = root.querySelector('.balloon');
  let timers = [];
  let running = false;
  const stop = (msg) => {
    timers.forEach(clearTimeout); timers = []; running = false;
    btn.textContent = 'Start again';
    balloon.style.transitionDuration = '1.2s';
    balloon.style.transform = 'scale(.62)';
    say.textContent = msg || 'Press start, then breathe along with the balloon.';
    count.textContent = '';
  };
  const IN = 4; const OUT = 6; const ROUNDS = 5;
  const run = () => {
    running = true; btn.textContent = 'Stop';
    let t = 0;
    for (let r = 0; r < ROUNDS; r++) {
      timers.push(setTimeout(() => {
        say.textContent = 'Breathe in through your nose…';
        balloon.style.transitionDuration = `${IN}s`; balloon.style.transform = 'scale(1)';
      }, t));
      for (let i = 1; i <= IN; i++) timers.push(setTimeout(() => { count.textContent = String(i); }, t + (i - 1) * 1000));
      t += IN * 1000;
      timers.push(setTimeout(() => {
        say.textContent = 'Blow out slowly, like letting air out of a balloon…';
        balloon.style.transitionDuration = `${OUT}s`; balloon.style.transform = 'scale(.62)';
      }, t));
      for (let i = OUT; i >= 1; i--) timers.push(setTimeout(() => { count.textContent = String(i); }, t + (OUT - i) * 1000));
      t += OUT * 1000;
    }
    timers.push(setTimeout(() => stop('Nice breathing! Five balloons. How does your body feel?'), t));
  };
  balloon.style.transform = 'scale(.62)';
  btn.addEventListener('click', () => (running ? stop() : run()));
  return () => timers.forEach(clearTimeout);
}

// ── Public: render a worksheet into a container ─────────────────────
export function renderWorksheet(host, ws, ctx) {
  // ctx: { rec: () => record, me: {id,color,name}, emit(op), onFocus(key|null) }
  host.innerHTML = ws.blocks.map((b, i) => render(b, String(i))).join('');
  const pads = new Map();
  const cleanups = [];

  host.querySelectorAll('[data-canvas]').forEach((el) => {
    const b = findBlock(ws.blocks, el.dataset.canvas);
    pads.set(el.dataset.canvas, new DrawPad(el, el.dataset.canvas, b.aspect, ctx));
  });
  host.querySelectorAll('.breathe').forEach((el) => cleanups.push(bindBreathe(el)));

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

  const autosize = (el) => {
    if (el.tagName !== 'TEXTAREA') return;
    el.style.height = 'auto';
    el.style.height = `${el.scrollHeight}px`;
  };

  host.addEventListener('input', (e) => {
    const el = e.target;
    if (el.dataset.kind === 'text') { autosize(el); ctx.emit({ type: 'field', key: el.dataset.k, value: el.value }); }
  });
  host.addEventListener('change', (e) => {
    const el = e.target;
    if (el.dataset.kind === 'check') ctx.emit({ type: 'field', key: el.dataset.k, value: el.checked });
  });
  host.addEventListener('focusin', (e) => { if (e.target.dataset?.kind === 'text') ctx.onFocus(e.target.dataset.k); });
  host.addEventListener('focusout', (e) => { if (e.target.dataset?.kind === 'text') ctx.onFocus(null); });

  function updateField(key, value) {
    const els = host.querySelectorAll(`[data-k="${sel(key)}"]`);
    els.forEach((el) => {
      const kind = el.dataset.kind;
      if (kind === 'text') {
        if (document.activeElement !== el) { el.value = value ?? ''; autosize(el); }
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
  }

  function setLock(key, peer) {
    const wrap = host.querySelector(`[data-wrap="${sel(key)}"]`);
    if (!wrap) return;
    const input = wrap.querySelector('[data-kind="text"]');
    const tag = wrap.querySelector('.lock-tag');
    if (peer) {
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

  return {
    updateField,
    setLock,
    pad: (key) => pads.get(key),
    redrawAll: () => pads.forEach((p) => p.redraw()),
    destroy: () => { pads.forEach((p) => p.destroy()); cleanups.forEach((f) => f()); },
  };
}

function findBlock(blocks, key) {
  for (const b of blocks) {
    if (b.key === key) return b;
    if (b.blocks) { const f = findBlock(b.blocks, key); if (f) return f; }
  }
  return null;
}
