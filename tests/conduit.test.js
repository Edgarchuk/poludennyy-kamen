'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const C = require('../conduit.js');
function solve(board, mode = 0) {
  const steps = C.plan(board, mode);
  return steps.reduce((cells, i) => C.turn(cells, i, mode), board);
}
test('heat needs a continuous path through the filter, not an open or wrapped edge', () => {
  const cells = C.initial();
  assert.deepEqual(
    C.flow(cells).steps.map((s) => s.i),
    [3, 6],
  );
  assert.equal(C.flow(cells).solved, false);
  assert.deepEqual(C.turn(cells, 4), cells);
  assert.deepEqual(
    C.flow(solve(cells)).steps.map((s) => s.i),
    [3, 6, 7, 4, 1, 2, 5],
  );
  assert.equal(C.flow(C.turn(solve(cells), 1)).solved, false);
});
test('both approaches to the filter work, but give Amir different exits and synchronized turns', () => {
  const top = solve(C.initial()),
    bottom = [1, 2, 1, 3, 0, 1, 0, 0, 3];
  for (const [cells, b, exit] of [
    [top, 1, [0, 0]],
    [bottom, 7, [6, 2]],
  ]) {
    const result = C.flow(cells);
    assert.ok(result.solved);
    assert.equal(result.branch, b);
    assert.deepEqual(C.target(b), exit);
    assert.ok(!C.flow(cells, b).solved);
    const turned = C.turn(cells, 1, b);
    assert.deepEqual(turned, C.turn(cells, 7, b));
    assert.ok(C.compatible(turned, b));
    assert.ok(!C.compatible(C.turn(cells, 1), b));
    assert.ok(C.flow(solve(cells, b), b).solved);
  }
});
test('previous wave seeds a playable, unsolved board in every direction', () => {
  const starts = new Set();
  for (const lean of [-1, 1])
    for (const scatter of [0.2, 0.9]) {
      const cells = C.initial({ lean, scatter });
      starts.add(cells.join(''));
      assert.ok(C.plan(cells).length >= 3);
      assert.ok(C.flow(solve(cells)).solved);
    }
  assert.equal(starts.size, 4);
  for (const bad of [null, {}, 'something', [], Array(9).fill(4), Array(9).fill(1)])
    assert.equal(C.valid(bad), false);
});
test('every legal layout has a convergent hint, including both coupled variants', () => {
  for (let n = 0; n < 65536; n++) {
    const board = Array.from({ length: 8 }, (_, i) => (n >> (2 * i)) & 3);
    board.splice(4, 0, 0);
    for (const mode of [0, 1, 7]) {
      if (!C.compatible(board, mode)) continue;
      const moves = C.plan(board, mode);
      assert.equal(C.flow(board, mode).solved, moves.length === 0);
      if (moves.length)
        assert.equal(C.plan(C.turn(board, moves[0], mode), mode).length, moves.length - 1);
    }
  }
});
