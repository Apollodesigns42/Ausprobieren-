// Erzeugt die Rohfassung aller Level (ohne Zugzahl und Sternwerte).
// Zugzahl und Punkteziele setzt danach tools/calibrate.js per Simulation.
'use strict';
const { Rng } = require('../src/engine.js');

const WORLD_SIZE = 20;

// ── Spielfeldformen (true = Feld) ───────────────────────────────────────
const SHAPES = {
  rect: (w, h) => (x, y) => true,
  corners: (w, h) => (x, y) => !((x === 0 || x === w - 1) && (y === 0 || y === h - 1)),
  diamond: (w, h) => (x, y) => {
    const cx = (w - 1) / 2, cy = (h - 1) / 2;
    return Math.abs(x - cx) / (w / 2) + Math.abs(y - cy) / (h / 2) <= 1.22;
  },
  plus: (w, h) => (x, y) => {
    const ex = Math.floor(w / 4), ey = Math.floor(h / 4);
    const inX = x >= ex && x < w - ex, inY = y >= ey && y < h - ey;
    return inX || inY;
  },
  hourglass: (w, h) => (x, y) => {
    const cy = (h - 1) / 2, d = Math.round((cy - Math.abs(y - cy)) * 0.55);
    return x >= d && x < w - d;
  },
  hole: (w, h) => (x, y) => {
    const cx = (w - 1) / 2, cy = (h - 1) / 2;
    return !(Math.abs(x - cx) < 1 && Math.abs(y - cy) < 1);
  },
  ring: (w, h) => (x, y) => {
    const cx = (w - 1) / 2, cy = (h - 1) / 2;
    return !(Math.abs(x - cx) <= 1 && Math.abs(y - cy) <= 1);
  },
  pillars: (w, h) => (x, y) => {
    if (y < 2 || y > h - 3) return true;
    return !(x === 2 || x === w - 3);
  },
  heart: (w, h) => (x, y) => {
    const u = (x - (w - 1) / 2) / (w / 2) * 1.25, v = -(y - (h - 1) / 2) / (h / 2) * 1.3 + 0.25;
    const a = u * u + v * v - 1;
    return a * a * a - u * u * v * v * v <= 0.02;
  },
  arch: (w, h) => (x, y) => {
    if (y < h - 3) return true;
    const cx = (w - 1) / 2;
    return Math.abs(x - cx) > 1.2;
  },
  steps: (w, h) => (x, y) => {
    const cx = (w - 1) / 2, d = Math.abs(x - cx);
    return y >= Math.floor(d * 0.7) - 1;
  },
  twin: (w, h) => (x, y) => {
    const cx = (w - 1) / 2;
    return !(Math.abs(x - cx) < 1 && y < h - 3);
  },
  // ab Level 201
  frame: (w, h) => (x, y) => {
    const cx = (w - 1) / 2, cy = (h - 1) / 2;
    return !(Math.abs(x - cx) <= 1.5 && Math.abs(y - cy) <= 1.5);
  },
  xcross: (w, h) => (x, y) => {
    const cx = (w - 1) / 2, cy = (h - 1) / 2;
    return Math.abs(Math.abs(x - cx) - Math.abs(y - cy)) <= 1.6 || y === 0 || y === h - 1;
  },
  zigzag: (w, h) => (x, y) => {
    const k = x % 4 < 2 ? 0 : 1;
    return y >= k && y <= h - 1 - (1 - k);
  },
  islands: (w, h) => (x, y) => {
    const cx = (w - 1) / 2, cy = (h - 1) / 2;
    if (Math.abs(y - cy) < 1) return Math.abs(x - cx) < 1;
    return Math.abs(x - cx) >= 1;
  },
  tower: (w, h) => (x, y) => {
    const cx = (w - 1) / 2;
    return y >= 3 || Math.abs(x - cx) <= 1.5;
  },
  funnel: (w, h) => (x, y) => {
    const cx = (w - 1) / 2;
    return Math.abs(x - cx) <= (w / 2) - Math.max(0, y - 4) * 0.7;
  },
  // ab Level 501
  bridge: (w, h) => (x, y) => {
    const cy = (h - 1) / 2;
    return !(Math.abs(y - cy) <= 1 && x % 3 === 1);
  },
  wings: (w, h) => (x, y) => {
    const cx = (w - 1) / 2, d = Math.abs(x - cx);
    return d <= 1 || y >= Math.abs(d - 3) + 1 || y >= h - 3;
  },
  dots: (w, h) => (x, y) => !((x === 1 || x === w - 2) && (y === 2 || y === h - 3)) && !(Math.abs(x - (w - 1) / 2) < 1 && y === Math.floor(h / 2)),
  chalice: (w, h) => (x, y) => {
    const cx = (w - 1) / 2, d = Math.abs(x - cx);
    if (y < 4) return true;
    if (y < h - 2) return d <= 1.5;
    return true;
  },
};

