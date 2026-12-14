'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const L = require('../loom/rules');

function draw(level, route, edges = []) {
  for (const [from, to] of route.trim().split(/\s+/).map((s) => s.split('>'))) {
    const next = L.connect(level, edges, from, to);
    assert(!next.error, `${from} → ${to}: ${next.error}`);
    edges = next.edges;
  }
  return edges;
}
const swapForks = (route) => route.replace(/\bfork(2)?\b/g, (_, right) => (right ? 'fork' : 'fork2'));
const swapThreads = (route) => route.replace(/\bthread(2)?\b/g, (_, right) => (right ? 'thread' : 'thread2'));
const mirror = (route) => route.replace(/end([02])/g, (_, i) => `end${2 - Number(i)}`);
const wide = 'fire>thread thread>fork fork>weave fork>end2 heat>weave weave>fork2 fork2>end0 fork2>end1';
const dense = 'fire>fork fork>end0 fork>thread thread>weave heat>fork2 fork2>end2 fork2>weave weave>end1';
const amir = L.scene(7);
const flames = [wide, mirror(wide), dense, mirror(dense)];
const after = (variant, grip = 1) => {
  const source = L.scene(7, grip);
  return L.next(source, draw(source, flames[variant]));
};
function lens(level) {
  const all = (goal) => level.ends.filter((_, i) => level.goals[i] === goal);
  const [a, b] = all('glass:light');
  const [line, line2] = all('light:thread');
  const [free] = all('light'), [glass] = all('glass'), [glassThread] = all('glass:thread');
  const base = 'glass>thread thread>weave';
  if (b) return `${base} light>fork fork>weave fork>thread2 thread2>${line} weave>fork2 fork2>${a} fork2>${b}`;
  if (line2) return `${base} light>fork fork>weave fork>thread2 thread2>fork2 fork2>${line} fork2>${line2} weave>${a}`;
  if (glassThread && glass) return `glass>fork fork>${glass} fork>fork2 fork2>thread fork2>thread2 thread>weave thread2>${glassThread} light>weave weave>${a}`;
  if (glassThread) return `glass>thread thread>fork2 fork2>weave fork2>${glassThread} light>fork fork>weave fork>${free} weave>${a}`;
  if (line) return `${base} light>fork fork>${free} fork>fork2 fork2>weave fork2>thread2 thread2>${line} weave>${a}`;
  return `light>fork fork>${free} fork>weave glass>fork2 fork2>${glass} fork2>thread thread>weave weave>${a}`;
}

test('§72: the two actual inherited drawings differ; neither is already a finished wrap', () => {
  for (const [grip, route, expected] of [
    [0, 'water>thread thread>fork fork>end1 fork>weave bolt>weave weave>fork2 fork2>end0 fork2>end2', ['water:bolt', 'water:thread', 'water:bolt']],
    [1, 'water>fork fork>end0 fork>weave bolt>fork2 fork2>end2 fork2>thread thread>weave weave>end1', ['water', 'bolt:water', 'bolt']],
  ]) {
    const probe = L.scene(4, grip);
    const drawn = draw(probe, route);
    const joint = L.next(probe, drawn);
    assert.deepEqual(joint.edges, drawn);
    assert.deepEqual(L.run(joint.level, drawn).actual, expected);
    assert(!L.run(joint.level, drawn).won);
    const fixed = draw(joint.level, 'water>thread thread>weave bolt>fork2 fork2>weave fork2>end2 weave>fork fork>end0 fork>end1');
    assert(L.run(joint.level, fixed).won);
    const cut = draw(joint.level, 'fork>end1', fixed);
    assert.deepEqual(L.run(joint.level, cut).actual, ['water:bolt', undefined, 'bolt']);
    assert(L.run(joint.level, draw(joint.level, 'fork>end1', cut)).won);
    assert.equal(L.next(joint.level, fixed).level.index, 6, 'standalone entry is still the workshop');
  }
});

test('both wave forms and both mirrors choose the next scene from actual outputs, not the variant argument', () => {
  for (const [i, route] of flames.entries()) {
    for (const reversed of [route, swapForks(route).split(' ').reverse().join(' ')]) {
      const edges = draw(amir, reversed);
      const out = L.run(amir, edges);
      assert(out.won);
      assert.equal(out.variant, i);
      const next = L.next(amir, edges, (i + 1) % 4);
      assert.deepEqual(next.level, L.scene(8, amir.grip, i));
      assert.deepEqual(next.level.traces, out.actual);
      assert.deepEqual(next.edges, []);
    }
  }
});

test('a gap, three coils, wrong core and the §72 recipe do not launch the wave', () => {
  const gap = draw(amir, 'fork2>end0', draw(amir, wide));
  assert.deepEqual(L.run(amir, gap).actual, [undefined, 'fire:heat', 'fire:thread']);
  const shortcut = 'fire>thread thread>weave heat>fork2 fork2>weave fork2>end2 weave>fork fork>end0 fork>end1';
  const allCoils = 'fire>thread thread>weave heat>weave weave>fork fork>end0 fork>fork2 fork2>end1 fork2>end2';
  assert.deepEqual(L.run(amir, draw(amir, allCoils)).actual, Array(3).fill('fire:heat'));
  const inverse = dense.replace(/fire|heat/g, (source) => source === 'fire' ? 'heat' : 'fire');
  for (const edges of [gap, ...[shortcut, allCoils, inverse].map((s) => draw(amir, s))]) {
    assert(!L.run(amir, edges).won);
    assert.equal(L.next(amir, edges), null);
  }
});

