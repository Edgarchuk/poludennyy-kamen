'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const L = require('../loom/rules');

function draw(level, strokes, previous = []) {
  return strokes.split(' ').reduce((edges, stroke) => {
    const [from, to] = stroke.split('>');
    const change = L.connect(level, edges, from, to);
    assert(!change.error, `${stroke}: ${change.error}`);
    return change.edges;
  }, previous);
}
test('water reaches the fingers in the actual shape, not just because all signs were visited', () => {
  const s = L.scene(0);
  for (const [route, want] of [
    ['water>end0', 'water'],
    ['water>orb orb>end0', 'water:orb'],
    ['water>orb orb>thread thread>end0', 'lost'],
    ['water>thread thread>end0', 'water:thread'],
  ]) {
    const e = draw(s, route),
      out = L.run(s, e);
    assert.deepEqual(out.actual, [want]);
    assert.equal(out.won, want === 'water:thread');
    assert.equal(!!L.next(s, e), out.won);
  }
  const second = L.scene(1);
  assert.deepEqual(L.run(second, draw(second, 'water>fork fork>thread thread>end0 fork>end1')).actual, [
    'water:thread',
    'water',
  ]);
});
const swapForks = (route) => route.replace(/\bfork(2)?\b/g, (_, right) => (right ? 'fork' : 'fork2'));
const probes = [
  'water>thread thread>fork fork>end1 fork>weave bolt>weave weave>fork2 fork2>end0 fork2>end2',
  'water>fork fork>end0 fork>weave bolt>fork2 fork2>end2 fork2>thread thread>weave weave>end1',
];
const proofGoals = [
  ['water:bolt', 'water:thread', 'water:bolt'],
  ['water', 'bolt:water', 'bolt'],
];

test('chapter I transfers the selected end, not its last spell, into the probe', () => {
  const amir = L.scene(2);
  const fireThread = 'fire>thread water>weave thread>weave weave>fork fork>end0 fork>end1';
  for (let i = 0; i < 2; i++) {
    const near = 'end' + i,
      far = 'end' + (1 - i);
    const grip = draw(amir, `water>thread thread>fork fire>weave fork>weave weave>${near} fork>${far}`);
    const counter = L.next(amir, grip);
    assert.deepEqual(counter.edges, grip);
    assert(!L.run(counter.level, grip).won);
    assert(
      !L.run(
        counter.level,
        draw(counter.level, fireThread.replace('fire>thread water>weave', 'water>thread fire>weave')),
      ).won,
    );
    const probe = L.next(counter.level, draw(counter.level, fireThread));
    assert.equal(probe.level.grip, i);
    assert.deepEqual(probe.edges, []);
    assert.deepEqual(probe.level.goals, proofGoals[i]);
    assert.equal(probe.level.names.end2, i ? 'Искра' : 'На пальцах');
  }
});

test('neither old probe shortcut transfers: independent source forks cannot give two contacts', () => {
  const incoming = ['water>fork', 'fork>weave', 'bolt>fork2', 'fork2>weave'];
  for (const grip of [0, 1]) {
    const level = L.scene(4, grip);
    for (const woven of level.ends) {
      for (const plainWater of level.ends.filter((id) => id !== woven)) {
        const spark = level.ends.find((id) => id !== woven && id !== plainWater);
        const base = [...incoming, `weave>${woven}`, `fork>${plainWater}`, `fork2>${spark}`];
        // v2 tries the first two edges; v3 tries the first and fourth. Check every edge,
        // and allow arbitrary permutations of the three recipients and both forks.
        for (const edge of base) {
          const [from, to] = edge.split('>');
          const route = base
            .map((link) => (link === edge ? `${from}>thread thread>${to}` : link))
            .join(' ');
          const wins = grip === 1 && edge === 'fork2>weave' && woven === 'end1' && plainWater === 'end0';
          for (const links of [route, swapForks(route)]) {
            assert.equal(L.run(level, draw(level, links)).won, wins, `${grip}: ${links}`);
          }
        }
      }
    }
  }
});

