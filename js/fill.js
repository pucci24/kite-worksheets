// The fill bucket. findArea() takes a flattened picture (paper, printed outlines and
// crayon) and a tap, and returns the outline of the area to color as closed loops of
// points: [[x,y,x,y,…], …], the outer edge first and any holes after it.
//
// The area is worked out once, on the device that tapped, and then shared and saved as
// a shape. That way every screen shows the same thing, whatever its size.
//
// Children rarely close their shapes perfectly, and some printed outlines are dashed.
// If color would run out to the edge of the page, small gaps are treated as closed.

const TOLERANCE = 36; // how different a color must be to stop the paint (0–255)
const GAPS = [3, 6, 9, 13, 18, 25]; // half-widths of gaps to try closing, smallest first
const MAX_NUMBERS = 6000;

export function findArea(data, W, H, tapX, tapY) {
  const N = W * H;
  const near = (i, r, g, b) => Math.abs(data[i * 4] - r) <= TOLERANCE && Math.abs(data[i * 4 + 1] - g) <= TOLERANCE && Math.abs(data[i * 4 + 2] - b) <= TOLERANCE;
  const seed = pickSeed(W, H, tapX, tapY, near, data);
  const [r, g, b] = [data[seed * 4], data[seed * 4 + 1], data[seed * 4 + 2]];
  const open = new Uint8Array(N);
  for (let i = 0; i < N; i++) if (near(i, r, g, b)) open[i] = 1;

  let area = flood(open, W, H, seed);
  if (area.edge) area = closeGaps(area.mask, W, H, seed) || area;
  return outline(area.mask, W, H);
}

// A tap that lands on a thin line means the space next to it, not the line.
function pickSeed(W, H, tapX, tapY, near, data) {
  const clampX = (x) => Math.max(0, Math.min(W - 1, Math.round(x)));
  const clampY = (y) => Math.max(0, Math.min(H - 1, Math.round(y)));
  const at = (x, y) => clampY(y) * W + clampX(x);
  const even = (x, y) => {
    const c = at(x, y) * 4;
    for (let a = 0; a < 8; a++) if (!near(at(x + Math.cos(a * 0.785) * 4, y + Math.sin(a * 0.785) * 4), data[c], data[c + 1], data[c + 2])) return false;
    return true;
  };
  for (const d of [0, 5, 9, 13]) {
    for (let a = 0; a < (d ? 8 : 1); a++) {
      const x = tapX + Math.cos(a * 0.785) * d; const y = tapY + Math.sin(a * 0.785) * d;
      if (even(x, y)) return at(x, y);
    }
  }
  return at(tapX, tapY);
}

function flood(open, W, H, start) {
  const mask = new Uint8Array(W * H);
  const stack = new Int32Array(W * H);
  let n = 0; let edge = false;
  mask[start] = 1; stack[n++] = start;
  while (n) {
    const i = stack[--n];
    const x = i % W;
    if (x === 0 || x === W - 1 || i < W || i >= W * (H - 1)) edge = true;
    if (x > 0 && open[i - 1] && !mask[i - 1]) { mask[i - 1] = 1; stack[n++] = i - 1; }
    if (x < W - 1 && open[i + 1] && !mask[i + 1]) { mask[i + 1] = 1; stack[n++] = i + 1; }
    if (i >= W && open[i - W] && !mask[i - W]) { mask[i - W] = 1; stack[n++] = i - W; }
    if (i < W * (H - 1) && open[i + W] && !mask[i + W]) { mask[i + W] = 1; stack[n++] = i + W; }
  }
  return { mask, edge };
}

// Flood only where a disc of radius r fits, so narrow gaps block it, then let the
// color settle back toward the lines. Settling only ever moves closer to a line, which
// fills corners but can't pass the middle of a gap.
function closeGaps(full, W, H, seed) {
  const dist = distances(full, W, H);
  const room = new Uint8Array(W * H);
  const coreFor = (gap) => {
    const start = nearestRoom(dist, full, W, H, seed, gap * 3);
    if (start < 0) return null; // the space is narrower than the gap
    for (let i = 0; i < room.length; i++) room[i] = dist[i] > gap * 3 ? 1 : 0;
    return flood(room, W, H, start);
  };
  // If closing the biggest gaps still runs off the page, this is the background.
  if (coreFor(GAPS[GAPS.length - 1])?.edge) return null;
  for (const gap of GAPS) {
    const core = coreFor(gap);
    if (!core) return null;
    if (core.edge) continue;
    const mask = core.mask;
    let from = [];
    for (let i = 0; i < mask.length; i++) if (mask[i]) from.push(i);
    let edge = false;
    for (let step = 0; step < gap * 5 && from.length; step++) {
      const next = [];
      for (const i of from) {
        const x = i % W;
        const visit = (j) => { if (full[j] && !mask[j] && dist[j] <= dist[i]) { mask[j] = 1; next.push(j); } };
        if (x > 0) visit(i - 1); else edge = true;
        if (x < W - 1) visit(i + 1); else edge = true;
        if (i >= W) visit(i - W); else edge = true;
        if (i < W * (H - 1)) visit(i + W); else edge = true;
      }
      from = next;
    }
    if (!edge) return { mask, edge };
  }
  return null;
}

