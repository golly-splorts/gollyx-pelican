#!/usr/bin/env node
// Hex rule data: fetch Star VIII maps, run candidate rules on them, and report.
// Usage: node hex_data.js fetch|run|report [--apply]   (fetch and run only print their plan without --apply)
'use strict';
const fs = require('fs');
const path = require('path');
const { Worker, isMainThread, parentPort, workerData } = require('worker_threads');

const DIR = __dirname;
const MAPS_DIR = path.join(DIR, 'maps');
const RUNS = path.join(DIR, 'runs.jsonl');
const SERIES = path.join(DIR, 'series.jsonl');
const REPORT = path.join(DIR, 'report.md');
const MAPS_API = 'https://maps.golly456.life';
const COLS = 120, ROWS = 100, N = COLS * ROWS;
const MAX_GEN = 10000, WINDOW = 240, SERIES_EVERY = 10, FETCHES_PER_MAP = 10;

// The sweep rules run on the first SWEEP_VERSIONS versions of each map; the picked rules run on every version
const SWEEP_VERSIONS = 3;
const RULES = [];
for (const b of ['23', '2', '3']) for (let c = 8; c <= 16; c++) RULES.push({ b, s: '23', c });
RULES.push({ b: '234', s: '23', c: 10 });
const PICKS = [{ b: '23', s: '23', c: 14 }, { b: '2', s: '23', c: 8 }, { b: '2', s: '23', c: 12 }, { b: '2', s: '23', c: 15 }];
const ruleName = (r) => `B${r.b}/S${r.s}/C${r.c}`;

// ---------- engine: two-color Star Wars family on the odd-r hex torus, same rules and end checks as hex_life.js ----------
const NB = new Int32Array(N * 6);
for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
  const o = (y & 1) ? 0 : -1;
  [[o, -1], [o + 1, -1], [-1, 0], [1, 0], [o, 1], [o + 1, 1]].forEach(([dx, dy], k) => {
    NB[(y * COLS + x) * 6 + k] = (((y + dy) % ROWS + ROWS) % ROWS) * COLS + (((x + dx) % COLS + COLS) % COLS);
  });
}

