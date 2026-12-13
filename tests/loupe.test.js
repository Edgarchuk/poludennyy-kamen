'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { cast, project } = require('../embers.js');
const { distance } = require('../thread-path.js');
const lens = require('../loupe.js');
const map = project(
  cast(
    [
      [44, 166],
      [126, 35],
      [310, 157],
    ],
    410,
  ),
);
const lines = lens.paths(map);
const empty = [0, 0, 0];

test('tapping isolated burns does not reveal their cause', () => {
  const steps = map.marks.reduce((prev, p) => lens.scan(lines, prev, p), empty);
  assert.deepEqual(steps, empty);
});

test('the connected trail survives a pause, a reload and a change of branch', () => {
  const partial = lens.scan(lines, empty, lines[0][2]);
  assert.ok(partial[0] > 0);
  const restored = lens.progress(JSON.parse(JSON.stringify({ found: 0, survey: partial })), lines);
  assert.deepEqual(restored, partial);
  let steps = restored;
  for (const branch of [2, 0, 1]) {
    for (const p of lines[branch]) steps = lens.scan(lines, steps, p);
    assert.ok(lens.found(lines, steps) & (1 << branch));
  }
  assert.equal(lens.found(lines, steps), 7);
  assert.deepEqual(lens.progress({ found: 5 }, lines), [lines[0].length - 1, 0, lines[2].length - 1]);
  assert.deepEqual(lens.progress({ survey: [99, -1, '2'], found: 0 }, lines), empty);
});

test('on the smallest phone the grip clears the glass and every fork is reachable', () => {
  const scale = 290 / 360;
  const corners = [
    [0, 0],
    [0, 230],
    [360, 0],
    [360, 230],
    [180, 0],
    [180, 230],
  ];
  for (const a of corners)
    for (const b of corners)
      for (const ms of [100, 1800]) {
        if (a === b) continue;
        const m = project(cast([a, [180, 115], b], ms));
        const branches = lens.paths(m);
        const drag = lens.grab(lens.grip(m.origin), m.origin);
        let steps = empty;
        for (const p of branches.flat()) {
          const finger = lens.grip(p);
          const center = lens.move(drag, finger);
          assert.ok((distance(finger, center) - lens.radius) * scale > 24);
          assert.ok(finger[1] + lens.inset + 20 < lens.height);
          assert.ok(distance(center, p) < 10);
          steps = lens.scan(branches, steps, center);
        }
        assert.equal(lens.found(branches, steps), 7);
      }
});

test('an off-centre grab keeps its offset instead of snapping under the finger', () => {
  const point = [189, 235];
  const drag = lens.grab(point, map.origin);
  assert.deepEqual(lens.move(drag, point), map.origin);
  assert.deepEqual(lens.move(drag, [200, 246]), [191, 152]);
});
