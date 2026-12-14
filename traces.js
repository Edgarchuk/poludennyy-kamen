'use strict';
// Compatibility for the floor, wall and IV's air filter. No input or saves here.
const traces = (() => {
  function restore() {
    const drawing = storyLoom.waveDrawing();
    if (drawing) return Embers.fromLoom(drawing);
    if (!storyLoom.allowsLegacyWave()) return undefined;
    const legacy = StoryLoom.read(storage, key + ':wave');
    return legacy?.version === 1 && Embers.valid(legacy) ? legacy : undefined;
  }
  function echoes() {
    const loom = storyLoom.echoes();
    const project = ([x, y]) => [x * 0.88 + 20, y * 0.52 + 39];
    const fromLoom = ([x, y]) => project([x, y * 230 / 380]);
    const legacy = StoryLoom.read(storage, key + ':water');
    const path = ThreadPath.usable(legacy) ? legacy : [
      [38, 45],
      [116, 107],
      [233, 53],
      [305, 94],
    ];
    const water = loom.water
      ? ThreadPath.sample(loom.water, 61).map(fromLoom)
      : ThreadPath.sample(path, 61).map(project);
    if (loom.charge)
      return { water, charge: ThreadPath.sample(loom.charge, 4).slice(1).map(fromLoom) };
    const offsets = StoryLoom.read(storage, key + ':pulse');
    const charge = [20, 40, 60].map((n, i) => {
      const offset = offsets?.[i];
      const lag = Number.isFinite(offset) ? Math.max(-1, Math.min(1, offset)) : 0;
      return water[n - Math.round(Math.abs(lag) * 5)];
    });
    return { water, charge };
  }
  return { restore, echoes };
})();
