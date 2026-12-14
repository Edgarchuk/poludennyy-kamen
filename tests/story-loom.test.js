'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const S = require('../story-loom');
const L = require('../loom/rules');
const Embers = require('../embers');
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
    const shifted = cursor + insertions.filter(([before]) => cursor >= before).length;
    const expected = shifted === story.indexOf('lens') + 1 ? shifted - 1 : shifted;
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

const waveIndex = 6, lensIndex = 7;
const wide = 'fire>thread thread>fork fork>weave fork>end2 heat>weave weave>fork2 fork2>end0 fork2>end1';
const tight = 'fire>fork fork>end0 fork>thread thread>weave heat>fork2 fork2>end2 fork2>weave weave>end1';
const lensFallback = 'light>fork fork>end0 fork>weave glass>fork2 fork2>end2 fork2>thread thread>weave weave>end1';
const mirrored = (route) => route.replace(/end([02])/g, (_, n) => 'end' + (2 - Number(n)));

test('all v2/v3 and current bookmarks preserve the book order, with exactly one lens migration', () => {
  const lens = story.indexOf('lens');
  assert.equal(story.length, 211);
  assert.equal(story[lens - 1][0], 'bangle');
  assert.equal(story[lens + 1][0], 'crouch');
  assert.equal(story[lens + 2][0], 'charred');
  assert.equal(S.beats[waveIndex], 'wave');
  assert.equal(S.beats[lensIndex], 'lens');
  for (const version of [2, 3]) for (let cursor = 0; cursor < story.length; cursor++) {
    const storage = setup([[S.slot(key, version), JSON.stringify({ page: cursor })]]);
    const initial = S.restore(storage, key, story);
    assert.equal(initial.page, cursor === lens + 1 ? lens : cursor, `${version}:${cursor}`);
    initial.persist(cursor);
    assert.equal(S.restore(storage, key, story).page, cursor, `current:${cursor}`);
  }
});

test('III restores exactly the actual wave and optics ink; chapter replay forgets later drawings', () => {
  for (const grip of [0, 1]) for (const [variant, route] of [wide, mirrored(wide), tight, mirrored(tight)].entries()) {
    const old = JSON.stringify(Embers.cast([[20, 115], [310, 73]], 320));
    const storage = setup([[key + ':wave', old], ...labSlots]);
    let progress = S.restore(storage, key, story);
    assert(progress.allowsLegacyWave());
    for (let i = 0; i < recipes.length; i++) {
      const links = i === 2 && grip ? recipes[2].replace(/end([01])/g, (_, n) => 'end' + (1 - n)) : recipes[i];
      assert(progress.accept(i, draw(progress.enter(i).level, links, ink)));
    }
    const { level: probe } = progress.enter(4);
    assert(progress.accept(4, draw(probe, probes[grip], ink)));
    const joint = progress.enter(5);
    assert(progress.accept(5, draw(joint.level, corrections[grip], [], joint.edges)));
    const amir = progress.enter(waveIndex);
    assert.equal(amir.level.index, 7);
    assert.equal(amir.level.grip, grip);
    assert.deepEqual(amir.edges, []);
    const graph = draw(amir.level, route, ink);
    progress.saveDraft(waveIndex, graph.slice(0, 2));
    progress.persist(beat(waveIndex));
    progress = S.restore(storage, key, story);
    assert.deepEqual(progress.enter(waveIndex).edges, graph.slice(0, 2));
    assert(progress.accept(waveIndex, graph));
    const drawing = progress.waveDrawing();
    const projection = Embers.fromLoom(drawing);
    assert(Embers.valid(projection));
    assert.deepEqual(drawing.actual, L.run(amir.level, graph).actual);
    assert(drawing.paths.flat(2).some((p) => Array.isArray(p) && p[0] === ink[0][0]));
    const lisa = progress.enter(lensIndex);
    assert.equal(lisa.level.index, 8);
    assert.deepEqual(lisa.level, L.scene(8, grip, variant));
    assert.deepEqual(lisa.edges, []);
    const optical = draw(lisa.level, 'light>fork fork>weave', ink);
    progress.saveDraft(lensIndex, optical);
    progress.persist(beat(lensIndex));
    const record = JSON.parse(storage.getItem(S.slot(key)));
    assert.deepEqual(record.done[waveIndex], graph);
    record.variant = 6; // Never affects the derived surface.
    storage.setItem(S.slot(key), JSON.stringify(record));
    progress = S.restore(storage, key, story);
    assert.deepEqual(progress.waveDrawing(), drawing);
    assert.deepEqual(Embers.fromLoom(progress.waveDrawing()), projection);
    assert.deepEqual(progress.enter(lensIndex), { level: lisa.level, edges: optical });
    assert.equal(progress.allowsLegacyWave(), false);
    for (const chapter of [2, 1, 0]) {
      progress.startChapter(chapter);
      assert.equal(progress.waveDrawing(), null);
      assert.deepEqual(progress.enter(lensIndex), { level: L.scene(8, 1, 2), edges: [] });
      if (chapter === 2) assert.equal(progress.enter(waveIndex).level.grip, grip);
      if (chapter === 0) assert.equal(progress.enter(waveIndex).level.grip, 1);
    }
    progress.persist(beat(waveIndex));
    assert.equal(S.restore(storage, key, story).allowsLegacyWave(), false);
    assert.equal(storage.getItem(key + ':wave'), old);
    for (const [id, value] of labSlots) assert.equal(storage.getItem(id), value);
  }
});

