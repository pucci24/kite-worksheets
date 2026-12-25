// The "Progress and notes" page: ratings over time from dated copies of worksheets,
// mood weeks, feelings named most, a list of past work, and the grown-up's notes.
import { WORKSHEETS, byId, catById, sheetFor, bestBand } from './worksheets.js';
import { store, hasWork } from './store.js';
import { esc, MOODS } from './widgets.js';

const SERIES = ['#2F56C6', '#C2560A']; // checked for color-blind separation and contrast on paper
const day = (ts, opts = { month: 'short', day: 'numeric' }) => new Date(ts).toLocaleDateString(undefined, opts);
export const longDay = (ts) => day(ts, { month: 'long', day: 'numeric', year: 'numeric' });

const sameDay = (a, b) => new Date(a).toDateString() === new Date(b).toDateString();
const clock = (ts) => new Date(ts).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
// The date, plus the time when there's more than one that day (a check-in at the
// start and end of a session, say).
export const stampOf = (ts, all) => `${longDay(ts)}${all.filter((x) => sameDay(x, ts)).length > 1 ? `, ${clock(ts)}` : ''}`;

const scalesIn = (blocks) => blocks.flatMap((b) => (b.type === 'scale' ? [b] : b.blocks ? scalesIn(b.blocks) : []));

// Every filled-in version of a worksheet, oldest first. `ts` is null for the current one.
export function versions(c, ws, band) {
  const out = store.copies(c.id, ws.id).reverse().map(({ ts, rec }) => ({ ts, rec, at: rec.updated || ts }));
  const cur = store.record(c.id, ws.id);
  if (hasWork(cur)) out.push({ ts: null, rec: cur, at: cur.updated || Date.now() });
  return out.map((v) => ({ ...v, sheet: sheetFor(ws, bestBand(ws, v.rec.band || band)) }));
}

function chart(series, max) {
  const W = 360; const H = 168; const L = 30; const R = 16; const T = 14; const Bt = 30;
  const n = series[0].points.length;
  const x = (i) => (n === 1 ? (L + W - R) / 2 : L + 10 + (i * (W - L - R - 20)) / (n - 1));
  const y = (v) => T + (1 - v / max) * (H - T - Bt);
  const ticks = max === 5 ? [1, 3, 5] : [0, 5, 10];
  const at = series[0].points.map((p) => p.at);
  const oneDay = n > 1 && at.every((t) => sameDay(t, at[0]));
  const labels = n === 1 ? [0] : n < 5 ? at.map((_, i) => i) : [0, Math.floor((n - 1) / 2), n - 1];
  return `<svg viewBox="0 0 ${W} ${H}" class="pg-chart" role="img" aria-label="${esc(series.map((s) => `${s.name}: ${s.points.filter((p) => p.v != null).map((p) => `${p.v} on ${day(p.at)}`).join(', ')}`).join('. '))}">
    ${ticks.map((t) => `<line x1="${L}" x2="${W - R}" y1="${y(t)}" y2="${y(t)}" class="pg-grid"/><text x="${L - 8}" y="${y(t) + 4}" text-anchor="end" class="pg-ax">${t}</text>`).join('')}
    ${labels.map((i) => `<text x="${x(i)}" y="${H - 8}" text-anchor="${n > 1 && i === 0 ? 'start' : n > 1 && i === n - 1 ? 'end' : 'middle'}" class="pg-ax">${esc(oneDay ? clock(at[i]) : day(at[i]))}</text>`).join('')}
    ${series.map((s, si) => {
    const pts = s.points.map((p, i) => ({ ...p, x: x(i), i })).filter((p) => p.v != null);
    return `<polyline points="${pts.map((p) => `${p.x.toFixed(1)},${y(p.v).toFixed(1)}`).join(' ')}" fill="none" stroke="${SERIES[si]}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>
      ${pts.map((p) => `<g class="pg-pt" tabindex="0" role="img" aria-label="${esc(`${s.name}: ${p.v} out of ${max}, ${stampOf(p.at, at)}`)}" data-tip="${esc(`${s.short ? `${s.short}: ` : ''}${p.v} out of ${max}`)}" data-when="${esc(stampOf(p.at, at))}">
        <circle cx="${p.x.toFixed(1)}" cy="${y(p.v).toFixed(1)}" r="15" fill="transparent"/>${si ? `<rect x="${(p.x - 4.5).toFixed(1)}" y="${(y(p.v) - 4.5).toFixed(1)}" width="9" height="9" fill="${SERIES[si]}" stroke="#FFFEFA" stroke-width="2"/>` : `<circle cx="${p.x.toFixed(1)}" cy="${y(p.v).toFixed(1)}" r="5.5" fill="${SERIES[si]}" stroke="#FFFEFA" stroke-width="2"/>`}</g>`).join('')}`;
  }).join('')}</svg>`;
}

