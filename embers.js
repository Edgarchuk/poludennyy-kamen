'use strict';
// A spell is stored as a short score, not a screenshot. Replaying a score
// reconstructs both the main wake and its three off-axis burns on the floor.
const Embers = (() => {
  const path = typeof module === 'undefined' ? ThreadPath : require('./thread-path.js');
  const clamp = (n, low, high) => Math.min(high, Math.max(low, n));
  const origin = [180, 141];
  const validPoint = (p) =>
    Array.isArray(p) &&
    p.length === 2 &&
    p.every(Number.isFinite) &&
    p[0] >= 0 &&
    p[0] <= 360 &&
    p[1] >= 0 &&
    p[1] <= 230;
  function cast(points, ms) {
    if (!Array.isArray(points) || !points.every(validPoint) || points.length < 2 || !Number.isFinite(ms))
      return null;
    if (path.distance(points[0], points.at(-1)) < 90) return null;
    // Interpolation on an edge can overshoot by a few ULPs.
    const line = path.sample(points, 32).map(([x, y]) => [clamp(x, 0, 360), clamp(y, 0, 230)]);
    return { version: 1, line, ms: clamp(Math.round(ms), 100, 1800), found: 0 };
  }
  function valid(record) {
    return (
      record?.version === 1 &&
      Array.isArray(record.line) &&
      record.line.length === 32 &&
      record.line.every(validPoint) &&
      path.distance(record.line[0], record.line.at(-1)) >= 89.99 &&
      Number.isInteger(record.ms) &&
      record.ms >= 100 &&
      record.ms <= 1800 &&
      Number.isInteger(record.found) &&
      record.found >= 0 &&
      record.found <= 7
    );
  }
  function project({ line, ms }) {
    const [x, y] = line[0],
      [u, v] = line.at(-1);
    const span = Math.hypot(u - x, v - y);
    const speed = clamp(path.length(line) / ms, 0, 1);
    const bend = clamp((path.length(line) / span - 1) * 1.8, 0, 1);
    const lean = clamp((u - x) / 380 + (u + x - 360) / 490, -1, 1);
    const scatter = 0.18 + speed * 0.4 + bend * 0.42;
    // Hand motion is projected forward into the room. Keep the rear mark
    // separate from the two lateral marks even at maximum deflection.
    const head = [180 + lean * 115, 64 - speed * 25 + (v - y) * 0.06];
    const wake = line.map(([px, py], i) => {
      const t = i / (line.length - 1);
      const [a, b] = path.lerp(origin, head, t);
      return [a + clamp((px - x - (u - x) * t) * 0.35, -38, 38), b + (py - y - (v - y) * t) * 0.12];
    });
    const marks = [
      [99 - scatter * 58 + lean * 15, 127 - lean * 34 - bend * 20],
      [261 + scatter * 58 + lean * 15, 127 + lean * 34 - bend * 20],
      [180 - lean * 41 + (line[16][1] - 115) * 0.16, 183 + scatter * 22],
    ];
    return { wake, marks, head, scatter, speed, origin, lean };
  }
  function locate(map, point) {
    return map.marks.findIndex((p) => path.distance(p, point) <= 27);
  }
  return { cast, valid, project, locate };
})();
if (typeof module !== 'undefined') module.exports = Embers;
