'use strict';
// A quarter-turn joins two adjacent edges (0 = north to east). The
// alchemical filter at the centre always conducts north/south.
const Conduit = (() => {
  const valid = (cells) =>
    Array.isArray(cells) &&
    cells.length === 9 &&
    cells[4] === 0 &&
    cells.every((n) => Number.isInteger(n) && n >= 0 && n < 4);
  const ports = (cells, i) => (i === 4 ? [0, 2] : [cells[i], (cells[i] + 1) % 4]);
  const source = (counter) => (counter ? [5, 1] : [3, 3]);
  // The lightning exited the filter above or below. Aim the return
  // at the corresponding side, never straight back along its old path.
  const target = (counter) => (counter ? (counter === 1 ? [0, 0] : [6, 2]) : [5, 1]);
  function next(i, side) {
    if ((side === 1 && i % 3 === 2) || (side === 3 && i % 3 === 0)) return -1;
    const n = i + [-3, 1, 3, -1][side];
    return n >= 0 && n < 9 ? n : -1;
  }
  function flow(cells, counter = 0) {
    let [i, entry] = source(counter);
    const [exit, side] = target(counter),
      steps = [];
    while (i >= 0 && steps.length < 9) {
      const pair = ports(cells, i);
      if (!pair.includes(entry)) break;
      const out = pair[0] === entry ? pair[1] : pair[0];
      steps.push({ i, entry, out });
      i = next(i, out);
      entry = (out + 2) % 4;
    }
    const filter = steps.find((s) => s.i === 4);
    const end = steps.at(-1);
    return {
      steps,
      breakAt: i,
      solved: !!filter && end.i === exit && end.out === side,
      branch: filter ? next(4, filter.out) : 0,
    };
  }
  function turn(cells, index, counter = 0) {
    const rotate = (index === 1 || index === 7) && counter ? [1, 7] : [index];
    return cells.map((v, i) => (i !== 4 && rotate.includes(i) ? (v + 1) % 4 : v));
  }
  function initial(wave) {
    // The strongest bend and direction of the previous gesture seed the
    // conducting air. Both routes remain open regardless of previous saves.
    const right = wave && wave.lean < 0;
    const sharp = wave && wave.scatter > 0.6;
    return [0, 0, sharp ? 2 : 1, right ? 3 : 2, 0, 3, sharp ? 3 : 0, 1, 2];
  }
  // The only continuous routes through a 3x3 lattice of elbows and a
  // vertical centre. Leave unused corners untouched when suggesting a turn.
  const routes = [
    [
      [3, 2],
      [6, 0],
      [7, 3],
      [1, 1],
      [2, 2],
      [5, 0],
    ],
    [
      [3, 3],
      [0, 1],
      [1, 2],
      [7, 0],
      [8, 3],
      [5, 1],
    ],
  ];
  function plan(cells, counter = 0) {
    const choices =
      counter === 1
        ? [
            [
              [5, 1],
              [8, 3],
              [7, 0],
              [0, 0],
            ],
          ]
        : counter === 7
          ? [
              [
                [5, 0],
                [2, 2],
                [1, 1],
                [6, 1],
              ],
            ]
          : routes;
    return choices
      .map((route) => route.flatMap(([i, goal]) => Array((goal - cells[i] + 4) % 4).fill(i)))
      .sort((a, b) => a.length - b.length)[0];
  }
  function compatible(cells, counter) {
    return valid(cells) && (!counter || (cells[1] + 2) % 4 === cells[7]);
  }
  return { initial, valid, compatible, ports, source, target, flow, turn, plan };
})();
if (typeof module !== 'undefined') module.exports = Conduit;
