#!/usr/bin/env node
// Diamond Cup rule data: fetch Star VIII maps at the default board, run candidate rules on them with the
// site engine (tri_life.js), and report. Usage: node diamond_data.js fetch|run|report [--apply]
// (fetch and run only print their plan without --apply)
'use strict';
const fs = require('fs');
const path = require('path');
const { Worker, isMainThread, parentPort } = require('worker_threads');
const { loadGOL, newBoard } = require('./tri_engine.js');

const DIR = __dirname;
const MAPS_DIR = path.join(DIR, 'maps');
const RUNS = path.join(DIR, 'runs.jsonl');
const REPORT = path.join(DIR, 'report.md');
const MAPS_API = 'https://maps.golly456.life';
const COLS = 168, ROWS = 66, N = COLS * ROWS;
const MAX_GEN = 15000, WINDOW = Number(process.env.DIAMOND_WINDOW || 240), FETCHES_PER_MAP = 10;
// Minimum generations for a counted game: the season generator's default, the regular season and the playoffs
const MINIMUMS = [1000, 2000, 3000];
// Cycle detection on games still running at MAX_GEN: the last CYCLE_SPAN generations of team counts
const CYCLE_SPAN = 3000, CYCLE_MAX = 1500;

// The field runs on the first FIELD_VERSIONS versions of each map; the finalists run on every version
const FIELD_VERSIONS = 3;
const RULES = [];
for (const [b, s] of [['23', '23'], ['23', '234'], ['23', '345'], ['34', '234'], ['34', '345']]) for (const c of [4, 8, 14]) RULES.push({ b, s, c });
RULES.push({ b: '2', s: '345', c: 4 }, { b: '3', s: '234', c: 4 });
const FINALISTS = (process.env.DIAMOND_FINALISTS || '').split(',').filter(Boolean).map((n) => {
  const [, b, s, c] = n.match(/B(\d+)\/S(\d+)\/C(\d+)/); return { b, s, c: +c };
});
const ruleName = (r) => `B${r.b}/S${r.s}/C${r.c}`;
const windowTag = WINDOW === 240 ? '' : `@W${WINDOW}`;

// ---------- engine: the site's own, with the simulator's end checks ----------
let GOL = null;
function simulate(cells, rule) {
  if (!GOL) GOL = loadGOL();
  const L = newBoard(GOL, COLS, ROWS, { b: rule.b.split('').map(Number), s: rule.s.split('').map(Number), c: rule.c }, cells);
  const avgWin = new Array(WINDOW).fill(0), last3 = [0, 0, 0];
  const rel = (a, b) => Math.abs(a - b) / Math.max(Math.abs(a + 1e-12), Math.abs(b + 1e-12));
  const hist = [];
  let leader = 0, leadChanges = 0, liveSum = 0, c1 = 0, c2 = 0, c3 = 0, g, end = 'cap';
  for (g = 1; g <= MAX_GEN; g++) {
    const lc = L.nextGeneration();
    c1 = lc.liveCellsColors[0]; c2 = lc.liveCellsColors[1]; c3 = lc.liveCellsColors[2];
    liveSum += c1 + c2 + c3;
    if (g > MAX_GEN - CYCLE_SPAN) hist.push(c1 * 1e8 + c2 * 1e4 + c3);
    const tot = c1 + c2;
    if (tot > 0 && Math.abs(c1 - c2) > 0.05 * tot) { const l = c1 > c2 ? 1 : 2; if (leader && l !== leader) leadChanges++; leader = l; }
    if (c1 === 0 || c2 === 0) { end = 'shutout'; break; }
    const root = Math.sqrt(c1 * c1 + c2 * c2);
    if (g - 1 < WINDOW) avgWin[g - 1] = root; else {
      avgWin.shift(); avgWin.push(root);
      let sum = 0; for (const v of avgWin) sum += v;
      const removed = last3.shift(); last3.push(sum / WINDOW);
      if (!(rel(removed, 0) < 1e-8) && rel(last3[0], last3[1]) < 1e-6 && rel(last3[1], last3[2]) < 1e-6 && c1 + c2 + c3 > 0) { end = 'settled'; break; }
    }
  }
  const gens = Math.min(g, MAX_GEN);
  // Period of the team counts over the last CYCLE_SPAN generations of a game that never stopped
  let cycle = null;
  if (end === 'cap') {
    for (let p = 1; p <= CYCLE_MAX && cycle === null; p++) {
      let ok = true;
      for (let i = p; i < hist.length; i++) if (hist[i] !== hist[i - p]) { ok = false; break; }
      if (ok) cycle = p;
    }
  }
  return { end, gen: gens, winner: c1 > c2 ? 1 : c2 > c1 ? 2 : 0, c1, c2, c3, leadChanges, liveFrac: +(liveSum / gens / N).toFixed(4), cycle };
}

