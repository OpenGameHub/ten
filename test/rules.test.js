// Run: node --test test/*.test.js
// Every shipped level must be beatable by replaying its stored solution through the real rules.
const test = require('node:test'), assert = require('node:assert');

test('ten: levels solve, wrong sums are refused', () => {
  const R = require('../src/rules.js'), L = require('../src/levels.js');
  assert.strictEqual(L.length, 30);
  for (const l of L) {
    let s = R.parse(l.grid);
    for (const [x0, y0, x1, y1] of l.line) { assert.strictEqual(R.status(s), 'play'); const r = R.clear(s, { x0, y0, x1, y1 }); assert.ok(r.ok); s = r.state; }
    assert.strictEqual(R.status(s), 'won');
    for (s = R.parse(l.grid); R.left(s);) { const b = R.follow(s, l.line); assert.ok(b); s = R.clear(s, b).state; }
  }
  assert.strictEqual(R.follow(R.parse('19/55'), [[0, 0, 1, 1]]), null, 'off the route there is no hint');
  assert.strictEqual(R.clear(R.parse('19/55'), { x0: 0, y0: 0, x1: 0, y1: 1 }).ok, false);
});