test('splitting after the weave serves two palm contacts but delivers a weave, not a free crest spark', () => {
  const crest = L.scene(4, 1);
  const route = probes[0].replace(/end([01])/g, (_, n) => 'end' + (1 - n));
  const out = L.run(crest, draw(crest, route));
  assert.deepEqual(out.actual, ['water:thread', 'water:bolt', 'water:bolt']);
  assert(!out.won);
});

test('the joint spell needs a new bolt split from the palm and the opposite core from the crest', () => {
  for (const grip of [0, 1]) {
    for (const arrange of [(s) => s, swapForks]) {
      const probe = L.scene(4, grip);
      const graph = draw(probe, arrange(probes[grip]));
      assert.deepEqual(L.run(probe, graph).actual, proofGoals[grip]);
      const { level, edges } = L.next(probe, graph);
      assert.equal(level.names.end2, 'Искра');
      assert.deepEqual(edges, graph);
      assert(!L.run(level, edges).won);
      const mirror = arrange(probes[grip]).replace(/end([01])/g, (_, n) => 'end' + (1 - n));
      assert(!L.run(level, draw(level, mirror)).won);
      const redirect = grip ? 'fork>weave water>weave weave>fork fork>end1' : 'fork2>end2 fork2>end1';
      const wider = draw(level, arrange(redirect), edges);
      const woven = proofGoals[grip][grip];
      assert.deepEqual(L.run(level, wider).actual, [woven, woven, grip ? 'bolt' : undefined]);
      assert(!L.run(level, wider).won);
      if (grip) {
        const flipOnly = 'fork2>thread fork>weave fork>thread fork2>weave';
        const changedCore = draw(level, arrange(flipOnly), edges);
        assert.deepEqual(L.run(level, changedCore).actual, ['water', 'water:bolt', 'bolt']);
        assert(!L.run(level, changedCore).won);
      }
      const fix = grip
        ? 'water>thread fork2>weave'
        : 'fork>weave thread>weave bolt>fork fork>weave fork>end2';
      const joint = draw(level, arrange(fix), wider);
      assert.deepEqual(L.run(level, joint).actual, ['water:bolt', 'water:bolt', 'bolt']);
      assert(L.run(level, joint).won);
      assert(!L.run(probe, joint).won);
    }
  }
});
test('a sign cannot be its own input, and redrawing one strand preserves unrelated ink', () => {
  const s = L.scene(6);
  const initial = L.connect(s, [], 'water', 'thread', [[79, 300]]).edges;
  const e = draw(s, 'thread>fork fork>weave weave>fork2', initial);
  assert(L.connect(s, e, 'fork2', 'fork').error);
  assert(L.connect(s, e, 'end0', 'water').error);
  const removed = L.connect(s, e, 'fork', 'weave');
  assert(removed.removed);
  assert.equal(removed.edges.length, e.length - 1);
  assert.deepEqual(removed.edges[0].ink, [[79, 300]]);
  assert(!L.run(s, removed.edges).won);
});
test('the old pair-and-single recipe still covers the first 12 variants, but no three-distinct target', () => {
  const oldTypes = [
    ['water:bolt', 'water:thread'],
    ['water:thread', 'water:bolt'],
    ['bolt:water', 'bolt:thread'],
    ['bolt:thread', 'bolt:water'],
  ];
  for (let variant = 0; variant < L.variantCount; variant++) {
    const s = L.scene(6, 0, variant),
      solutions = [];
    if (variant < 12) {
      const [single, pair] = oldTypes[Math.floor(variant / 3)];
      assert.deepEqual(
        s.goals,
        s.ends.map((_, i) => (i === variant % 3 ? single : pair)),
      );
    }
    for (const core of ['water', 'bolt'])
      for (const pair of [true, false])
        for (const index of [0, 1, 2])
          for (const fork of ['fork', 'fork2']) {
            const split = fork === 'fork' ? 'fork2' : 'fork',
              outer = core === 'water' ? 'bolt' : 'water';
            const [a, b] = s.ends.filter((_, i) => i !== index);
            const pattern =
              `${core}>thread ${outer}>weave thread>${fork} ${fork}>weave ` +
              (pair ? `${fork}>end${index} weave>${split}` : `weave>end${index} ${fork}>${split}`) +
              ` ${split}>${a} ${split}>${b}`;
            if (L.run(s, draw(s, pattern)).won) {
              solutions.push(pattern);
              assert(L.run(s, draw(s, pattern.split(' ').reverse().join(' '))).won);
            }
          }
    assert.equal(solutions.length, variant < 12 ? 2 : 0, `variant ${variant}`);
  }
});