test('Liza gets the actual wave in place, plus the old wet edge if §31 used the palm', () => {
  const expected = [
    ['light:thread', 'glass:light', 'light:thread'],
    ['light:thread', 'glass:light', 'light:thread'],
    ['light', 'glass:light', 'light:thread'],
    ['light:thread', 'glass:light', 'light'],
  ];
  assert.equal(amir.grip, 1);
  for (let i = 0; i < 4; i++) {
    const dry = after(i), wet = after(i, 0);
    assert.deepEqual(wet.level.traces, dry.level.traces);
    assert.equal(dry.level.wetAt, -1);
    const index = [0, 2, 2, 0][i];
    assert.equal(wet.level.wetAt, index);
    assert.equal(wet.level.marks[index], 'water:thread');
    assert.deepEqual(wet.level.goals, expected[i]);
    for (const { level, edges } of [wet, dry]) {
      assert.deepEqual(edges, []);
      for (const route of [lens(level), swapThreads(swapForks(lens(level)))]) {
        const ink = draw(level, route);
        assert.deepEqual(L.restore(level, JSON.parse(JSON.stringify(ink))), ink);
        assert.deepEqual(L.run(level, ink).actual, level.goals);
        assert(L.run(level, ink).won);
      }
    }
    assert(!L.run(wet.level, draw(wet.level, lens(dry.level))).won);
    assert(!L.run(dry.level, draw(dry.level, lens(wet.level))).won);
    if (i >= 2) {
      const run = L.run(wet.level, draw(wet.level, lens(wet.level)));
      assert.equal(run.result.fork, 'light');
      assert.equal(run.result.fork2, 'light');
    }
  }
});

test('the two dry graph families cannot cover a wet floor by swapping edges, sources or fork roles', () => {
  for (let i = 0; i < 4; i++) {
    const wet = after(i, 0).level, dry = after(i).level;
    for (const route of flames) {
      for (const flip of [false, true]) {
        const renamed = route.replace(/fire|heat/g, (s) => (s === 'fire') !== flip ? 'light' : 'glass');
        assert(!L.run(wet, draw(wet, renamed)).won, `${i}: ${renamed}`);
      }
    }
    for (const v of [0, 1, 2, 3]) {
      const other = lens(after(v).level);
      for (const route of [other, mirror(other), swapForks(other)])
        assert(!L.run(wet, draw(wet, route)).won);
    }
    const simplified = lens(wet).replace(/(\w+)>thread2?\s+thread2?>(\w+)/g, '$1>$2');
    assert(!L.run(wet, draw(wet, simplified)).won);
    // Known dry symmetry: rotating both edge receivers AND source roles can work
    // for a dry dense wave. Neither exact copy nor the same strategy on wet works.
    const direct = (flip) => flames[i].replace(/fire|heat/g, (s) => (s === 'fire') !== flip ? 'light' : 'glass');
    assert(!L.run(dry, draw(dry, direct(false))).won);
    assert(!L.run(dry, draw(dry, direct(true))).won);
    if (i >= 2) assert(L.run(dry, draw(dry, mirror(direct(true)))).won);
  }
});

test('controls use a new internal split, not merely a different address permutation', () => {
  for (const grip of [0, 1]) for (let i = 0; i < 4; i++) {
    const { level } = after(i, grip);
    const original = lens(level);
    const control = L.next(level, draw(level, original));
    const other = control.level;
    assert(other.control);
    assert.deepEqual(control.edges, []);
    assert.equal(other.variant, grip === 0 && i < 2 ? 4 : 5);
    for (const familiar of [original, mirror(original), swapForks(original), swapThreads(original)])
      assert(!L.run(other, draw(other, familiar)).won);
    const route = lens(other);
    const finished = draw(other, route);
    const outcome = L.run(other, finished);
    assert(outcome.won);
    assert.equal(outcome.result.fork2, other.variant === 4 ? 'glass:thread' : 'light:thread');
    assert.equal(L.next(other, finished), null);
  }
});

test('optional control 6 requires free glass as well as a shared glass core; either split order works', () => {
  const expected = ['glass', 'glass:light', 'glass:thread'];
  for (const grip of [0, 1]) for (let i = 0; i < 4; i++) {
    const { level } = after(i, grip);
    const { level: extra, edges } = L.next(level, draw(level, lens(level)), 6);
    assert.equal(extra.variant, 6);
    assert.deepEqual(extra.goals, expected);
    assert.deepEqual(edges, []);
    const separateThreads = lens(extra);
    const divideGlassThread = 'glass>fork fork>end0 fork>thread thread>fork2 fork2>weave fork2>end2 light>weave weave>end1';
    for (const route of [separateThreads, divideGlassThread]) {
      const graph = draw(extra, route);
      assert.deepEqual(L.run(extra, graph).actual, expected);
      assert(L.run(extra, graph).won);
      assert.equal(L.next(extra, graph, 6), null);
    }
    assert(!L.run(extra, draw(extra, lens(level))).won);
    for (const variant of [4, 5]) assert(!L.run(extra, draw(extra, lens(L.scene(8, grip, variant)))).won);
  }
});