const SHAPE_XL = ['bridge', 'wings', 'dots', 'chalice', 'frame', 'xcross', 'islands', 'funnel', 'heart', 'ring', 'hourglass'];

const SHAPE_LATE = ['frame', 'xcross', 'zigzag', 'islands', 'tower', 'funnel'];

const SHAPE_ORDER = ['rect', 'corners', 'diamond', 'hole', 'plus', 'hourglass', 'ring', 'pillars', 'heart', 'arch', 'steps', 'twin'];

function makeGrid(w, h, shape) {
  const f = SHAPES[shape](w, h), g = [];
  for (let y = 0; y < h; y++) { const row = []; for (let x = 0; x < w; x++) row.push(f(x, y) ? 'o' : '.'); g.push(row); }
  // jede Spalte braucht mindestens drei Felder, sonst Feld auffüllen
  for (let x = 0; x < w; x++) {
    let n = 0; for (let y = 0; y < h; y++) if (g[y][x] !== '.') n++;
    if (n < 3) for (let y = h - 1; y >= 0 && n < 3; y--) if (g[y][x] === '.') { g[y][x] = 'o'; n++; }
  }
  return g;
}

// Spiegelsymmetrisch setzen
function setSym(g, x, y, ch) {
  const w = g[0].length;
  if (g[y][x] !== '.') g[y][x] = ch;
  if (g[y][w - 1 - x] !== '.') g[y][w - 1 - x] = ch;
}

function cells(g) { const out = []; g.forEach((r, y) => r.forEach((c, x) => { if (c !== '.') out.push([x, y]); })); return out; }

// ── Merkmale ────────────────────────────────────────────────────────────
function addJelly(g, rng, pattern, dbl) {
  const h = g.length, w = g[0].length, cx = (w - 1) / 2, cy = (h - 1) / 2;
  const ch = (x, y) => (dbl && rng.next() < dbl ? 'J' : 'j');
  const test = {
    all: () => true,
    center: (x, y) => Math.abs(x - cx) <= w / 4 + 0.2 && Math.abs(y - cy) <= h / 4 + 0.2,
    border: (x, y) => x === 0 || y === 0 || x === w - 1 || y === h - 1 || g[y][x - 1] === '.' || g[y][x + 1] === '.' || !g[y - 1] || g[y - 1][x] === '.' || !g[y + 1] || g[y + 1][x] === '.',
    bottom: (x, y) => y >= h / 2,
    top: (x, y) => y < h / 2,
    cross: (x, y) => Math.abs(x - cx) < 1 || Math.abs(y - cy) < 1,
    checker: (x, y) => (x + y) % 2 === 0,
    xshape: (x, y) => Math.abs(Math.abs(x - cx) - Math.abs(y - cy)) < 0.9,
    corners: (x, y) => (Math.abs(x - cx) > w / 4 && Math.abs(y - cy) > h / 4),
    diag: (x, y) => (x + y) % 3 === 0,
    stripes: (x, y) => y % 2 === 0,
    ring2: (x, y) => { const d = Math.max(Math.abs(x - cx), Math.abs(y - cy)); return d >= 3 || d <= 1; },
  }[pattern];
  for (let y = 0; y < h; y++) for (let x = 0; x <= Math.floor((w - 1) / 2); x++) {
    if (g[y][x] === 'o' && test(x, y)) { const c = ch(x, y); setSym(g, x, y, c); }
  }
}

