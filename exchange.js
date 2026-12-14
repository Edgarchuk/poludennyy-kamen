'use strict';
const exchange = (() => {
  const board = $('#elbows'),
    diagram = $('#channels'),
    help = $('#route-help');
  const note = (text) => ($('#route-note').textContent = text);
  const color = { fire: '#ffc771', bolt: '#e4adff', dim: '#8394a6' };
  const names = [
    'Сверху слева',
    'Сверху по центру',
    'Сверху справа',
    'Слева по центру',
    'Фильтр',
    'Справа по центру',
    'Снизу слева',
    'Снизу по центру',
    'Снизу справа',
  ];
  const sides = ['верх', 'право', 'низ', 'лево'];
  const xy = (i) => [78 + (i % 3) * 72, 78 + Math.floor(i / 3) * 72];
  const port = (i, d, r = 36) => {
    const [x, y] = xy(i);
    return [x + [0, r, 0, -r][d], y + [-r, 0, r, 0][d]];
  };
  const arc = (i, a, b) => `M${port(i, a)} Q${xy(i)} ${port(i, b)}`;
  const path = (d, stroke, w, style = '') =>
    `<path d="${d}" stroke="${stroke}" stroke-width="${w}" ${style}/>`;
  const ring = ([x, y], r, stroke, width = 1, fill = 'none') =>
    `<circle cx="${x}" cy="${y}" r="${r}" stroke="${stroke}" stroke-width="${width}" fill="${fill}"/>`;
  const sparkle = (point, r, ink) =>
    `<path transform="translate(${point}) scale(${r / 12})" fill="${ink}" d="M0 -15 Q2 -2 12 0 Q2 2 0 15 Q-2 2 -12 0 Q-2 -2 0 -15Z"/>`;
  let memory,
    stage,
    cells,
    counter,
    busy,
    tip,
    revision = 0;
  function readSave() {
    if (memory) return memory;
    try {
      const saved = JSON.parse(localStorage.getItem(key + ':exchange'));
      if (saved && typeof saved === 'object' && !Array.isArray(saved)) return saved;
    } catch {}
    return {};
  }
  function save() {
    memory[stage] = cells;
    try {
      localStorage.setItem(key + ':exchange', JSON.stringify(memory));
    } catch {}
  }
  function startOver() {
    memory = {};
    try {
      localStorage.removeItem(key + ':exchange');
    } catch {}
  }
  function draw(flow) {
    const [s, sd] = Conduit.source(counter),
      [t, td] = Conduit.target(counter);
    const src = port(s, sd, 58),
      goal = port(t, td, 58);
    let art = `<defs><radialGradient id="veil"><stop stop-color="#263550"/><stop offset="1" stop-color="#06111f"/></radialGradient></defs>`;
    art += ring([150, 150], 144, '#deac6b44', 1, 'url(#veil)');
    art += ring([150, 150], 138, '#ceb68c40', 1.2).replace('<circle', '<circle stroke-dasharray="1 6"');
    art += path(`M${src}L${port(s, sd)}`, color.fire, 4);
    art += path(`M${goal}L${port(t, td)}`, color.bolt, 2, 'stroke-dasharray="2 4"');
    art += `<g transform="translate(${src})"><path d="M-2 -17 Q-1 -9 -8 -2 C-16 13 13 19 10 0 L6 -8 L4 -3 Z" fill="#ff8424"/><path d="M0 -6 Q-9 10 0 10 Q9 10 0 -6" fill="#fffada"/></g>`;
    art += ring(goal, 15, '#cb9ffa', 1.5, '#301c47') + sparkle(goal, 11, '#ffecff');
    let filtered = false;
    const buttons = board.children;
    const paths = Array.from({ length: 9 }, (_, i) => arc(i, ...Conduit.ports(cells, i)));
    for (let i = 0; i < 9; i++) {
      const p = xy(i),
        linked = counter && (i === 1 || i === 7);
      if (i === 4) {
        art += `<rect x="127" y="127" width="46" height="46" transform="rotate(45 150 150)" fill="#173747" stroke="#9be6e3" stroke-width="2"/>`;
        art += ring(p, 18, '#8fd2da');
      } else {
        art += ring(
          p,
          30,
          tip === i ? '#fff5b0' : linked ? '#cd9ae8' : '#778da4',
          tip === i ? 3 : 1,
          '#111f31',
        );
        if (linked) art += ring(p, 26, '#bd8be496');
        const ports = Conduit.ports(cells, i);
        buttons[i].setAttribute(
          'aria-label',
          `${names[i]}: ${ports.map((d) => sides[d]).join(' и ')}${linked ? ', связана с парной руной' : ''}. Повернуть`,
        );
      }
      art += path(paths[i], '#030a13', 12) + path(paths[i], i === 4 ? '#87e2e8' : color.dim, 5);
    }
    let light = '';
    for (const { i } of flow.steps) {
      if (i === 4) filtered = true;
      const ink = filtered ? color.bolt : color.fire;
      light +=
        path(paths[i], ink, 11, 'opacity=".26"') + path(paths[i], ink, 6) + path(paths[i], '#fff9e6', 2);
    }
    art += `<g class="lit-stream">${light}</g>`;
    if (filtered) art += sparkle([150, 150], 14, '#efffff');
    const end = flow.steps.at(-1),
      point = end ? port(end.i, end.out) : port(s, sd);
    if (flow.solved) art += path(`M${point} L${goal}`, color.bolt, 5) + ring(goal, 18, '#fff2b0', 3);
    else
      art +=
        ring(point, 7, filtered ? color.bolt : color.fire, 2, '#251935') +
        ring(point, 2, '#fff', 1, '#fff');
    diagram.innerHTML = art;
  }
  const instructions = () =>
    counter
      ? `Теперь огонь справа. Через ромб уведи молнию ${counter === 1 ? 'вверх' : 'вниз'} к звезде. Двойные кольца вращаются вместе.`
      : 'Поворачивай руны. Проведи жар от огонька слева через ромб к звезде справа.';
  const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  async function complete() {
    const id = revision;
    busy = true;
    help.style.visibility = 'hidden';
    note(counter ? 'Путь для перехвата проложен.' : 'Воздух проводит разряд.');
    soundtrack.hit('crackle', 0.6, counter ? 0.86 : 1.04);
    await wait(reduced.matches ? 480 : 830);
    if (id !== revision) return;
    show('cinema');
    const name = counter ? 'divert' : 'weakpoint';
    picture(name, false, true);
    effects.exchange(Conduit.flow(cells, counter).branch, !!counter);
    $('#cinematic-cue').textContent = counter
      ? 'Амир пытается отвести молнию в сторону.'
      : 'Аделина бьёт молнией в слабую точку.';
    if (!reduced.matches)
      $('#scene').animate(
        [
          { filter: 'brightness(1.6)', transform: 'scale(1.08)' },
          { filter: 'brightness(1)', transform: 'scale(1)' },
        ],
        { duration: 860, easing: 'ease-out' },
      );
    await wait(reduced.matches ? 880 : 1400);
    if (id !== revision) return;
    page++;
    render();
  }
  function turn(i) {
    if (busy) return;
    const before = Conduit.flow(cells, counter);
    cells = Conduit.turn(cells, i, counter);
    save();
    tip = null;
    const flow = Conduit.flow(cells, counter);
    draw(flow);
    if (flow.solved) {
      complete();
      return;
    }
    const extended = flow.steps.length > before.steps.length;
    soundtrack.hit(extended ? 'glass' : 'wood', extended ? 0.32 : 0.19, 0.89 + 0.07 * flow.steps.length);
    if (!flow.steps.length)
      note(`Огонь не входит в первую руну. Поверни её отверстием ${counter ? 'вправо' : 'влево'}.`);
    else if (flow.breakAt < 0) note('Поток выходит за край. Разверни последний изгиб к соседней руне.');
    else if (flow.branch)
      note(
        counter
          ? 'Путь через ромб есть. Доверни руны к звезде.'
          : 'Фильтр пропустил жар. Проложи путь разряду до звезды.',
      );
    else note(instructions());
  }
  for (let i = 0; i < 9; i++) {
    const btn = document.createElement(i === 4 ? 'span' : 'button');
    if (i === 4) btn.setAttribute('aria-hidden', 'true');
    else btn.onclick = () => turn(i);
    board.append(btn);
  }
  help.onclick = () => {
    if (busy) return;
    const solution = Conduit.plan(cells, counter);
    tip = solution[0];
    const n = solution.filter((i) => i === tip).length;
    draw(Conduit.flow(cells, counter));
    note(
      `${names[tip]}: поверни ${n === 1 ? 'один раз' : n === 2 ? 'два раза' : 'три раза'}. ${counter && [1, 7].includes(tip) ? 'Вторая руна повернётся следом.' : 'Следи, куда пойдёт свет.'}`,
    );
    board.children[tip].focus({ preventScroll: true });
  };
  function begin(beat) {
    revision++;
    stage = beat;
    tip = null;
    busy = false;
    memory = readSave();
    const first = Conduit.valid(memory.filter) ? Conduit.flow(memory.filter) : null;
    if (beat === 'intercept' && !first?.solved) {
      page = story.indexOf('filter');
      render();
      return;
    }
    counter = beat === 'intercept' ? first.branch : 0;
    const previous = traces.restore();
    cells = Conduit.compatible(memory[beat], counter)
      ? memory[beat]
      : counter
        ? memory.filter.slice()
        : Conduit.initial(previous && Embers.project(previous));
    $('#route-title').textContent = counter ? 'Амир · Перехват' : 'Аделина · Фильтр';
    help.style.visibility = '';
    note(instructions());
    const flow = Conduit.flow(cells, counter);
    draw(flow);
    board.children[Conduit.source(counter)[0]].focus({ preventScroll: true });
    if (flow.solved) complete();
  }
  return { begin, startOver, history: readSave };
})();