// ---------- maps ----------
function parseIC(str, team) {
  const out = [];
  for (const row of JSON.parse(str || '[]')) for (const y in row) for (const x of row[y]) out.push([((x % COLS) + COLS) % COLS, ((+y % ROWS) + ROWS) % ROWS, team]);
  return out;
}

async function fetchMaps(apply) {
  const list = await (await fetch(`${MAPS_API}/maps/star-viii/0`)).json();
  console.log(`${list.length} maps, up to ${FETCHES_PER_MAP} versions each at ${COLS} x ${ROWS}, into ${MAPS_DIR} (versions already there are kept)`);
  if (!apply) { console.log('dry run: add --apply to download'); return; }
  fs.mkdirSync(MAPS_DIR, { recursive: true });
  for (const m of list) {
    const file = path.join(MAPS_DIR, `${m.patternName}.json`);
    const versions = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')).versions : [];
    let errors = 0;
    for (let tries = 0; versions.length < FETCHES_PER_MAP && tries < 4 * FETCHES_PER_MAP; tries++) {
      const r = await (await fetch(`${MAPS_API}/map/star-viii/${m.patternName}/r/${ROWS}/c/${COLS}`)).json();
      if (!r.initialConditions1) { errors++; continue; }
      const v = { ic1: r.initialConditions1, ic2: r.initialConditions2, ic3: r.initialConditions3 || '[]' };
      if (!versions.some((w) => w.ic1 === v.ic1 && w.ic2 === v.ic2 && w.ic3 === v.ic3)) versions.push(v);
    }
    fs.writeFileSync(file, JSON.stringify({ patternName: m.patternName, mapName: m.mapName, versions }));
    console.log(`${m.patternName}: ${versions.length} distinct version(s), ${errors} server errors`);
  }
}

function loadMaps() {
  return fs.readdirSync(MAPS_DIR).filter((f) => f.endsWith('.json')).sort().map((f) => JSON.parse(fs.readFileSync(path.join(MAPS_DIR, f), 'utf8')));
}

// ---------- run ----------
function readRuns() {
  return fs.existsSync(RUNS) ? fs.readFileSync(RUNS, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)) : [];
}
function jobs() {
  const done = new Set(readRuns().map((r) => `${r.rule}|${r.map}|${r.version}`));
  const out = [];
  for (const m of loadMaps()) m.versions.forEach((_, v) => {
    for (const r of (v < FIELD_VERSIONS ? [...RULES, ...FINALISTS.filter((f) => !RULES.some((q) => ruleName(q) === ruleName(f)))] : FINALISTS)) {
      if (!done.has(`${ruleName(r)}${windowTag}|${m.patternName}|${v}`)) out.push({ rule: r, map: m.patternName, version: v });
    }
  });
  return { out, done: done.size };
}