function addCrates(g, rng, pattern, maxHp) {
  const h = g.length, w = g[0].length, cx = (w - 1) / 2;
  const hp = () => String(1 + rng.int(maxHp));
  const half = Math.floor((w - 1) / 2);
  const put = (x, y) => { if (g[y] && g[y][x] === 'o') setSym(g, x, y, hp()); };
  if (pattern === 'band') {
    const y0 = h - 2 - rng.int(2);
    for (let x = 0; x <= half; x++) put(x, y0);
  } else if (pattern === 'bottom') {
    for (let y = h - 2; y < h; y++) for (let x = 0; x <= half; x++) put(x, y);
  } else if (pattern === 'block') {
    const y0 = Math.floor(h / 2) - 1;
    for (let y = y0; y < y0 + 3; y++) for (let x = Math.floor(cx) - 1; x <= half; x++) put(x, y);
  } else if (pattern === 'pillars') {
    for (let y = 3; y < h; y++) { put(1, y); }
  } else if (pattern === 'scatter') {
    const n = 4 + rng.int(4);
    for (let k = 0; k < n; k++) put(rng.int(half + 1), 2 + rng.int(h - 2));
  } else if (pattern === 'frame') {
    for (let x = 0; x <= half; x++) { put(x, h - 1); }
    for (let y = Math.floor(h / 2); y < h; y++) put(0, y);
  }
}

function addLocks(g, rng, n, withJelly) {
  const h = g.length, w = g[0].length, half = Math.floor((w - 1) / 2);
  for (let k = 0; k < n; k++) {
    const x = rng.int(half + 1), y = 1 + rng.int(h - 1);
    if (g[y][x] === 'o') setSym(g, x, y, withJelly && rng.next() < 0.5 ? 'K' : 'L');
    else if (g[y][x] === 'j') setSym(g, x, y, 'K');
  }
}

// ── Leveltabelle ────────────────────────────────────────────────────────
// Die ersten Level führen die Regeln nacheinander ein.
const INTRO = {
  1: { kind: 'score', shape: 'rect', w: 7, h: 7, colors: 4, tip: 'move' },
  2: { kind: 'score', shape: 'corners', w: 7, h: 8, colors: 4, tip: 'stripe' },
  3: { kind: 'collect', shape: 'rect', w: 8, h: 8, colors: 4, nc: 2, tip: 'collect' },
  4: { kind: 'jelly', shape: 'rect', w: 7, h: 8, colors: 5, jp: 'center', tip: 'jelly' },
  5: { kind: 'score', shape: 'diamond', w: 8, h: 8, colors: 5, tip: 'bomb' },
  6: { kind: 'jelly', shape: 'corners', w: 8, h: 8, colors: 5, jp: 'cross' },
  7: { kind: 'collect', shape: 'hole', w: 8, h: 8, colors: 5, nc: 2, tip: 'rainbow' },
  8: { kind: 'crate', shape: 'rect', w: 8, h: 8, colors: 5, cp: 'band', hp: 1, tip: 'crate' },
  9: { kind: 'jelly', shape: 'diamond', w: 9, h: 9, colors: 5, jp: 'all' },
  10: { kind: 'crate', shape: 'corners', w: 8, h: 9, colors: 5, cp: 'bottom', hp: 1, hard: true },
  11: { kind: 'ing', shape: 'rect', w: 8, h: 8, colors: 5, ing: 1, tip: 'ing' },
  12: { kind: 'collect', shape: 'plus', w: 9, h: 9, colors: 5, nc: 3, tip: 'combo' },
  13: { kind: 'jelly', shape: 'rect', w: 8, h: 8, colors: 5, jp: 'center', dbl: 1, tip: 'jelly2' },
  14: { kind: 'crate', shape: 'hole', w: 8, h: 8, colors: 5, cp: 'block', hp: 2, tip: 'crate2' },
  15: { kind: 'ing', shape: 'corners', w: 8, h: 9, colors: 5, ing: 2 },
  16: { kind: 'lock', shape: 'rect', w: 8, h: 8, colors: 5, locks: 6, tip: 'lock' },
  17: { kind: 'jelly', shape: 'hourglass', w: 9, h: 9, colors: 5, jp: 'all', locks: 4 },
  18: { kind: 'collect', shape: 'rect', w: 8, h: 9, colors: 5, nc: 2, cp: 'band', hp: 1 },
  19: { kind: 'score', shape: 'heart', w: 9, h: 9, colors: 5 },
  20: { kind: 'jelly', shape: 'ring', w: 9, h: 9, colors: 5, jp: 'all', dbl: 0.5, hard: true },
};

