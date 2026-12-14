'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const S = require('../story-loom');
const L = require('../loom/rules');
const story = vm.runInNewContext(fs.readFileSync(require.resolve('../story.js'), 'utf8') + '\nstory');
const key = 'noon:evening:3';
const labSlots = [
  ['noon:loom:2', '{"index":6}'],
  ['noon:loom:3', '{"index":6,"variant":23}'],
];
const setup = (entries = []) => {
  const data = new Map(entries);
  return { data, getItem: (id) => data.get(id), setItem: (id, value) => data.set(id, value) };
};
const beat = (i) => story.indexOf(S.beats[i]);
const draw = (level, links, ink = [], previous = []) =>
  links.split(' ').reduce((edges, link) => {
    const result = L.connect(level, edges, ...link.split('>'), ink);
    assert.ifError(result.error);
    return result.edges;
  }, previous);
const recipes = [
  'water>thread thread>end0',
  'water>thread thread>fork fork>end0 fork>end1',
  'water>thread thread>fork fire>weave fork>weave weave>end0 fork>end1',
  'fire>thread water>weave thread>weave weave>fork fork>end0 fork>end1',
];
const ink = [
  [87, 292],
  [88, 281],
];
const probes = [
  'water>thread thread>fork fork>end1 fork>weave bolt>weave weave>fork2 fork2>end0 fork2>end2',
  'water>fork fork>end0 fork>weave bolt>fork2 fork2>end2 fork2>thread thread>weave weave>end1',
];
const oldProbes = [
  'water>thread thread>fork fork>weave weave>end0 fork>end1 bolt>fork2 fork2>end2 fork2>weave',
  'water>fork fork>thread thread>weave weave>end1 fork>end0 bolt>fork2 fork2>weave fork2>end2',
];
const corrections = [
  'fork2>end2 fork2>end1 fork>weave thread>weave bolt>fork fork>weave fork>end2',
  'fork>weave water>weave weave>fork fork>end1 water>thread fork2>weave',
];

// Exercise the real insertion boundary and old cursors throughout III–V.
test('legacy cursors migrate only once; all existing trace slots are untouched', () => {
  // Independently pin each insertion to the old bookmark it precedes.
  const insertions = [
    [29, 'pillar-loom'],
    [29, 'i-22-rise'],
    [37, 'i-31-wrap'],
    [37, 'i-31-pull'],
    [49, 'i-43-water'],
    [49, 'i-43-fire'],
  ];
  const inserted = Array.from(story).flatMap((entry, index) => {
    const id = Array.isArray(entry) ? entry[4] : entry === 'pillar-loom' ? entry : null;
    return id ? [[index, id]] : [];
  });
  assert.deepEqual(
    inserted,
    insertions.map(([cursor, id], offset) => [cursor + offset, id]),
  );
  assert.equal(story.length, 205 + insertions.length);
  for (let cursor = 0; cursor < 205; cursor++) {
    const legacy = [
      [key, String(cursor)],
      ...['water', 'weave', 'pulse', 'wave', 'exchange', 'alchemy'].map((id) => [
        `${key}:${id}`,
        JSON.stringify([1, 0, 1]),
      ]),
    ];
    const storage = setup(legacy);
    const progress = S.restore(storage, key, story);
    const expected = cursor + insertions.filter(([before]) => cursor >= before).length;
    assert.equal(progress.page, expected, `legacy bookmark ${cursor}`);
    progress.persist(expected);
    assert.equal(JSON.parse(storage.getItem(S.slot(key))).page, expected);
    assert.equal(S.restore(storage, key, story).page, expected);
    for (const [id, value] of legacy) assert.equal(storage.getItem(id), value);
  }
});