function simulate(cells, rule) {
  const B = new Uint8Array(7), S = new Uint8Array(7), C = rule.c;
  for (const d of rule.b) B[+d] = 1;
  for (const d of rule.s) S[+d] = 1;
  let state = new Uint8Array(N), color = new Uint8Array(N), ns = new Uint8Array(N), nc = new Uint8Array(N);
  for (const [x, y, t] of cells) { const i = y * COLS + x; if (state[i] !== 1) { state[i] = 1; color[i] = t; } }
  const avgWin = new Array(WINDOW).fill(0), last3 = [0, 0, 0];
  const rel = (a, b) => Math.abs(a - b) / Math.max(Math.abs(a + 1e-12), Math.abs(b + 1e-12));
  const series = [];
  let leader = 0, leadChanges = 0, minShare = 1, maxShare = 0, liveSum = 0, birthSum = 0;
  let c1 = 0, c2 = 0, c3 = 0, g = 0, end = 'cap';
  for (g = 1; g <= MAX_GEN; g++) {
    let births = 0;
    for (let i = 0; i < N; i++) {
      const s = state[i], o = i * 6;
      if (s === 1) {
        let n = 0, n1 = 0, n2 = 0, d1 = 0, d2 = 0;
        for (let k = 0; k < 6; k++) {
          const j = NB[o + k], sj = state[j];
          if (sj === 1) { n++; if (color[j] === 1) n1++; else if (color[j] === 2) n2++; }
          else if (sj >= 2) { if (color[j] === 1) d1++; else if (color[j] === 2) d2++; }
        }
        nc[i] = n1 > n2 ? 1 : n2 > n1 ? 2 : n1 > 0 ? (d1 > d2 ? 1 : d2 > d1 ? 2 : color[i]) : color[i];
        ns[i] = S[n] ? 1 : 2;
      } else if (s >= 2) {
        ns[i] = s + 1 < C ? s + 1 : 0; nc[i] = ns[i] ? color[i] : 0;
      } else {
        let n = 0, n1 = 0, n2 = 0;
        for (let k = 0; k < 6; k++) { const j = NB[o + k]; if (state[j] === 1) { n++; if (color[j] === 1) n1++; else if (color[j] === 2) n2++; } }
        if (B[n]) { ns[i] = 1; nc[i] = n1 > n2 ? 1 : n2 > n1 ? 2 : 3; births++; } else { ns[i] = 0; nc[i] = 0; }
      }
    }
    [state, ns] = [ns, state]; [color, nc] = [nc, color];
    c1 = 0; c2 = 0; c3 = 0;
    for (let i = 0; i < N; i++) if (state[i] === 1) { const t = color[i]; if (t === 1) c1++; else if (t === 2) c2++; else c3++; }
    liveSum += c1 + c2 + c3; birthSum += births;
    if (g % SERIES_EVERY === 0) series.push(c1, c2);
    const tot = c1 + c2;
    if (tot > 0 && g > 100) { const sh = c1 / tot; if (sh < minShare) minShare = sh; if (sh > maxShare) maxShare = sh; }
    // Lead changes: the leader switches when the other team leads by more than 5% of team cells
    if (tot > 0 && Math.abs(c1 - c2) > 0.05 * tot) { const l = c1 > c2 ? 1 : 2; if (leader && l !== leader) leadChanges++; leader = l; }
    if (c1 === 0 || c2 === 0) { end = 'shutout'; break; }
    const root = Math.hypot(c1, c2);
    if (g <= WINDOW) avgWin[g - 1] = root; else {
      avgWin.shift(); avgWin.push(root);
      const avg = avgWin.reduce((p, q) => p + q, 0) / WINDOW; const removed = last3.shift(); last3.push(avg);
      if (!(rel(removed, 0) < 1e-8) && rel(last3[0], last3[1]) < 1e-6 && rel(last3[1], last3[2]) < 1e-6) { end = 'settled'; break; }
    }
  }
  const gens = Math.min(g, MAX_GEN);
  const winner = c1 > c2 ? 1 : c2 > c1 ? 2 : 0;
  return {
    end, gen: gens, winner, c1, c2, c3, leadChanges,
    minShare: +minShare.toFixed(3), maxShare: +maxShare.toFixed(3),
    liveFrac: +(liveSum / gens / N).toFixed(4), birthFrac: +(birthSum / gens / N).toFixed(4), series,
  };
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
    for (let k = versions.length; k < FETCHES_PER_MAP; k++) {
      const r = await (await fetch(`${MAPS_API}/map/star-viii/${m.patternName}/r/${ROWS}/c/${COLS}`)).json();
      const v = { ic1: r.initialConditions1, ic2: r.initialConditions2, ic3: r.initialConditions3 || '[]' };
      if (!versions.some((w) => w.ic1 === v.ic1 && w.ic2 === v.ic2 && w.ic3 === v.ic3)) versions.push(v);
    }
    fs.writeFileSync(file, JSON.stringify({ patternName: m.patternName, mapName: m.mapName, versions }));
    console.log(`${m.patternName}: ${versions.length} distinct version(s)`);
  }
}

function loadMaps() {
  return fs.readdirSync(MAPS_DIR).filter((f) => f.endsWith('.json')).sort().map((f) => JSON.parse(fs.readFileSync(path.join(MAPS_DIR, f), 'utf8')));
}

// ---------- run ----------
function jobs() {
  const done = new Set();
  if (fs.existsSync(RUNS)) for (const l of fs.readFileSync(RUNS, 'utf8').split('\n')) if (l) { const r = JSON.parse(l); done.add(`${r.rule}|${r.map}|${r.version}`); }
  const out = [];
  for (const m of loadMaps()) m.versions.forEach((_, v) => { for (const r of (v < SWEEP_VERSIONS ? RULES : PICKS)) if (!done.has(`${ruleName(r)}|${m.patternName}|${v}`)) out.push({ rule: r, map: m.patternName, version: v }); });
  return { out, done: done.size };
}

