// Makes src/levels.js. Run: node tools/make-levels.js (takes a few minutes; levels change only if you edit the plan)
const fs = require('fs'), path = require('path');
const R = require('../src/rules.js'), rng = require('./rng.js');

// One play-through. careful = clear big digits and small groups first, the way a decent player does.
function playout(s, rnd, careful) {
  for (;;) {
    const ms = R.moves(s);
    if (!ms.length) return !R.left(s);
    let best = null, bs = -1e9;
    for (const m of ms) {
      const top = careful ? Math.max(...R.inBox(s, m).map((i) => s.cells[i])) - m.n * 2 : 0;
      const score = top + rnd() * 4;
      if (score > bs) { bs = score; best = m; }
    }
    s = R.clear(s, best).state;
  }
}
function winRate(s, rnd, n, careful) {
  let w = 0;
  for (let i = 0; i < n; i++) if (playout(s, rnd, careful)) w++;
  return w / n;
}
module.exports = { winRate };

if (require.main === module) {
  // Picks clearing boxes on a blank grid and writes digits that make each box add to 10.
  const make = (rnd, W, H) => {
    for (;;) {
      const cells = Array(W * H).fill(0), open = Array(W * H).fill(1), line = [];
      let left = W * H;
      while (left) {
        const opts = [], seen = new Set();
        for (let y0 = 0; y0 < H; y0++) for (let x0 = 0; x0 < W; x0++) for (let y1 = y0; y1 < H; y1++) for (let x1 = x0; x1 < W; x1++) {
          const hit = [];
          for (let y = y0; y <= y1 && hit.length < 5; y++) for (let x = x0; x <= x1; x++) if (open[y * W + x]) hit.push(y * W + x);
          if (hit.length < 2) continue;
          if (hit.length > 4) break;
          const key = hit.join();
          if (!seen.has(key)) { seen.add(key); opts.push({ b: [x0, y0, x1, y1], hit }); }
        }
        if (!opts.length) break;
        const o = opts[Math.floor(rnd() * opts.length)];
        let rest = 10;
        o.hit.forEach((q, i) => {
          const after = o.hit.length - 1 - i;
          const v = after ? 1 + Math.floor(rnd() * Math.min(9, rest - after)) : rest;
          cells[q] = v; rest -= v; open[q] = 0;
        });
        left -= o.hit.length;
        line.push(o.b);
      }
      if (!left) return { s: { w: W, h: H, cells }, line };
    }
  };
  // [levels, width, height, careful-player win rate from, to, boards to try]
  const PLAN = [
    [1, 3, 3, 0.3, 0.9, 60], [2, 4, 4, 0.1, 0.4, 100], [3, 5, 5, 0.03, 0.15, 150], [4, 5, 6, 0.005, 0.05, 200],
    [5, 6, 6, 0, 0.02, 200], [5, 6, 7, 0, 0.01, 200], [5, 6, 8, 0, 0.01, 150], [5, 7, 8, 0, 0.01, 120],
  ];
  const rnd = rng(10), out = [];
  for (const [count, W, H, lo, hi, tries] of PLAN) {
    const found = [];
    for (let t = 0; t < tries || found.length < count; t++) {
      const m = make(rnd, W, H);
      const quick = winRate(m.s, rnd, 60, true);
      if (quick > hi * 2 + 0.03) continue;
      const rate = winRate(m.s, rnd, 600, true);
      if (rate < lo || rate > hi) continue;
      found.push({ grid: m.s.cells.join('').match(new RegExp('.{' + W + '}', 'g')).join('/'), rate: +rate.toFixed(4), line: m.line });
    }
    found.sort((a, b) => b.rate - a.rate);
    const picked = W * H < 31 ? Array.from({ length: count }, (_, i) => found[Math.floor((i + 0.5) * found.length / count)]) : found.slice(-count);
    out.push(...picked);
    console.log(W + 'x' + H, 'found', found.length, 'careful win rate', picked.map((l) => l.rate).join(' '));
  }
  fs.writeFileSync(path.join(__dirname, '../src/levels.js'), '// Made by tools/make-levels.js. rate: how often a careful bot clears it. line: one solution, boxes as x0,y0,x1,y1.\n(function (root) {\n  const L = [\n' + out.map((l) => '    ' + JSON.stringify(l)).join(',\n') + ',\n  ];\n  root.LEVELS = L;\n  if (typeof module === \'object\' && module.exports) module.exports = L;\n})(typeof window !== \'undefined\' ? window : globalThis);\n');
}
