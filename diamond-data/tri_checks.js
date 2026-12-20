#!/usr/bin/env node
// Checks of the Diamond Cup simulator (tri_life.js) in Node: neighbors, hand-built rule cases,
// generation-by-generation agreement with an independent reference engine, and the pixel map.
// Usage: node tri_checks.js
'use strict';
const { loadGOL, newBoard } = require('./tri_engine.js');

let failures = 0, passes = 0;
function check(ok, what) {
  if (ok) passes++;
  else { failures++; console.log('FAIL: ' + what); }
}

// ---------- reference geometry: two triangles are neighbors when they share a vertex ----------
// Vertices in half-side units horizontally and rows vertically; up triangle (x, y) has its apex at
// (2x + 1, y) and its base corners at (2x - 1, y + 1) and (2x + 3, y + 1).
function vertices(x, y, cols, rows) {
  const up = ((x + y) & 1) === 0;
  const v = up ? [[2 * x + 1, y], [2 * x - 1, y + 1], [2 * x + 3, y + 1]]
               : [[2 * x - 1, y], [2 * x + 3, y], [2 * x + 1, y + 1]];
  return v.map(([a, b]) => `${((a % (2 * cols)) + 2 * cols) % (2 * cols)},${((b % rows) + rows) % rows}`);
}
function referenceNeighbors(cols, rows) {
  const at = new Map();
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
    for (const v of vertices(x, y, cols, rows)) { if (!at.has(v)) at.set(v, []); at.get(v).push(y * cols + x); }
  }
  const out = [];
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
    const i = y * cols + x, s = new Set();
    for (const v of vertices(x, y, cols, rows)) for (const j of at.get(v)) if (j !== i) s.add(j);
    out.push(s);
  }
  return out;
}

// ---------- reference engine: dense, one pass over every cell, neighbors from shared vertices ----------
function referenceStep(st, co, nb, rule) {
  const n = st.length, ns = new Uint8Array(n), nc = new Uint8Array(n);
  for (let i = 0; i < n; i++) {
    let tot = 0, n1 = 0, n2 = 0, d1 = 0, d2 = 0;
    for (const j of nb[i]) {
      if (st[j] === 1) { tot++; if (co[j] === 1) n1++; else if (co[j] === 2) n2++; }
      else if (st[j] >= 2) { if (co[j] === 1) d1++; else if (co[j] === 2) d2++; }
    }
    if (st[i] === 1) {
      nc[i] = n1 > n2 ? 1 : n2 > n1 ? 2 : n1 > 0 ? (d1 > d2 ? 1 : d2 > d1 ? 2 : co[i]) : co[i];
      ns[i] = rule.s.includes(tot) ? 1 : 2;
    } else if (st[i] >= 2) {
      ns[i] = st[i] + 1 <= rule.c - 1 ? st[i] + 1 : 0;
      nc[i] = ns[i] ? co[i] : 0;
    } else if (tot > 0 && rule.b.includes(tot)) {
      ns[i] = 1;
      nc[i] = n1 > n2 ? 1 : n2 > n1 ? 2 : 3;
    }
  }
  return [ns, nc];
}