// Distance from each open pixel to the nearest line, in thirds of a pixel.
function distances(open, W, H) {
  const d = new Uint16Array(W * H);
  const far = 60000;
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const i = y * W + x;
      if (!open[i]) continue;
      let v = far;
      if (x > 0) v = Math.min(v, d[i - 1] + 3);
      if (y > 0) {
        v = Math.min(v, d[i - W] + 3);
        if (x > 0) v = Math.min(v, d[i - W - 1] + 4);
        if (x < W - 1) v = Math.min(v, d[i - W + 1] + 4);
      }
      d[i] = v;
    }
  }
  for (let y = H - 1; y >= 0; y--) {
    for (let x = W - 1; x >= 0; x--) {
      const i = y * W + x;
      if (!open[i]) continue;
      let v = d[i];
      if (x < W - 1) v = Math.min(v, d[i + 1] + 3);
      if (y < H - 1) {
        v = Math.min(v, d[i + W] + 3);
        if (x < W - 1) v = Math.min(v, d[i + W + 1] + 4);
        if (x > 0) v = Math.min(v, d[i + W - 1] + 4);
      }
      d[i] = v;
    }
  }
  return d;
}

// From a tap close to a line, walk to the nearest spot with enough room around it.
function nearestRoom(dist, open, W, H, seed, need) {
  if (dist[seed] > need) return seed;
  const seen = new Set([seed]);
  let from = [seed];
  for (let step = 0; step < need && from.length; step++) {
    const next = [];
    for (const i of from) {
      const x = i % W;
      for (const j of [x > 0 ? i - 1 : -1, x < W - 1 ? i + 1 : -1, i - W, i + W]) {
        if (j < 0 || j >= dist.length || !open[j] || seen.has(j) || dist[j] < dist[i]) continue;
        if (dist[j] > need) return j;
        seen.add(j); next.push(j);
      }
    }
    from = next;
  }
  return -1;
}

// Walk around the edges of the area, keeping it on the right-hand side.
function outline(mask, W, H) {
  const inside = (x, y) => x >= 0 && y >= 0 && x < W && y < H && mask[y * W + x] === 1;
  const seen = new Uint8Array(W * H);
  const DX = [1, 0, -1, 0]; const DY = [0, 1, 0, -1];
  // The pixels ahead on the right and on the left, for each heading.
  const RX = [0, -1, -1, 0]; const RY = [0, 0, -1, -1];
  const LX = [0, 0, -1, -1]; const LY = [-1, 0, 0, -1];
  const loops = [];
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      if (!inside(x, y) || inside(x, y - 1) || seen[y * W + x]) continue;
      const pts = [];
      let cx = x; let cy = y; let d = 0; let sum = 0;
      do {
        if (d === 0) seen[cy * W + cx] = 1;
        const nx = cx + DX[d]; const ny = cy + DY[d];
        sum += cx * ny - nx * cy;
        cx = nx; cy = ny;
        let turn = d;
        if (!inside(cx + RX[d], cy + RY[d])) turn = (d + 1) % 4;
        else if (inside(cx + LX[d], cy + LY[d])) turn = (d + 3) % 4;
        if (turn !== d) pts.push(cx, cy);
        d = turn;
      } while (cx !== x || cy !== y || d !== 0);
      const size = sum / 2;
      if (size > 0 || size < -6) loops.push({ pts, size }); // skip one-pixel specks
    }
  }
  loops.sort((a, b) => b.size - a.size);
  if (!loops.length) return null;
  let tol = 0.8;
  let out;
  do {
    out = loops.map((l) => simplify(l.pts, tol)).filter((p) => p.length >= 6).slice(0, 300);
    tol *= 1.7;
  } while (out.reduce((n, p) => n + p.length, 0) > MAX_NUMBERS && tol < 40);
  return out.length ? out : null;
}

// Drop points that sit within `tol` of a straight line (Ramer–Douglas–Peucker), for a
// closed loop: split it at the two points furthest apart from the start.
function simplify(p, tol) {
  const n = p.length / 2;
  if (n < 5) return p.slice();
  const keep = new Uint8Array(n);
  let far = 0; let best = -1;
  for (let i = 1; i < n; i++) { const q = (p[i * 2] - p[0]) ** 2 + (p[i * 2 + 1] - p[1]) ** 2; if (q > best) { best = q; far = i; } }
  keep[0] = keep[far] = 1;
  const todo = [[0, far], [far, n]];
  while (todo.length) {
    const [a, b] = todo.pop();
    const ax = p[a * 2]; const ay = p[a * 2 + 1];
    const e = b % n;
    const bx = p[e * 2] - ax; const by = p[e * 2 + 1] - ay;
    const len = Math.hypot(bx, by) || 1;
    let at = -1; let max = tol;
    for (let i = a + 1; i < b; i++) {
      const off = Math.abs((p[i * 2] - ax) * by - (p[i * 2 + 1] - ay) * bx) / len;
      if (off > max) { max = off; at = i; }
    }
    if (at > 0) { keep[at] = 1; todo.push([a, at], [at, b]); }
  }
  const out = [];
  for (let i = 0; i < n; i++) if (keep[i]) out.push(p[i * 2], p[i * 2 + 1]);
  return out;
}

export function areaPath(loops) {
  const path = new Path2D();
  for (const p of loops) {
    path.moveTo(p[0], p[1]);
    for (let i = 2; i < p.length; i += 2) path.lineTo(p[i], p[i + 1]);
    path.closePath();
  }
  return path;
}
