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
    if (record?.version === 2) {
      const { actual, profiles } = record;
      if (!Array.isArray(actual) || actual.length !== 3 || actual[1] !== 'fire:heat' ||
          !Array.isArray(profiles) || profiles.length !== 3) return false;
      const pair = [actual[0], actual[2]];
      const known = (a, b) => pair.includes(a) && pair.includes(b);
      return (known('fire:heat', 'fire:thread') || known('fire', 'heat')) &&
        profiles.every((row) => Array.isArray(row) && row.length === 25 && row.every((p) =>
          Array.isArray(p) && p.length === 2 && p.every(Number.isFinite) &&
          Math.abs(p[0]) <= 25 && Math.abs(p[1]) <= 17));
    }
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
  // Geometry comes from executed branches, sampled by distance, not time.
  // The three profiles stay in front for the cast; aftermath marks are separate.
  function fromLoom({ actual, paths }) {
    const bendAt = (route) => {
      const points = path.sample(route, 25);
      const [a, b] = [points[0], points.at(-1)];
      return points.map(([x, y], i) => {
        const [u, v] = path.lerp(a, b, i / (points.length - 1));
        return [clamp((x - u) * 0.19, -25, 25), clamp((y - v) * 0.14, -17, 17)];
      });
    };
    const profiles = paths.map((row) => {
      const shifts = row.map(bendAt);
      return shifts[0].map((_, i) => shifts.reduce(([x, y], points) =>
        [x + points[i][0] / shifts.length, y + points[i][1] / shifts.length], [0, 0]));
    });
    return { version: 2, actual: actual.slice(), profiles };
  }
  function projectLoom({ actual, profiles }) {
    const wide = actual.includes('fire:thread');
    const heavyEdge = actual[0] === 'fire:heat' || actual[0] === 'fire' ? -1 : 1;
    const centreBend = profiles[1][12][0];
    const lean = clamp(heavyEdge * 0.43 + centreBend / 120, -0.75, 0.75);
    const scatter = wide ? 0.70 : 0.44;
    const speed = wide ? 0.60 : 0.53;
    const head = [180 + lean * 42, wide ? 53 : 42];
    const wake = Array.from({ length: 32 }, (_, i) => {
      const t = i / 31;
      const [dx, dy] = profiles[1][Math.round(24 * t)];
      const [x, y] = path.lerp(origin, head, t);
      return [x + dx, y + dy];
    });
    const span = wide ? 112 : 77;
    const front = profiles.map((profile, i) => ({
      material: actual[i],
      line: profile.map(([dx, dy], j) => {
        const t = j / 24;
        return [180 + ((i - 1) + t - 0.5) * span * (0.6 + 0.4 * t) + dx,
          head[1] + Math.abs(i - 1) * 20 + 15 * (1 - t) + dy];
      }),
    }));
    const marks = [
      [92 - 51 * scatter + profiles[0][13][0], 123 + 23 * lean + profiles[0][13][1]],
      [268 + 51 * scatter + profiles[2][13][0], 123 - 23 * lean + profiles[2][13][1]],
      [180 - lean * 48 + profiles[1][8][0], 185 + scatter * 19 + profiles[1][8][1]],
    ];
    return { wake, marks, head, scatter, speed, origin, lean, front };
  }
  function project(record) {
    if (record.version === 2) return projectLoom(record);
    const { line, ms } = record;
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
  return { cast, valid, project, locate, fromLoom };
})();
if (typeof module !== 'undefined') module.exports = Embers;