function ratingCards(c, band) {
  const cards = [];
  for (const ws of WORKSHEETS) {
    const all = versions(c, ws, band);
    if (!all.length) continue;
    const latest = all[all.length - 1].sheet;
    const defs = scalesIn(latest.blocks).slice(0, 2);
    if (!defs.length) continue;
    const max = latest.band === 'little' ? 5 : 10;
    const rows = all.filter((v) => (v.sheet.band === 'little') === (latest.band === 'little')
      && defs.some((d) => typeof v.rec.fields[d.key] === 'number'));
    if (!rows.length) continue;
    const shorts = defs.length > 1 ? ['Before', 'After'] : [''];
    const series = defs.map((d, i) => ({ name: d.label, short: shorts[i], points: rows.map((v) => ({ at: v.at, v: typeof v.rec.fields[d.key] === 'number' ? v.rec.fields[d.key] : null })) }));
    const ends = defs[0].ends;
    cards.push(`<section class="pg-card" style="--cat:${catById[ws.cat].color}">
      <h3><a href="#/kid/${c.id}/${ws.id}"><span aria-hidden="true">${ws.emoji}</span> ${esc(latest.title)}</a></h3>
      <p class="pg-q">${defs.length > 1 ? `<span class="pg-key"><i style="--c:${SERIES[0]}"></i>Before</span><span class="pg-key"><i class="sq" style="--c:${SERIES[1]}"></i>After</span>` : esc(defs[0].label)}</p>
      <div class="pg-plot">${chart(series, max)}<div class="pg-tip" hidden></div></div>
      ${ends ? `<p class="hint">${max === 5 ? 1 : 0} is “${esc(ends[0].toLowerCase())}”, ${max} is “${esc(ends[1].toLowerCase())}”.</p>` : ''}
      ${rows.length === 1 ? '<p class="hint">One rating so far. Start a fresh copy next time to see change.</p>' : ''}
      <details class="pg-table"><summary>Show as a table</summary><table><thead><tr><th scope="col">Date</th>${series.map((s) => `<th scope="col">${esc(s.short || 'Rating')}</th>`).join('')}</tr></thead>
        <tbody>${rows.map((v, i) => `<tr><td>${esc(stampOf(v.at, rows.map((r) => r.at)))}</td>${series.map((s) => `<td>${s.points[i].v ?? '–'}</td>`).join('')}</tr>`).join('')}</tbody></table></details>
    </section>`);
  }
  return cards;
}

function moodWeeks(c, band) {
  const rows = versions(c, byId['mood-week'], band).filter((v) => [0, 1, 2, 3, 4, 5, 6].some((d) => typeof v.rec.fields[`day.${d}`] === 'number'));
  if (!rows.length) return '';
  return `<section class="panel pg-moods"><h2>Mood weeks</h2>
    <div class="tbl-scroll"><table class="pg-mt"><thead><tr><th scope="col">Week of</th>${['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => `<th scope="col">${d}</th>`).join('')}</tr></thead>
    <tbody>${rows.reverse().map((v) => `<tr><th scope="row">${esc(day(v.at))}</th>${[0, 1, 2, 3, 4, 5, 6].map((d) => { const m = MOODS[v.rec.fields[`day.${d}`]]; return `<td>${m ? `<span title="${m.t}">${m.e}</span><span class="sr">${m.t}</span>` : '<span class="pg-none" aria-label="Not filled in">·</span>'}</td>`; }).join('')}</tr>`).join('')}</tbody></table></div></section>`;
}