const KINDS = ['jelly', 'collect', 'crate', 'ing', 'jelly', 'score', 'crate', 'collect', 'lock', 'mixed'];
const JP = ['all', 'center', 'border', 'bottom', 'top', 'cross', 'checker', 'xshape', 'corners'];
const CP = ['band', 'bottom', 'block', 'pillars', 'scatter', 'frame'];

function spec(n) {
  if (INTRO[n]) return Object.assign({}, INTRO[n]);
  const rng = new Rng(n * 7919 + 13);
  const world = Math.floor((n - 1) / WORLD_SIZE);
  const posInWorld = (n - 1) % WORLD_SIZE;
  const s = {};
  // jede Welt hat einen Rhythmus: leicht – mittel – schwer, Boss am Ende
  s.kind = KINDS[(n * 7 + world) % KINDS.length];
  if (rng.next() < 0.2) s.kind = rng.pick(KINDS);
  s.shape = SHAPE_ORDER[(n * 5 + world * 3) % SHAPE_ORDER.length];
  if (rng.next() < 0.3) s.shape = 'rect';
  s.w = rng.next() < 0.75 ? 9 : 8;
  s.h = 9;
  s.colors = 6;
  if (s.kind !== 'score' && rng.next() < 0.22 + Math.min(0.2, world * 0.02)) s.colors = 5;
  s.hard = posInWorld === 9 || posInWorld === 19;
  s.boss = posInWorld === 19;
  const growth = Math.min(1, world / 8);
  s.dbl = Math.min(0.85, 0.15 + growth * 0.7) * (rng.next() < 0.7 ? 1 : 0);
  s.hp = Math.min(3, 1 + Math.floor(growth * 2.2 + rng.next() * 1.2));
  s.jp = rng.pick(JP);
  s.cp = rng.pick(CP);
  s.nc = 1 + rng.int(3);
  s.ing = 1 + Math.min(3, Math.floor(world / 2) + rng.int(2));
  // Zusatzhindernisse wachsen mit der Welt
  if (rng.next() < 0.2 + growth * 0.45) s.locks = 2 + rng.int(3 + Math.floor(growth * 4));
  if (s.kind !== 'crate' && rng.next() < 0.15 + growth * 0.4) { s.extraCrates = true; }
  if (s.kind === 'mixed') { s.kind = rng.pick(['jelly', 'collect']); s.mix = rng.pick(['crate', 'ing', 'collect', 'jelly']); if (s.mix === s.kind) s.mix = 'crate'; }
  if (s.kind === 'lock') s.locks = Math.max(s.locks || 0, 6 + rng.int(6));
  if (s.boss) { s.dbl = Math.max(s.dbl, 0.5); s.locks = (s.locks || 0) + 2; }
  if (n > 200) late(n, s, world);
  return s;
}