test('direct or corrupt lens uses a dry tight fallback, without reusing stale optics or the old gesture', () => {
  const blocked = { getItem() { throw Error('blocked'); }, setItem() { throw Error('blocked'); } };
  const noStorage = S.restore(blocked, key, story);
  assert.deepEqual(noStorage.enter(lensIndex), { level: L.scene(8, 1, 2), edges: [] });
  const lens = noStorage.enter(lensIndex).level;
  assert(noStorage.accept(lensIndex, draw(lens, lensFallback, ink)));
  assert.doesNotThrow(() => noStorage.persist(beat(lensIndex) + 1));
  const storage = setup();
  let progress = S.restore(storage, key, story);
  const model = progress.enter(waveIndex).level;
  assert(progress.accept(waveIndex, draw(model, wide, ink)));
  progress.saveDraft(lensIndex, draw(lens, 'light>fork', ink));
  progress.persist(beat(lensIndex));
  const record = JSON.parse(storage.getItem(S.slot(key)));
  record.done[waveIndex].pop();
  storage.setItem(S.slot(key), JSON.stringify(record));
  progress = S.restore(storage, key, story);
  assert.equal(progress.page, beat(lensIndex));
  assert.deepEqual(progress.enter(lensIndex), { level: L.scene(8, 1, 2), edges: [] });
  assert.equal(progress.waveDrawing(), null);
  assert.equal(progress.allowsLegacyWave(), false);
  assert(progress.accept(lensIndex, draw(lens, lensFallback, ink)));
  progress.persist(beat(lensIndex) + 1);
  const after = S.restore(storage, key, story);
  assert.equal(after.page, beat(lensIndex) + 1);
  assert.equal(after.waveDrawing(), null);
});

test('reading gets only won optical marks, in floor order through mirror, water and reload', () => {
  const wetLens = 'glass>thread thread>weave light>fork fork>weave fork>thread2 thread2>fork2 fork2>end0 fork2>end2 weave>end1';
  for (const [waveRoute, lensRoute, expected] of [
    [wide, wetLens, ['water:thread', 'fire:heat', 'fire:thread']],
    [mirrored(wide), wetLens, ['fire:thread', 'fire:heat', 'water:thread']],
    [null, lensFallback, ['fire', 'fire:heat', 'heat']],
  ]) {
    const storage = setup();
    let progress = S.restore(storage, key, story);
    if (waveRoute) {
      assert(progress.accept(2, draw(progress.enter(2).level, recipes[2])));
      assert(progress.accept(waveIndex, draw(progress.enter(waveIndex).level, waveRoute)));
    }
    const { level } = progress.enter(lensIndex);
    const links = draw(level, lensRoute);
    progress.saveDraft(lensIndex, links);
    assert.equal(progress.opticalMarks(), null);
    assert(progress.accept(lensIndex, links));
    assert.deepEqual(progress.opticalMarks(), expected);
    progress.opticalMarks().reverse();
    progress.persist(beat(lensIndex) + 2);
    progress = S.restore(storage, key, story);
    assert.deepEqual(progress.opticalMarks(), expected);
    progress.startChapter(2);
    assert.equal(progress.opticalMarks(), null);
  }
});

test('new Embers projection is deterministic and depends on front, mirror and ink', () => {
  const mapOf = (route, stroke = []) => {
    const progress = S.restore(setup(), key, story);
    assert(progress.accept(waveIndex, draw(progress.enter(waveIndex).level, route, stroke)));
    return Embers.project(Embers.fromLoom(progress.waveDrawing()));
  };
  const broad = mapOf(wide);
  assert.deepEqual(broad, mapOf(wide));
  assert.deepEqual(broad, mapOf(wide.split(' ').reverse().join(' ')));
  assert.notDeepEqual(broad.front, mapOf(wide, ink).front);
  assert.notDeepEqual(broad.marks, mapOf(wide, ink).marks);
  assert.notEqual(Math.sign(broad.lean), Math.sign(mapOf(mirrored(wide)).lean));
  assert.notEqual(broad.scatter, mapOf(tight).scatter);
  assert.equal(broad.front.filter((v) => v.material === 'fire:heat').length, 2);
});