function mulberry32(seed) {
  return function () {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const GOL = loadGOL();

// ---------- 1. neighbors ----------
for (const [cols, rows] of [[168, 66], [96, 40], [8, 6], [6, 4]]) {
  const table = GOL.listLife.buildNeighborTable(cols, rows);
  const ref = referenceNeighbors(cols, rows);
  let distinct = true, back = true, same = true;
  for (let i = 0; i < cols * rows; i++) {
    const mine = new Set(Array.from(table.slice(12 * i, 12 * i + 12)));
    if (mine.size !== 12 || mine.has(i)) distinct = false;
    for (const j of mine) if (!Array.from(table.slice(12 * j, 12 * j + 12)).includes(i)) back = false;
    if (mine.size !== ref[i].size || [...mine].some((j) => !ref[i].has(j))) same = false;
  }
  check(distinct, `${cols} x ${rows}: every cell has 12 distinct neighbors other than itself`);
  check(back, `${cols} x ${rows}: every neighbor lists the cell back`);
  check(same, `${cols} x ${rows}: neighbors equal the cells sharing a vertex`);
}

// ---------- 2. hand-built cases ----------
const COLS = 24, ROWS = 20;
const refNb = referenceNeighbors(COLS, ROWS);
function nbOf(x, y) { return [...refNb[y * COLS + x]].map((j) => [j % COLS, (j / COLS) | 0]); }
function stepOnce(rule, cells) {
  const L = newBoard(GOL, COLS, ROWS, rule, cells);
  L.nextGeneration();
  return L;
}
for (const rule of [{ b: [2, 3], s: [2, 3, 4], c: 8 }, { b: [3, 4], s: [3, 4, 5], c: 4 }, { b: [2], s: [3, 4, 5], c: 14 }]) {
  const name = `B${rule.b.join('')}/S${rule.s.join('')}/C${rule.c}`;
  for (const [tx, ty] of [[10, 10], [11, 10]]) {
    const kindName = ((tx + ty) & 1) === 0 ? 'up' : 'down';
    const nbs = nbOf(tx, ty);
    for (let k = 0; k <= 12; k++) {
      // Birth: k live team-1 neighbors around a dead cell
      let L = stepOnce(rule, nbs.slice(0, k).map(([x, y]) => [x, y, 1]));
      const born = L.isAlive(tx, ty);
      check(born === (k > 0 && rule.b.includes(k)), `${name} ${kindName}: dead cell with ${k} live neighbors born=${born}`);
      if (born) check(L.getCellColor(tx, ty) === 1, `${name} ${kindName}: newborn of ${k} team-1 neighbors is team 1`);
      // Survival: the same around a live team-2 cell
      L = stepOnce(rule, [[tx, ty, 2], ...nbs.slice(0, k).map(([x, y]) => [x, y, 1])]);
      const lives = L.isAlive(tx, ty);
      check(lives === rule.s.includes(k), `${name} ${kindName}: live cell with ${k} live neighbors survives=${lives}`);
      if (!lives) check(L.isDeadWait(tx, ty, 0), `${name} ${kindName}: a cell that dies enters dead wait phase 0`);
      if (k > 0) check((lives ? L.getCellColor(tx, ty) : L.getDeadWaitColor(tx, ty)) === 1, `${name} ${kindName}: cell with ${k} team-1 neighbors takes team 1`);
    }
    // Tied birth makes a referee
    const b0 = rule.b.find((n) => n % 2 === 0);
    if (b0) {
      const cells = nbs.slice(0, b0).map(([x, y], i) => [x, y, i % 2 ? 2 : 1]);
      const L = stepOnce(rule, cells);
      check(L.isAlive(tx, ty) && L.getCellColor(tx, ty) === 3, `${name} ${kindName}: tied birth of ${b0} makes a referee`);
    }
  }
  // Dead wait timeline: a lone cell dies, waits c - 2 generations, then is dead; a dead wait cell is not reborn
  let L = newBoard(GOL, COLS, ROWS, rule, [[5, 5, 1]]);
  const states = [];
  for (let g = 0; g < rule.c; g++) { L.nextGeneration(); states.push(L.state[L.cellIndex(5, 5)]); }
  const want = []; for (let p = 2; p <= rule.c - 1; p++) want.push(p); want.push(0);
  check(JSON.stringify(states.slice(0, rule.c - 1)) === JSON.stringify(want), `${name}: lone cell states ${states.join(',')} expected ${want.join(',')}`);
  // Blocked rebirth: dead wait cell with a birth count of neighbors stays in dead wait
  L = newBoard(GOL, COLS, ROWS, rule, [[10, 10, 1]]);
  L.nextGeneration();
  const bn = rule.b[0];
  for (const [x, y] of nbOf(10, 10).slice(0, bn)) L.addAliveCell(x, y, 2);
  L.nextGeneration();
  check(!L.isAlive(10, 10) && (rule.c === 3 ? true : L.isDeadWait(10, 10)), `${name}: dead wait cell with ${bn} live neighbors is not reborn`);
}
// Survival color tie broken by dead wait neighbors
{
  const rule = { b: [9], s: [2], c: 8 };
  const nbs = nbOf(10, 10);
  const L = newBoard(GOL, COLS, ROWS, rule, [[10, 10, 1], [...nbs[0], 1], [...nbs[1], 2], [...nbs[2], 2]]);
  // Put neighbor 2 into dead wait as team 2 by building it directly
  const i2 = L.cellIndex(...nbs[2]);
  L.removeAliveCell(...nbs[2]);
  L.state[i2] = 2; L.color[i2] = 2; L.deadWaitCells[0][L.deadWaitCounts[0]++] = i2;
  L.nextGeneration();
  check(L.isAlive(10, 10) && L.getCellColor(10, 10) === 2, 'tied survivor takes the majority color of dead wait neighbors');
}

// ---------- 3. site engine against the reference engine ----------
const RUNS = [
  [168, 66, { b: [2, 3], s: [2, 3, 4], c: 8 }, 0.45, 600],
  [96, 40, { b: [3, 4], s: [3, 4, 5], c: 14 }, 0.4, 400],
  [40, 30, { b: [2], s: [3, 4, 5], c: 4 }, 0.3, 400],
  [24, 18, { b: [2, 3], s: [2, 3], c: 3 }, 0.5, 300],
  [8, 6, { b: [2, 3], s: [2, 3, 4], c: 6 }, 0.5, 200],
  [6, 4, { b: [3], s: [2, 3, 4], c: 5 }, 0.6, 200],
];
for (const [cols, rows, rule, fill, gens] of RUNS) {
  const rnd = mulberry32(cols * 1000 + rows);
  const cells = [];
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) if (rnd() < fill) cells.push([x, y, rnd() < 0.5 ? 1 : 2]);
  const L = newBoard(GOL, cols, rows, rule, cells);
  const nb = referenceNeighbors(cols, rows);
  let st = new Uint8Array(cols * rows), co = new Uint8Array(cols * rows);
  for (const [x, y, t] of cells) { st[y * cols + x] = 1; co[y * cols + x] = t; }
  let first = -1;
  for (let g = 1; g <= gens && first < 0; g++) {
    L.nextGeneration();
    [st, co] = referenceStep(st, co, nb, rule);
    for (let i = 0; i < st.length; i++) {
      const sc = L.state[i] === 0 ? 0 : L.color[i];
      if (L.state[i] !== st[i] || sc !== co[i]) { first = g; break; }
    }
  }
  const name = `B${rule.b.join('')}/S${rule.s.join('')}/C${rule.c}`;
  check(first < 0, `${cols} x ${rows} ${name}: site engine equals the reference engine on every cell for ${gens} generations` + (first >= 0 ? ` (first difference at generation ${first})` : ''));
}

// ---------- 4. pixel map ----------
function pixelChecks(cols, rows, cellSize, overlay) {
  GOL.columns = cols; GOL.rows = rows; GOL.cellSize = cellSize;
  GOL.grid.mapOverlay = overlay;
  GOL.canvas.canvas = GOL._canvasStub;
  GOL.canvas.context = GOL._canvasStub.getContext('2d');
  GOL.canvas.buildPixelMap();
  const C = GOL.canvas, W = C.width, Ht = C.height, S = C.step, H = C.rowHeight;
  const tag = `${cols} x ${rows} at cellSize ${cellSize}`;
  check(W === cols * cellSize / 2 && Ht === rows * Math.round(cellSize * Math.sqrt(3) / 2), `${tag}: canvas ${W} x ${Ht}`);
  const nb = referenceNeighbors(cols, rows);
  // Every pixel center lies in its owner triangle, measured with floats across the wraparound
  let inside = true, counts = new Int32Array(cols * rows);
  for (let py = 0; py < Ht; py++) for (let px = 0; px < W; px++) {
    const o = C.owner[py * W + px]; counts[o]++;
    const x = o % cols, y = (o / cols) | 0;
    const X = px + 0.5, r = Math.floor((py + 0.5) / H), t = (py + 0.5 - r * H) / H;
    if (r !== y) { inside = false; continue; }
    const up = ((x + y) & 1) === 0;
    const lo = up ? (x + 0.5 - t) * S : (x - 0.5 + t) * S, hi = up ? (x + 0.5 + t) * S : (x + 1.5 - t) * S;
    const ok = [-W, 0, W].some((sh) => X + sh >= lo - 1e-9 && X + sh <= hi + 1e-9);
    if (!ok) inside = false;
  }
  check(inside, `${tag}: every pixel center lies inside its owner triangle`);
  const upCounts = new Set(), downCounts = new Set();
  for (let i = 0; i < cols * rows; i++) ((((i % cols) + ((i / cols) | 0)) & 1) === 0 ? upCounts : downCounts).add(counts[i]);
  check(upCounts.size === 1 && downCounts.size === 1 && !upCounts.has(0) && !downCounts.has(0), `${tag}: up triangles own ${[...upCounts]} pixels each, down triangles ${[...downCounts]}`);
  // Pixels of different cells touch only when the cells are neighbors; edge neighbors always touch
  let onlyNeighbors = true;
  const touch = new Map();
  for (let py = 0; py < Ht; py++) for (let px = 0; px < W; px++) {
    const o = C.owner[py * W + px];
    for (const q of [C.owner[py * W + (px + 1) % W], C.owner[((py + 1) % Ht) * W + px]]) {
      if (q === o) continue;
      if (!nb[o].has(q)) onlyNeighbors = false;
      touch.set(o * 1e6 + q, 1); touch.set(q * 1e6 + o, 1);
    }
  }
  check(onlyNeighbors, `${tag}: pixels of different cells touch only when the cells are neighbors`);
  let edges = true;
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
    const up = ((x + y) & 1) === 0, i = y * cols + x;
    const e = [y * cols + (x + cols - 1) % cols, y * cols + (x + 1) % cols, (up ? (y + 1) % rows : (y + rows - 1) % rows) * cols + x];
    for (const j of e) if (!touch.has(i * 1e6 + j)) edges = false;
  }
  check(edges, `${tag}: every cell touches its 3 edge neighbors`);
  // Grid lines and midlines
  const midCol = cols / 2, midRow = rows / 2;
  let midOk = true, midSeen = 0;
  for (let p = 0; p < W * Ht; p++) {
    if (C.kind[p] !== 2) continue;
    midSeen++;
    const x = C.owner[p] % cols, y = (C.owner[p] / cols) | 0;
    if (!(x === midCol - 1 || x === midCol || y === midRow - 1 || y === midRow)) midOk = false;
  }
  if (overlay) check(midOk && midSeen > 0, `${tag}: ${midSeen} midline pixels, all on cells beside the middle column or row boundary`);
  else check(midSeen === 0, `${tag}: no midlines without the map overlay`);
  // Click lookup returns the owner
  let click = true;
  for (let k = 0; k < 2000; k++) {
    const px = (k * 7919) % W, py = (k * 104729) % Ht, o = C.owner[py * W + px];
    const [cx, cy] = C.cellAt(px + 0.3, py + 0.6);
    if (cy * cols + cx !== o) click = false;
  }
  check(click, `${tag}: click lookup returns each pixel's owner`);
}
for (const [cols, rows, cs, ov] of [[168, 66, 10, false], [168, 66, 10, true], [96, 40, 8, true], [8, 6, 20, true], [6, 4, 2, false], [40, 30, 14, true], [20, 10, 40, false]]) pixelChecks(cols, rows, cs, ov);

console.log(`${passes} checks passed, ${failures} failed`);
process.exit(failures ? 1 : 0);