test('both cores of the three-distinct patterns are playable in every permutation and survive reload', () => {
  const seen = { 'water:bolt': new Set(), 'bolt:water': new Set() };
  assert.equal(L.variantCount, 24);
  for (let variant = 12; variant < L.variantCount; variant++) {
    const s = L.scene(6, 0, variant);
    assert.equal(new Set(s.goals).size, 3);
    assert.equal(new Set(s.ends.map((id) => s.names[id])).size, 3);
    const drop = s.ends[s.goals.indexOf('water')];
    const spark = s.ends[s.goals.indexOf('bolt')];
    const woven = s.ends.find((id) => id !== drop && id !== spark);
    assert(drop && spark && woven);
    const pair = s.goals[s.ends.indexOf(woven)];
    const base = `water>fork fork>${drop} bolt>fork2 fork2>${spark} weave>${woven} thread>weave`;
    const waterCore = 'fork>thread fork2>weave';
    const boltCore = 'fork2>thread fork>weave';
    seen[pair].add([drop, spark, woven].join(','));
    for (const arrange of [(s) => s, swapForks]) {
      const edges = draw(s, arrange(base + ' ' + (pair === 'water:bolt' ? waterCore : boltCore)));
      const restored = L.restorePractice(
        JSON.parse(JSON.stringify({ index: 6, grip: 0, variant, edges })),
      );
      assert.deepEqual(restored, { level: s, edges });
      assert(L.run(restored.level, restored.edges).won);
      const inverted = draw(s, arrange(base + ' ' + (pair === 'water:bolt' ? boltCore : waterCore)));
      const wrong = L.run(s, inverted);
      assert(!wrong.won);
      assert.equal(wrong.actual[s.ends.indexOf(drop)], 'water');
      assert.equal(wrong.actual[s.ends.indexOf(spark)], 'bolt');
      assert.notEqual(wrong.actual[s.ends.indexOf(woven)], pair);
    }
  }
  for (const permutations of Object.values(seen)) assert.equal(permutations.size, 6);
});

test('random workshop entry covers the new range; another pattern never repeats, and saves validate bounds', () => {
  const all = Array.from({ length: L.variantCount }, (_, i) => i);
  const samples = (n) => Array.from({ length: n }, (_, i) => (i + 0.5) / n);
  assert.deepEqual(
    samples(all.length).map((sample) => L.randomVariant(undefined, sample)),
    all,
  );
  for (const previous of all) {
    const next = samples(all.length - 1).map((sample) => L.randomVariant(previous, sample));
    assert.deepEqual(
      next.sort((a, b) => a - b),
      all.filter((i) => i !== previous),
    );
  }
  const oldSave = { index: 6, grip: 0, variant: 11, edges: [] };
  assert.deepEqual(L.restorePractice(oldSave), { level: L.scene(6, 0, 11), edges: [] });
  for (const variant of [-1, L.variantCount, 1.5, '12']) {
    assert.equal(L.restorePractice({ ...oldSave, variant }), null);
  }
});
