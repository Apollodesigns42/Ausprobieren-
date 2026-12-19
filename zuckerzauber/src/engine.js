/* Zuckerzauber – Spiellogik (ohne Darstellung).
 * Läuft im Browser (window.ZZEngine) und in Node (module.exports),
 * damit dieselben Regeln auch für die Level-Kalibrierung genutzt werden. */
(function (root) {
  'use strict';

  // ── Zufall (reproduzierbar, Zustand kopierbar) ─────────────────────────
  function Rng(seed) { this.s = (seed >>> 0) || 1; }
  Rng.prototype.next = function () {
    let t = (this.s = (this.s + 0x6D2B79F5) | 0);
    t = Math.imul(t ^ (t >>> 15), 1 | t);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  Rng.prototype.int = function (n) { return Math.floor(this.next() * n); };
  Rng.prototype.pick = function (a) { return a[this.int(a.length)]; };
  Rng.prototype.clone = function () { return new Rng(this.s); };

  // Sondersteine
  const S = { NONE: 0, H: 1, V: 2, BOMB: 3, RAINBOW: 4, ING: 5 };

  // Punkte
  const PTS = { TILE: 60, JELLY: 100, CRATE: 100, LOCK: 80, ING: 1000, STRIPE: 120, BOMB: 200, RAINBOW: 300 };

  // ── Zustand ────────────────────────────────────────────────────────────
  function createState(level, seed) {
    const W = level.w, H = level.h, N = W * H;
    const st = {
      W, H, N, level,
      colors: level.colors,
      mask: new Uint8Array(N), jelly: new Uint8Array(N), crate: new Uint8Array(N), lock: new Uint8Array(N),
      tiles: new Array(N).fill(null),
      rng: new Rng(seed), nextId: 1,
      score: 0, movesLeft: level.moves, movesUsed: 0,
      collected: new Array(6).fill(0),
      ingDone: 0, ingSpawned: 0, sinceIng: 0,
      cascade: 0, events: [], protect: null,
      specialsMade: 0,
    };
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x, ch = level.map[y][x];
      if (ch === '.') continue;
      st.mask[i] = 1;
      if (ch === 'j') st.jelly[i] = 1;
      else if (ch === 'J') st.jelly[i] = 2;
      else if (ch === '1' || ch === '2' || ch === '3') st.crate[i] = +ch;
      else if (ch === 'L') st.lock[i] = 1;
      else if (ch === 'K') { st.lock[i] = 1; st.jelly[i] = 1; }
    }
    computeTopology(st);
    initialFill(st);
    return st;
  }

  function computeTopology(st) {
    const { W, H, mask } = st;
    st.below = new Int16Array(st.N).fill(-1);
    st.above = new Int16Array(st.N).fill(-1);
    st.isTop = new Uint8Array(st.N);
    st.isExit = new Uint8Array(st.N);
    for (let x = 0; x < W; x++) {
      let prev = -1;
      for (let y = 0; y < H; y++) {
        const i = y * W + x;
        if (!mask[i]) continue;
        if (prev < 0) st.isTop[i] = 1; else { st.above[i] = prev; st.below[prev] = i; }
        prev = i;
      }
      if (prev >= 0) st.isExit[prev] = 1;
    }
  }

  function newTile(st, c, s) { return { id: st.nextId++, c: c, s: s || 0 }; }

  function randColor(st) { return st.rng.int(st.colors); }

  function initialFill(st) {
    const { W, H } = st;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x;
      if (!st.mask[i] || st.crate[i]) continue;
      let c, tries = 0;
      do { c = randColor(st); tries++; } while (tries < 30 && wouldMatch(st, x, y, c));
      st.tiles[i] = newTile(st, c);
    }
    // Zutaten am Start
    const ing = st.level.ing;
    if (ing) {
      const want = Math.min(ing.max || 1, ing.n);
      const cand = [];
      for (let i = 0; i < st.N; i++) if (st.tiles[i] && !st.lock[i] && Math.floor(i / W) <= 1) cand.push(i);
      for (let k = 0; k < want && cand.length; k++) {
        const j = cand.splice(st.rng.int(cand.length), 1)[0];
        st.tiles[j] = newTile(st, -1, S.ING);
        st.ingSpawned++;
      }
    }
    ensureMoves(st);
  }

  function colorAt(st, x, y) {
    if (x < 0 || y < 0 || x >= st.W || y >= st.H) return -1;
    const t = st.tiles[y * st.W + x];
    if (!t || t.s === S.RAINBOW || t.s === S.ING) return -1;
    return t.c;
  }

  function wouldMatch(st, x, y, c) {
    return (colorAt(st, x - 1, y) === c && colorAt(st, x - 2, y) === c) ||
           (colorAt(st, x, y - 1) === c && colorAt(st, x, y - 2) === c);
  }

  // ── Züge ───────────────────────────────────────────────────────────────
  function adjacent(st, a, b) {
    const ax = a % st.W, ay = (a / st.W) | 0, bx = b % st.W, by = (b / st.W) | 0;
    return Math.abs(ax - bx) + Math.abs(ay - by) === 1;
  }

  function movable(st, i) { return st.mask[i] && st.tiles[i] && !st.lock[i] && !st.crate[i]; }

  function isSpecial(t) { return t && t.s >= S.H && t.s <= S.RAINBOW; }

  function runLen(st, x, y, c, dx, dy) {
    let n = 0;
    x += dx; y += dy;
    while (colorAt(st, x, y) === c) { n++; x += dx; y += dy; }
    return n;
  }

  function matchAt(st, i) {
    const x = i % st.W, y = (i / st.W) | 0, c = colorAt(st, x, y);
    if (c < 0) return false;
    return runLen(st, x, y, c, -1, 0) + runLen(st, x, y, c, 1, 0) >= 2 ||
           runLen(st, x, y, c, 0, -1) + runLen(st, x, y, c, 0, 1) >= 2;
  }

  function isCombo(ta, tb) {
    if (!ta || !tb) return false;
    if (ta.s === S.ING || tb.s === S.ING) return false;
    if (ta.s === S.RAINBOW || tb.s === S.RAINBOW) return true;
    return isSpecial(ta) && isSpecial(tb);
  }

  function swapValid(st, a, b) {
    if (!adjacent(st, a, b) || !movable(st, a) || !movable(st, b)) return false;
    const ta = st.tiles[a], tb = st.tiles[b];
    if (isCombo(ta, tb)) return true;
    st.tiles[a] = tb; st.tiles[b] = ta;
    const ok = matchAt(st, a) || matchAt(st, b);
    st.tiles[a] = ta; st.tiles[b] = tb;
    return ok;
  }

  function validMoves(st) {
    const out = [];
    for (let i = 0; i < st.N; i++) {
      if (!movable(st, i)) continue;
      const x = i % st.W;
      if (x + 1 < st.W && swapValid(st, i, i + 1)) out.push([i, i + 1]);
      if (i + st.W < st.N && swapValid(st, i, i + st.W)) out.push([i, i + st.W]);
    }
    return out;
  }

  function hasMatches(st) {
    for (let i = 0; i < st.N; i++) if (matchAt(st, i)) return true;
    return false;
  }

  // Mischen, bis ein Zug möglich ist und nichts von selbst passt
  function ensureMoves(st) {
    if (validMoves(st).length) return false;
    shuffle(st);
    return true;
  }

  function shuffle(st) {
    const idx = [];
    for (let i = 0; i < st.N; i++) {
      const t = st.tiles[i];
      if (movable(st, i) && t.s === S.NONE) idx.push(i);
    }
    const tiles = idx.map(i => st.tiles[i]);
    for (let attempt = 0; attempt < 200; attempt++) {
      for (let k = tiles.length - 1; k > 0; k--) {
        const r = st.rng.int(k + 1); const tmp = tiles[k]; tiles[k] = tiles[r]; tiles[r] = tmp;
      }
      idx.forEach((i, k) => { st.tiles[i] = tiles[k]; });
      if (attempt > 120) idx.forEach(i => { st.tiles[i].c = randColor(st); });
      if (!hasMatches(st) && validMoves(st).length) break;
    }
    st.events.push({ t: 'shuffle' });
  }

  // ── Treffer und Räumen ────────────────────────────────────────────────
  function Resolver(st) { this.st = st; this.queue = []; this.done = new Uint8Array(st.N); this.hitCount = new Uint8Array(st.N); }

  Resolver.prototype.add = function (i, cause) { this.queue.push(i); };

  Resolver.prototype.run = function () {
    const st = this.st;
    while (this.queue.length) {
      const i = this.queue.shift();
      this.hitCell(i);
    }
  };

  Resolver.prototype.hitCell = function (i) {
    const st = this.st;
    if (i < 0 || i >= st.N || !st.mask[i]) return;
    if (this.hitCount[i] > 3) return;
    this.hitCount[i]++;
    if (st.crate[i]) {
      if (this.done[i]) return;
      this.done[i] = 1;
      st.crate[i]--;
      st.score += PTS.CRATE;
      st.events.push({ t: 'crate', i, hp: st.crate[i] });
      return;
    }
    const t = st.tiles[i];
    if (st.lock[i] && t) {
      if (this.done[i]) return;
      this.done[i] = 1;
      st.lock[i] = 0;
      st.score += PTS.LOCK;
      st.events.push({ t: 'lock', i });
      return;
    }
    if (!t) {
      if (st.jelly[i] && !this.done[i]) { this.done[i] = 1; this.damageJelly(i); }
      return;
    }
    if (t.s === S.ING) return;
    if (st.protect && st.protect[t.id]) return;
    st.tiles[i] = null;
    this.done[i] = 1;
    if (st.jelly[i]) this.damageJelly(i);
    if (t.c >= 0) st.collected[t.c]++;
    const pts = PTS.TILE * Math.max(1, st.cascade);
    st.score += pts;
    st.events.push({ t: 'clear', i, tile: t, pts });
    if (t.s !== S.NONE) this.fire(i, t);
  };

  Resolver.prototype.damageJelly = function (i) {
    const st = this.st;
    st.jelly[i]--;
    st.score += PTS.JELLY;
    st.events.push({ t: 'jelly', i, lvl: st.jelly[i] });
  };

  Resolver.prototype.fire = function (i, t) {
    const st = this.st, W = st.W, x = i % W, y = (i / W) | 0;
    if (t.s === S.H) {
      st.score += PTS.STRIPE;
      st.events.push({ t: 'beam', i, dir: 'h', c: t.c });
      for (let k = 1; k < W; k++) { if (x - k >= 0) this.add(y * W + x - k); if (x + k < W) this.add(y * W + x + k); }
    } else if (t.s === S.V) {
      st.score += PTS.STRIPE;
      st.events.push({ t: 'beam', i, dir: 'v', c: t.c });
      for (let k = 1; k < st.H; k++) { if (y - k >= 0) this.add((y - k) * W + x); if (y + k < st.H) this.add((y + k) * W + x); }
    } else if (t.s === S.BOMB) {
      st.score += PTS.BOMB;
      st.events.push({ t: 'blast', i, r: 1, c: t.c });
      this.area(x, y, 1);
    } else if (t.s === S.RAINBOW) {
      st.score += PTS.RAINBOW;
      const c = mostCommonColor(st);
      this.colorHit(i, c, S.NONE);
    }
  };

  Resolver.prototype.area = function (x, y, r) {
    const st = this.st;
    for (let yy = y - r; yy <= y + r; yy++) for (let xx = x - r; xx <= x + r; xx++) {
      if (xx < 0 || yy < 0 || xx >= st.W || yy >= st.H) continue;
      this.add(yy * st.W + xx);
    }
  };

  Resolver.prototype.colorHit = function (from, c, convert) {
    const st = this.st, targets = [];
    for (let j = 0; j < st.N; j++) {
      const t = st.tiles[j];
      if (t && t.c === c && t.s !== S.RAINBOW && t.s !== S.ING) {
        if (convert && t.s === S.NONE) {
          t.s = convert === S.H ? (st.rng.next() < 0.5 ? S.H : S.V) : convert;
          st.events.push({ t: 'morph', i: j, tile: t });
        }
        targets.push(j);
      }
    }
    st.events.push({ t: 'rainbow', i: from, targets, c });
    targets.forEach(j => this.add(j));
  };

  function mostCommonColor(st) {
    const cnt = new Array(6).fill(0);
    for (let j = 0; j < st.N; j++) {
      const t = st.tiles[j];
      if (t && t.c >= 0 && t.s !== S.RAINBOW) cnt[t.c]++;
    }
    let best = 0;
    for (let c = 1; c < 6; c++) if (cnt[c] > cnt[best]) best = c;
    return best;
  }

  // ── Treffer suchen ────────────────────────────────────────────────────
  function findGroups(st) {
    const { W, H, N } = st;
    const runs = [];
    for (let y = 0; y < H; y++) {
      let x = 0;
      while (x < W) {
        const c = colorAt(st, x, y);
        let e = x + 1;
        if (c >= 0) while (e < W && colorAt(st, e, y) === c) e++;
        if (c >= 0 && e - x >= 3) { const cells = []; for (let k = x; k < e; k++) cells.push(y * W + k); runs.push({ dir: 'h', cells, c }); }
        x = e;
      }
    }
    for (let x = 0; x < W; x++) {
      let y = 0;
      while (y < H) {
        const c = colorAt(st, x, y);
        let e = y + 1;
        if (c >= 0) while (e < H && colorAt(st, x, e) === c) e++;
        if (c >= 0 && e - y >= 3) { const cells = []; for (let k = y; k < e; k++) cells.push(k * W + x); runs.push({ dir: 'v', cells, c }); }
        y = e;
      }
    }
    if (!runs.length) return [];
    // Läufe mit gemeinsamen Zellen zu Gruppen verbinden
    const owner = new Int16Array(N).fill(-1), parent = runs.map((_, k) => k);
    const find = k => { while (parent[k] !== k) k = parent[k] = parent[parent[k]]; return k; };
    runs.forEach((r, k) => r.cells.forEach(i => {
      if (owner[i] >= 0) parent[find(k)] = find(owner[i]); else owner[i] = k;
    }));
    const map = new Map();
    runs.forEach((r, k) => {
      const g = find(k);
      if (!map.has(g)) map.set(g, { runs: [], cells: new Set(), c: r.c });
      const G = map.get(g); G.runs.push(r); r.cells.forEach(i => G.cells.add(i));
    });
    return [...map.values()];
  }

  function resolveMatches(st, swapped) {
    const groups = findGroups(st);
    if (!groups.length) return false;
    st.cascade++;
    const R = new Resolver(st);
    const creations = [];
    const crateHits = new Set();
    groups.forEach(g => {
      let maxRun = 0, hasH = false, hasV = false, longest = null;
      g.runs.forEach(r => { if (r.cells.length > maxRun) { maxRun = r.cells.length; longest = r; } if (r.dir === 'h') hasH = true; else hasV = true; });
      let sp = S.NONE;
      if (maxRun >= 5) sp = S.RAINBOW;
      else if (hasH && hasV) sp = S.BOMB;
      else if (maxRun === 4) sp = longest.dir === 'h' ? S.V : S.H;
      if (sp) {
        let pos = -1;
        if (swapped) swapped.forEach(s => { if (pos < 0 && g.cells.has(s)) pos = s; });
        if (pos < 0 && sp === S.BOMB) {
          const seen = new Map();
          g.runs.forEach(r => r.cells.forEach(i => seen.set(i, (seen.get(i) || 0) + 1)));
          seen.forEach((v, i) => { if (pos < 0 && v > 1) pos = i; });
        }
        if (pos < 0) pos = longest.cells[(longest.cells.length - 1) >> 1];
        if (st.lock[pos]) { pos = -1; g.cells.forEach(i => { if (pos < 0 && !st.lock[i]) pos = i; }); }
        if (pos >= 0) creations.push({ pos, sp, c: g.c, cells: [...g.cells] });
      }
      st.score += Math.max(0, g.cells.size - 3) * PTS.TILE * st.cascade;
      g.cells.forEach(i => {
        R.add(i);
        const x = i % st.W, y = (i / st.W) | 0;
        if (x > 0) crateHits.add(i - 1);
        if (x < st.W - 1) crateHits.add(i + 1);
        if (y > 0) crateHits.add(i - st.W);
        if (y < st.H - 1) crateHits.add(i + st.W);
      });
    });
    crateHits.forEach(i => { if (st.crate[i]) R.add(i); });
    R.run();
    creations.forEach(cr => {
      if (st.tiles[cr.pos] || st.crate[cr.pos]) return;
      const t = newTile(st, cr.sp === S.RAINBOW ? -1 : cr.c, cr.sp);
      st.tiles[cr.pos] = t;
      st.specialsMade++;
      st.events.push({ t: 'create', i: cr.pos, tile: t, from: cr.cells });
    });
    return true;
  }

  // Kombination zweier Sondersteine (oder Regenbogen mit Farbe)
  function applyCombo(st, a, b) {
    const ta = st.tiles[a], tb = st.tiles[b];
    st.cascade = 1;
    const R = new Resolver(st);
    const W = st.W, x = b % W, y = (b / W) | 0;
    const strip = (i) => { const t = st.tiles[i]; if (t) t.s = S.NONE; R.add(i); };
    const isStripe = t => t.s === S.H || t.s === S.V;
    if (ta.s === S.RAINBOW && tb.s === S.RAINBOW) {
      st.events.push({ t: 'mega', i: b });
      st.score += 2000;
      strip(a); strip(b);
      for (let j = 0; j < st.N; j++) R.add(j);
      R.run();
      R.done.fill(0); R.hitCount.fill(0);
      for (let j = 0; j < st.N; j++) if (st.crate[j] || st.jelly[j]) R.add(j);
    } else if (ta.s === S.RAINBOW || tb.s === S.RAINBOW) {
      const rb = ta.s === S.RAINBOW ? a : b, o = rb === a ? b : a, to = st.tiles[o];
      const c = to.c;
      const conv = isStripe(to) ? S.H : to.s === S.BOMB ? S.BOMB : S.NONE;
      st.tiles[rb].s = S.NONE; st.tiles[rb].c = -1;
      R.add(rb);
      st.score += PTS.RAINBOW;
      R.colorHit(rb, c, conv);
    } else if (isStripe(ta) && isStripe(tb)) {
      strip(a); strip(b);
      st.events.push({ t: 'beam', i: b, dir: 'h', c: tb.c }, { t: 'beam', i: b, dir: 'v', c: tb.c });
      for (let k = 0; k < W; k++) R.add(y * W + k);
      for (let k = 0; k < st.H; k++) R.add(k * W + x);
    } else if ((isStripe(ta) && tb.s === S.BOMB) || (ta.s === S.BOMB && isStripe(tb))) {
      strip(a); strip(b);
      for (let d = -1; d <= 1; d++) {
        if (y + d >= 0 && y + d < st.H) { st.events.push({ t: 'beam', i: (y + d) * W + x, dir: 'h', c: tb.c }); for (let k = 0; k < W; k++) R.add((y + d) * W + k); }
        if (x + d >= 0 && x + d < W) { st.events.push({ t: 'beam', i: y * W + x + d, dir: 'v', c: tb.c }); for (let k = 0; k < st.H; k++) R.add(k * W + x + d); }
      }
    } else if (ta.s === S.BOMB && tb.s === S.BOMB) {
      strip(a); strip(b);
      st.events.push({ t: 'blast', i: b, r: 2, c: tb.c });
      st.score += PTS.BOMB * 2;
      R.area(x, y, 2);
    }
    R.run();
  }

  // ── Schwerkraft ───────────────────────────────────────────────────────
  function blocksFall(st, k) { return st.crate[k] || (st.lock[k] && st.tiles[k]); }

  function fillable(st, j) {
    for (let guard = 0; guard < 20; guard++) {
      if (st.isTop[j]) return true;
      const k = st.above[j];
      if (blocksFall(st, k)) return false;
      if (st.tiles[k]) return true;
      j = k;
    }
    return true;
  }

  function spawnTile(st) {
    const ing = st.level.ing;
    if (ing && st.ingSpawned < ing.n) {
      let onBoard = 0;
      for (let j = 0; j < st.N; j++) if (st.tiles[j] && st.tiles[j].s === S.ING) onBoard++;
      st.sinceIng++;
      if (onBoard < (ing.max || 1) && (onBoard === 0 || st.sinceIng > 14) && st.rng.next() < 0.35) {
        st.ingSpawned++; st.sinceIng = 0;
        return newTile(st, -1, S.ING);
      }
    }
    return newTile(st, randColor(st));
  }

  function gravity(st) {
    const { N, tiles } = st;
    let any = false;
    for (let guard = 0; guard < 400; guard++) {
      let changed = false;
      // senkrecht fallen
      for (let i = N - 1; i >= 0; i--) {
        if (!st.mask[i] || tiles[i] || st.crate[i]) continue;
        const k = st.isTop[i] ? -1 : st.above[i];
        if (k < 0) {
          tiles[i] = spawnTile(st);
          st.events.push({ t: 'spawn', i, tile: tiles[i] });
          changed = true;
        } else if (tiles[k] && !st.lock[k] && !st.crate[k]) {
          tiles[i] = tiles[k]; tiles[k] = null; changed = true;
        }
      }
      if (changed) { any = true; continue; }
      // schräg nachrutschen, wo von oben nichts kommt
      for (let i = N - 1; i >= 0; i--) {
        if (!st.mask[i] || tiles[i] || st.crate[i]) continue;
        if (fillable(st, i)) continue;
        const x = i % st.W, y = (i / st.W) | 0;
        if (y === 0) continue;
        const opts = [];
        if (x > 0) opts.push(i - st.W - 1);
        if (x < st.W - 1) opts.push(i - st.W + 1);
        for (const k of opts) {
          if (st.mask[k] && tiles[k] && !st.lock[k] && !st.crate[k]) {
            tiles[i] = tiles[k]; tiles[k] = null; changed = true; break;
          }
        }
        if (changed) break;
      }
      if (!changed) break;
      any = true;
    }
    return any;
  }

  // Zutaten, die unten ankommen, einsammeln
  function collectIngredients(st) {
    let any = false;
    for (let i = 0; i < st.N; i++) {
      const t = st.tiles[i];
      if (t && t.s === S.ING && st.isExit[i]) {
        st.tiles[i] = null; st.ingDone++; st.score += PTS.ING;
        st.events.push({ t: 'ing', i, tile: t });
        any = true;
      }
    }
    return any;
  }

  // ── Ziele ─────────────────────────────────────────────────────────────
  function goalStatus(st) {
    const L = st.level, out = [];
    let jellyLeft = 0, crateLeft = 0;
    for (let i = 0; i < st.N; i++) { jellyLeft += st.jelly[i]; crateLeft += st.crate[i]; }
    L.goals.forEach(g => {
      if (g.type === 'score') out.push({ g, left: Math.max(0, g.n - st.score), total: g.n });
      else if (g.type === 'jelly') out.push({ g, left: jellyLeft, total: g.total || 0 });
      else if (g.type === 'crate') out.push({ g, left: crateLeft, total: g.total || 0 });
      else if (g.type === 'collect') out.push({ g, left: Math.max(0, g.n - st.collected[g.c]), total: g.n });
      else if (g.type === 'ing') out.push({ g, left: Math.max(0, g.n - st.ingDone), total: g.n });
    });
    return out;
  }

  function goalsDone(st) { return goalStatus(st).every(s => s.left === 0); }

  function onlyScore(L) { return L.goals.every(g => g.type === 'score'); }

  // ── Ganzer Zug ohne Animation (für Kalibrierung und Vorschau) ──────────
  function playMove(st, a, b) {
    if (!swapValid(st, a, b)) return false;
    const ta = st.tiles[a], tb = st.tiles[b];
    st.tiles[a] = tb; st.tiles[b] = ta;
    st.movesLeft--; st.movesUsed++;
    st.cascade = 0;
    if (isCombo(ta, tb)) applyCombo(st, a, b);
    else resolveMatches(st, [a, b]);
    settle(st);
    return true;
  }

  function settle(st) {
    for (let guard = 0; guard < 60; guard++) {
      gravity(st);
      if (collectIngredients(st)) continue;
      if (!resolveMatches(st, null)) break;
    }
    ensureMoves(st);
  }

  // Schlussfeuerwerk: übrige Züge werden zu Streifen, alle Sondersteine zünden
  function finale(st) {
    const R = new Resolver(st);
    st.cascade = 1;
    const cand = [];
    for (let i = 0; i < st.N; i++) { const t = st.tiles[i]; if (t && t.s === S.NONE && !st.lock[i]) cand.push(i); }
    const n = Math.min(st.movesLeft, cand.length);
    for (let k = 0; k < n; k++) {
      const j = cand.splice(st.rng.int(cand.length), 1)[0];
      st.tiles[j].s = st.rng.next() < 0.5 ? S.H : S.V;
      st.events.push({ t: 'morph', i: j, tile: st.tiles[j] });
      st.score += 300;
    }
    st.movesLeft = 0;
    for (let round = 0; round < 6; round++) {
      const R2 = round ? new Resolver(st) : R;
      let any = false;
      for (let i = 0; i < st.N; i++) if (isSpecial(st.tiles[i])) { R2.add(i); any = true; }
      if (!any) break;
      R2.run();
      settle(st);
    }
  }

  const api = {
    Rng, S, PTS, createState, swapValid, validMoves, playMove, applyCombo, resolveMatches, gravity,
    collectIngredients, settle, ensureMoves, shuffle, goalStatus, goalsDone, onlyScore, finale,
    isCombo, Resolver, movable, adjacent,
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.ZZEngine = api;
})(typeof window !== 'undefined' ? window : globalThis);