// Ab Level 201: neue Feldformen, Muster und mehr kombinierte Ziele.
// Eigener Zufall, damit die Level 1–200 unverändert bleiben.
function late(n, s, world) {
  const r = new Rng(n * 31337 + 99);
  if (r.next() < 0.45) s.shape = r.pick(SHAPE_LATE);
  if (r.next() < 0.3) s.jp = r.pick(['diag', 'stripes', 'ring2']);
  if (s.kind !== 'score' && !s.mix && r.next() < 0.35) {
    s.mix = r.pick(['crate', 'ing', 'collect', 'jelly'].filter(k => k !== s.kind));
  }
  if (s.mix && world >= 12 && r.next() < 0.25) {
    const rest = ['crate', 'ing', 'collect', 'jelly'].filter(k => k !== s.kind && k !== s.mix);
    s.mix2 = r.pick(rest);
  }
  if (s.kind === 'score' && r.next() < 0.5) { s.locks = (s.locks || 0) + 2 + r.int(4); s.extraCrates = true; }
  if (n > 500) xl(n, s, world);
}

// Ab Level 501: noch mehr Formen und häufiger drei Ziele auf einmal.
function xl(n, s, world) {
  const r = new Rng(n * 7177 + 3);
  if (r.next() < 0.5) s.shape = r.pick(SHAPE_XL);
  if (s.kind !== 'score' && !s.mix && r.next() < 0.3) s.mix = r.pick(['crate', 'ing', 'collect', 'jelly'].filter(k => k !== s.kind));
  if (s.mix && !s.mix2 && r.next() < 0.3) s.mix2 = r.pick(['crate', 'ing', 'collect', 'jelly'].filter(k => k !== s.kind && k !== s.mix));
  if (r.next() < 0.35) s.jp = r.pick(['diag', 'stripes', 'ring2', 'xshape', 'checker', 'border']);
  if (r.next() < 0.3) s.cp = r.pick(['pillars', 'frame', 'block', 'scatter']);
  if (n > 1000) xxl(n, s, world);
}

// Ab Level 1001: alle Formen und Muster frei gemischt, öfter mehrere Ziele.
function xxl(n, s, world) {
  const r = new Rng(n * 15485863 + 11);
  const shapes = Object.keys(SHAPES);
  if (r.next() < 0.55) s.shape = r.pick(shapes);
  if (r.next() < 0.5) s.jp = r.pick(['all', 'center', 'border', 'bottom', 'top', 'cross', 'checker', 'xshape', 'corners', 'diag', 'stripes', 'ring2']);
  if (r.next() < 0.4) s.cp = r.pick(['band', 'bottom', 'block', 'pillars', 'scatter', 'frame']);
  const all = ['crate', 'ing', 'collect', 'jelly'];
  if (s.kind !== 'score' && !s.mix && r.next() < 0.3) s.mix = r.pick(all.filter(k => k !== s.kind));
  if (s.mix && !s.mix2 && r.next() < 0.25) s.mix2 = r.pick(all.filter(k => k !== s.kind && k !== s.mix));
  if (r.next() < 0.25) s.w = 8;
  if (s.kind === 'score' && r.next() < 0.3) { s.locks = (s.locks || 0) + 3; s.extraCrates = true; }
}

// v = Vereinfachungsstufe (0 = Original). Die Kalibrierung erhöht sie,
// bis das Level in einer vernünftigen Zugzahl lösbar ist.
function simplify(s, v) {
  if (v >= 1 && s.colors === 6 && s.kind !== 'score') s.colors = 5;
  if (v >= 2) { if (s.kind !== 'lock') s.locks = 0; s.extraCrates = false; }
  if (v >= 3) { s.dbl = Math.min(s.dbl || 0, 0.25); s.hp = Math.max(1, (s.hp || 1) - 1); s.mix = null; s.mix2 = null; }
  if (v >= 4) { if (!['rect', 'corners', 'diamond'].includes(s.shape)) s.shape = 'corners'; s.dbl = 0; }
  if (v >= 5) { s.jp = s.jp === 'all' ? 'center' : s.jp; s.cp = 'band'; s.ing = Math.max(1, (s.ing || 1) - 1); s.nc = Math.max(1, (s.nc || 1) - 1); s.shape = 'rect'; if (s.kind === 'lock') s.locks = 5; }
  if (v >= 6) { s.w = 8; s.h = 8; }
  return s;
}