async function runAll(apply) {
  const { out, done } = jobs();
  console.log(`${RULES.length} sweep rules on ${SWEEP_VERSIONS} versions per map, ${PICKS.length} picked rules on all ${loadMaps().reduce((a, m) => a + m.versions.length, 0)} map versions: ${out.length} runs to do, ${done} already in ${RUNS}`);
  if (!apply) { console.log('dry run: add --apply to run'); return; }
  const maps = Object.fromEntries(loadMaps().map((m) => [m.patternName, m]));
  let next = 0, finished = 0;
  const t0 = Date.now();
  await Promise.all(Array.from({ length: 8 }, () => new Promise((resolve) => {
    const w = new Worker(__filename, { workerData: {} });
    const feed = () => {
      if (next >= out.length) { w.terminate(); resolve(); return; }
      const j = out[next++], v = maps[j.map].versions[j.version];
      w.postMessage({ ...j, cells: [...parseIC(v.ic1, 1), ...parseIC(v.ic2, 2), ...parseIC(v.ic3, 3)] });
    };
    w.on('message', (res) => {
      const { series, ...summary } = res.result;
      fs.appendFileSync(RUNS, JSON.stringify({ rule: ruleName(res.rule), map: res.map, version: res.version, ...summary }) + '\n');
      fs.appendFileSync(SERIES, JSON.stringify({ rule: ruleName(res.rule), map: res.map, version: res.version, every: SERIES_EVERY, series }) + '\n');
      if (++finished % 50 === 0) console.log(`${finished}/${out.length} runs, ${((Date.now() - t0) / 1000).toFixed(0)} s`);
      feed();
    });
    feed();
  })));
  console.log(`done: ${finished} runs in ${((Date.now() - t0) / 1000).toFixed(0)} s`);
}

// ---------- report ----------
const median = (a) => { if (!a.length) return null; const s = [...a].sort((x, y) => x - y); return s[Math.floor((s.length - 1) / 2)]; };
const pct = (n, d) => d ? `${Math.round(100 * n / d)}%` : '-';

// Flag thresholds (choices, not measurements)
const QUICK_GEN = 300, QUICK_SHARE = 0.75, ENDLESS_SHARE = 0.75, LOPSIDED_SHARE = 0.9, LOPSIDED_MIN = 10;
const LONG_GOOD_MIN = 1000, LEADS_GOOD_MIN = 3;
// Map set classes: kept at KEEP_LONG_SHARE long games and no quick ones, dud under DUD_LONG_SHARE; a median of 0 lead changes is a strike
const KEEP_LONG_SHARE = 0.8, DUD_LONG_SHARE = 0.5;

function summarize(runs) {
  const n = runs.length, shut = runs.filter((r) => r.end === 'shutout'), set = runs.filter((r) => r.end === 'settled'), cap = runs.filter((r) => r.end === 'cap');
  const decided = runs.filter((r) => r.end !== 'cap' && r.winner), w1 = decided.filter((r) => r.winner === 1).length;
  const ended = runs.filter((r) => r.end !== 'cap').map((r) => r.gen);
  return {
    n, shut: shut.length, set: set.length, cap: cap.length, decided: decided.length, w1,
    quick: shut.filter((r) => r.gen < QUICK_GEN).length,
    endMed: median(ended), endMin: ended.length ? Math.min(...ended) : null, endMax: ended.length ? Math.max(...ended) : null,
    leadsMed: median(runs.map((r) => r.leadChanges)), liveMed: median(runs.map((r) => r.liveFrac)),
  };
}
const line = (s) => `${s.n} runs: ${s.shut} shutouts (${s.quick} before generation ${QUICK_GEN}), ${s.set} settled, ${s.cap} still running at ${MAX_GEN}; `
  + (s.endMed === null ? 'no game ended' : `ended games median generation ${s.endMed} (${s.endMin} to ${s.endMax})`)
  + `; median lead changes ${s.leadsMed}; median live fraction ${s.liveMed}; team 1 won ${pct(s.w1, s.decided)} of ${s.decided} decided`;

