const { test } = require('node:test');
const assert = require('node:assert/strict');
const path = require('../thread-path.js');

const zig = [
  [30, 170],
  [90, 50],
  [180, 160],
  [245, 55],
  [320, 170],
];
const loop = [
  [100, 115],
  [180, 40],
  [260, 115],
  [180, 190],
  [100, 115],
];
function trace(water, fire) {
  const match = path.matcher(water);
  for (const point of fire) match.push(point);
  return match.result;
}

test('requires a playable thread, not a dot or a tiny scribble', () => {
  assert.ok(path.usable(zig));
  assert.ok(path.usable(loop));
  assert.ok(!path.usable([[0, 1]]));
  assert.ok(
    !path.usable([
      [0, 0],
      [12, 12],
    ]),
  );
  assert.ok(!path.usable(Array.from({ length: 50 }, (_, i) => [14 + (i % 5), 25])));
  assert.ok(!path.usable([...zig, ...zig, ...zig]));
});
test('tracing works in either direction at different speeds with finger drift', () => {
  assert.ok(
    trace(
      zig,
      path.sample(zig, 200).map(([x, y]) => [x + 7, y - 9]),
    ).complete,
  );
  const reversed = trace(zig, [...zig].reverse());
  assert.ok(reversed.complete && reversed.reverse);
});
test('wrong start, tap, shortcut and partial path cannot pass', () => {
  assert.equal(trace(zig, zig.slice(1)).error, 'start');
  assert.ok(!trace(zig, [zig[0]]).complete);
  assert.equal(trace(zig, [zig[0], zig.at(-1)]).error, 'outside');
  assert.ok(!trace(zig, zig.slice(0, -1)).complete);
});
test('a loop cannot be skipped at a crossing, even when starting and ending at the same spot', () => {
  assert.ok(trace(loop, loop).complete);
  assert.ok(!trace(loop, [loop[0], loop.at(-1)]).complete);
  const cross = [[20, 170], ...loop, [320, 170]];
  assert.ok(trace(cross, cross).complete);
  assert.ok(!trace(cross, [cross[0], loop[0], cross.at(-1)]).complete);
});
test('length, direction and deviation affect the final burst', () => {
  const line = [zig[0], zig.at(-1)];
  assert.ok(path.impact(zig, zig).power > path.impact(line, line).power);
  assert.ok(path.impact(line, [...line].reverse()).drift < 0);
  assert.ok(
    path.impact(
      line,
      line.map(([x, y]) => [x, y + 10]),
    ).power > path.impact(line, line).power,
  );
});
