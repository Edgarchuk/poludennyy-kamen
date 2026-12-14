'use strict';
// A signal is a free element, a shaped element, or a core surrounded by a second element.
const Loom = (() => {
  const sources = ['water', 'fire', 'bolt', 'heat', 'light', 'glass'];
  const inputs = (id) => (sources.includes(id) ? 0 : id === 'weave' ? 2 : 1);
  const outputs = (id) => (id.startsWith('end') ? 0 : id.startsWith('fork') ? 2 : 1);
  const lessons = [
    [
      'I · Амина',
      'Вода на пальцах',
      'Вытяни каплю в тонкую нить.',
      'Вода тянется за пальцами Амины.',
      'string',
    ],
    [
      'I · Амина',
      'Водяной столб',
      'Подними воду от ладони до вершины. Нить должна держаться с обоих концов.',
      'Столб воды застыл над ладонью.',
      'pillar',
    ],
    [
      'I · Амир',
      'Перехват',
      'Обвей огнём один конец воды, чтобы потянуть за него. Второй оставь свободным.',
      'Теперь огонь ведёт воду.',
      'grin',
    ],
    [
      'I · Амина',
      'Поменяемся',
      'Верни себе контроль. Пусть вода охватит огонь и у ладони, и на вершине.',
      'Огонь оказался внутри. Над водой поднимается пар.',
      'serious',
    ],
    [
      'II · Аделина',
      'Проба разрядом',
      '',
      'Разряд дошёл до области пробы. Искра осталась на пальцах.',
      'charge',
    ],
    [
      'II · Амина и Аделина',
      'Светящаяся нить',
      'Сохрани искру на пальцах, а молнией обвей уже весь столб воды.',
      'Водяная нить светится от ладони до вершины.',
      'together',
    ],
    [
      'Мастерская · вне сюжета',
      'Три ветви',
      'Повтори три образца: слева, в центре и справа.',
      'Три ветви держатся. Попробуешь другой рисунок?',
      'filament',
    ],
  ];
  const water = 'water:thread',
    wrapped = 'water:fire',
    waterInside = 'water:bolt',
    boltInside = 'bolt:water';
  const probe = [
    {
      goals: [waterInside, water, waterInside],
      task: 'У ладони и на пальцах — вода в молнии. Вершина без разряда.',
      win: 'Разряд дошёл до ладони и пальцев. На вершине осталась нить воды.',
    },
    {
      goals: ['water', boltInside, 'bolt'],
      task: 'Тонкий разряд внутри воды на вершине. Капля у ладони, искра на пальцах.',
    },
  ];
  const positions = [0, 1, 2];
  const orders = [
    [0, 1, 2],
    [0, 2, 1],
    [1, 0, 2],
    [1, 2, 0],
    [2, 0, 1],
    [2, 1, 0],
  ];
  const workshopGoals = [
    // Keep the first twelve variant IDs stable for saved drawings.
    ...[
      [waterInside, water],
      [water, waterInside],
      [boltInside, 'bolt:thread'],
      ['bolt:thread', boltInside],
    ].flatMap(([single, pair]) =>
      positions.map((at) => positions.map((i) => (i === at ? single : pair))),
    ),
    ...[waterInside, boltInside].flatMap((woven) => {
      const signals = ['water', 'bolt', woven];
      return orders.map((order) => order.map((i) => signals[i]));
    }),
  ];
  const variantCount = workshopGoals.length;
  function randomVariant(previous, sample = Math.random()) {
    return previous === undefined
      ? Math.floor(sample * variantCount)
      : (previous + 1 + Math.floor(sample * (variantCount - 1))) % variantCount;
  }
  const waveForms = [
    ['fire:heat', 'fire:heat', 'fire:thread'],
    ['fire:thread', 'fire:heat', 'fire:heat'],
    ['fire', 'fire:heat', 'heat'],
    ['heat', 'fire:heat', 'fire'],
  ];
  const waveVariant = (actual) => waveForms.findIndex((form) => form.every((v, i) => v === actual[i]));
  const optical = {
    fire: 'light',
    heat: 'glass',
    'fire:thread': 'light:thread',
    'fire:heat': 'glass:light',
    'water:thread': 'light:thread',
    'glass:thread': 'glass:thread',
  };
  const controls = [
    ['fire:heat', 'glass:thread', 'fire'],
    ['fire:thread', 'fire:thread', 'fire:heat'],
    ['heat', 'fire:heat', 'glass:thread'],
  ];
  function third(index, grip, variant) {
    const amir = index === 7;
    const control = !amir && variant >= waveForms.length;
    const traces = amir ? null : (control ? controls[variant - waveForms.length] : waveForms[variant]).slice();
    const wetAt = !amir && !control && grip === 0
      ? traces.findIndex((v, i) => i !== 1 && (v === 'heat' || v === 'fire:heat'))
      : -1;
    const marks = traces?.map((t, i) => i === wetAt ? 'water:thread' : t);
    const ends = positions.map((i) => 'end' + i);
    // Same directed ports and operators, different sources and receivers.
    return {
      index,
      grip,
      variant,
      chapter: control ? 'Вне книги · контроль' : amir ? 'III · Амир' : 'III · Лиза',
      title: amir ? 'Волна в одиночку' : 'Проявить следы',
      task: control
        ? 'Свет браслета ложится на другой участок пола.'
        : amir
          ? 'Смотрите. Без лишних танцев.'
          : 'Свет от браслета скользнул по полу, подсветив обугленные точки и тонкие водяные разводы.',
      win: amir ? 'Огонь рванул вперёд плотной волной.' : 'Свет лёг по контурам следов.',
      art: amir ? 'palms' : 'braceletbeam',
      points: {
        ...(amir ? { fire: [76, 329], heat: [284, 329] } : { light: [76, 329], glass: [284, 329] }),
        thread: [76, 237],
        weave: [180, 218],
        ...(amir ? {} : { thread2: [284, 237] }),
        fork: [82, 139],
        fork2: [278, 139],
        ...Object.fromEntries(ends.map((id, i) => [id, [65 + i * 115, 49]])),
      },
      names: {
        fire: 'Пламя', heat: 'Жар', light: 'Свет', glass: 'Стекло',
        thread: 'Нить', thread2: 'Нить', weave: 'Сплести', fork: 'Разделить', fork2: 'Разделить',
        end0: amir ? 'Левый край' : 'Слева', end1: amir ? 'Середина' : 'В центре', end2: amir ? 'Правый край' : 'Справа',
      },
      ends,
      goals: amir ? null : marks.map((mark) => optical[mark]),
      forms: amir ? [waveForms[0].slice(), waveForms[2].slice()] : null,
      traces,
      marks,
      wetAt,
      control,
    };
  }
  function scene(index, grip = index >= 7 ? 1 : 0, variant = 0) {
    if (index === 7 || index === 8) return third(index, grip, variant);
    const [chapter, title, task, win, art] = lessons[index];
    const test = index === 6;
    const goals = [
      [water],
      [water, water],
      [wrapped, water],
      ['fire:water', 'fire:water'],
      probe[grip].goals,
      [waterInside, waterInside, 'bolt'],
      workshopGoals[variant],
    ][index].slice();
    const points = { water: [index < 2 ? 180 : 92, 326], thread: [79, index === 0 ? 192 : 220] };
    if (index === 0) points.orb = [281, 192];
    if (index > 0) points.fork = [180, 146];
    if (index > 1) {
      points[index <= 3 ? 'fire' : 'bolt'] = [268, 326];
      points.weave = [281, 220];
    }
    if (index === 4 || index === 5)
      Object.assign(points, {
        fork: [85, 149],
        fork2: [275, 149],
        thread: [76, 242],
        weave: [182, 221],
        water: [76, 333],
        bolt: [282, 333],
      });
    if (test)
      Object.assign(points, {
        fork: [81, 147],
        fork2: [279, 147],
        thread: [250, 241],
        weave: [110, 241],
        water: [250, 333],
        bolt: [110, 333],
      });
    goals.forEach((g, i) => {
      points['end' + i] = [
        goals.length === 1 ? 178 : goals.length === 3 ? 65 + i * 115 : 85 + i * 190,
        50,
      ];
    });
    const names = {
      water: 'Вода',
      bolt: 'Молния',
      fire: 'Огонь',
      orb: 'Сфера',
      thread: 'Нить',
      fork: 'Разделить',
      fork2: 'Разделить',
      weave: 'Сплести',
    };
    const ends = goals.map((_, i) => 'end' + i);
    ends.forEach(
      (id, i) =>
        (names[id] = test
          ? {
              water: 'Капля воды',
              bolt: 'Искра',
              'water:thread': 'Нить воды',
              'bolt:thread': 'Нить молнии',
              'water:bolt': 'Вода внутри',
              'bolt:water': 'Молния внутри',
            }[goals[i]]
          : index === 0
            ? 'На пальцах'
            : ['У ладони', 'Вершина', index === 4 && grip === 0 ? 'На пальцах' : 'Искра'][i]),
    );
    return {
      index,
      grip,
      variant,
      chapter,
      title,
      task:
        index === 4
          ? probe[grip].task
          : index === 5 && grip === 0
            ? 'Обвей молнией весь столб. На пальцах — свободная искра.'
            : task,
      win: index === 4 ? (probe[grip].win ?? win) : win,
      art,
      mark: index === 4 ? 'Область пробы' : '',
      points,
      names,
      ends,
      goals,
      choice: index === 2,
    };
  }
  function reaches(edges, start, goal) {
    return start === goal || edges.some((e) => e.from === start && reaches(edges, e.to, goal));
  }
  function connect(level, edges, from, to, ink = []) {
    if (
      !Object.hasOwn(level.points, from) ||
      !Object.hasOwn(level.points, to) ||
      !outputs(from) ||
      !inputs(to)
    )
      return { error: 'Начни у стихии или руны. Веди к руне или к образцу наверху.' };
    if (from === to) return { error: 'Выбери другой знак.' };
    const old = edges.find((e) => e.from === from && e.to === to);
    if (old) return { edges: edges.filter((e) => e !== old), removed: true };
    // Replace a single occupied port, but never silently guess one of a pair.
    const keep = edges.filter(
      (e) =>
        !(e.from === to && e.to === from) &&
        !(e.from === from && outputs(from) === 1) &&
        !(e.to === to && inputs(to) === 1),
    );
    if (keep.filter((e) => e.from === from).length >= outputs(from))
      return { error: 'Обе ветви заняты. Повтори старую линию, чтобы снять её.' };
    if (keep.filter((e) => e.to === to).length >= inputs(to))
      return { error: 'Оба входа заняты. Повтори старую линию, чтобы снять её.' };
    if (reaches(keep, to, from)) return { error: 'Нить вернулась к себе. Ей нужен выход.' };
    return { edges: [...keep, { from, to, ink }] };
  }
  function transform(id, signals) {
    if (!inputs(id)) return id;
    if (signals.includes('lost')) return 'lost';
    const [s] = signals;
    const shape = id === 'thread2' ? 'thread' : id;
    if (shape === 'thread' || shape === 'orb')
      return sources.includes(s) ? s + ':' + shape : 'lost';
    if (id === 'weave') {
      const core = signals.find((v) => v.endsWith(':thread'));
      const shell = signals.find((v) => sources.includes(v));
      return core && shell && core.split(':')[0] !== shell ? core.split(':')[0] + ':' + shell : 'lost';
    }
    return s;
  }
  function run(level, edges) {
    const result = {},
      waves = [];
    // Visit once all required inputs have arrived. Draw disconnected strands, but send nothing down them.
    for (let depth = 0; depth < Object.keys(level.points).length; depth++) {
      const wave = [];
      for (const id of Object.keys(level.points)) {
        if (result[id]) continue;
        const upstream = edges.filter((e) => e.to === id).map((e) => result[e.from]);
        if (upstream.length === inputs(id) && upstream.every(Boolean))
          wave.push([id, transform(id, upstream)]);
      }
      if (!wave.length) break;
      waves.push(wave);
      Object.assign(result, Object.fromEntries(wave));
    }
    const actual = level.ends.map((id) => result[id]);
    if (level.forms) {
      const variant = waveVariant(actual);
      return { result, waves, actual, variant, goals: variant < 0 ? null : waveForms[variant].slice(), won: variant >= 0 };
    }
    const swapped =
      level.choice &&
      (actual[1] === wrapped || (actual[0] === water && actual[1] !== water)) &&
      actual[0] !== wrapped;
    const goals = swapped ? [water, wrapped] : level.goals;
    return { result, waves, goals, actual, won: goals.every((v, i) => actual[i] === v) };
  }
  function next(level, edges, variant = 0) {
    const outcome = run(level, edges);
    if (!outcome.won) return null;
    if (level.index === 7) return { level: scene(8, level.grip, outcome.variant), edges: [] };
    if (level.index === 8) {
      if (level.control) return null;
      const pairedLight = level.goals.filter((g) => g === 'light:thread').length === 2;
      return { level: scene(8, level.grip, variant === 6 ? 6 : pairedLight ? 4 : 5), edges: [] };
    }
    const grip = level.choice ? outcome.actual.indexOf(wrapped) : level.grip;
    const future = scene(Math.min(6, level.index + 1), grip, variant);
    // After the steam clears, only the water source remains. The singed end is visible.
    const carry = [3, 5, 6].includes(level.index)
      ? []
      : level.index < 2
        ? edges.filter((e) => outputs(e.to))
        : edges;
    return { level: future, edges: carry };
  }
  const isPoint = (p) =>
    Array.isArray(p) &&
    p.length === 2 &&
    p.every((v, i) => Number.isFinite(v) && v >= 0 && v <= [360, 380][i]);
  // Rebuild a stored graph through the same port and cycle checks as live input.
  function restore(level, record) {
    if (!Array.isArray(record) || record.length > 10) return null;
    let edges = [];
    for (const edge of record) {
      const { from, to, ink } = edge ?? {};
      if (
        typeof from !== 'string' ||
        typeof to !== 'string' ||
        !Array.isArray(ink) ||
        ink.length > 180 ||
        !ink.every(isPoint)
      )
        return null;
      const next = connect(
        level,
        edges,
        from,
        to,
        ink.map((p) => [...p]),
      );
      if (next.edges?.length !== edges.length + 1) return null;
      edges = next.edges;
    }
    return edges;
  }
  function restorePractice(record) {
    if (
      ![0, 1].includes(record?.grip) ||
      !Number.isInteger(record.index) ||
      record.index < 0 ||
      record.index >= lessons.length ||
      !Number.isInteger(record.variant) ||
      record.variant < 0 ||
      record.variant >= variantCount
    )
      return null;
    const level = scene(record.index, record.grip, record.variant);
    const edges = restore(level, record.edges);
    return edges ? { level, edges } : null;
  }
  // Follow an executed element backwards through its actual ports, not a
  // memorised sequence. At a weave, each element came from a different input.
  function path(level, edges, end, element) {
    const { result } = run(level, edges);
    if (!result[end]?.split(':').includes(element)) return null;
    const points = [level.points[end]];
    for (let at = end; at !== element; ) {
      const edge = edges.find((e) => e.to === at && result[e.from]?.split(':').includes(element));
      if (!edge) return null;
      points.unshift(level.points[edge.from], ...edge.ink);
      at = edge.from;
    }
    return points;
  }
  return {
    scene,
    inputs,
    outputs,
    connect,
    run,
    next,
    sources,
    isPoint,
    restore,
    path,
    restorePractice,
    variantCount,
    randomVariant,
  };
})();
if (typeof module !== 'undefined') module.exports = Loom;
