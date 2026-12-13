'use strict';
// Geometry lives in the SVG viewBox, independently of screen size and pointer sample rate.
const ThreadPath = (() => {
  const distance = ([x, y], [a, b]) => Math.hypot(x - a, y - b);
  const length = (path) => path.slice(1).reduce((sum, p, i) => sum + distance(path[i], p), 0);
  const lerp = ([x, y], [a, b], t) => [x + (a - x) * t, y + (b - y) * t];

  function sample(path, count) {
    const step = length(path) / (count - 1);
    let i = 0,
      offset = 0;
    return Array.from({ length: count }, (_, k) => {
      while (i < path.length - 1) {
        const segment = distance(path[i], path[i + 1]);
        if (segment && k * step <= offset + segment)
          return lerp(path[i], path[i + 1], (k * step - offset) / segment);
        offset += segment;
        i++;
      }
      return path.at(-1);
    });
  }
  function usable(path) {
    if (
      !Array.isArray(path) ||
      path.length < 2 ||
      path.length > 1024 ||
      !path.every(
        (p) =>
          Array.isArray(p) &&
          p.length === 2 &&
          p.every(Number.isFinite) &&
          p[0] >= 0 &&
          p[0] <= 360 &&
          p[1] >= 0 &&
          p[1] <= 230,
      )
    )
      return false;
    const xs = path.map((p) => p[0]),
      ys = path.map((p) => p[1]);
    return (
      length(path) <= 1500 &&
      length(path) >= 110 &&
      Math.hypot(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)) >= 90
    );
  }

  // Incremental discrete Fréchet corridor. Keep all possible positions on the
  // thread at crossings, but never let a sample jump over a bend or a loop.
  function corridor(path, radius) {
    const reachable = new Uint8Array(path.length);
    reachable[0] = 1;
    return (p) => {
      let previous = 0,
        any = false;
      for (let j = 0; j < path.length; j++) {
        const old = reachable[j];
        reachable[j] = (old || previous || reachable[j - 1]) && distance(path[j], p) <= radius ? 1 : 0;
        if (reachable[j]) any = true;
        previous = old;
      }
      return !any ? -1 : reachable.at(-1);
    };
  }
  function matcher(path, radius = 22) {
    const target = sample(path, Math.min(512, Math.ceil(length(path) / 5) + 1));
    const forward = corridor(target, radius),
      backward = corridor([...target].reverse(), radius);
    let last,
      travelled = 0;
    const result = { error: null, complete: false, reverse: false };
    function push(p) {
      if (result.error) return result;
      const span = last ? distance(last, p) : 0;
      const steps = Math.max(1, Math.ceil(span / 5));
      for (let i = 1; i <= steps; i++) {
        const q = last ? lerp(last, p, i / steps) : p;
        const a = forward(q),
          b = backward(q);
        if (a < 0 && b < 0) {
          result.error = last ? 'outside' : 'start';
          result.at = q;
          result.complete = false;
          return result;
        }
        travelled += span / steps;
        result.complete = !!(a === 1 || b === 1) && travelled >= lengthNeeded;
        result.reverse = b === 1 && a !== 1;
      }
      last = p;
      return result;
    }
    // Tiny hand tremors can add a lot of length without changing the shape.
    const lengthNeeded = length(sample(path, 32)) * 0.65;
    return { push, result };
  }
  function impact(water, fire) {
    const a = sample(water, 96),
      b = sample(fire, 96);
    const error = a.reduce((n, p, i) => n + distance(p, b[i]), 0) / a.length;
    return {
      power: Math.min(1.38, 0.66 + length(water) / 980 + error / 70),
      drift: Math.max(-1, Math.min(1, (b.at(-1)[0] - b[0][0]) / 220)),
    };
  }
  return { sample, usable, matcher, impact, lerp, distance, length };
})();
if (typeof module !== 'undefined') module.exports = ThreadPath;
