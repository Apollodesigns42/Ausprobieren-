/* Zuckerzauber – Darstellung, Bedienung, Menüs, Ton */
(function () {
  'use strict';
  const E = window.ZZEngine, S = E.S;
  const LEVELS = window.ZZ_LEVELS;
  const WS = 20; // Level pro Welt
  const $ = id => document.getElementById(id);

  const WORLDS = [
    { name: 'Bonbonwiese', sub: 'Wo alles anfängt', bg1: '#3b1260', bg2: '#ff7eb3', acc: '#ffd166' },
    { name: 'Karamellküste', sub: 'Goldene Wellen, klebriger Sand', bg1: '#4a1d0c', bg2: '#ffb347', acc: '#ffe29a' },
    { name: 'Zitronenhain', sub: 'Sauer macht lustig', bg1: '#1f3b12', bg2: '#d4f05a', acc: '#fff59d' },
    { name: 'Minzgipfel', sub: 'Frisch und eisig', bg1: '#0b3340', bg2: '#5ee6c8', acc: '#c8fff1' },
    { name: 'Beerenwald', sub: 'Tief im dunklen Gebüsch', bg1: '#2a0b3d', bg2: '#c04dd8', acc: '#ffb3e6' },
    { name: 'Schokoschlucht', sub: 'Steile Wände aus Kakao', bg1: '#2b1208', bg2: '#a0613a', acc: '#ffcf9e' },
    { name: 'Marzipanmeer', sub: 'Mandelduft am Horizont', bg1: '#123049', bg2: '#ff9eaa', acc: '#ffe0e6' },
    { name: 'Lakritzlabor', sub: 'Schwarz, zäh, gefährlich', bg1: '#0d0d1a', bg2: '#5b4b8a', acc: '#b8a9ff' },
    { name: 'Wolkenzucker', sub: 'Leicht wie Watte', bg1: '#28306b', bg2: '#9ec9ff', acc: '#ffffff' },
    { name: 'Sternenkonditorei', sub: 'Hier backen die Sterne', bg1: '#140a2e', bg2: '#ff5fa2', acc: '#ffd700' },
    { name: 'Honigheide', sub: 'Summend und golden', bg1: '#3d2604', bg2: '#ffc233', acc: '#fff1b8' },
    { name: 'Kirschkrater', sub: 'Rot glühende Tiefen', bg1: '#3a0612', bg2: '#ff4d6d', acc: '#ffc2cf' },
    { name: 'Vanillevulkan', sub: 'Es brodelt süß', bg1: '#3b2a1a', bg2: '#ffe6a8', acc: '#ffffff' },
    { name: 'Kokoslagune', sub: 'Weißer Strand, blaues Wasser', bg1: '#06384a', bg2: '#4fd1e0', acc: '#f4fffd' },
    { name: 'Eisbonbon-Gletscher', sub: 'Glatt und klirrend kalt', bg1: '#0c2a4d', bg2: '#a6e3ff', acc: '#e8f9ff' },
    { name: 'Nougatnebel', sub: 'Man sieht kaum die Hand vor Augen', bg1: '#2a1a14', bg2: '#c49a7a', acc: '#f3dcc8' },
    { name: 'Waffelwüste', sub: 'Knusprig bis zum Horizont', bg1: '#4a2c08', bg2: '#e8b060', acc: '#ffe7b0' },
    { name: 'Gummigarten', sub: 'Alles wackelt', bg1: '#123d1c', bg2: '#7dff8a', acc: '#ff8ad8' },
    { name: 'Brausebucht', sub: 'Es prickelt überall', bg1: '#2b0a4a', bg2: '#5affd5', acc: '#fffb8a' },
    { name: 'Mandelmond', sub: 'Leise und silbern', bg1: '#1a1a33', bg2: '#c9c3ff', acc: '#fff7e0' },
    { name: 'Kakaokosmos', sub: 'Schwerelos und dunkel', bg1: '#0a0612', bg2: '#7a4a2e', acc: '#ffcf8a' },
    { name: 'Zimtzitadelle', sub: 'Mauern aus Gewürz', bg1: '#3a1206', bg2: '#d2691e', acc: '#ffd9b0' },
    { name: 'Krokantkanal', sub: 'Brüchige Brücken', bg1: '#2e1b05', bg2: '#d99a2b', acc: '#fff0c2' },
    { name: 'Pralinenpalast', sub: 'Jeder Raum eine Füllung', bg1: '#24081f', bg2: '#b5487f', acc: '#ffd6ec' },
    { name: 'Zuckerkrone', sub: 'Halbzeit im Zuckerreich', bg1: '#140a2e', bg2: '#ffd700', acc: '#ffffff' },
    { name: 'Lebkuchenland', sub: 'Es duftet nach Weihnachten', bg1: '#3a1a08', bg2: '#c8783c', acc: '#ffe3c2' },
    { name: 'Sahnesee', sub: 'Weich und weiß', bg1: '#1d2b4a', bg2: '#f4f0ff', acc: '#ffd1e8' },
    { name: 'Himbeerhöhle', sub: 'Tropfend und dunkelrot', bg1: '#2e0518', bg2: '#e0306b', acc: '#ffc0d6' },
    { name: 'Limettenlichtung', sub: 'Grün und spritzig', bg1: '#0f3312', bg2: '#a8f03c', acc: '#f4ffc2' },
    { name: 'Blaubeerbucht', sub: 'Tiefblaue Wellen', bg1: '#0a1640', bg2: '#4a6cff', acc: '#cfe0ff' },
    { name: 'Toffeeturm', sub: 'Klebrige Stufen nach oben', bg1: '#3a2005', bg2: '#d98c2b', acc: '#ffe6b5' },
    { name: 'Marshmallowmoor', sub: 'Jeder Schritt federt', bg1: '#3a1f3a', bg2: '#ffc6e8', acc: '#ffffff' },
    { name: 'Pistazienpass', sub: 'Hoch über den Wolken', bg1: '#1d3320', bg2: '#9ccf7a', acc: '#eaffd8' },
    { name: 'Granatapfelgrotte', sub: 'Funkelnde Kerne', bg1: '#33040e', bg2: '#c4163c', acc: '#ffb0c0' },
    { name: 'Kaugummikanyon', sub: 'Blasen bis zum Himmel', bg1: '#2e0a3a', bg2: '#ff7ad9', acc: '#c9f6ff' },
    { name: 'Orangenoase', sub: 'Sonne pur', bg1: '#3d1804', bg2: '#ff8c1a', acc: '#fff0c4' },
    { name: 'Mokkamoor', sub: 'Dunkel und wach', bg1: '#1a0e08', bg2: '#8a5a3c', acc: '#e8c8a8' },
    { name: 'Erdbeerebene', sub: 'So weit das Auge reicht', bg1: '#330818', bg2: '#ff5c7a', acc: '#ffe0e6' },
    { name: 'Puderzuckerpol', sub: 'Alles bestäubt', bg1: '#1e2a40', bg2: '#e8f0ff', acc: '#ffffff' },
    { name: 'Melonenmeer', sub: 'Saftig grün und rosa', bg1: '#0d3324', bg2: '#ff7a8a', acc: '#c8ffd8' },
    { name: 'Karamellkathedrale', sub: 'Goldene Bögen', bg1: '#2e1a04', bg2: '#e0a030', acc: '#fff3cf' },
    { name: 'Lakritzlabyrinth', sub: 'Wer findet hinaus?', bg1: '#050508', bg2: '#3a3a5a', acc: '#ff5ca8' },
    { name: 'Nektarinennebel', sub: 'Weich und warm', bg1: '#3a1a10', bg2: '#ffaa80', acc: '#fff0e0' },
    { name: 'Schaumkussschlucht', sub: 'Innen weich, außen knackig', bg1: '#1a0a08', bg2: '#6b3a24', acc: '#fff8f0' },
    { name: 'Bonbonbrücke', sub: 'Über bunte Abgründe', bg1: '#2a0b45', bg2: '#ff9ef0', acc: '#a8fff0' },
    { name: 'Zuckerwattewolken', sub: 'Ganz oben', bg1: '#2a2f6b', bg2: '#ffb8ec', acc: '#c8f0ff' },
    { name: 'Diamantdrops', sub: 'Hart wie Glas', bg1: '#081a2e', bg2: '#7af0ff', acc: '#ffffff' },
    { name: 'Regenbogenreich', sub: 'Alle Farben auf einmal', bg1: '#1a0a33', bg2: '#ff6ad5', acc: '#ffe066' },
    { name: 'Großer Zuckerthron', sub: 'Die zweite Reise beginnt', bg1: '#0e0624', bg2: '#ffcf33', acc: '#ffffff' },
  ];
  // HSL nach #rrggbb (die Karte hängt Transparenz als Hex an)
  function hex(h, sat, l) {
    h = ((h % 360) + 360) % 360;
    const f = n => { const k = (n + h / 30) % 12, a = sat * Math.min(l, 1 - l); const c = l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)); return Math.round(c * 255).toString(16).padStart(2, '0'); };
    return '#' + f(0) + f(8) + f(4);
  }
  // Welten 51–100: Namen von Hand, Farben aus einem Farbkreis
  [
    ['Quittenquelle', 'Herb und klar'], ['Feigenfjord', 'Steile süße Ufer'], ['Datteldünen', 'Warmer Wüstenwind'], ['Johannisbeerjoch', 'Rote Perlen am Hang'], ['Stachelbeerstrand', 'Pieksig grün'],
    ['Aprikosenallee', 'Samtig und orange'], ['Pflaumenpfad', 'Dunkelblau und reif'], ['Holunderhügel', 'Weiße Blütendolden'], ['Rhabarberriff', 'Sauer unter Wasser'], ['Mangomarkt', 'Bunt und laut'],
    ['Papayapalmen', 'Tropisch süß'], ['Ananasarena', 'Stachlig und golden'], ['Passionsfruchtpass', 'Kerne im Wind'], ['Litschilichtung', 'Zart und duftend'], ['Kiwikluft', 'Grün mit Punkten'],
    ['Bananenbucht', 'Gelb soweit man sieht'], ['Brombeerburg', 'Dornige Mauern'], ['Preiselbeerpfuhl', 'Klein und kräftig'], ['Sanddornsenke', 'Leuchtend orange'], ['Mirabellenmühle', 'Gelbe Kugeln im Rad'],
    ['Sesamsteppe', 'Knusprige Körner'], ['Haselnusshain', 'Hier wachsen die Nüsse'], ['Walnusswald', 'Hart zu knacken'], ['Erdnussebene', 'Salzig süß'], ['Cashewküste', 'Gebogene Klippen'],
    ['Macadamiamulde', 'Rund und edel'], ['Kandisklippen', 'Braune Kristalle'], ['Melassemoor', 'Zäh wie nie'], ['Ahornsirupsee', 'Kanadisch golden'], ['Agavenarena', 'Süß aus der Wüste'],
    ['Joghurtjurte', 'Weiß und cremig'], ['Pudding-Plateau', 'Es wackelt bedrohlich'], ['Grießgrund', 'Weich und warm'], ['Milchreismeer', 'Mit Zimt bestreut'], ['Quarkquartier', 'Leicht und luftig'],
    ['Tiramisutal', 'Schicht um Schicht'], ['Baisertürme', 'Federleicht'], ['Eclair-Ebene', 'Mit Glasur'], ['Crêpe-Canyon', 'Dünn gefaltet'], ['Waffeleisen-Werk', 'Heiß und gemustert'],
    ['Sorbetsümpfe', 'Eiskalt und fruchtig'], ['Parfaitpalast', 'Gefrorene Säle'], ['Spekulatiusspitzen', 'Gewürzte Gipfel'], ['Stollenstollen', 'Tief im Berg'], ['Zuckerstangenzinnen', 'Rot und weiß'],
    ['Glasurgletscher', 'Spiegelglatt'], ['Streuselsterne', 'Bunt verstreut'], ['Konfettikuppel', 'Es regnet Farben'], ['Konditorkosmos', 'Unendlich süß'], ['Ewige Zuckerkrone', 'Das allerletzte Rezept'],
  ].forEach(([name, sub], k) => {
    const h = (k * 47 + 320) % 360;
    WORLDS.push({ name, sub, bg1: hex(h, 0.6, 0.14), bg2: hex(h + 20, 0.85, 0.62), acc: hex(h + 180, 0.9, 0.82) });
  });

  const COLORS = [
    ['#ffc2d1', '#ff3b6b', '#a3002c'],
    ['#ffe0b0', '#ff961a', '#ad4f00'],
    ['#fff6a8', '#ffd40a', '#a68500'],
    ['#c9ffd9', '#2fcf68', '#0d7035'],
    ['#cfe3ff', '#3a86ff', '#1342a0'],
    ['#ecd4ff', '#a24bf0', '#561895'],
  ];
  const COLOR_NAMES = ['Herzen', 'Bonbons', 'Sterne', 'Würfel', 'Rauten', 'Waben'];

  const TIPS = {
    move: 'Wische eine Süßigkeit auf ein Nachbarfeld, sodass drei gleiche in einer Reihe liegen.',
    stripe: 'Vier in einer Reihe ergeben einen Streifenstein. Er räumt eine ganze Reihe oder Spalte.',
    collect: 'Sammle die angezeigten Süßigkeiten, bevor die Züge ausgehen.',
    jelly: 'Unter manchen Feldern liegt rosa Gelee. Mach Treffer darauf, bis alles weg ist.',
    bomb: 'Ein L oder T aus fünf gleichen ergibt ein Wickelbonbon. Es sprengt alles um sich herum.',
    rainbow: 'Fünf in einer Reihe ergeben eine Zauberkugel. Tausche sie mit einer Farbe – alle dieser Farbe verschwinden.',
    crate: 'Schokoblöcke brechen, wenn du direkt daneben Treffer machst oder sie sprengst.',
    ing: 'Bring die Haselnüsse ganz nach unten aus dem Spielfeld.',
    combo: 'Tausche zwei Sondersteine miteinander – zusammen sind sie viel stärker.',
    jelly2: 'Dunkles Gelee ist doppelt dick und braucht zwei Treffer.',
    crate2: 'Dunkle Schokolade ist härter: Die Zahl zeigt, wie viele Treffer noch nötig sind.',
    lock: 'Karamellgitter halten Steine fest. Ein Treffer mit dem Stein löst das Gitter.',
  };
  const TIP_ICON = { move: [0, 0], stripe: [2, S.H], collect: [4, 0], jelly: 'jelly', bomb: [1, S.BOMB], rainbow: [0, S.RAINBOW], crate: 'crate', ing: [0, S.ING], combo: [3, S.V], jelly2: 'jelly2', crate2: 'crate2', lock: 'lock' };

  const BOOSTERS = { hammer: 'Hammer', cross: 'Kreuz', shuffle: 'Mischen', moves: '+3 Züge' };

  // ── Speicherstand ──────────────────────────────────────────────────
  const SAVE_KEY = 'zuckerzauber.v1';
  const defaults = () => ({ unlocked: 1, stars: {}, best: {}, boosters: { hammer: 3, cross: 2, shuffle: 3, moves: 2 }, settings: { sound: true, music: true, vibe: true }, stats: { played: 0, won: 0, specials: 0, cleared: 0 }, seenTips: {}, lastGift: '' });
  let save;
  try { save = Object.assign(defaults(), JSON.parse(localStorage.getItem(SAVE_KEY) || '{}')); } catch (e) { save = defaults(); }
  save.boosters = Object.assign(defaults().boosters, save.boosters);
  save.settings = Object.assign(defaults().settings, save.settings);
  save.stats = Object.assign(defaults().stats, save.stats);
  const persist = () => { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) { /* voll */ } };

  // ── Ton ───────────────────────────────────────────────────────────
  const Snd = (() => {
    let ac = null, master = null, musicGain = null, musicTimer = null, nextNote = 0, step = 0;
    function init() {
      if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ac = new AC();
      master = ac.createGain(); master.gain.value = 0.55; master.connect(ac.destination);
      musicGain = ac.createGain(); musicGain.gain.value = 0.0; musicGain.connect(master);
      if (save.settings.music) startMusic();
    }
    function tone(f, dur, type, vol, when, slide) {
      if (!ac || !save.settings.sound) return;
      const t = (when || ac.currentTime);
      const o = ac.createOscillator(), g = ac.createGain();
      o.type = type || 'sine'; o.frequency.setValueAtTime(f, t);
      if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + dur);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol || 0.2, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.02);
    }
    function noise(dur, vol, freq) {
      if (!ac || !save.settings.sound) return;
      const n = Math.floor(ac.sampleRate * dur), buf = ac.createBuffer(1, n, ac.sampleRate), d = buf.getChannelData(0);
      for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2);
      const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
      f.type = 'lowpass'; f.frequency.value = freq || 900; g.gain.value = vol || 0.3;
      s.buffer = buf; s.connect(f); f.connect(g); g.connect(master); s.start();
    }
    const PENTA = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21];
    const midi = m => 440 * Math.pow(2, (m - 69) / 12);
    let lastPop = 0;
    const api = {
      init,
      pop(c) { if (!ac) return; const now = ac.currentTime; if (now - lastPop < 0.03) return; lastPop = now; const m = 72 + PENTA[Math.min(9, c)]; tone(midi(m), 0.16, 'triangle', 0.18); tone(midi(m + 12), 0.08, 'sine', 0.06); },
      swap() { tone(520, 0.08, 'sine', 0.1, 0, 780); },
      bad() { tone(220, 0.12, 'square', 0.05, 0, 160); },
      create() { if (!ac) return; const t = ac.currentTime; [0, 4, 7, 12].forEach((d, k) => tone(midi(79 + d), 0.18, 'sine', 0.09, t + k * 0.05)); },
      zap() { tone(1200, 0.25, 'sawtooth', 0.05, 0, 200); noise(0.15, 0.08, 3000); },
      boom() { noise(0.45, 0.35, 700); tone(110, 0.35, 'sine', 0.25, 0, 45); },
      magic() { if (!ac) return; const t = ac.currentTime; for (let k = 0; k < 8; k++) tone(midi(84 + PENTA[k % 8]), 0.2, 'sine', 0.06, t + k * 0.04); },
      crack() { noise(0.12, 0.25, 1800); tone(180, 0.1, 'square', 0.04); },
      clink() { tone(1500, 0.1, 'triangle', 0.08); tone(2100, 0.08, 'sine', 0.05); },
      nut() { if (!ac) return; const t = ac.currentTime; [0, 7, 12, 19].forEach((d, k) => tone(midi(67 + d), 0.2, 'triangle', 0.12, t + k * 0.07)); },
      tick(k) { tone(midi(76 + PENTA[k % 10]), 0.09, 'sine', 0.1); },
      click() { tone(700, 0.05, 'sine', 0.08); },
      win() { if (!ac) return; const t = ac.currentTime; [60, 64, 67, 72, 76, 79, 84].forEach((m, k) => { tone(midi(m), 0.35, 'triangle', 0.15, t + k * 0.09); tone(midi(m + 12), 0.25, 'sine', 0.05, t + k * 0.09); }); },
      lose() { if (!ac) return; const t = ac.currentTime; [67, 64, 60, 55].forEach((m, k) => tone(midi(m), 0.35, 'triangle', 0.14, t + k * 0.16)); },
      star(k) { if (!ac) return; tone(midi(76 + k * 5), 0.3, 'triangle', 0.16); tone(midi(88 + k * 5), 0.2, 'sine', 0.06); },
      setMusic(on) { if (!ac) return; if (on) startMusic(); else stopMusic(); },
      suspend() { if (ac && ac.state === 'running') ac.suspend(); },
      resume() { if (ac && ac.state === 'suspended') ac.resume(); },
    };
    // sanfte Endlosmelodie
    const PROG = [[48, 55, 60, 64], [45, 52, 57, 60], [41, 48, 53, 57], [43, 50, 55, 59]];
    function startMusic() {
      if (!ac || musicTimer) return;
      musicGain.gain.cancelScheduledValues(ac.currentTime);
      musicGain.gain.setTargetAtTime(0.32, ac.currentTime, 0.8);
      nextNote = ac.currentTime + 0.1;
      musicTimer = setInterval(() => {
        while (nextNote < ac.currentTime + 0.3) {
          const bar = Math.floor(step / 16) % 4, s16 = step % 16, ch = PROG[bar];
          if (s16 === 0) ch.forEach(m => mtone(midi(m), 2.6, 'sine', 0.035, nextNote));
          if (s16 % 2 === 0) {
            const pat = [0, 2, 3, 1, 2, 3, 1, 2];
            const m = ch[pat[(s16 / 2) % 8]] + 12 + (s16 === 14 && bar === 3 ? 2 : 0);
            mtone(midi(m), 0.4, 'triangle', 0.05, nextNote);
          }
          if (s16 === 8 || s16 === 0) mtone(midi(ch[0] - 12), 0.5, 'sine', 0.08, nextNote);
          nextNote += 0.15; step++;
        }
      }, 80);
    }
    function mtone(f, dur, type, vol, t) {
      const o = ac.createOscillator(), g = ac.createGain();
      o.type = type; o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.03); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(musicGain); o.start(t); o.stop(t + dur + 0.05);
    }
    function stopMusic() { if (musicTimer) { clearInterval(musicTimer); musicTimer = null; } if (musicGain) musicGain.gain.setTargetAtTime(0, ac.currentTime, 0.2); }
    return api;
  })();

  function vibe(ms) {
    if (!save.settings.vibe) return;
    try { if (window.AndroidBridge && AndroidBridge.vibrate) AndroidBridge.vibrate(ms); else if (navigator.vibrate) navigator.vibrate(ms); } catch (e) { /* egal */ }
  }

  // ── Süßigkeiten zeichnen ──────────────────────────────────────────
  function shapePath(ctx, c, r) {
    ctx.beginPath();
    if (c === 0) {
      ctx.moveTo(0, r * 0.86);
      ctx.bezierCurveTo(-r * 1.3, -r * 0.02, -r * 0.62, -r * 1.12, 0, -r * 0.46);
      ctx.bezierCurveTo(r * 0.62, -r * 1.12, r * 1.3, -r * 0.02, 0, r * 0.86);
    } else if (c === 1) {
      ctx.arc(0, 0, r * 0.86, 0, Math.PI * 2);
    } else if (c === 2) {
      for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, rr = k % 2 ? r * 0.5 : r * 1.0; ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr + r * 0.06); }
    } else if (c === 3) {
      const s = r * 0.76, q = r * 0.34;
      ctx.moveTo(-s + q, -s); ctx.arcTo(s, -s, s, s, q); ctx.arcTo(s, s, -s, s, q); ctx.arcTo(-s, s, -s, -s, q); ctx.arcTo(-s, -s, s, -s, q);
    } else if (c === 4) {
      ctx.moveTo(0, -r); ctx.lineTo(r * 0.82, 0); ctx.lineTo(0, r); ctx.lineTo(-r * 0.82, 0);
    } else {
      for (let k = 0; k < 6; k++) { const a = -Math.PI / 2 + k * Math.PI / 3; ctx.lineTo(Math.cos(a) * r * 0.92, Math.sin(a) * r * 0.92); }
    }
    ctx.closePath();
  }

  function gloss(ctx, r) {
    const g = ctx.createRadialGradient(-r * 0.35, -r * 0.45, 0, -r * 0.35, -r * 0.45, r * 0.75);
    g.addColorStop(0, 'rgba(255,255,255,0.85)'); g.addColorStop(0.35, 'rgba(255,255,255,0.25)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g; ctx.fill();
    ctx.beginPath(); ctx.ellipse(-r * 0.3, -r * 0.42, r * 0.2, r * 0.11, -0.6, 0, Math.PI * 2); ctx.fillStyle = 'rgba(255,255,255,0.9)'; ctx.fill();
  }

  function candyBody(ctx, c, r) {
    const [lt, base, dk] = COLORS[c];
    shapePath(ctx, c, r);
    ctx.lineJoin = 'round'; ctx.lineWidth = r * 0.2; ctx.strokeStyle = dk; ctx.stroke();
    const g = ctx.createRadialGradient(-r * 0.3, -r * 0.35, r * 0.05, 0, 0, r * 1.1);
    g.addColorStop(0, lt); g.addColorStop(0.45, base); g.addColorStop(1, dk);
    ctx.fillStyle = g; ctx.fill();
  }

  function drawCandy(ctx, c, s, size) {
    const r = size * 0.42;
    ctx.save();
    ctx.translate(size / 2, size / 2);
    // Schatten
    ctx.beginPath(); ctx.ellipse(0, r * 0.88, r * 0.7, r * 0.18, 0, 0, Math.PI * 2); ctx.fillStyle = 'rgba(30,0,40,0.25)'; ctx.fill();
    if (s === S.RAINBOW) {
      const g = ctx.createRadialGradient(-r * 0.3, -r * 0.35, r * 0.1, 0, 0, r);
      g.addColorStop(0, '#8a5a3c'); g.addColorStop(0.6, '#4a2414'); g.addColorStop(1, '#2a1008');
      ctx.beginPath(); ctx.arc(0, 0, r * 0.9, 0, Math.PI * 2); ctx.fillStyle = g; ctx.fill();
      ctx.lineWidth = r * 0.08; ctx.strokeStyle = '#1a0804'; ctx.stroke();
      const rng = new E.Rng(7);
      for (let k = 0; k < 26; k++) {
        const a = rng.next() * Math.PI * 2, d = Math.sqrt(rng.next()) * r * 0.72, ang = rng.next() * Math.PI;
        ctx.save(); ctx.translate(Math.cos(a) * d, Math.sin(a) * d); ctx.rotate(ang);
        ctx.fillStyle = COLORS[k % 6][1]; ctx.beginPath(); ctx.ellipse(0, 0, r * 0.13, r * 0.05, 0, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
      ctx.beginPath(); ctx.arc(0, 0, r * 0.9, 0, Math.PI * 2); gloss(ctx, r);
      ctx.restore(); return;
    }
    if (s === S.ING) {
      // Haselnuss
      ctx.beginPath(); ctx.moveTo(0, r * 0.92);
      ctx.bezierCurveTo(-r * 0.95, r * 0.6, -r * 0.85, -r * 0.35, 0, -r * 0.35);
      ctx.bezierCurveTo(r * 0.85, -r * 0.35, r * 0.95, r * 0.6, 0, r * 0.92);
      let g = ctx.createRadialGradient(-r * 0.25, r * 0.05, r * 0.05, 0, r * 0.2, r);
      g.addColorStop(0, '#e0a86c'); g.addColorStop(0.6, '#a8642c'); g.addColorStop(1, '#6b3812');
      ctx.fillStyle = g; ctx.fill(); ctx.lineWidth = r * 0.08; ctx.strokeStyle = '#4a2408'; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-r * 0.78, -r * 0.18);
      ctx.quadraticCurveTo(-r * 0.7, -r * 0.92, 0, -r * 0.92); ctx.quadraticCurveTo(r * 0.7, -r * 0.92, r * 0.78, -r * 0.18);
      ctx.quadraticCurveTo(0, -r * 0.02, -r * 0.78, -r * 0.18);
      g = ctx.createLinearGradient(0, -r, 0, 0); g.addColorStop(0, '#9b7a3a'); g.addColorStop(1, '#5e4418');
      ctx.fillStyle = g; ctx.fill(); ctx.stroke();
      ctx.strokeStyle = 'rgba(40,20,0,0.45)'; ctx.lineWidth = r * 0.05;
      for (let k = -2; k <= 2; k++) { ctx.beginPath(); ctx.moveTo(k * r * 0.25, -r * 0.85); ctx.lineTo(k * r * 0.3, -r * 0.2); ctx.stroke(); }
      ctx.beginPath(); ctx.moveTo(0, -r * 0.92); ctx.lineTo(r * 0.05, -r * 1.1); ctx.lineWidth = r * 0.1; ctx.strokeStyle = '#4a2408'; ctx.stroke();
      ctx.beginPath(); ctx.ellipse(-r * 0.32, r * 0.25, r * 0.16, r * 0.26, 0.3, 0, Math.PI * 2); ctx.fillStyle = 'rgba(255,240,210,0.45)'; ctx.fill();
      ctx.restore(); return;
    }
    if (s === S.BOMB) {
      // Wickelbonbon: gedrehte Enden links und rechts
      const [lt, base, dk] = COLORS[c];
      [-1, 1].forEach(sd => {
        ctx.beginPath(); ctx.moveTo(sd * r * 0.45, 0); ctx.lineTo(sd * r * 1.08, -r * 0.5); ctx.quadraticCurveTo(sd * r * 0.92, 0, sd * r * 1.08, r * 0.5); ctx.closePath();
        ctx.fillStyle = base; ctx.fill(); ctx.lineWidth = r * 0.09; ctx.lineJoin = 'round'; ctx.strokeStyle = dk; ctx.stroke();
        ctx.beginPath(); ctx.moveTo(sd * r * 0.62, -r * 0.18); ctx.lineTo(sd * r * 0.95, -r * 0.35); ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.lineWidth = r * 0.06; ctx.stroke();
      });
      ctx.beginPath(); ctx.arc(0, 0, r * 0.62, 0, Math.PI * 2);
      const g = ctx.createRadialGradient(-r * 0.2, -r * 0.25, r * 0.05, 0, 0, r * 0.7);
      g.addColorStop(0, lt); g.addColorStop(0.5, base); g.addColorStop(1, dk);
      ctx.fillStyle = g; ctx.fill(); ctx.lineWidth = r * 0.1; ctx.strokeStyle = dk; ctx.stroke();
      ctx.save(); ctx.beginPath(); ctx.arc(0, 0, r * 0.62, 0, Math.PI * 2); ctx.clip();
      ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = r * 0.12;
      for (let k = -2; k <= 2; k++) { ctx.beginPath(); ctx.moveTo(k * r * 0.35 - r, -r); ctx.lineTo(k * r * 0.35 + r, r); ctx.stroke(); }
      ctx.restore();
      ctx.beginPath(); ctx.arc(0, 0, r * 0.62, 0, Math.PI * 2); gloss(ctx, r * 0.7);
      ctx.restore(); return;
    }
    candyBody(ctx, c, r);
    if (s === S.H || s === S.V) {
      ctx.save(); shapePath(ctx, c, r); ctx.clip();
      ctx.fillStyle = 'rgba(255,255,255,0.88)';
      for (let k = -1; k <= 1; k++) {
        if (s === S.H) ctx.fillRect(-r * 1.2, k * r * 0.48 - r * 0.1, r * 2.4, r * 0.2);
        else ctx.fillRect(k * r * 0.48 - r * 0.1, -r * 1.2, r * 0.2, r * 2.4);
      }
      ctx.restore();
    }
    shapePath(ctx, c, r); gloss(ctx, r);
    ctx.restore();
  }

  let spriteCache = new Map(), cacheSize = 0;
  function sprite(c, s, px) {
    if (px !== cacheSize) { spriteCache = new Map(); cacheSize = px; }
    const k = c * 10 + s;
    let cv = spriteCache.get(k);
    if (!cv) {
      cv = document.createElement('canvas'); cv.width = cv.height = px;
      drawCandy(cv.getContext('2d'), Math.max(0, c), s, px);
      spriteCache.set(k, cv);
    }
    return cv;
  }

  function drawJelly(ctx, x, y, ts, lvl) {
    const p = ts * 0.06, r = ts * 0.2;
    rrect(ctx, x + p, y + p, ts - 2 * p, ts - 2 * p, r);
    const g = ctx.createLinearGradient(x, y, x, y + ts);
    if (lvl >= 2) { g.addColorStop(0, 'rgba(255,60,150,0.85)'); g.addColorStop(1, 'rgba(190,20,110,0.85)'); }
    else { g.addColorStop(0, 'rgba(255,140,200,0.6)'); g.addColorStop(1, 'rgba(255,80,160,0.55)'); }
    ctx.fillStyle = g; ctx.fill();
    ctx.lineWidth = ts * 0.035; ctx.strokeStyle = lvl >= 2 ? 'rgba(255,200,230,0.8)' : 'rgba(255,220,240,0.6)'; ctx.stroke();
    ctx.beginPath(); ctx.ellipse(x + ts * 0.3, y + ts * 0.22, ts * 0.13, ts * 0.05, -0.4, 0, Math.PI * 2); ctx.fillStyle = 'rgba(255,255,255,0.5)'; ctx.fill();
  }

  function drawCrate(ctx, x, y, ts, hp) {
    const p = ts * 0.04;
    const cols = { 1: ['#d39a68', '#a8693c', '#7a4524'], 2: ['#a86a3f', '#7b4423', '#52280f'], 3: ['#6e4028', '#4a2414', '#2a1008'] }[hp] || ['#d39a68', '#a8693c', '#7a4524'];
    rrect(ctx, x + p, y + p, ts - 2 * p, ts - 2 * p, ts * 0.12);
    const g = ctx.createLinearGradient(x, y, x, y + ts); g.addColorStop(0, cols[0]); g.addColorStop(1, cols[1]);
    ctx.fillStyle = g; ctx.fill(); ctx.lineWidth = ts * 0.05; ctx.strokeStyle = cols[2]; ctx.stroke();
    const n = hp === 1 ? 2 : hp === 2 ? 2 : 3, inner = ts - 2 * p - ts * 0.14, cell = inner / n;
    for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) {
      const cx = x + p + ts * 0.07 + a * cell, cy = y + p + ts * 0.07 + b * cell;
      rrect(ctx, cx + ts * 0.02, cy + ts * 0.02, cell - ts * 0.04, cell - ts * 0.04, ts * 0.05);
      ctx.fillStyle = 'rgba(255,255,255,0.13)'; ctx.fill();
      ctx.lineWidth = ts * 0.025; ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.stroke();
    }
    if (hp >= 3) {
      ctx.strokeStyle = 'rgba(255,245,230,0.85)'; ctx.lineWidth = ts * 0.04; ctx.beginPath();
      ctx.moveTo(x + ts * 0.15, y + ts * 0.35); ctx.quadraticCurveTo(x + ts * 0.5, y + ts * 0.1, x + ts * 0.85, y + ts * 0.4);
      ctx.moveTo(x + ts * 0.15, y + ts * 0.7); ctx.quadraticCurveTo(x + ts * 0.5, y + ts * 0.5, x + ts * 0.85, y + ts * 0.75); ctx.stroke();
    }
    if (hp >= 2) {
      ctx.font = `700 ${ts * 0.3}px Fredoka, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.lineWidth = ts * 0.06; ctx.strokeStyle = cols[2]; ctx.strokeText(hp, x + ts * 0.78, y + ts * 0.78);
      ctx.fillStyle = '#fff'; ctx.fillText(hp, x + ts * 0.78, y + ts * 0.78);
    }
  }

  function drawLock(ctx, x, y, ts) {
    ctx.save();
    rrect(ctx, x + ts * 0.05, y + ts * 0.05, ts * 0.9, ts * 0.9, ts * 0.16); ctx.clip();
    ctx.lineCap = 'round';
    for (const [w, col] of [[ts * 0.13, '#8a4a00'], [ts * 0.08, '#ffb84d']]) {
      ctx.lineWidth = w; ctx.strokeStyle = col; ctx.beginPath();
      for (let k = -1; k <= 2; k++) {
        ctx.moveTo(x + k * ts * 0.45 - ts * 0.2, y); ctx.lineTo(x + k * ts * 0.45 + ts * 0.8, y + ts);
        ctx.moveTo(x + k * ts * 0.45 + ts * 0.8 - ts * 0.6, y); ctx.lineTo(x + k * ts * 0.45 - ts * 0.6 + ts * 0.4 - ts * 0.6 + ts * 0.6, y + ts);
      }
      ctx.stroke();
    }
    ctx.restore();
    ctx.beginPath(); ctx.arc(x + ts * 0.5, y + ts * 0.5, ts * 0.09, 0, Math.PI * 2); ctx.fillStyle = '#ffd38a'; ctx.fill(); ctx.lineWidth = ts * 0.03; ctx.strokeStyle = '#8a4a00'; ctx.stroke();
  }

  function rrect(ctx, x, y, w, h, r) {
    ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }

  const iconCache = {};
  function icon(kind, a, b) {
    const key = kind + ':' + a + ':' + b;
    if (iconCache[key]) return iconCache[key];
    const cv = document.createElement('canvas'); cv.width = cv.height = 96; const ctx = cv.getContext('2d');
    if (kind === 'candy') drawCandy(ctx, a, b || 0, 96);
    else if (kind === 'jelly' || kind === 'jelly2') { drawJelly(ctx, 4, 4, 88, kind === 'jelly2' ? 2 : 1); }
    else if (kind === 'crate' || kind === 'crate2') drawCrate(ctx, 6, 6, 84, kind === 'crate2' ? 2 : 1);
    else if (kind === 'lock') { drawCandy(ctx, 3, 0, 96); drawLock(ctx, 4, 4, 88); }
    else if (kind === 'score') { ctx.font = '700 80px Fredoka, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#ffc93c'; ctx.strokeStyle = '#b06d00'; ctx.lineWidth = 6; ctx.strokeText('★', 48, 52); ctx.fillText('★', 48, 52); }
    return (iconCache[key] = cv.toDataURL());
  }
  function goalIcon(g) {
    if (g.type === 'collect') return icon('candy', g.c, 0);
    if (g.type === 'jelly') return icon('jelly');
    if (g.type === 'crate') return icon('crate');
    if (g.type === 'ing') return icon('candy', 0, S.ING);
    return icon('score');
  }
  function goalLabel(g) {
    if (g.type === 'collect') return COLOR_NAMES[g.c];
    if (g.type === 'jelly') return 'Gelee';
    if (g.type === 'crate') return 'Schoko';
    if (g.type === 'ing') return 'Nüsse';
    return 'Punkte';
  }
  function tipIcon(t) {
    const v = TIP_ICON[t];
    if (Array.isArray(v)) return icon('candy', v[0], v[1]);
    return icon(v);
  }

  // ── Dialoge, Hinweise ─────────────────────────────────────────────
  let modalClose = null;
  function modal(html, onClose) {
    $('card').innerHTML = html;
    $('modal').classList.remove('hidden');
    modalClose = onClose || null;
    return $('card');
  }
  function closeModal() { $('modal').classList.add('hidden'); modalClose = null; }
  let toastT = 0;
  function toast(msg) {
    const t = $('toast'); t.textContent = msg; t.classList.add('show');
    clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 2200);
  }
  function comboText(txt) {
    const c = $('combo'); c.textContent = txt; c.classList.remove('show'); void c.offsetWidth; c.classList.add('show');
  }
  const fmt = n => n.toLocaleString('de-DE');

  function setTheme(w) {
    const th = WORLDS[Math.min(WORLDS.length - 1, w)];
    const bg = $('bg');
    bg.style.setProperty('--bg1', th.bg1); bg.style.setProperty('--bg2', th.bg2); bg.style.setProperty('--acc', th.acc);
  }

  // ── Karte ──────────────────────────────────────────────────────────
  function totalStars() { return Object.values(save.stars).reduce((a, b) => a + b, 0); }

  function buildMap() {
    const inner = $('mapInner');
    const STEP = 86, TOP = 54;
    let html = '';
    const nWorlds = Math.ceil(LEVELS.length / WS);
    for (let w = 0; w < nWorlds; w++) {
      const th = WORLDS[w % WORLDS.length];
      const first = w * WS + 1, last = Math.min(LEVELS.length, first + WS - 1);
      let ws = 0; for (let n = first; n <= last; n++) ws += save.stars[n] || 0;
      const locked = first > save.unlocked;
      const h = TOP + (last - first) * STEP + 50;
      const pts = [];
      let nodes = '';
      for (let n = first; n <= last; n++) {
        const k = n - first, x = 50 + Math.sin(k * 0.85 + w) * 30, y = TOP + k * STEP;
        pts.push([x, y]);
        const L = LEVELS[n - 1], st = save.stars[n] || 0;
        let cls = 'node';
        if (n > save.unlocked) cls += ' lock'; else if (n === save.unlocked && !st) cls += ' cur'; else if (st) cls += ' done';
        if (L.boss) cls += ' boss'; else if (L.hard) cls += ' hard';
        const stars = n <= save.unlocked && st ? `<span class="st">${'★'.repeat(st)}<s>${'★'.repeat(3 - st)}</s></span>` : '';
        nodes += `<button class="${cls}" data-n="${n}" style="left:${x}%;top:${y}px">${n > save.unlocked ? '🔒' : n}${stars}</button>`;
      }
      let d = `M ${pts[0][0]} ${pts[0][1]}`;
      for (let k = 1; k < pts.length; k++) { const [x0, y0] = pts[k - 1], [x1, y1] = pts[k]; d += ` C ${x0} ${y0 + STEP / 2}, ${x1} ${y1 - STEP / 2}, ${x1} ${y1}`; }
      html += `<section class="world${locked ? ' locked' : ''}" style="background:linear-gradient(180deg, ${th.bg2}55, ${th.bg1}88)">
        <div class="world-head"><h2>${w + 1}. ${th.name}</h2><p>${th.sub} · ★ ${ws}/${(last - first + 1) * 3}</p></div>
        <div class="path" style="height:${h}px">
          <svg viewBox="0 0 100 ${h}" preserveAspectRatio="none"><path d="${d}" fill="none" stroke="rgba(255,255,255,0.55)" stroke-width="7" stroke-linecap="round" stroke-dasharray="1 16" vector-effect="non-scaling-stroke"/></svg>
          ${nodes}
        </div></section>`;
    }
    html += '<div class="mapfoot">Keine Werbung. Keine Käufe. Nur Zucker.</div>';
    inner.innerHTML = html;
    $('starTotal').textContent = '★ ' + totalStars();
  }

  function showMap(scroll) {
    stopGame();
    $('scr-game').classList.add('hidden');
    $('scr-map').classList.remove('hidden');
    setTheme(Math.floor((Math.min(save.unlocked, LEVELS.length) - 1) / WS));
    buildMap();
    if (scroll) {
      const cur = document.querySelector(`.node[data-n="${Math.min(save.unlocked, LEVELS.length)}"]`);
      if (cur) { const sc = $('mapScroll'); sc.scrollTop = cur.offsetTop + cur.closest('.world').offsetTop - sc.clientHeight / 2; }
    }
  }

  $('mapInner').addEventListener('click', e => {
    const b = e.target.closest('.node'); if (!b) return;
    Snd.init(); Snd.click();
    const n = +b.dataset.n;
    if (n > save.unlocked) { toast('Erst die vorherigen Level schaffen'); return; }
    levelIntro(n);
  });

  function goalsHtml(L) {
    return '<div class="goalrow">' + L.goals.map(g => {
      const num = g.type === 'score' ? fmt(g.n) : g.type === 'jelly' || g.type === 'crate' ? 'alle' : g.n;
      return `<div class="gi"><img src="${goalIcon(g)}" alt="">${num}<small>${goalLabel(g)}</small></div>`;
    }).join('') + '</div>';
  }

  function levelIntro(n) {
    const L = LEVELS[n - 1];
    setTheme(Math.floor((n - 1) / WS));
    const best = save.best[n] ? `<p class="sub">Bestwert: ${fmt(save.best[n])} · ${'★'.repeat(save.stars[n] || 0)}</p>` : '';
    const tip = L.tip ? `<div class="tip"><img src="${tipIcon(L.tip)}" alt=""><span>${TIPS[L.tip]}</span></div>` : '';
    const tag = L.boss ? '<p class="sub" style="color:#e8173f">♛ Endgegner der Welt</p>' : L.hard ? '<p class="sub" style="color:#e8173f">Schweres Level</p>' : '';
    modal(`<h2>Level ${n}</h2>${tag}<h3>Ziel in ${L.moves} Zügen</h3>${goalsHtml(L)}${tip}${best}
      <button class="btn" id="mPlay">Spielen</button><button class="btn alt small" id="mBack">Zurück</button>`, closeModal);
    $('mPlay').onclick = () => { Snd.click(); closeModal(); startLevel(n); };
    $('mBack').onclick = () => { Snd.click(); closeModal(); };
  }

  // ── Spiel ──────────────────────────────────────────────────────────
  const cv = $('board'), ctx = cv.getContext('2d');
  let G = null; // laufendes Spiel
  let raf = 0, lastT = 0;

  function startLevel(n) {
    const L = LEVELS[n - 1];
    setTheme(Math.floor((n - 1) / WS));
    const seed = (Date.now() ^ (n * 2654435761)) >>> 0;
    const st = E.createState(JSON.parse(JSON.stringify(L)), seed);
    G = {
      n, L, st, sprites: new Map(), deaths: [], parts: [], beams: [], rings: [], bolts: [], pops: [],
      busy: false, sel: -1, hint: null, idle: 0, shake: 0, settleWaiters: [], moving: 0, booster: null,
      ts: 40, ox: 0, oy: 0, dpr: 1, ended: false, time: 0, drag: null, specialsBefore: 0,
    };
    st.events = [];
    for (let i = 0; i < st.N; i++) { const t = st.tiles[i]; if (t) G.sprites.set(t.id, { x: i % st.W, y: (i / st.W | 0) - st.H - 1 + (i / st.W | 0) * 0.15, vy: 0, sc: 1, land: 0 }); }
    $('scr-map').classList.add('hidden');
    $('scr-game').classList.remove('hidden');
    $('hudLevel').textContent = `Level ${n}` + (L.boss ? ' ♛' : L.hard ? ' · schwer' : '');
    save.stats.played++; persist();
    resize();
    buildGoals();
    updateHud();
    updateBoosters();
    G.busy = true;
    settled().then(() => { if (G && G.st === st) G.busy = false; });
    cancelAnimationFrame(raf); lastT = performance.now(); raf = requestAnimationFrame(frame);
  }

  function stopGame() { cancelAnimationFrame(raf); raf = 0; G = null; setBoosterMode(null); }

  function resize() {
    if (!G) return;
    const wrap = $('boardWrap'), r = wrap.getBoundingClientRect();
    const dpr = Math.min(3, window.devicePixelRatio || 1);
    cv.width = Math.round(r.width * dpr); cv.height = Math.round(r.height * dpr);
    const { W, H } = G.st;
    G.ts = Math.floor(Math.min((r.width - 12) / W, (r.height - 12) / H, 80));
    G.ox = Math.round((r.width - G.ts * W) / 2); G.oy = Math.round((r.height - G.ts * H) / 2);
    G.dpr = dpr;
    G.clip = new Path2D();
    for (let i = 0; i < G.st.N; i++) if (G.st.mask[i]) G.clip.rect(G.ox + (i % W) * G.ts - 1, G.oy + (i / W | 0) * G.ts - 1, G.ts + 2, G.ts + 2);
    buildBoardLayer();
  }
  window.addEventListener('resize', () => { resize(); });

  function buildBoardLayer() {
    const { W, H, mask } = G.st, ts = G.ts, dpr = G.dpr;
    const lay = document.createElement('canvas'); lay.width = Math.ceil(W * ts * dpr + 20 * dpr); lay.height = Math.ceil(H * ts * dpr + 20 * dpr);
    const c = lay.getContext('2d'); c.scale(dpr, dpr); c.translate(10, 10);
    for (let i = 0; i < W * H; i++) if (mask[i]) { rrect(c, (i % W) * ts - 5, (i / W | 0) * ts - 5, ts + 10, ts + 10, ts * 0.28); c.fillStyle = 'rgba(255,255,255,0.35)'; c.fill(); }
    for (let i = 0; i < W * H; i++) if (mask[i]) { rrect(c, (i % W) * ts - 2, (i / W | 0) * ts - 2, ts + 4, ts + 4, ts * 0.22); c.fillStyle = 'rgba(40,5,60,0.9)'; c.fill(); }
    for (let i = 0; i < W * H; i++) if (mask[i]) {
      const x = i % W, y = i / W | 0;
      rrect(c, x * ts + 1.5, y * ts + 1.5, ts - 3, ts - 3, ts * 0.16);
      c.fillStyle = (x + y) % 2 ? 'rgba(120,70,170,0.55)' : 'rgba(150,95,200,0.55)'; c.fill();
    }
    G.layer = lay;
  }

  function buildGoals() {
    $('goals').innerHTML = G.L.goals.map((g, k) => `<div class="goal" id="goal${k}"><img src="${goalIcon(g)}" alt=""><span></span></div>`).join('');
  }

  let lastGoalLeft = [];
  function updateHud() {
    if (!G) return;
    const st = G.st, L = G.L;
    $('hudMoves').textContent = st.movesLeft;
    $('hudMoves').parentElement.classList.toggle('low', st.movesLeft <= 5 && !G.ended);
    $('hudScore').textContent = fmt(st.score);
    const max = L.stars[2] * 1.08;
    $('scoreFill').style.width = Math.min(100, st.score / max * 100) + '%';
    [1, 2, 3].forEach(k => { const el = $('sm' + k); el.style.left = (L.stars[k - 1] / max * 100) + '%'; el.classList.toggle('on', st.score >= L.stars[k - 1]); });
    E.goalStatus(st).forEach((s, k) => {
      const el = $('goal' + k); if (!el) return;
      const sp = el.querySelector('span');
      sp.textContent = s.left === 0 ? '✓' : s.g.type === 'score' ? fmt(s.left) : s.left;
      el.classList.toggle('done', s.left === 0);
      if (lastGoalLeft[k] != null && lastGoalLeft[k] !== s.left) { el.classList.add('bump'); setTimeout(() => el.classList.remove('bump'), 160); }
      lastGoalLeft[k] = s.left;
    });
  }

  function updateBoosters() {
    document.querySelectorAll('.booster').forEach(b => {
      const k = b.dataset.b, n = save.boosters[k] || 0;
      b.querySelector('em').textContent = n;
      b.classList.toggle('empty', n <= 0);
      b.classList.toggle('active', G && G.booster === k);
    });
  }

  // ── Animation ─────────────────────────────────────────────────────
  function settled() { return new Promise(r => { if (G) G.settleWaiters.push(r); else r(); }); }
  const wait = ms => new Promise(r => setTimeout(r, ms));

  function cellCenter(i) { const W = G.st.W; return [G.ox + (i % W + 0.5) * G.ts, G.oy + ((i / W | 0) + 0.5) * G.ts]; }
  function spritePos(id, i) { const sp = G.sprites.get(id); if (sp) return [G.ox + (sp.x + 0.5) * G.ts, G.oy + (sp.y + 0.5) * G.ts]; return cellCenter(i); }

  function burst(x, y, color, n, speed) {
    for (let k = 0; k < n; k++) {
      const a = Math.random() * Math.PI * 2, v = (0.4 + Math.random()) * (speed || 1) * G.ts * 4;
      G.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - G.ts * 2, life: 0.5 + Math.random() * 0.4, t: 0, color, size: G.ts * (0.06 + Math.random() * 0.08) });
    }
    if (G.parts.length > 500) G.parts.splice(0, G.parts.length - 500);
  }

  function consume() {
    const st = G.st, ev = st.events; st.events = [];
    let pts = 0, sx = 0, sy = 0, sn = 0, pops = 0;
    const spawns = [];
    for (const e of ev) {
      switch (e.t) {
        case 'clear': {
          const [x, y] = spritePos(e.tile.id, e.i);
          G.deaths.push({ tile: { c: e.tile.c, s: e.tile.s }, x, y, t: 0 });
          G.sprites.delete(e.tile.id);
          burst(x, y, e.tile.c >= 0 ? COLORS[e.tile.c][1] : '#ffd166', 5);
          pts += e.pts; sx += x; sy += y; sn++; pops++;
          save.stats.cleared++;
          break;
        }
        case 'create': {
          const [x, y] = cellCenter(e.i);
          G.sprites.set(e.tile.id, { x: e.i % st.W, y: e.i / st.W | 0, vy: 0, sc: 0.2, land: 0 });
          G.rings.push({ x, y, r0: 0.2, r1: 0.9, t: 0, dur: 0.35, color: '#fff' });
          Snd.create(); save.stats.specials++;
          break;
        }
        case 'beam': G.beams.push({ i: e.i, dir: e.dir, t: 0, color: e.c >= 0 ? COLORS[e.c][0] : '#fff' }); Snd.zap(); G.shake = Math.max(G.shake, 4); vibe(15); break;
        case 'blast': { const [x, y] = cellCenter(e.i); G.rings.push({ x, y, r0: 0.3, r1: 1.6 + e.r, t: 0, dur: 0.45, color: '#ffe9a8' }); burst(x, y, '#fff3c4', 18, 1.6); Snd.boom(); G.shake = Math.max(G.shake, 8 + e.r * 3); vibe(35); break; }
        case 'rainbow': G.bolts.push({ from: e.i, targets: e.targets.slice(0, 60), t: 0, c: e.c }); Snd.magic(); G.shake = Math.max(G.shake, 5); vibe(30); break;
        case 'mega': { const [x, y] = cellCenter(e.i); G.rings.push({ x, y, r0: 0.5, r1: 12, t: 0, dur: 0.8, color: '#fff' }); comboText('Zuckerbeben!'); G.shake = 16; vibe(80); break; }
        case 'morph': { const [x, y] = cellCenter(e.i); burst(x, y, '#ffffff', 4, 0.6); break; }
        case 'jelly': { const [x, y] = cellCenter(e.i); burst(x, y, '#ff8cc6', 4, 0.8); pts += 0; break; }
        case 'crate': { const [x, y] = cellCenter(e.i); burst(x, y, '#7b4423', 9, 1.1); Snd.crack(); break; }
        case 'lock': { const [x, y] = cellCenter(e.i); burst(x, y, '#ffb84d', 8, 1); Snd.clink(); break; }
        case 'ing': { const [x, y] = spritePos(e.tile.id, e.i); G.sprites.delete(e.tile.id); G.deaths.push({ tile: { c: 0, s: S.ING }, x, y, t: 0, fly: true }); G.pops.push({ x, y, text: 'Nuss!', t: 0, big: true }); Snd.nut(); vibe(40); break; }
        case 'spawn': spawns.push(e); break;
        case 'shuffle': toast('Neu gemischt!'); break;
      }
    }
    if (pops) Snd.pop(st.cascade);
    if (sn && pts) G.pops.push({ x: sx / sn, y: sy / sn, text: '+' + pts, t: 0 });
    if (spawns.length) {
      const where = new Map();
      for (let i = 0; i < st.N; i++) if (st.tiles[i]) where.set(st.tiles[i].id, i);
      const byCol = {};
      spawns.forEach(e => { const i = where.get(e.tile.id); if (i == null) return; const x = i % st.W; (byCol[x] = byCol[x] || []).push([i, e.tile]); });
      Object.keys(byCol).forEach(x => {
        const list = byCol[x].sort((a, b) => b[0] - a[0]);
        let top = 0; while (top < st.H && !st.mask[top * st.W + +x]) top++;
        // vorhandene Steine dieser Spalte, die noch fallen, nicht überholen
        let highest = top;
        G.sprites.forEach(sp => { if (Math.round(sp.x) === +x && sp.y < highest) highest = sp.y; });
        list.forEach(([i, t], rank) => { G.sprites.set(t.id, { x: +x, y: Math.min(top, highest) - 1 - rank, vy: 0, sc: 1, land: 0 }); });
      });
    }
    updateHud();
  }

  function frame(t) {
    if (!G) return;
    const dt = Math.min(0.05, (t - lastT) / 1000); lastT = t;
    G.time += dt;
    step(dt);
    draw();
    raf = requestAnimationFrame(frame);
  }

  function step(dt) {
    const st = G.st, W = st.W;
    let moving = 0;
    const seen = new Set();
    for (let i = 0; i < st.N; i++) {
      const t = st.tiles[i]; if (!t) continue;
      seen.add(t.id);
      let sp = G.sprites.get(t.id);
      if (!sp) { sp = { x: i % W, y: (i / W | 0) - 1, vy: 0, sc: 1, land: 0 }; G.sprites.set(t.id, sp); }
      const tx = i % W, ty = i / W | 0;
      if (sp.sc < 1) { sp.sc = Math.min(1, sp.sc + dt * 5); moving++; }
      if (sp.land > 0) sp.land = Math.max(0, sp.land - dt * 6);
      if (sp.x === tx && sp.y === ty) continue;
      moving++;
      if (Math.abs(sp.x - tx) < 0.001 && sp.y < ty) {
        sp.x = tx;
        sp.vy = Math.min(sp.vy + 55 * dt, 24);
        sp.y += sp.vy * dt;
        if (sp.y >= ty) { sp.y = ty; if (sp.vy > 6) sp.land = 1; sp.vy = 0; }
      } else {
        const dx = tx - sp.x, dy = ty - sp.y, d = Math.hypot(dx, dy), v = (G.fast ? 14 : 9) * dt;
        if (d <= v) { sp.x = tx; sp.y = ty; sp.vy = 0; } else { sp.x += dx / d * v; sp.y += dy / d * v; }
      }
    }
    G.sprites.forEach((sp, id) => { if (!seen.has(id)) G.sprites.delete(id); });
    G.deaths = G.deaths.filter(d => (d.t += dt) < (d.fly ? 0.6 : 0.28));
    G.parts = G.parts.filter(p => { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += G.ts * 14 * dt; p.vx *= 0.98; return p.t < p.life; });
    G.beams = G.beams.filter(b => (b.t += dt) < 0.4);
    G.rings = G.rings.filter(r => (r.t += dt) < r.dur);
    G.bolts = G.bolts.filter(b => (b.t += dt) < 0.5);
    G.pops = G.pops.filter(p => (p.t += dt) < 0.9);
    G.shake = Math.max(0, G.shake - dt * 40);
    G.moving = moving;
    if (!moving && G.settleWaiters.length) { const w = G.settleWaiters; G.settleWaiters = []; w.forEach(f => f()); }
    // Hinweis nach etwas Ruhe
    if (!G.busy && !G.ended && !G.booster) {
      G.idle += dt;
      if (G.idle > 6 && !G.hint) { const m = E.validMoves(st); if (m.length) G.hint = m[Math.floor(Math.random() * m.length)]; }
    }
  }

  function draw() {
    const st = G.st, ts = G.ts, W = st.W, dpr = G.dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, cv.width, cv.height);
    if (G.shake > 0) ctx.translate((Math.random() - 0.5) * G.shake, (Math.random() - 0.5) * G.shake);
    ctx.drawImage(G.layer, G.ox - 10, G.oy - 10, G.layer.width / dpr, G.layer.height / dpr);
    for (let i = 0; i < st.N; i++) {
      if (!st.mask[i]) continue;
      const x = G.ox + (i % W) * ts, y = G.oy + (i / W | 0) * ts;
      if (st.jelly[i]) drawJelly(ctx, x, y, ts, st.jelly[i]);
      if (st.isExit[i] && G.L.ing) {
        ctx.fillStyle = 'rgba(255,220,120,0.9)'; ctx.beginPath();
        ctx.moveTo(x + ts * 0.38, y + ts * 1.02); ctx.lineTo(x + ts * 0.62, y + ts * 1.02); ctx.lineTo(x + ts * 0.5, y + ts * 1.16); ctx.fill();
      }
    }
    // Auswahl / Hinweis
    const glow = (i, a) => { const x = G.ox + (i % W) * ts, y = G.oy + (i / W | 0) * ts; rrect(ctx, x + 2, y + 2, ts - 4, ts - 4, ts * 0.18); ctx.fillStyle = `rgba(255,255,255,${a})`; ctx.fill(); };
    if (G.sel >= 0) glow(G.sel, 0.35);
    if (G.hint) { const a = 0.15 + 0.15 * Math.sin(G.time * 6); glow(G.hint[0], a); glow(G.hint[1], a); }
    // Steine
    const px = Math.round(ts * dpr);
    ctx.save(); ctx.clip(G.clip);
    const hintIds = G.hint ? [st.tiles[G.hint[0]], st.tiles[G.hint[1]]].filter(Boolean).map(t => t.id) : [];
    for (let i = 0; i < st.N; i++) {
      const t = st.tiles[i]; if (!t) continue;
      const sp = G.sprites.get(t.id); if (!sp) continue;
      let sc = sp.sc, sx = 1, sy = 1;
      if (sp.land > 0) { const k = Math.sin(sp.land * Math.PI) * 0.12; sx = 1 + k; sy = 1 - k; }
      if (t.s === S.BOMB) sc *= 1 + 0.05 * Math.sin(G.time * 5 + t.id);
      if (hintIds.includes(t.id)) sc *= 1 + 0.07 * Math.sin(G.time * 10);
      if (G.sel === i) sc *= 1.08;
      const cx = G.ox + (sp.x + 0.5) * ts, cy = G.oy + (sp.y + 0.5) * ts;
      const w = ts * sc * sx, h = ts * sc * sy;
      if (t.s === S.RAINBOW) {
        ctx.save(); ctx.translate(cx, cy); ctx.rotate(G.time * 0.8); ctx.drawImage(sprite(t.c, t.s, px), -w / 2, -h / 2, w, h); ctx.restore();
      } else ctx.drawImage(sprite(t.c, t.s, px), cx - w / 2, cy - h / 2 + (1 - sy) * ts * 0.3, w, h);
    }
    ctx.restore();
    for (let i = 0; i < st.N; i++) {
      if (!st.mask[i]) continue;
      const x = G.ox + (i % W) * ts, y = G.oy + (i / W | 0) * ts;
      if (st.crate[i]) drawCrate(ctx, x, y, ts, st.crate[i]);
      if (st.lock[i]) drawLock(ctx, x, y, ts);
    }
    // vergehende Steine
    for (const d of G.deaths) {
      if (d.fly) {
        const k = d.t / 0.6; ctx.globalAlpha = 1 - k;
        const s = ts * (1 + k * 0.6);
        ctx.drawImage(sprite(d.tile.c, d.tile.s, px), d.x - s / 2, d.y - s / 2 + k * ts, s, s);
      } else {
        const k = d.t / 0.28, s = ts * (k < 0.3 ? 1 + k * 0.6 : (1.18 - (k - 0.3) * 1.5));
        ctx.globalAlpha = 1 - k * k;
        if (s > 0) ctx.drawImage(sprite(d.tile.c, d.tile.s, px), d.x - s / 2, d.y - s / 2, s, s);
      }
      ctx.globalAlpha = 1;
    }
    // Strahlen
    for (const b of G.beams) {
      const k = b.t / 0.4, [cx, cy] = cellCenter(b.i), a = 1 - k;
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      const wid = ts * (0.75 - k * 0.5);
      const g = b.dir === 'h' ? ctx.createLinearGradient(0, cy - wid / 2, 0, cy + wid / 2) : ctx.createLinearGradient(cx - wid / 2, 0, cx + wid / 2, 0);
      g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.5, `rgba(255,255,255,${a})`); g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g;
      const reach = Math.min(1, k * 4);
      if (b.dir === 'h') ctx.fillRect(cx - reach * W * ts, cy - wid / 2, reach * W * ts * 2, wid);
      else ctx.fillRect(cx - wid / 2, cy - reach * st.H * ts, wid, reach * st.H * ts * 2);
      ctx.restore();
    }
    // Ringe
    for (const r of G.rings) {
      const k = r.t / r.dur, rad = ts * (r.r0 + (r.r1 - r.r0) * (1 - Math.pow(1 - k, 3)));
      ctx.beginPath(); ctx.arc(r.x, r.y, rad, 0, Math.PI * 2);
      ctx.lineWidth = ts * 0.18 * (1 - k); ctx.strokeStyle = r.color; ctx.globalAlpha = 1 - k; ctx.stroke(); ctx.globalAlpha = 1;
    }
    // Zauberblitze
    for (const b of G.bolts) {
      const k = b.t / 0.5, [fx, fy] = cellCenter(b.from);
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
      ctx.strokeStyle = b.c >= 0 ? COLORS[b.c][0] : '#fff'; ctx.globalAlpha = 1 - k; ctx.lineWidth = ts * 0.08;
      for (const j of b.targets) {
        const [tx, ty] = cellCenter(j);
        ctx.beginPath(); ctx.moveTo(fx, fy);
        const mx = (fx + tx) / 2 + (Math.random() - 0.5) * ts * 0.6, my = (fy + ty) / 2 + (Math.random() - 0.5) * ts * 0.6;
        ctx.quadraticCurveTo(mx, my, tx, ty); ctx.stroke();
      }
      ctx.restore();
    }
    // Funken
    for (const p of G.parts) {
      ctx.globalAlpha = Math.max(0, 1 - p.t / p.life); ctx.fillStyle = p.color;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
    // Punkte
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (const p of G.pops) {
      const k = p.t / 0.9, size = ts * (p.big ? 0.5 : 0.38) * (k < 0.15 ? k / 0.15 : 1);
      ctx.font = `700 ${size}px Fredoka, sans-serif`;
      ctx.globalAlpha = k > 0.7 ? (1 - k) / 0.3 : 1;
      ctx.lineWidth = size * 0.18; ctx.strokeStyle = '#7a0c4a'; ctx.strokeText(p.text, p.x, p.y - k * ts * 0.8);
      ctx.fillStyle = '#fff'; ctx.fillText(p.text, p.x, p.y - k * ts * 0.8);
    }
    ctx.globalAlpha = 1;
  }

  // ── Bedienung ─────────────────────────────────────────────────────
  function cellAt(ev) {
    const r = cv.getBoundingClientRect();
    const x = Math.floor((ev.clientX - r.left - G.ox) / G.ts), y = Math.floor((ev.clientY - r.top - G.oy) / G.ts);
    if (x < 0 || y < 0 || x >= G.st.W || y >= G.st.H) return -1;
    const i = y * G.st.W + x;
    return G.st.mask[i] ? i : -1;
  }

  cv.addEventListener('pointerdown', ev => {
    Snd.init();
    if (!G || G.ended) return;
    const i = cellAt(ev);
    G.idle = 0; G.hint = null;
    if (i < 0) { G.sel = -1; return; }
    if (G.booster) { if (!G.busy) useBoosterAt(i); return; }
    if (G.busy) return;
    G.drag = { i, x: ev.clientX, y: ev.clientY, moved: false };
    try { cv.setPointerCapture(ev.pointerId); } catch (e) { /* egal */ }
  });
  cv.addEventListener('pointermove', ev => {
    if (!G || !G.drag || G.busy) return;
    const d = G.drag, dx = ev.clientX - d.x, dy = ev.clientY - d.y;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < G.ts * 0.35) return;
    const W = G.st.W, x = d.i % W, y = d.i / W | 0;
    let j = -1;
    if (Math.abs(dx) > Math.abs(dy)) { if (dx > 0 && x < W - 1) j = d.i + 1; else if (dx < 0 && x > 0) j = d.i - 1; }
    else { if (dy > 0 && y < G.st.H - 1) j = d.i + W; else if (dy < 0 && y > 0) j = d.i - W; }
    G.drag = null; G.sel = -1;
    if (j >= 0 && G.st.mask[j]) attemptSwap(d.i, j);
  });
  cv.addEventListener('pointerup', () => {
    if (!G || !G.drag) return;
    const i = G.drag.i; G.drag = null;
    if (G.sel >= 0 && G.sel !== i && E.adjacent(G.st, G.sel, i)) { const a = G.sel; G.sel = -1; attemptSwap(a, i); }
    else if (G.sel === i) G.sel = -1;
    else if (E.movable(G.st, i)) { G.sel = i; Snd.click(); }
  });

  function swapTiles(a, b) { const t = G.st.tiles; const x = t[a]; t[a] = t[b]; t[b] = x; }

  async function attemptSwap(a, b) {
    const st = G.st, g = G;
    if (G.busy || G.ended) return;
    if (!E.movable(st, a) || !E.movable(st, b)) { Snd.bad(); return; }
    G.busy = true; G.hint = null;
    const valid = E.swapValid(st, a, b);
    G.fast = true;
    swapTiles(a, b); Snd.swap();
    await settled();
    if (g !== G) return;
    if (!valid) { swapTiles(a, b); Snd.bad(); vibe(10); await settled(); G.fast = false; G.busy = false; return; }
    G.fast = false;
    st.movesLeft--; st.movesUsed++; st.cascade = 0;
    if (E.isCombo(st.tiles[a], st.tiles[b])) E.applyCombo(st, a, b);
    else E.resolveMatches(st, [a, b]);
    consume();
    await wait(200);
    if (g !== G) return;
    await cascade();
    if (g !== G) return;
    G.busy = false;
    endTurn();
  }

  const CHEERS = [null, null, null, 'Lecker!', 'Zuckersüß!', 'Zauberhaft!', 'Fantastisch!', 'Unglaublich!'];
  async function cascade() {
    const st = G.st, g = G;
    for (let guard = 0; guard < 80; guard++) {
      E.gravity(st); consume();
      await settled(); if (g !== G) return;
      if (E.collectIngredients(st)) { consume(); await wait(250); if (g !== G) return; continue; }
      if (!E.resolveMatches(st, null)) break;
      consume();
      if (st.cascade >= 3 && !G.ended) comboText(CHEERS[Math.min(CHEERS.length - 1, st.cascade)]);
      await wait(200); if (g !== G) return;
    }
    if (E.ensureMoves(st)) { consume(); await settled(); }
    updateHud();
  }

  function endTurn() {
    const st = G.st, L = G.L, scoreOnly = E.onlyScore(L);
    G.idle = 0;
    if (!scoreOnly && E.goalsDone(st)) return win();
    if (st.movesLeft <= 0) {
      if (scoreOnly && st.score >= L.goals[0].n) return win();
      return outOfMoves();
    }
    if (st.movesLeft === 5) toast('Noch 5 Züge!');
  }

  async function win() {
    const st = G.st, g = G;
    G.ended = true; G.busy = true; G.hint = null; G.sel = -1;
    updateHud();
    comboText('Geschafft!');
    Snd.win();
    await wait(900); if (g !== G) return;
    if (st.movesLeft > 0) {
      comboText('Zuckerregen!');
      const cand = [];
      for (let i = 0; i < st.N; i++) { const t = st.tiles[i]; if (t && t.s === S.NONE && !st.lock[i]) cand.push(i); }
      const n = Math.min(st.movesLeft, cand.length);
      for (let k = 0; k < n; k++) {
        const j = cand.splice(Math.floor(Math.random() * cand.length), 1)[0];
        st.tiles[j].s = Math.random() < 0.5 ? S.H : S.V;
        st.score += 300; st.movesLeft--;
        const [x, y] = cellCenter(j); burst(x, y, '#fff', 6, 0.8);
        G.pops.push({ x, y, text: '+300', t: 0 });
        Snd.tick(k); updateHud();
        await wait(Math.max(40, 110 - k * 4)); if (g !== G) return;
      }
      st.movesLeft = 0;
    }
    for (let round = 0; round < 8; round++) {
      const R = new E.Resolver(st); st.cascade = 1; let any = false;
      for (let i = 0; i < st.N; i++) { const t = st.tiles[i]; if (t && t.s >= S.H && t.s <= S.RAINBOW) { R.add(i); any = true; } }
      if (!any) break;
      R.run(); consume();
      await wait(260); if (g !== G) return;
      await cascade(); if (g !== G) return;
    }
    await wait(400); if (g !== G) return;
    showWin();
  }

  function starsFor(L, score) { return 1 + (score >= L.stars[1] ? 1 : 0) + (score >= L.stars[2] ? 1 : 0); }

  function showWin() {
    const n = G.n, L = G.L, st = G.st;
    const stars = starsFor(L, st.score);
    const prevStars = save.stars[n] || 0, firstWin = !prevStars;
    save.stars[n] = Math.max(prevStars, stars);
    const newBest = st.score > (save.best[n] || 0);
    save.best[n] = Math.max(save.best[n] || 0, st.score);
    if (n >= save.unlocked) save.unlocked = Math.min(LEVELS.length, n + 1) + (n === LEVELS.length ? 1 : 0);
    save.stats.won++;
    const rewards = [];
    const give = (k, c) => { save.boosters[k] = (save.boosters[k] || 0) + c; rewards.push(`+${c} ${BOOSTERS[k]}`); };
    if (stars === 3 && prevStars < 3) give(['hammer', 'cross', 'shuffle', 'moves'][Math.floor(Math.random() * 4)], 1);
    if (firstWin && L.boss) { give('hammer', 1); give('cross', 1); give('shuffle', 1); give('moves', 1); }
    else if (firstWin && n % 5 === 0) give(['hammer', 'shuffle', 'moves'][n % 3], 1);
    persist();
    const worldDone = firstWin && n % WS === 0 && n < LEVELS.length;
    const allDone = n === LEVELS.length && firstWin;
    modal(`<h2>${['', 'Geschafft!', 'Super!', 'Perfekt!'][stars]}</h2>
      <div class="bigstars">${[1, 2, 3].map(k => `<span class="${k <= stars ? 'on' : ''}">★</span>`).join('')}</div>
      <div class="score-big">${fmt(st.score)}</div>
      <p class="sub">${newBest ? 'Neuer Bestwert!' : 'Bestwert: ' + fmt(save.best[n])}</p>
      ${rewards.length ? `<div class="reward">🎁 ${rewards.join(' · ')}</div>` : ''}
      ${worldDone ? `<div class="reward">Neue Welt freigeschaltet: ${WORLDS[(n / WS) % WORLDS.length].name}</div>` : ''}
      ${allDone ? `<div class="reward">Du hast alle ${LEVELS.length} Level geschafft. Zauberhaft!</div>` : ''}
      ${n < LEVELS.length ? '<button class="btn" id="mNext">Weiter</button>' : ''}
      <div class="row"><button class="btn alt small" id="mRetry">Nochmal</button><button class="btn alt small" id="mMap">Karte</button></div>`);
    for (let k = 0; k < stars; k++) setTimeout(() => Snd.star(k), 250 * k + 200);
    if ($('mNext')) $('mNext').onclick = () => { Snd.click(); closeModal(); levelIntro(n + 1); };
    $('mRetry').onclick = () => { Snd.click(); closeModal(); startLevel(n); };
    $('mMap').onclick = () => { Snd.click(); closeModal(); showMap(true); };
  }

  function outOfMoves() {
    const st = G.st, n = G.n;
    G.busy = true; G.hint = null;
    const left = E.goalStatus(st).filter(s => s.left > 0);
    const has = save.boosters.moves > 0;
    Snd.lose();
    modal(`<h2>Keine Züge mehr</h2><p>Es fehlt noch:</p>
      <div class="goalrow">${left.map(s => `<div class="gi"><img src="${goalIcon(s.g)}" alt="">${s.g.type === 'score' ? fmt(s.left) : s.left}<small>${goalLabel(s.g)}</small></div>`).join('')}</div>
      ${has ? `<button class="btn gold" id="mMore">+3 Züge (${save.boosters.moves} übrig)</button>` : ''}
      <button class="btn" id="mRetry">Nochmal versuchen</button>
      <button class="btn alt small" id="mMap">Zur Karte</button>`);
    if (has) $('mMore').onclick = () => { Snd.click(); closeModal(); save.boosters.moves--; persist(); st.movesLeft += 3; G.busy = false; updateHud(); updateBoosters(); };
    $('mRetry').onclick = () => { Snd.click(); closeModal(); startLevel(n); };
    $('mMap').onclick = () => { Snd.click(); closeModal(); showMap(true); };
  }

  // ── Booster ───────────────────────────────────────────────────────
  function setBoosterMode(k) {
    if (G) G.booster = k;
    $('boosterHint').classList.toggle('hidden', !k);
    if (k) $('boosterHint').firstChild.textContent = k === 'hammer' ? 'Hammer: Tippe auf ein Feld ' : 'Kreuz: Tippe auf ein Feld ';
    updateBoosters();
  }
  $('boosterCancel').onclick = () => setBoosterMode(null);

  $('boosters').addEventListener('click', async e => {
    const b = e.target.closest('.booster'); if (!b || !G) return;
    Snd.init();
    const k = b.dataset.b;
    if (G.busy || G.ended) return;
    if ((save.boosters[k] || 0) <= 0) { toast('Kein ' + BOOSTERS[k] + ' mehr – 3 Sterne bringen neue'); return; }
    Snd.click();
    if (k === 'hammer' || k === 'cross') { setBoosterMode(G.booster === k ? null : k); return; }
    setBoosterMode(null);
    if (k === 'moves') { G.st.movesLeft += 3; save.boosters.moves--; persist(); updateHud(); updateBoosters(); toast('+3 Züge'); return; }
    if (k === 'shuffle') {
      save.boosters.shuffle--; persist(); updateBoosters();
      G.busy = true; const g = G;
      E.shuffle(G.st); G.st.events = []; G.fast = true;
      await settled(); if (g !== G) return;
      G.fast = false; G.busy = false;
    }
  });

  async function useBoosterAt(i) {
    const st = G.st, k = G.booster, g = G;
    if (k === 'hammer' && !st.crate[i] && !st.lock[i] && !st.jelly[i] && (!st.tiles[i] || st.tiles[i].s === S.ING)) {
      toast(st.tiles[i] ? 'Nüsse sind zu hart für den Hammer' : 'Hier ist nichts zu zerschlagen');
      return;
    }
    setBoosterMode(null);
    save.boosters[k]--; persist(); updateBoosters();
    G.busy = true;
    const R = new E.Resolver(st); st.cascade = 1;
    const W = st.W, x = i % W, y = i / W | 0;
    if (k === 'hammer') {
      const [cx, cy] = cellCenter(i); G.rings.push({ x: cx, y: cy, r0: 0.2, r1: 1.2, t: 0, dur: 0.35, color: '#fff' });
      G.shake = 6; vibe(30);
      R.add(i);
    } else {
      st.events.push({ t: 'beam', i, dir: 'h', c: -1 }, { t: 'beam', i, dir: 'v', c: -1 });
      for (let k2 = 0; k2 < W; k2++) R.add(y * W + k2);
      for (let k2 = 0; k2 < st.H; k2++) R.add(k2 * W + x);
    }
    R.run(); consume();
    await wait(220); if (g !== G) return;
    await cascade(); if (g !== G) return;
    G.busy = false;
    endTurn();
  }

  // ── Pause, Einstellungen ──────────────────────────────────────────
  $('btnPause').onclick = () => { Snd.init(); Snd.click(); pause(); };
  function pause() {
    if (!G || G.ended) return;
    modal(`<h2>Pause</h2><p class="sub">Level ${G.n}</p>
      <button class="btn" id="mCont">Weiterspielen</button>
      <div class="row"><button class="btn alt small" id="mRestart">Neu starten</button><button class="btn alt small" id="mMap">Karte</button></div>
      ${settingsRows()}`, closeModal);
    bindSettings();
    $('mCont').onclick = () => { Snd.click(); closeModal(); };
    $('mRestart').onclick = () => { Snd.click(); closeModal(); startLevel(G.n); };
    $('mMap').onclick = () => { Snd.click(); closeModal(); showMap(true); };
  }

  function settingsRows() {
    const sw = (k, label) => `<div class="setting"><span>${label}</span><button class="switch ${save.settings[k] ? 'on' : ''}" data-s="${k}" aria-label="${label}"></button></div>`;
    return `<div style="margin-top:14px;text-align:left">${sw('sound', 'Geräusche')}${sw('music', 'Musik')}${sw('vibe', 'Vibration')}</div>`;
  }
  function bindSettings() {
    document.querySelectorAll('.switch').forEach(b => b.onclick = () => {
      const k = b.dataset.s; save.settings[k] = !save.settings[k]; b.classList.toggle('on', save.settings[k]); persist();
      Snd.init();
      if (k === 'music') Snd.setMusic(save.settings.music);
      if (k === 'vibe' && save.settings.vibe) vibe(30);
      Snd.click();
    });
  }

  $('btnSettings').onclick = () => {
    Snd.init(); Snd.click();
    const s = save.stats;
    modal(`<h2>Einstellungen</h2>${settingsRows()}
      <h3>Statistik</h3>
      <div class="stats"><div><b>${Math.min(save.unlocked, LEVELS.length) - (save.stars[LEVELS.length] ? 0 : 1)}</b>Level geschafft</div><div><b>${totalStars()}</b>von ${LEVELS.length * 3} Sternen</div>
      <div><b>${fmt(s.cleared)}</b>Süßigkeiten</div><div><b>${fmt(s.specials)}</b>Sondersteine</div>
      <div><b>${s.played}</b>Spiele</div><div><b>${s.won}</b>gewonnen</div></div>
      <p style="font-size:13px">Booster: ${Object.keys(BOOSTERS).map(k => `${BOOSTERS[k]} ${save.boosters[k]}`).join(' · ')}<br>Neue Booster gibt es für 3 Sterne, jedes fünfte Level, jede Welt und einmal am Tag.</p>
      <button class="btn" id="mOk">Fertig</button>
      <button class="btn alt small" id="mReset">Fortschritt löschen</button>`, closeModal);
    bindSettings();
    $('mOk').onclick = () => { Snd.click(); closeModal(); };
    $('mReset').onclick = () => {
      const b = $('mReset');
      if (b.dataset.sure) { localStorage.removeItem(SAVE_KEY); save = defaults(); persist(); closeModal(); showMap(true); toast('Fortschritt gelöscht'); }
      else { b.dataset.sure = '1'; b.textContent = 'Wirklich löschen? Nochmal tippen'; }
    };
  };

  // Zurück-Taste (Android) – liefert true, wenn behandelt
  window.zzBack = function () {
    if (!$('modal').classList.contains('hidden')) { if (modalClose) { modalClose(); return true; } return true; }
    if (G && !G.ended) { if (G.booster) { setBoosterMode(null); return true; } pause(); return true; }
    if (!$('scr-game').classList.contains('hidden')) { showMap(true); return true; }
    return false;
  };

  document.addEventListener('visibilitychange', () => { if (document.hidden) Snd.suspend(); else Snd.resume(); });
  window.zzPause = () => Snd.suspend();
  window.zzResume = () => Snd.resume();

  // Tagesgeschenk
  function dailyGift() {
    const d = new Date(), today = `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
    if (save.lastGift === today) return;
    const first = !save.lastGift;
    save.lastGift = today;
    if (!first) {
      const k = ['hammer', 'cross', 'shuffle', 'moves'][Math.floor(Math.random() * 4)];
      save.boosters[k]++;
      setTimeout(() => toast('🎁 Tagesgeschenk: +1 ' + BOOSTERS[k]), 600);
    }
    persist();
  }

  // Start
  dailyGift();
  showMap(true);
  if (document.fonts && document.fonts.load) document.fonts.load('700 20px Fredoka').then(() => { spriteCache = new Map(); cacheSize = 0; });
  window.ZZ = { get G() { return G; }, save, startLevel, LEVELS, drawCandy };
})();