async function runAll(apply) {
  const { out, done } = jobs();
  console.log(`window ${WINDOW}; ${RULES.length} field rules on ${FIELD_VERSIONS} versions per map, ${FINALISTS.length} finalists (${FINALISTS.map(ruleName).join(', ') || 'none'}) on every version: ${out.length} runs to do, ${done} already in ${RUNS}`);
  if (!apply) { console.log('dry run: add --apply to run'); return; }
  const maps = Object.fromEntries(loadMaps().map((m) => [m.patternName, m]));
  let next = 0, finished = 0;
  const t0 = Date.now();
  await Promise.all(Array.from({ length: 8 }, () => new Promise((resolve) => {
    const w = new Worker(__filename, { env: process.env });
    const feed = () => {
      if (next >= out.length) { w.terminate(); resolve(); return; }
      const j = out[next++], v = maps[j.map].versions[j.version];
      w.postMessage({ ...j, cells: [...parseIC(v.ic1, 1), ...parseIC(v.ic2, 2), ...parseIC(v.ic3, 3)] });
    };
    w.on('message', (res) => {
      fs.appendFileSync(RUNS, JSON.stringify({ rule: ruleName(res.rule) + windowTag, map: res.map, version: res.version, ...res.result }) + '\n');
      if (++finished % 100 === 0) console.log(`${finished}/${out.length} runs, ${((Date.now() - t0) / 1000).toFixed(0)} s`);
      feed();
    });
    feed();
  })));
  console.log(`done: ${finished} runs in ${((Date.now() - t0) / 1000).toFixed(0)} s`);
}

// ---------- report ----------
const median = (a) => { if (!a.length) return null; const s = [...a].sort((x, y) => x - y); return s[Math.floor((s.length - 1) / 2)]; };
const pct = (n, d) => d ? `${Math.round(100 * n / d)}%` : '-';
const QUICK_GEN = 300, KEEP_SHARE = 0.8, DUD_SHARE = 0.5;
// A counted game stops by itself at or after the minimum, before the cap, without a tie
const kept = (r, min) => r.end !== 'cap' && r.gen >= min && r.winner !== 0;

function summarize(runs) {
  const n = runs.length;
  const ended = runs.filter((r) => r.end !== 'cap').map((r) => r.gen);
  const cycles = {};
  for (const r of runs) if (r.end === 'cap') cycles[r.cycle === null ? 'none found' : r.cycle] = (cycles[r.cycle === null ? 'none found' : r.cycle] || 0) + 1;
  return {
    n, shut: runs.filter((r) => r.end === 'shutout').length, set: runs.filter((r) => r.end === 'settled').length, cap: runs.filter((r) => r.end === 'cap').length,
    ties: runs.filter((r) => r.end !== 'cap' && r.winner === 0).length,
    quick: runs.filter((r) => r.end === 'shutout' && r.gen < QUICK_GEN).length,
    kept: MINIMUMS.map((m) => runs.filter((r) => kept(r, m)).length),
    endMed: median(ended), leadsMed: median(runs.map((r) => r.leadChanges)), liveMed: median(runs.map((r) => r.liveFrac)),
    w1: runs.filter((r) => r.end !== 'cap' && r.winner === 1).length, decided: runs.filter((r) => r.end !== 'cap' && r.winner).length, cycles,
  };
}
const keptLine = (s) => MINIMUMS.map((m, i) => `${s.kept[i]} (${pct(s.kept[i], s.n)}) at ${m.toLocaleString('en-US')}`).join(', ');
const line = (s) => `${s.n} runs: ${s.shut} shutouts (${s.quick} before generation ${QUICK_GEN}), ${s.set} settled (${s.ties} ties), ${s.cap} at the ${MAX_GEN.toLocaleString('en-US')} cap; `
  + `counted games ${keptLine(s)}; ended games median generation ${s.endMed === null ? '-' : s.endMed}; median lead changes ${s.leadsMed}; median live fraction ${s.liveMed}; team 1 won ${pct(s.w1, s.decided)} of ${s.decided} decided`
  + (s.cap ? `; cycle lengths at the cap: ${Object.entries(s.cycles).map(([k, v]) => `${k} (${v})`).join(', ')}` : '');