test('both Amir end choices and exact graph/ink carry through reload, I → II and chapter selection', () => {
  for (const grip of [0, 1]) {
    const storage = setup(labSlots);
    let progress = S.restore(storage, key, story);
    for (let i = 0; i <= 3; i++) {
      const level = progress.enter(i).level;
      const links =
        i === 2 && grip ? recipes[2].replace(/end([01])/g, (_, n) => 'end' + (1 - n)) : recipes[i];
      const graph = draw(level, links, ink);
      assert(progress.accept(i, graph));
      if (i < 3) {
        const next = L.next(level, graph);
        assert.deepEqual(progress.enter(i + 1).edges, next.edges);
      }
      if (i === 2) assert.equal(progress.enter(3).level.grip, grip);
    }
    progress.persist(beat(4));
    progress = S.restore(storage, key, story);
    const { level, edges } = progress.enter(4);
    assert.equal(level.grip, grip);
    assert.equal(level.mark, 'Область пробы');
    assert.deepEqual(edges, []);
    assert.equal(level.hint, L.scene(4, grip).task);
    assert.deepEqual(
      level.goals,
      grip ? ['water', 'bolt:water', 'bolt'] : ['water:bolt', 'water:thread', 'water:bolt'],
    );
    assert.equal(level.names.end2, grip ? 'Искра' : 'На пальцах');
    const graph = draw(level, probes[grip], ink);
    progress.saveDraft(4, graph.slice(0, 5));
    progress.persist(beat(4));
    progress = S.restore(storage, key, story);
    assert.deepEqual(progress.enter(4).edges, graph.slice(0, 5));
    assert(progress.accept(4, graph));
    progress.persist(beat(5));
    progress = S.restore(storage, key, story);
    const joint = progress.enter(5);
    assert.deepEqual(joint.edges, graph);
    assert.deepEqual(joint.level.goals, ['water:bolt', 'water:bolt', 'bolt']);
    assert.equal(joint.level.names.end2, 'Искра');
    assert.match(joint.level.hint, grip ? /Сохрани искру/ : /свободная искра/);
    assert(!progress.accept(5, joint.edges));
    assert.deepEqual(progress.enter(5).edges, graph);
    const charge = grip
      ? ['bolt', 'fork2', 'thread', 'weave', 'end1']
      : ['bolt', 'weave', 'fork2', 'end0'];
    assert.deepEqual(
      progress.echoes().charge,
      charge.flatMap((id, i) => (i ? [...ink, level.points[id]] : [level.points[id]])),
    );
    const revised = draw(joint.level, corrections[grip], [], joint.edges);
    assert(progress.accept(5, revised));
    progress.persist(beat(5) + 1);
    progress = S.restore(storage, key, story);
    const { points } = joint.level;
    assert.deepEqual(
      progress.path(5, 'end2', 'bolt'),
      grip
        ? [points.bolt, ...ink, points.fork2, ...ink, points.end2]
        : [points.bolt, points.fork, points.end2],
    );
    assert.deepEqual(
      progress.path(5, 'end0', 'water'),
      grip
        ? [points.water, points.thread, ...ink, points.weave, points.fork, ...ink, points.end0]
        : [points.water, ...ink, points.thread, points.weave, ...ink, points.fork2, ...ink, points.end0],
    );
    assert.deepEqual(progress.echoes().water[1], ink[0]);
    for (const [id, saved] of labSlots) assert.equal(storage.getItem(id), saved);
    progress.startChapter(1);
    assert.equal(progress.enter(4).level.grip, grip);
    assert.deepEqual(progress.enter(5).edges, []);
    progress.startChapter(0);
    assert.equal(progress.enter(4).level.mark, 'Область пробы');
    assert.deepEqual(progress.enter(1).edges, []);
  }
});

test('direct II and corrupted drafts stay playable without inventing a past choice', () => {
  for (const draft of [
    null,
    { index: 4, edges: [{ from: 'water', to: 'water', ink }] },
    { index: 4, edges: [null] },
    { index: 4, edges: [{ from: 'water', to: 'thread', ink: [[361, 50]] }] },
  ]) {
    const storage = setup([
      [S.slot(key), JSON.stringify({ page: beat(4), done: [null, null, {}, null], draft })],
    ]);
    const progress = S.restore(storage, key, story);
    const { level, edges } = progress.enter(4);
    assert.equal(progress.page, beat(4));
    assert.deepEqual(edges, []);
    assert.equal(level.grip, 1);
    assert.equal(level.mark, 'Область пробы');
    assert.deepEqual(level.goals, ['water', 'bolt:water', 'bolt']);
    assert.equal(progress.echoes().charge, undefined);
    progress.startChapter(1);
    assert(!progress.accept(4, []));
    assert(!progress.accept(4, draw(level, oldProbes[1])));
    assert(progress.accept(4, draw(level, probes[1])));
    const joint = progress.enter(5);
    assert(progress.accept(5, draw(joint.level, corrections[1], [], joint.edges)));
  }
  const storage = setup([
    [key, '73'],
    [S.slot(key), '{'],
  ]); // Legacy bookmark for density.
  assert.equal(S.restore(storage, key, story).page, beat(5));
});

test('v2/v3 saves keep bookmarks and draft ink, but only v4-valid results carry into the joint spell', () => {
  for (const version of [2, 3]) {
    const oldSlot = S.slot(key, version);
    for (const grip of [0, 1]) {
      const approach = grip ? recipes[2].replace(/end([01])/g, (_, n) => 'end' + (1 - n)) : recipes[2];
      const done = recipes.map((route, i) => draw(L.scene(i, 0), i === 2 ? approach : route, ink));
      const stillValid = version === 3 && grip === 1;
      const oldGraph = draw(L.scene(4, grip), stillValid ? probes[1] : oldProbes[grip], ink);
      done.push(oldGraph);
      const oldRecord = JSON.stringify({ page: beat(5), done });
      const storage = setup([[oldSlot, oldRecord]]);
      const progress = S.restore(storage, key, story);
      assert.equal(progress.page, beat(5));
      assert.equal(progress.enter(4).level.grip, grip);
      assert.deepEqual(progress.enter(5).edges, stillValid ? oldGraph : []);
      assert.equal(!!progress.echoes().charge, stillValid);
      progress.persist(beat(5));
      assert.equal(S.restore(storage, key, story).page, beat(5));
      if (version === 2) assert.equal(storage.getItem(oldSlot), oldRecord);
      const draft = { index: 4, edges: oldGraph };
      const paused = setup([
        [oldSlot, JSON.stringify({ page: beat(4), done: done.slice(0, 4), draft })],
      ]);
      assert.deepEqual(S.restore(paused, key, story).enter(4).edges, oldGraph);
    }
  }
});
