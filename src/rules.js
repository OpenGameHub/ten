// Ten! rules. Cells hold 1-9, or 0 once cleared. Pure: input states are never changed.
(function (root) {
  'use strict';
  function inBox(s, b) {
    const out = [];
    for (let y = b.y0; y <= b.y1; y++) for (let x = b.x0; x <= b.x1; x++) if (s.cells[y * s.w + x]) out.push(y * s.w + x);
    return out;
  }
  const sum = (s, b) => inBox(s, b).reduce((t, i) => t + s.cells[i], 0);
  function clear(s, b) {
    if (sum(s, b) !== 10) return { ok: false };
    const hit = inBox(s, b), cells = s.cells.slice();
    hit.forEach((i) => { cells[i] = 0; });
    return { ok: true, hit, state: { w: s.w, h: s.h, cells } };
  }
  // Every different group of numbers a box can clear right now.
  function moves(s, firstOnly) {
    const { w, h } = s, out = [], seen = new Set();
    for (let y0 = 0; y0 < h; y0++) {
      const col = Array(w).fill(0);
      for (let y1 = y0; y1 < h; y1++) {
        for (let x = 0; x < w; x++) col[x] += s.cells[y1 * w + x];
        for (let x0 = 0; x0 < w; x0++) {
          let t = 0;
          for (let x1 = x0; x1 < w; x1++) {
            t += col[x1];
            if (t > 10) break;
            if (t < 10) continue;
            const b = { x0, y0, x1, y1 };
            if (firstOnly) return [b];
            const key = inBox(s, b).join();
            if (!seen.has(key)) { seen.add(key); b.n = key.split(',').length; out.push(b); }
          }
        }
      }
    }
    return out;
  }
  const left = (s) => s.cells.filter(Boolean).length;
  const status = (s) => (!left(s) ? 'won' : moves(s, true).length ? 'play' : 'lost');
  // Next box of the stored solution, if the numbers still on the board can follow it to the end; else null.
  // Working the solution in another order is fine. null does not prove that the board is lost.
  function follow(s, line) {
    let first = null;
    for (const [x0, y0, x1, y1] of line) {
      const b = { x0, y0, x1, y1 };
      if (!inBox(s, b).length) continue;
      const r = clear(s, b);
      if (!r.ok) return null;
      first = first || b;
      s = r.state;
    }
    return left(s) ? null : first;
  }
  function parse(row) {
    const rows = row.split('/');
    return { w: rows[0].length, h: rows.length, cells: rows.join('').split('').map(Number) };
  }
  function randomBoard(w, h, rnd) {
    let s;
    do { s = { w, h, cells: Array.from({ length: w * h }, () => 1 + Math.floor(rnd() * 9)) }; } while (!moves(s, true).length);
    return s;
  }
  const api = { follow, sum, inBox, clear, moves, left, status, parse, randomBoard };
  root.TenRules = api;
  if (typeof module === 'object' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
