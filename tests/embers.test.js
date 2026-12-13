'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { cast, valid, project, locate } = require('../embers.js');
const path = [
  [7, 178],
  [343, 64],
];

test('a tap, closed loop, short flick or corrupt score cannot cast a wave', () => {
  for (const bad of [
    [],
    [[0, 0]],
    [
      [0, 0],
      [8, 29],
    ],
    [...path, path[0]],
    [
      [-8, 1],
      [203, 0],
    ],
  ]) {
    assert.equal(cast(bad, 500), null);
  }
  const score = cast(path, 500);
  for (const patch of [
    { found: 8 },
    { found: -1 },
    { ms: 0 },
    { version: 0 },
    { line: path },
    { line: Array(32).fill([0, 0]) },
  ]) {
    assert.equal(valid({ ...score, ...patch }), false);
  }
});

test('speed and bend increase scatter, reversing direction changes the floor', () => {
  const slow = project(cast(path, 1300));
  const fast = project(cast(path, 210));
  const curved = project(cast([path[0], [180, 0], path[1]], 1300));
  assert.ok(fast.scatter > slow.scatter);
  assert.ok(curved.scatter > slow.scatter);
  assert.notDeepEqual(curved.wake, slow.wake);
  assert.notDeepEqual(project(cast([...path].reverse(), 210)).marks, fast.marks);
});

test('reloading retains discovered marks and the exact geometry of the cast', () => {
  const score = cast(path, 700);
  const before = project(score);
  score.found = 5;
  const restored = JSON.parse(JSON.stringify(score));
  assert.ok(valid(restored));
  assert.equal(restored.found, 5);
  assert.deepEqual(project(restored), before);
});

test('edge strokes leave three separately reachable marks, not on the caster', () => {
  const edge = [
    [0, 0],
    [360, 0],
    [0, 230],
    [360, 230],
    [180, 0],
    [180, 230],
    [0, 115],
    [360, 115],
  ];
  for (const a of edge)
    for (const b of edge)
      for (const ms of [100, 800, 1800]) {
        if (a === b) continue;
        for (const line of [
          [a, b],
          [a, [180, 115], b],
        ]) {
          const score = cast(line, ms);
          assert.ok(valid(score));
          const map = project(score);
          assert.equal(locate(map, map.origin), -1);
          map.marks.forEach(([x, y], i) => {
            assert.ok(x >= 22 && y >= 22 && x <= 338 && y <= 208);
            assert.equal(locate(map, [x, y]), i);
            assert.equal(locate(map, [x + 12, y - 12]), i);
          });
        }
      }
});
