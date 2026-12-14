'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const A = require('../alchemy.js');
const C = require('../conduit.js');

const filters = [
  [0, 1, 2, 2, 0, 0, 0, 3, 2],
  [1, 2, 1, 3, 0, 1, 0, 0, 3],
];
function history(filter) {
  const { branch } = C.flow(filter);
  const intercept = C.plan(filter, branch).reduce((cells, i) => C.turn(cells, i, branch), filter);
  return { filter, intercept };
}
const paths = filters.map((filter) => A.pattern(history(filter), C));
function sets(n) {
  return Array.from({ length: 2 ** n }, (_, bits) =>
    Array.from({ length: n }, (_, i) => i).filter((i) => bits & (1 << i)),
  );
}
test('both chapter IV paths carry over in order, and all vents join adjacent bends', () => {
  assert.deepEqual(paths, [
    [5, 8, 7, 4, 1, 0],
    [5, 2, 1, 4, 7, 6],
  ]);
  for (const path of paths)
    for (const [a, b] of A.vents) {
      const [i, j] = [path[a], path[b]];
      assert.equal(Math.abs((i % 3) - (j % 3)) + Math.abs(Math.floor(i / 3) - Math.floor(j / 3)), 1);
    }
  assert.notDeepEqual(A.flames(paths[0]), A.flames(paths[1]));
});
test('every split leaves one flame per piece and a distinct heat distribution', () => {
  for (const path of paths) {
    const heat = new Set();
    for (const cuts of sets(5).filter((c) => A.split(path, c))) {
      const [a, b] = cuts;
      assert.deepEqual(
        A.flames(path).map((i) => (i <= a ? 0 : i <= b ? 1 : 2)),
        [0, 1, 2],
      );
      const levels = A.heat(cuts, []);
      assert.equal(
        levels.reduce((x, y) => x + y),
        6,
      );
      heat.add(levels.join(''));
      assert.ok(sets(6).some((open) => A.cool(cuts, open)));
    }
    assert.equal(heat.size, 6);
  }
});
test('hints recover every reachable state, even excess airflow', () => {
  for (const path of paths)
    for (let cuts of sets(5).filter((c) => c.length <= 2)) {
      for (let i = 0; i < 4 && !A.split(path, cuts); i++)
        cuts = A.toggle(cuts, A.hint(path, cuts, []), 2);
      assert.ok(A.split(path, cuts));
      for (let open of sets(6)) {
        for (let i = 0; i < 6 && !A.cool(cuts, open); i++)
          open = A.toggle(open, A.hint(path, cuts, open), 6);
        assert.ok(A.cool(cuts, open));
      }
    }
});
test('Lisa can match only the actual cuts and vents, from all 49 orientations', () => {
  for (const path of paths)
    for (const cuts of sets(5).filter((c) => A.split(path, c))) {
      for (const open of sets(6).filter((o) => A.cool(cuts, o))) {
        const lens = A.lens(cuts, open, [null, 8]);
        assert.deepEqual(lens.marks, [cuts, open]);
        assert.notEqual(lens.offsets[0], 0);
        assert.notEqual(lens.offsets[0], lens.offsets[1]);
        for (let i = 0; i < 49; i++) {
          let state = A.lens(cuts, open, [i % 7, Math.floor(i / 7)]);
          assert.equal(
            state.aligned.every((n, j) => n === state.marks[j].length),
            i === 0,
          );
          for (let moves = 0; !state.solved && moves < 12; moves++) {
            const next = A.rotate(state.offsets, state.offsets[0] ? 0 : 1);
            state = A.lens(cuts, open, next);
          }
          assert.equal(state.solved, true);
        }
      }
    }
});
test('reload ignores broken, incomplete and inconsistent progress', () => {
  for (const state of [
    null,
    {},
    [],
    { filter: filters[1], intercept: filters[1] },
    { filter: filters[0], intercept: ['x'] },
  ])
    assert.deepEqual(A.pattern(state, C), paths[0]);
  for (const cuts of [null, 'bad', [1, 1], [0, 2, 4], [1.5], [-1], [5]])
    assert.deepEqual(A.restore(paths[0], { cuts, open: [1] }), { cuts: [], open: [] });
  assert.deepEqual(A.restore(paths[0], { cuts: [0], open: [1] }), { cuts: [0], open: [] });
  assert.deepEqual(A.restore(paths[0], { cuts: [0, 2], open: [6] }), { cuts: [0, 2], open: [] });
});