function report() {
  const allMaps = loadMaps();
  // Map versions that start with an empty team are left out of every count below
  const broken = new Set();
  for (const m of allMaps) m.versions.forEach((v, i) => { if (!parseIC(v.ic1, 1).length || !parseIC(v.ic2, 2).length) broken.add(`${m.patternName}|${i}`); });
  const allRuns = fs.readFileSync(RUNS, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)).filter((r) => !broken.has(`${r.map}|${r.version}`));
  const runs = allRuns.filter((r) => r.version < SWEEP_VERSIONS);
  const maps = allMaps.filter((m) => m.versions.some((_, i) => !broken.has(`${m.patternName}|${i}`)));
  const brokenMaps = allMaps.filter((m) => m.versions.some((_, i) => broken.has(`${m.patternName}|${i}`)));
  const nameOf = Object.fromEntries(maps.map((m) => [m.patternName, m.mapName]));
  const L = [];
  L.push('# Hex rule data', '');
  L.push(`Runs from \`hex_data.js\`: ${RULES.length} rules (${RULES.map(ruleName).join(', ')}) on the ${maps.length} Star VIII maps, as served by the maps API at ${COLS} columns x ${ROWS} rows, using the first ${SWEEP_VERSIONS} versions of each map (every request returns a new random version). Each run goes up to ${MAX_GEN} generations and ends like the simulator does: one team at zero live cells (shutout) or the ${WINDOW}-generation stability check (settled). ${runs.length} runs in all.`, '');
  L.push('Terms:', '');
  L.push('- **Lead changes:** times the leading team switched, counting a team as leading once it is ahead by more than 5% of the team cells.');
  L.push('- **Live fraction:** average share of the board alive (both teams plus referees) over the run.');
  L.push('- **Decided:** shutouts and settled games with unequal team counts; team 1 win share checks whether the hex row shift tilts a map toward one team.', '');
  for (const m of brokenMaps) {
    const bad = m.versions.map((_, i) => i).filter((i) => broken.has(`${m.patternName}|${i}`));
    L.push(`Left out: ${m.mapName} (\`${m.patternName}\`) versions ${bad.map((i) => i + 1).join(', ')} of ${m.versions.length}, which the maps API serves at ${COLS} x ${ROWS} with no cells for at least one team.`, '');
  }
  L.push('## Rules', '');
  for (const r of RULES.map(ruleName)) { const rr = runs.filter((x) => x.rule === r); if (rr.length) L.push(`- **${r}:** ${line(summarize(rr))}`); }
  L.push('', '## Maps across all rules', '');
  const mapStats = maps.map((m) => ({ m, s: summarize(runs.filter((x) => x.map === m.patternName)) })).sort((a, b) => b.s.leadsMed - a.s.leadsMed);
  for (const { m, s } of mapStats) {
    const flags = [];
    if (s.quick >= QUICK_SHARE * s.n) flags.push('quick shutouts');
    if (s.cap >= ENDLESS_SHARE * s.n) flags.push('rarely ends');
    if (s.decided >= LOPSIDED_MIN && Math.max(s.w1, s.decided - s.w1) >= LOPSIDED_SHARE * s.decided) flags.push(`lopsided toward team ${s.w1 > s.decided - s.w1 ? 1 : 2}`);
    L.push(`- **${m.mapName} (\`${m.patternName}\`, ${m.versions.length} version${m.versions.length > 1 ? 's' : ''})${flags.length ? ', flagged ' + flags.join(' and ') : ''}:** ${line(s)}`);
  }
  L.push('', `Flags (thresholds chosen for this report): quick shutouts when ${QUICK_SHARE * 100}% or more of a map's runs end in a shutout before generation ${QUICK_GEN}; rarely ends when ${ENDLESS_SHARE * 100}% or more are still running at ${MAX_GEN}; lopsided when one team wins ${LOPSIDED_SHARE * 100}% or more of at least ${LOPSIDED_MIN} decided games. Maps are sorted by median lead changes.`, '');
  L.push('## Map sets for the picked rules', '');
  L.push(`Each picked rule on every map version (up to ${FETCHES_PER_MAP} per map, ${allRuns.filter((r) => r.rule === ruleName(PICKS[0])).length} games per rule). Long games end in a shutout or settle at generation ${LONG_GOOD_MIN} or later; quick games are shutouts before generation ${QUICK_GEN}. Maps are sorted by long games, then median lead changes.`, '');
  L.push('Map classes:', '');
  L.push(`- **Kept:** ${KEEP_LONG_SHARE * 100}% or more of the map's versions give long games, and none gives a quick game.`);
  L.push(`- **Dud:** under ${DUD_LONG_SHARE * 100}% of the map's versions give long games.`);
  L.push('- **Middle:** every other map.');
  L.push('- **Strike:** a median of 0 lead changes, noted in any class.', '');
  for (const p of PICKS.map(ruleName)) {
    L.push(`### ${p}`, '');
    const rows = maps.map((m) => {
      const rr = allRuns.filter((x) => x.rule === p && x.map === m.patternName);
      return { m, s: summarize(rr), long: rr.filter((x) => x.end !== 'cap' && x.gen >= LONG_GOOD_MIN).length };
    }).filter((x) => x.s.n).sort((a, b) => b.long - a.long || b.s.leadsMed - a.s.leadsMed);
    const cls = (x) => x.long < DUD_LONG_SHARE * x.s.n ? 'dud' : x.long >= KEEP_LONG_SHARE * x.s.n && x.s.quick === 0 ? 'kept' : 'middle';
    const names = (c) => rows.filter((x) => cls(x) === c).map((x) => x.m.mapName + (x.s.leadsMed === 0 ? ' (strike)' : '')).join(', ') || 'none';
    L.push(`- **Kept:** ${names('kept')}`, `- **Middle:** ${names('middle')}`, `- **Duds:** ${names('dud')}`, '');
    for (const { m, s, long } of rows) {
      L.push(`- **${m.mapName} (\`${m.patternName}\`):** ${long} long, ${s.quick} quick, ${s.cap} still running at ${MAX_GEN}, of ${s.n}; `
        + (s.endMed === null ? 'no game ended' : `ended games median generation ${s.endMed}`) + `; median lead changes ${s.leadsMed}; team 1 won ${s.w1} of ${s.decided} decided`);
    }
    L.push('');
  }
  L.push('## Long, contested games', '');
  L.push(`Rule and map pairs where the game ended between generation ${LONG_GOOD_MIN} and ${MAX_GEN} with at least ${LEADS_GOOD_MIN} lead changes (thresholds chosen for this report), most lead changes first. The maps API returns a new random version of every map on each request, so each link carries that run's exact starting cells in \`s1\` and \`s2\` and opens in sandbox mode, without the map overlay:`, '');
  const good = allRuns.filter((r) => r.end !== 'cap' && r.gen >= LONG_GOOD_MIN && r.leadChanges >= LEADS_GOOD_MIN).sort((a, b) => b.leadChanges - a.leadChanges);
  const byName = Object.fromEntries(maps.map((m) => [m.patternName, m]));
  for (const r of good.slice(0, 40)) {
    const v = byName[r.map].versions[r.version];
    const [, b, s, c] = r.rule.match(/B(\d+)\/S(\d+)\/C(\d+)/);
    L.push(`- **${r.rule} on ${nameOf[r.map]} version ${r.version + 1}:** ${r.end} at generation ${r.gen}, ${r.leadChanges} lead changes, final ${r.c1} to ${r.c2}: [open](http://localhost:8000/simulator/index.html?s1=${encodeURI(v.ic1)}&s2=${encodeURI(v.ic2)}&b=${b}&s=${s}&c=${c})`);
  }
  if (!good.length) L.push('- none');
  fs.writeFileSync(REPORT, L.join('\n') + '\n');
  // Flat copy of the runs for spreadsheets
  const cols = ['rule', 'map', 'version', 'end', 'gen', 'winner', 'c1', 'c2', 'c3', 'leadChanges', 'minShare', 'maxShare', 'liveFrac', 'birthFrac'];
  fs.writeFileSync(path.join(DIR, 'runs.csv'), [cols.join(','), ...runs.map((r) => cols.map((k) => r[k]).join(','))].join('\n') + '\n');
  console.log(`wrote ${REPORT} and runs.csv from ${runs.length} runs`);
}

// ---------- entry ----------
if (!isMainThread) {
  parentPort.on('message', (j) => parentPort.postMessage({ rule: j.rule, map: j.map, version: j.version, result: simulate(j.cells, j.rule) }));
} else if (require.main === module) {
  const [cmd] = process.argv.slice(2), apply = process.argv.includes('--apply');
  if (cmd === 'fetch') fetchMaps(apply);
  else if (cmd === 'run') runAll(apply);
  else if (cmd === 'report') report();
  else console.log('usage: node hex_data.js fetch|run|report [--apply]');
}

module.exports = { simulate, parseIC };
