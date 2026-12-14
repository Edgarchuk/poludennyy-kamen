'use strict';
// The six bends are in traversal order, not screen order. A seam joins two bends.
const Alchemy = (() => {
  const seams = Array.from({ length: 5 }, (_, i) => [i, i + 1]);
  // The returning stream folds back past its inlet. Air can cross this gap too.
  const vents = [...seams, [0, 3]];
  function pattern(history, rules) {
    const first = rules.valid(history?.filter) && rules.flow(history.filter);
    if (first?.solved && rules.compatible(history.intercept, first.branch)) {
      const answer = rules.flow(history.intercept, first.branch);
      if (answer.solved) return answer.steps.map((step) => step.i);
    }
    return [5, 8, 7, 4, 1, 0];
  }
  const flames = (path) => [0, path[1] === 8 ? 2 : 3, 5];
  const valid = (list, n, limit = n) =>
    Array.isArray(list) &&
    list.length <= limit &&
    new Set(list).size === list.length &&
    list.every((i) => Number.isInteger(i) && i >= 0 && i < n);
  function groups(path, cuts) {
    const parts = [0, 0, 0];
    for (const i of flames(path)) parts[cuts.filter((c) => c < i).length]++;
    return parts;
  }
  const split = (path, cuts) => valid(cuts, 5, 2) && groups(path, cuts).every((n) => n === 1);
  function heat(cuts, open) {
    const levels = Array(6).fill(0);
    // Each surviving bond keeps one spark at either end. Each air pocket
    // carries one away from both adjacent ends, including empty ones.
    seams.forEach((edge, i) => {
      if (!cuts.includes(i)) for (const node of edge) levels[node]++;
    });
    for (const i of open) for (const node of vents[i]) levels[node]--;
    return levels;
  }
  const cool = (cuts, open) => heat(cuts, open).every((n) => n === 0);
  function toggle(list, i, limit) {
    if (list.includes(i)) return list.filter((n) => n !== i);
    return [...list, i].slice(-limit);
  }
  function hint(path, cuts, open) {
    if (!split(path, cuts)) {
      const mid = flames(path)[1];
      if (cuts.length === 2) return cuts[0];
      return cuts.some((c) => c < mid) ? mid : mid - 1;
    }
    // Reverse excess cooling before opening another pocket. The original
    // three surviving seams always provide at least one exact cover.
    return (
      open.find((i) => i === 5 || cuts.includes(i)) ??
      seams.findIndex((_, i) => !cuts.includes(i) && !open.includes(i))
    );
  }
  function restore(path, data) {
    const cuts = valid(data?.cuts, 5, 2) ? data.cuts : [];
    const open = split(path, cuts) && valid(data.open, 6) ? data.open : [];
    return { cuts, open };
  }
  // The lens has seven sectors so even evenly spaced traces have just one alignment.
  function lens(cuts, open, angles) {
    const marks = [cuts, open];
    const outer = 1 + ((cuts[0] + 2 * cuts[1]) % 4);
    const start = [outer, (outer + 1 + (open.reduce((s, n) => s + n, 0) % 4)) % 7];
    const offsets =
      Array.isArray(angles) &&
      angles.length === 2 &&
      angles.every((n) => Number.isInteger(n) && n >= 0 && n < 7)
        ? angles
        : start;
    const aligned = marks.map((row, j) => row.filter((i) => row.includes((i + offsets[j]) % 7)).length);
    return { marks, offsets, aligned, solved: offsets.every((n) => n === 0) };
  }
  function rotate(offsets, ring) {
    return offsets.map((n, i) => (i >= ring ? (n + 1) % 7 : n));
  }
  return {
    pattern,
    flames,
    seams,
    vents,
    groups,
    split,
    heat,
    cool,
    toggle,
    hint,
    restore,
    lens,
    rotate,
  };
})();
if (typeof module !== 'undefined') module.exports = Alchemy;
