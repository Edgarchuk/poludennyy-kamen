const { test } = require('node:test');
const assert = require('node:assert/strict');
const { press, solved, initial, solution } = require('../resonance.js');

test('changing density propagates to immediate neighbours only, and is reversible', () => {
  assert.deepEqual(
    [0, 1, 2].map((turn) => press(0, turn)),
    [3, 7, 6],
  );
  for (let state = 0; state < 8; state++) {
    for (let i = 0; i < 3; i++) assert.equal(press(press(state, i), i), state);
  }
});

test('a hint makes progress and the player cannot get stuck in any arrangement', () => {
  for (let state = 0; state < 8; state++) {
    const path = solution(state);
    assert.equal(path.reduce(press, state), solved);
    if (state !== solved) assert.ok(solution(press(state, path[0])).length < path.length);
  }
});

test('pulse timing affects the next task without allowing a one-tap solution', () => {
  const starts = [
    [0, 0, 0],
    [0.75, 0.2, 0],
    [0.1, 0.9, 0.4],
    [0.2, -0.2, 0.8],
  ].map(initial);
  assert.equal(new Set(starts).size, 4);
  for (const start of starts) assert.ok(solution(start).length >= 2);
});