function feelingCounts(c, band) {
  const all = versions(c, byId['feelings-check-in'], band);
  const tally = new Map();
  let used = 0;
  for (const v of all) {
    const b = v.sheet.blocks.find((x) => x.type === 'choice');
    const picked = b.options.filter((_, i) => v.rec.fields[`${b.key}.${i}`]);
    if (picked.length) used++;
    picked.forEach((o) => tally.set(o.t, { e: o.e, n: (tally.get(o.t)?.n || 0) + 1 }));
  }
  if (used < 2) return '';
  const top = [...tally].sort((a, b) => b[1].n - a[1].n).slice(0, 8);
  return `<section class="panel"><h2>Feelings named most</h2><p class="hint">Across ${used} check-ins.</p>
    <ul class="pg-feel">${top.map(([t, { e, n }]) => `<li><span class="e" aria-hidden="true">${e}</span><strong>${esc(t)}</strong> <span>${n} ${n === 1 ? 'time' : 'times'}</span></li>`).join('')}</ul></section>`;
}

function pastWork(c, band) {
  const items = WORKSHEETS.flatMap((ws) => versions(c, ws, band).map((v) => ({ ...v, ws }))).sort((a, b) => b.at - a.at);
  if (!items.length) return '';
  const groups = new Map();
  items.forEach((it) => { const k = longDay(it.at); groups.set(k, [...(groups.get(k) || []), it]); });
  return `<section class="panel"><h2>Work by date</h2><dl class="pg-dates">${[...groups].map(([d, list]) => `<div><dt>${esc(d)}</dt><dd>${list.map((it) => `<a class="s-item ${it.rec.status}" style="--cat:${catById[it.ws.cat].color}" href="#/kid/${c.id}/${it.ws.id}${it.ts ? `/${it.ts}` : ''}">
      <span class="s-emoji" aria-hidden="true">${it.ws.emoji}</span><span class="s-title">${esc(it.sheet.title)}</span>
      <span class="s-st">${it.rec.status === 'done' ? '★ Done' : 'In progress'}${it.ts ? `, past copy, ${clock(it.at)}` : ''}</span></a>`).join('')}</dd></div>`).join('')}</dl></section>`;
}

export function noteCard(n) {
  return `<li class="pn" data-note="${esc(n.id)}">
    <div class="pn-top"><label>Date <input class="input" type="date" data-ndate value="${esc(n.date)}"></label>
      <button type="button" class="btn small" data-delnote>Delete</button></div>
    <textarea class="input" data-ntext rows="4" aria-label="Note" placeholder="What you worked on, what you noticed, what’s next">${esc(n.text)}</textarea></li>`;
}

export function progressHTML(c, band, notes) {
  const cards = ratingCards(c, band);
  const work = pastWork(c, band);
  return `<section class="panel pg-notes" aria-labelledby="h-notes">
      <div class="pg-head"><h2 id="h-notes">Private notes</h2><button type="button" class="btn small primary" data-addnote>Add a note</button></div>
      <p class="hint">Only you see these. They’re never sent in a live session. They’re stored in this browser without a password, so keep clinical records in your usual system.</p>
      <ol class="pn-list" data-notes>${notes.map(noteCard).join('')}</ol>
    </section>
    ${cards.length ? `<h2 class="pg-h">Ratings over time</h2><div class="pg-grid-cards">${cards.join('')}</div>` : ''}
    ${feelingCounts(c, band)}${moodWeeks(c, band)}${work}
    ${work ? '' : `<section class="panel"><h2>Nothing to show yet</h2><p>Ratings, mood weeks and finished work appear here once ${esc(c.name)} has filled something in. A good first one to repeat each session is <a href="#/kid/${c.id}/feelings-check-in">Feelings Check-In</a>.</p></section>`}`;
}