function report() {
  const allMaps = loadMaps();
  const broken = new Set();
  for (const m of allMaps) m.versions.forEach((v, i) => { if (!parseIC(v.ic1, 1).length || !parseIC(v.ic2, 2).length) broken.add(`${m.patternName}|${i}`); });
  const all = readRuns().filter((r) => !broken.has(`${r.map}|${r.version}`));
  const maps = allMaps.filter((m) => m.versions.some((_, i) => !broken.has(`${m.patternName}|${i}`)));
  const L = [];
  L.push('# Diamond Cup rule data', '');
  L.push(`Runs from \`diamond_data.js\` with the site engine (\`tri_life.js\`): candidate rules on the ${maps.length} Star VIII maps as served by the maps API at ${COLS} columns x ${ROWS} rows (every request returns a new random version of a map). Each run goes up to ${MAX_GEN.toLocaleString('en-US')} generations and ends like the simulator: one team at zero live cells (shutout) or the stability check over a window of 240 generations (settled), or the window named after the rule (\`@W\`).`, '');
  L.push('Terms:', '');
  L.push(`- **Counted game:** a game that stops by itself at or after a minimum generation, before the cap, without a tie, the games the life worker keeps. Shown at minimums of ${MINIMUMS.map((m) => m.toLocaleString('en-US')).join(', ')}.`);
  L.push('- **Lead changes:** times the leading team switched, counting a team as leading once it is ahead by more than 5% of team cells.');
  L.push('- **Cycle length:** for a game still running at the cap, the period of the team counts over its last 3,000 generations.', '');
  for (const m of allMaps) {
    const bad = m.versions.map((_, i) => i).filter((i) => broken.has(`${m.patternName}|${i}`));
    if (bad.length) L.push(`Left out: ${m.mapName} (\`${m.patternName}\`) versions ${bad.map((i) => i + 1).join(', ')} of ${m.versions.length}, which have no cells for a team.`, '');
  }
  const rules = [...new Set(all.map((r) => r.rule))];
  L.push(`## Field, first ${FIELD_VERSIONS} versions of each map`, '');
  for (const r of rules) { const rr = all.filter((x) => x.rule === r && x.version < FIELD_VERSIONS); if (rr.length) L.push(`- **${r}:** ${line(summarize(rr))}`); }
  const finals = rules.filter((r) => all.some((x) => x.rule === r && x.version >= FIELD_VERSIONS));
  for (const p of finals) {
    const rr = all.filter((x) => x.rule === p);
    L.push('', `## ${p} on every version`, '', `- **All maps:** ${line(summarize(rr))}`, '');
    const rows = maps.map((m) => ({ m, s: summarize(rr.filter((x) => x.map === m.patternName)) })).filter((x) => x.s.n).sort((a, b) => b.s.kept[1] - a.s.kept[1] || b.s.leadsMed - a.s.leadsMed);
    const cls = (x) => x.s.kept[1] < DUD_SHARE * x.s.n ? 'dud' : x.s.kept[1] >= KEEP_SHARE * x.s.n && x.s.quick === 0 ? 'kept' : 'middle';
    for (const c of ['kept', 'middle', 'dud']) L.push(`- **${c[0].toUpperCase() + c.slice(1)} at 2,000:** ${rows.filter((x) => cls(x) === c).map((x) => x.m.mapName).join(', ') || 'none'}`);
    L.push('');
    for (const { m, s } of rows) L.push(`- **${m.mapName} (\`${m.patternName}\`):** ${line(s)}`);
  }
  fs.writeFileSync(REPORT, L.join('\n') + '\n');
  console.log(`wrote ${REPORT} from ${all.length} runs`);
}

// ---------- entry ----------
if (!isMainThread) {
  parentPort.on('message', (j) => parentPort.postMessage({ rule: j.rule, map: j.map, version: j.version, result: simulate(j.cells, j.rule) }));
} else if (require.main === module) {
  const [cmd] = process.argv.slice(2), apply = process.argv.includes('--apply');
  if (cmd === 'fetch') fetchMaps(apply);
  else if (cmd === 'run') runAll(apply);
  else if (cmd === 'report') report();
  else console.log('usage: node diamond_data.js fetch|run|report [--apply]');
}

module.exports = { simulate, parseIC, summarize };
