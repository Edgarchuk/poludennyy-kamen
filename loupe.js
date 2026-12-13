'use strict';
// The glass, the grip and the traces share floor coordinates (360 x 230).
// The extra canvas below the boards leaves room to hold the last row.
const Loupe = (() => {
  const geometry = typeof module === 'undefined' ? ThreadPath : require('./thread-path.js');
  const lift = 102,
    inset = 16,
    height = 358,
    radius = 42;
  const grip = ([x, y]) => [x, y + lift];
  const clamp = ([x, y]) => [Math.min(330, Math.max(30, x)), Math.min(207, Math.max(26, y))];
  function grab(point, center) {
    const handle = grip(center);
    const held = geometry.distance(point, handle) <= 29;
    return {
      point,
      held,
      offset: held
        ? [
            Math.max(-15, Math.min(15, center[0] - point[0])),
            Math.min(12 - lift, Math.max(-lift - 12, center[1] - point[1])),
          ]
        : [0, -lift],
    };
  }
  function move(drag, point) {
    return clamp([point[0] + drag.offset[0], point[1] + drag.offset[1]]);
  }
  // Project the turn of Amir’s wrist onto each fork. Long lateral escapes
  // can curve back; the shorter return has a single hook near its tip.
  function paths(map) {
    return map.marks.map((end, i) => {
      const [x, y] = map.origin;
      const len = geometry.distance(map.origin, end);
      const angle = Math.atan2(end[1] - y, end[0] - x);
      const curve = (i === 0 ? 1 : -1) * (0.13 + map.scatter * 0.17);
      const line = Array.from({ length: 41 }, (_, j) => {
        const t = j / 40,
          s = Math.sin(t * Math.PI);
        const [a, b] = geometry.lerp(map.origin, end, t);
        const turn =
          curve * len * s * (1 + 0.28 * Math.cos(6 * t + map.lean * 3)) + s * Math.sin(j * 2.2) * 2;
        return [a - turn * Math.sin(angle), b + turn * Math.cos(angle)];
      });
      return geometry.sample(line, Math.max(5, Math.ceil(geometry.length(line) / 13) + 1));
    });
  }
  function progress(record, paths) {
    return paths.map((line, i) => {
      if (record.found & (1 << i)) return line.length - 1;
      const n = record.survey?.[i];
      return Number.isInteger(n) && n >= 0 && n < line.length - 1 ? n : 0;
    });
  }
  // Only light next to the exposed part conducts. Jumping straight to an
  // isolated scorch does not discover what produced it.
  function scan(lines, steps, point) {
    return lines.map((line, i) => {
      let n = steps[i];
      while (n + 1 < line.length && geometry.distance(point, line[n + 1]) <= 22) n++;
      return n;
    });
  }
  function found(lines, steps) {
    return lines.reduce((bits, line, i) => (steps[i] === line.length - 1 ? bits | (1 << i) : bits), 0);
  }
  return { grip, clamp, grab, move, paths, progress, scan, found, inset, height, radius };
})();
if (typeof module !== 'undefined') module.exports = Loupe;
