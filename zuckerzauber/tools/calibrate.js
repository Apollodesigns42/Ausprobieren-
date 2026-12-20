// Stellt Zugzahl und Sternwerte jedes Levels per Simulation ein.
// Aufruf: node tools/calibrate.js [anzahlLevel] [spieleProLevel] [abLevel]
'use strict';
const { Worker, isMainThread, parentPort, workerData } = require('worker_threads');
const os = require('os');
const fs = require('fs');
const path = require('path');

const COUNT = +process.argv[2] || 200;
const GAMES = +process.argv[3] || 48;

function q(arr, p) {
  const a = arr.slice().sort((x, y) => x - y);
  if (!a.length) return 0;
  const k = Math.min(a.length - 1, Math.max(0, Math.round(p * (a.length - 1))));
  return a[k];
}

function winRate(L) {
  const world = Math.floor((L.id - 1) / 20);
  // Der Testspieler sieht die Folgen jedes Zuges voraus und ist damit etwas
  // stärker als die meisten Menschen – deshalb liegen die Quoten eher hoch.
  if (L.id <= 3) return 0.98;
  if (L.tip) return 0.9;
  if (L.boss) return 0.48;
  if (L.hard) return 0.56;
  return Math.max(0.62, 0.8 - world * 0.018);
}

function calibrate(n) {
  const G = require('./levelgen.js');
  const B = require('./bot.js');
  let L = G.build(n);
  const wr = winRate(L);
  const E = require('../src/engine.js');
  const round = v => (v > 5000 ? Math.round(v / 500) * 500 : Math.round(v / 100) * 100);
  if (E.onlyScore(L)) {
    const moves = Math.max(14, Math.round(26 - Math.min(8, n / 25) - (L.hard ? 3 : 0)));
    const scores = [];
    for (let s = 1; s <= GAMES; s++) scores.push(B.play(L, s * 977 + n, moves).score);
    L.moves = moves;
    const target = round(q(scores, 1 - wr) * (n <= 3 ? 0.6 : 0.9));
    L.goals.forEach(g => { if (g.type === 'score') g.n = target; });
    L.stars = [target, Math.max(target + 1000, round(q(scores, 1 - wr * 0.5))), round(q(scores, 1 - wr * 0.2))];
  } else {
    // Obergrenze: so viele Züge darf ein Level höchstens brauchen
    const cap = n <= 20 ? 30 : L.boss ? 42 : L.hard ? 40 : 35;
    let moves = Infinity;
    for (let v = 0; v <= 6; v++) {
      L = G.build(n, v);
      const used = [];
      const games = v === 6 ? GAMES : Math.round(GAMES / 2);
      for (let s = 1; s <= games; s++) used.push(B.play(L, s * 977 + n, cap * 2).used);
      moves = q(used, wr);
      if (moves <= cap) {
        if (games < GAMES) { for (let s = games + 1; s <= GAMES; s++) used.push(B.play(L, s * 977 + n, cap * 2).used); moves = q(used, wr); }
        if (moves <= cap + 2) break;
      }
    }
    if (!isFinite(moves)) moves = cap;
    moves = Math.max(8, Math.min(cap + 2, Math.ceil(moves)));
    L.moves = moves;
    const fin = [];
    for (let s = 1; s <= GAMES; s++) { const r = B.finalScore(L, s * 1543 + n, moves); if (r.won) fin.push(r.score); }
    if (!fin.length) fin.push(1000);
    L.stars = [round(q(fin, 0.05) * 0.6), round(q(fin, 0.5)), round(q(fin, 0.82))];
    L.botWin = fin.length / GAMES;
  }
  if (L.stars[1] <= L.stars[0]) L.stars[1] = L.stars[0] + 1000;
  if (L.stars[2] <= L.stars[1]) L.stars[2] = L.stars[1] + 2000;
  return L;
}

if (isMainThread) {
  const t0 = Date.now();
  const nW = Math.max(1, os.cpus().length);
  // optional: ab Level START neu einstellen, frühere aus levels-data.js übernehmen
  const START = +process.argv[4] || 1;
  const out = new Array(COUNT);
  if (START > 1) {
    const g = {}; new Function('window', fs.readFileSync(path.join(__dirname, '..', 'src', 'levels-data.js'), 'utf8'))(g);
    g.ZZ_LEVELS.slice(0, START - 1).forEach(L => { out[L.id - 1] = L; });
  }
  const queue = []; for (let n = START; n <= COUNT; n++) queue.push(n);
  let running = 0;
  const done = () => {
    const file = path.join(__dirname, '..', 'src', 'levels-data.js');
    const body = out.map(L => JSON.stringify(L)).join(',\n');
    fs.writeFileSync(file, '// Automatisch erzeugt von tools/calibrate.js – nicht von Hand ändern.\nwindow.ZZ_LEVELS = [\n' + body + '\n];\n');
    console.log('fertig', COUNT, 'Level in', ((Date.now() - t0) / 1000).toFixed(0), 's ->', file);
  };
  for (let w = 0; w < nW; w++) {
    const wk = new Worker(__filename, { workerData: null });
    running++;
    const feed = () => { if (queue.length) wk.postMessage(queue.shift()); else { wk.terminate(); if (--running === 0) done(); } };
    wk.on('message', L => {
      out[L.id - 1] = L;
      const g = L.goals.map(g => g.type + (g.n || g.total || '')).join('+');
      console.log(String(L.id).padStart(3), 'v' + L.v, 'Züge', String(L.moves).padStart(2), g.padEnd(28), 'Sterne', L.stars.join('/'), L.botWin != null ? 'bot ' + L.botWin.toFixed(2) : '');
      feed();
    });
    feed();
  }
} else {
  parentPort.on('message', n => parentPort.postMessage(calibrate(n)));
}
