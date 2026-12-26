(function () {
  'use strict';
  const R = window.TenRules, sfx = window.Sfx, RUSH = 120;
  const COL = ['', '#ffe66d', '#ffd08a', '#ffb3a7', '#ff9ecb', '#e3a6ff', '#b9b2ff', '#9accff', '#8fe6e0', '#a9ec9a'];
  const G = { state: null, rush: false, score: 0, time: 0, box: null, from: null, hint: null, cur: [0, 0], keys: false, L: null, pop: [] };

  function reset(state) { G.state = state; G.box = G.from = G.hint = null; }
  function bubble(c, x, y, r, v, font) {
    c.fillStyle = COL[v]; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill();
    c.fillStyle = 'rgba(255, 255, 255, .5)'; c.beginPath(); c.ellipse(x - r * .5, y - r * .58, r * .24, r * .13, -.7, 0, 7); c.fill();
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillStyle = '#2b2350'; c.font = '900 ' + r * 1.19 + 'px ' + font; c.fillText(v, x, y + r * .07);
  }
  // The selection box with its running total on top.
  function frame(c, x, y, w, h, total, T, font) {
    const good = total === 10;
    c.strokeStyle = good ? '#7dff9a' : '#fff'; c.lineWidth = good ? 5 : 3; c.beginPath(); c.roundRect(x, y, w, h, T * 0.3); c.stroke();
    c.fillStyle = good ? '#7dff9a' : '#fff'; c.beginPath(); c.roundRect(x + w / 2 - 24, y - 33, 48, 28, 14); c.fill();
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillStyle = '#2b2350'; c.font = '900 19px ' + font; c.fillText(total, x + w / 2, y - 18);
  }
  function cellAt(x, y) {
    const { T, x: ox, y: oy } = G.L, s = G.state;
    return [Math.max(0, Math.min(s.w - 1, Math.floor((x - ox) / T))), Math.max(0, Math.min(s.h - 1, Math.floor((y - oy) / T)))];
  }
  const boxOf = (a, b) => ({ x0: Math.min(a[0], b[0]), y0: Math.min(a[1], b[1]), x1: Math.max(a[0], b[0]), y1: Math.max(a[1], b[1]) });
  function fresh() { reset(R.randomBoard(8, 10, Math.random)); }

  function take(box) {
    G.box = G.from = null;
    const before = G.state, r = R.clear(before, box);
    if (!r.ok) { if (R.inBox(before, box).length > 1) sfx.deny(); return; }
    Kit.remember(before); Kit.clearTip();
    const { T, x, y } = G.L, n = r.hit.length;
    r.hit.forEach((i) => Kit.burst(x + (i % before.w + 0.5) * T, y + (Math.floor(i / before.w) + 0.5) * T, COL[before.cells[i]], T * 0.13, 8));
    sfx.pop(n - 1);
    G.state = r.state; G.hint = null;
    if (G.rush) {
      G.score += n;
      Kit.float('+' + n, x + (box.x0 + box.x1 + 1) / 2 * T, y + (box.y0 + box.y1 + 1) / 2 * T, '#b3351a', 30);
      if (R.status(G.state) !== 'play') { fresh(); sfx.combo(3); Kit.float('New board!', x + G.state.w * T / 2, y + G.state.h * T / 2, '#2b2350', 36); }
    } else {
      const st = R.status(G.state);
      if (st !== 'play') Kit.end(st === 'won', 0);
    }
    Kit.refresh();
  }

  // The menu shows one move on a loop: a box grows over 6, 3 and 1, then they pop.
  function art(c, W, H, t) {
    const T = t % 3.6, S = 56, x0 = W / 2 - 1.5 * S, y = 44, font = getComputedStyle(document.body).fontFamily;
    const set = Math.floor(t / 3.6) % 2 ? [2, 7, 1] : [6, 3, 1], n = t ? Math.min(3, Math.max(0, Math.floor((T - 0.5) / 0.35))) : 3, popped = T > 2.3;
    set.forEach((v, i) => {
      const r = popped ? 24 * Math.max(0, 1 + (T - 2.3) * 2 - (T - 2.3) ** 2 * 30) : 24 * (t ? Math.min(1, T * 4) : 1) * (i < n ? 1.08 : 1);
      if (r > 1) bubble(c, x0 + (i + 0.5) * S, y + S / 2, r, v, font);
    });
    if (n && !popped) frame(c, x0, y, n * S, S, set.slice(0, n).reduce((a, b) => a + b), S, font);
  }

  G.bubble = bubble; G.frame = frame;
  window.Game = G;
  Kit.run({
    id: 'ten', title: 'Ten!', tagline: 'Drag a box around numbers that add up to 10.', extra: '2-minute rush', levels: window.LEVELS,
    boardLabel: 'Number grid. Arrow keys move, Enter starts a box, Enter again takes it.',
    confetti: COL.slice(1), overText: 'Time is up!', lostText: 'No box adds up to 10 any more, but numbers are left.',
    extraTip: 'Clear as many numbers as you can in 2 minutes.',
    tips: {
      1: 'Drag a box around numbers that add up to 10. Clear every number to win.',
      2: 'Boxes can cross empty spaces, so far-apart numbers can still pair up.',
      4: 'Big numbers have few partners. A 9 can only ever leave with a 1.',
      7: 'Before you take a pair, check who else needed those numbers.',
    },
    help: ['Drag a box around any numbers that add up to exactly 10.', 'Empty spaces count as zero, so bigger boxes open up as you clear.', 'Levels: clear every single number. There is always a way.', 'Rush: clear as many as you can in 2 minutes.'],
    start(d) { G.rush = !d; G.score = 0; G.time = RUSH; G.cur = [0, 0]; G.keys = false; if (d) reset(R.parse(d.grid)); else fresh(); },
    restore: reset, art, hintText: 'Take the dashed box.',
    hint(d) { G.hint = R.follow(G.state, d.line); return G.hint ? 'move' : 'off'; },
    hud() {
      const t = Math.max(0, Math.ceil(G.time));
      return G.rush ? { sub: 'Score ' + G.score, num: Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0'), label: 'time', low: t <= 10 }
        : { sub: 'Clear every number', num: R.left(G.state), label: 'left' };
    },
    down(x, y) { G.keys = false; G.from = cellAt(x, y); G.box = boxOf(G.from, G.from); },
    move(x, y) { if (G.from) G.box = boxOf(G.from, cellAt(x, y)); },
    up(x, y) { if (G.from) take(boxOf(G.from, cellAt(x, y))); },
    cancel() { G.box = G.from = null; },
    key(k) {
      const s = G.state;
      if (k === 'Enter') { if (G.from) return take(boxOf(G.from, G.cur)); G.keys = true; G.from = G.cur.slice(); }
      else if (!G.keys) G.keys = true;
      else G.cur = [Math.max(0, Math.min(s.w - 1, G.cur[0] + (k === 'ArrowRight') - (k === 'ArrowLeft'))), Math.max(0, Math.min(s.h - 1, G.cur[1] + (k === 'ArrowDown') - (k === 'ArrowUp')))];
      if (G.from) G.box = boxOf(G.from, G.cur);
    },
    draw(c, W, H, dt) {
      const s = G.state, T = Math.min((W - 20) / s.w, (H - 50) / s.h, 76), ox = (W - T * s.w) / 2, oy = 36 + (H - 40 - T * s.h) / 2;
      G.L = { T, x: ox, y: oy };
      if (G.rush && G.time > 0) {
        const was = Math.ceil(G.time);
        G.time -= dt;
        if (Math.ceil(G.time) !== was) { Kit.refresh(); if (G.time <= 10 && G.time > 0) sfx.click(); }
        if (G.time <= 0) { G.box = G.from = null; Kit.end(false, G.score); }
      }
      const b = G.box, total = b ? R.sum(s, b) : 0;
      const font = getComputedStyle(document.body).fontFamily;
      for (let i = 0; i < s.cells.length; i++) {
        const cx = i % s.w, cy = Math.floor(i / s.w), x = ox + (cx + 0.5) * T, y = oy + (cy + 0.5) * T, v = s.cells[i];
        if (!v) { c.fillStyle = '#4a4080'; c.beginPath(); c.arc(x, y, T * 0.06, 0, 7); c.fill(); continue; }
        const inside = b && cx >= b.x0 && cx <= b.x1 && cy >= b.y0 && cy <= b.y1;
        bubble(c, x, y, T * (inside ? 0.46 : 0.42), v, font);
      }
      if (G.keys && !b) { c.strokeStyle = '#ffd84d'; c.lineWidth = 3; c.strokeRect(ox + G.cur[0] * T + 1, oy + G.cur[1] * T + 1, T - 2, T - 2); }
      if (G.hint) {
        const n = G.hint;
        c.strokeStyle = '#ffd84d'; c.lineWidth = 4; c.setLineDash([9, 7]); c.beginPath();
        c.roundRect(ox + n.x0 * T, oy + n.y0 * T, (n.x1 - n.x0 + 1) * T, (n.y1 - n.y0 + 1) * T, T * 0.3); c.stroke(); c.setLineDash([]);
      }
      if (b) frame(c, ox + b.x0 * T, oy + b.y0 * T, (b.x1 - b.x0 + 1) * T, (b.y1 - b.y0 + 1) * T, total, T, font);
    },
  });
})();
