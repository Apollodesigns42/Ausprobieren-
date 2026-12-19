// Einfacher gieriger Spieler: probiert jeden möglichen Zug auf einer Kopie
// (mit eigenem Zufall, er sieht die echten Nachfüllsteine also nicht) und
// nimmt den, der dem Ziel am nächsten bringt.
'use strict';
const E = require('../src/engine.js');

function clone(st) {
  const c = Object.assign({}, st);
  c.mask = st.mask; c.below = st.below; c.above = st.above; c.isTop = st.isTop; c.isExit = st.isExit;
  c.jelly = st.jelly.slice(); c.crate = st.crate.slice(); c.lock = st.lock.slice();
  c.tiles = st.tiles.map(t => (t ? { id: t.id, c: t.c, s: t.s } : null));
  c.collected = st.collected.slice();
  c.events = [];
  return c;
}

function ingDistance(st) {
  let d = 0;
  for (let i = 0; i < st.N; i++) {
    const t = st.tiles[i];
    if (t && t.s === E.S.ING) { let k = i, n = 0; while (!st.isExit[k] && n < 20) { k = st.below[k]; n++; } d += n; }
  }
  return d;
}

function remaining(st) {
  let r = 0;
  for (const s of E.goalStatus(st)) {
    const g = s.g;
    if (g.type === 'score') r += s.left / 600;
    else if (g.type === 'ing') r += s.left * 6;
    else r += s.left;
  }
  if (st.level.ing) r += ingDistance(st) * 0.9;
  return r;
}

function specialsValue(st) {
  let v = 0;
  for (let i = 0; i < st.N; i++) { const t = st.tiles[i]; if (t && t.s >= 1 && t.s <= 4) v += t.s === 4 ? 4 : t.s === 3 ? 2.5 : 1.5; }
  return v;
}

function chooseMove(st, rng) {
  const moves = E.validMoves(st);
  if (!moves.length) return null;
  const base = remaining(st);
  let best = null, bestV = -Infinity;
  for (const [a, b] of moves) {
    const c = clone(st);
    c.rng = new E.Rng(rng.int(1e9) + 1);
    E.playMove(c, a, b);
    const gain = base - remaining(c);
    const v = gain * 10 + specialsValue(c) * 0.8 + (c.score - st.score) / 400 + rng.next() * 0.5;
    if (v > bestV) { bestV = v; best = [a, b]; }
  }
  return best;
}

// Spielt ein Level. maxMoves: Obergrenze; liefert benötigte Züge (oder Infinity) und Punkte.
function play(level, seed, maxMoves) {
  const L = Object.assign({}, level, { moves: maxMoves });
  const st = E.createState(L, seed);
  const rng = new E.Rng(seed * 31 + 7);
  const scoreOnly = E.onlyScore(L);
  while (st.movesLeft > 0) {
    if (!scoreOnly && E.goalsDone(st)) break;
    const m = chooseMove(st, rng);
    if (!m) { E.shuffle(st); continue; }
    E.playMove(st, m[0], m[1]);
  }
  const done = scoreOnly ? true : E.goalsDone(st);
  return { used: done ? st.movesUsed : Infinity, score: st.score, st };
}

// Punkte nach Abschluss mit gegebener Zugzahl inklusive Schlussfeuerwerk
function finalScore(level, seed, moves) {
  const L = Object.assign({}, level, { moves });
  const st = E.createState(L, seed);
  const rng = new E.Rng(seed * 31 + 7);
  const scoreOnly = E.onlyScore(L);
  while (st.movesLeft > 0) {
    if (!scoreOnly && E.goalsDone(st)) break;
    const m = chooseMove(st, rng);
    if (!m) { E.shuffle(st); continue; }
    E.playMove(st, m[0], m[1]);
  }
  const won = scoreOnly || E.goalsDone(st);
  if (won && st.movesLeft > 0) E.finale(st);
  return { won, score: st.score };
}

module.exports = { play, finalScore, chooseMove, clone };