function build(n, v) {
  const s = simplify(spec(n), v || 0);
  const rng = new Rng(n * 104729 + 7);
  const g = makeGrid(s.w, s.h, s.shape);
  const goals = [];
  const kinds = [s.kind]; if (s.mix) kinds.push(s.mix); if (s.mix2) kinds.push(s.mix2);
  let ing = null;
  const want = new Set(kinds);
  const count = re => g.reduce((a, r) => a + r.filter(ch => re.test(ch)).length, 0);
  if (want.has('jelly')) { addJelly(g, rng, s.jp || 'all', s.dbl || 0); if (count(/[jJ]/) < 8) addJelly(g, rng, 'all', s.dbl || 0); }
  if (want.has('crate')) { addCrates(g, rng, s.cp || 'band', s.hp || 1); if (count(/[123]/) < 4) addCrates(g, rng, 'bottom', s.hp || 1); }
  else if (s.cp && n <= 20 && s.hp) addCrates(g, rng, s.cp, s.hp);
  else if (s.extraCrates) addCrates(g, rng, 'scatter', Math.max(1, (s.hp || 1) - 1));
  if (s.locks) addLocks(g, rng, s.locks, want.has('jelly'));
  if (want.has('lock')) {
    // Gitter-Level: Ziel ist Gelee unter den Gittern
    for (let y = 0; y < g.length; y++) for (let x = 0; x < g[0].length; x++) if (g[y][x] === 'L') g[y][x] = 'K';
    goals.push({ type: 'jelly' });
  }
  if (want.has('jelly')) goals.push({ type: 'jelly' });
  if (want.has('crate')) goals.push({ type: 'crate' });
  if (want.has('collect')) {
    const cols = [];
    while (cols.length < s.nc) { const c = rng.int(s.colors); if (!cols.includes(c)) cols.push(c); }
    const per = Math.round((s.nc === 1 ? 34 : s.nc === 2 ? 24 : 18) * (1 + Math.min(1, n / 120) * 0.8) * (s.colors === 5 ? 1.1 : 1));
    cols.forEach(c => goals.push({ type: 'collect', c, n: per }));
  }
  if (want.has('ing')) { ing = { n: s.ing, max: s.ing >= 3 ? 2 : 1 }; goals.push({ type: 'ing', n: s.ing }); }
  if (want.has('score')) goals.push({ type: 'score', n: 0 });
  // doppelte Geleeziele zusammenfassen
  const seen = new Set();
  const goals2 = goals.filter(gl => { const k = gl.type + (gl.c ?? ''); if (gl.type !== 'collect' && seen.has(k)) return false; seen.add(k); return true; });
  const map = g.map(r => r.join(''));
  let jelly = 0, crate = 0;
  map.forEach(r => { for (const ch of r) { if (ch === 'j' || ch === 'K') jelly++; if (ch === 'J') jelly += 2; if ('123'.includes(ch)) crate += +ch; } });
  goals2.forEach(gl => { if (gl.type === 'jelly') gl.total = jelly; if (gl.type === 'crate') gl.total = crate; });
  return {
    id: n, w: s.w, h: s.h, map, colors: s.colors, goals: goals2, ing,
    hard: !!s.hard, boss: !!s.boss, tip: s.tip || null, moves: 0, stars: [0, 0, 0], v: v || 0,
  };
}

module.exports = { build, WORLD_SIZE };
