'use strict';
(() => {
  const $ = (s) => document.querySelector(s);
  const board = $('#board'),
    cast = $('#cast'),
    help = $('#help'),
    undo = $('#undo');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  // Original practice signs, plus a thread and a two-input weave.
  const icons = {
    fire: '<path fill="url(#ember)" stroke="#ffbe6b" d="M-3 -18C-2 -6 -15 -3 -12 7C-10 19 10 19 12 6Q14 0 9 -7Q9 0 5 1Q7 -10 -3 -18Z"/><path d="M0 14Q-6 10 0 1Q6 10 0 14" fill="#fff7c0"/>',
    orb: '<circle r="15"/><ellipse rx="7.5" ry="15" transform="rotate(35)"/><path d="M-19 0H19" transform="rotate(35)"/><circle r="2.5" fill="currentColor"/>',
    fork: '<path d="M0 16V4L-13 -10M0 4L13 -10M-14 -3V-11H-6M6 -11H14V-3"/><circle cy="16" r="2" fill="currentColor"/>',
    water:
      '<path fill="#17679b" d="M0 -18C-3 -9 -12 -3 -12 5A12 12 0 0 0 12 5C12 -3 3 -9 0 -18Z"/><path stroke="#d7ffff" stroke-width="3" d="M-7 4q-1 6 6 8"/>',
    bolt: '<path fill="#c583fb" d="M5 -19L-12 3H-2L-5 18L13 -4H2Z"/>',
    thread:
      '<path d="M0 -16C-17 -6 17 6 0 16M-6 -15Q-22 -5 -7 5M6 15Q22 5 7 -5"/><circle cy="-16" r="2" fill="currentColor"/><circle cy="16" r="2" fill="currentColor"/>',
    weave:
      '<path d="M-12 14C-12 -1 16 7 0 -18M12 14C12 -1 -16 7 0 -18M-5 -12L0 -18L5 -12"/><circle cx="-12" cy="15" r="2.4"/><circle cx="12" cy="15" r="2.4"/>',
  };
  Object.assign(icons, {
    fork2: icons.fork,
    thread2: icons.thread,
    heat: '<path d="M-12 15q8 -8 0 -16t0 -16M0 15q8 -8 0 -16t0 -16M12 15q8 -8 0 -16t0 -16"/>',
    light: '<circle r="6" fill="currentColor"/><path d="M0 -19v6m0 26v6M-19 0h6m26 0h6M-13 -13l4 4m18 18 4 4m0 -26 -4 4m-18 18 -4 4"/>',
    glass: '<path d="M-15 -4L-6 -16H9L16 -4 2 17Z" fill="#23544f"/><path d="M-15 -4H16M-6 -16L-3 -4 2 17 7 -4 9 -16"/>',
  });
  const hue = {
    fire: '#ff9c46', heat: '#ffce84', water: '#74ebff', bolt: '#dab0ff',
    light: '#ffe096', glass: '#96f7d8', lost: '#ff9b90',
  };
  const label = {
    water: 'капля',
    fire: 'пламя',
    bolt: 'искра',
    heat: 'жар',
    light: 'свет',
    glass: 'стеклянный блик',
    'light:thread': 'световая нить',
    'glass:thread': 'стеклянная нить',
    'glass:light': 'стеклянная нить в свете',
    'light:glass': 'световая нить в стекле',
    'fire:heat': 'спираль огня в жаре',
    'heat:fire': 'спираль жара в огне',
    'heat:thread': 'нить жара',
    'water:thread': 'нить воды',
    'fire:thread': 'нить огня',
    'bolt:thread': 'нить молнии',
    'water:orb': 'шар воды',
    'water:fire': 'вода в огне',
    'fire:water': 'огонь в воде',
    'water:bolt': 'вода в молнии',
    'bolt:water': 'молния в воде',
    lost: 'форма распалась',
  };
  const fieldDocs = {
    7: 'Широкий гребень — два витка огня в жаре и огненная нить. Плотный виток — один виток посередине, по краям пламя и жар порознь. Подходит и зеркальная волна.',
    8: 'Свет золотой; стекло мятное и гранёное. На полу видны контуры: пятно, блик, протяжка или виток. В витке различимы и середина, и оболочка.',
  };
  const docs = {
    orb: 'Сворачивает стихию в шар.',
    thread: 'Вытягивает стихию в тонкую нить.',
    fork: 'Делит то, что в неё вошло, на две одинаковые ветви.',
    weave: 'Два входа. Нить остаётся внутри, свободная стихия обвивает её снаружи.',
  };
  const slot = 'noon:loom:3';
  let level,
    edges,
    history = [],
    selected = null,
    tail = null,
    drag = null,
    mode = 'edit',
    sound = false,
    host = null,
    session = 0,
    entryBefore = null,
    observed = null,
    hasCast = false,
    ignorePointerCastUntil = 0;
  const clips = {};
  function play(name) {
    if (host) {
      host.onSound?.(name);
      return;
    }
    if (!sound) return;
    const s = (clips[name] ??= new Audio('../audio/' + name + '.mp3'));
    s.volume = 0.35;
    s.currentTime = 0;
    s.play().catch(() => {});
  }
  $('#sound').onclick = () => {
    sound = !sound;
    $('#sound').setAttribute('aria-pressed', String(sound));
    $('#sound').textContent = sound ? 'Звук ✓' : 'Звук';
    play('glass');
  };
  function say(text, kind = '') {
    const el = $('#feedback');
    el.dataset.state = kind;
    el.textContent = text;
  }
  const button = (id) => document.getElementById(id);
  const endName = (id) =>
    level.names[id] +
    (id.startsWith('fork') && level.points.fork2 ? (id === 'fork' ? ' слева' : ' справа') : '') +
    (id.startsWith('thread') && level.points.thread2 ? (id === 'thread' ? ' слева' : ' справа') : '');
  function save() {
    if (host) {
      host.onChange?.(edges);
      return;
    }
    try {
      const { index, grip, variant } = level;
      localStorage.setItem(slot, JSON.stringify({ index, grip, variant, edges }));
    } catch {}
  }
  function restore() {
    for (const key of [slot, 'noon:loom:2']) {
      try {
        const saved = Loom.restorePractice(JSON.parse(localStorage.getItem(key)));
        if (saved) return saved;
      } catch {}
    }
  }
  const fieldScene = () => [5, 7, 8].includes(level.index);
  const waveChoices = 'Широкий гребень: два витка и огненная нить. Или плотный виток: один виток, пламя и жар.';
  function signal(type) {
    if (!type) return '';
    if (type === 'lost') return '<path d="M-9 -10L9 10M9 -10L-9 10" stroke="#ffa399" stroke-width="3"/>';
    const [element, shape] = type.split(':'),
      c = hue[element];
    if (!shape) return `<g color="${c}" stroke="${c}">${icons[element]}</g>`;
    if (shape === 'orb')
      return `<circle r="14" fill="#12638e" stroke="${c}"/><path d="M-9 -4q3 -6 9 -6" stroke="white"/>`;
    if (element === 'glass' && (shape === 'thread' || shape === 'light')) {
      const wrap = 'M-12 -22C29 -15 29 -6 0 -2S-26 8 -7 13S23 18 10 23';
      return (shape === 'light' ? `<path d="${wrap}" stroke="${hue.light}" stroke-width="4" opacity=".77"/>` : '') +
        `<path d="M1 -23L-6 -14L4 -7L-4 3L6 10L0 22" stroke="#1e514e" stroke-width="8"/>
         <path d="M1 -23L-6 -14L4 -7L-4 3L6 10L0 22" stroke="${c}" stroke-width="4"/>
         <path d="M-6 -14l4 4m-2 13 5 4M6 10l-2 4" stroke="#effff4" stroke-width="1.7"/>
         ${shape === 'light' ? `<path d="M-16 -7Q-8 -3 0 -2Q12 -1 16 4" stroke="#fff0aa" stroke-width="3.6"/>` : ''}`;
    }
    if (element === 'bolt') {
      const waterShell =
        shape === 'water'
          ? `<path d="M0 -26C12 -26 16 -14 14 -2S17 26 0 26S-12 12 -14 0S-13 -26 0 -26Z" fill="#123b5a" stroke="${hue.water}" stroke-width="2.6"/>`
          : '';
      return (
        waterShell +
        `<path d="M1 -19L-5 -10L6 -4L-6 4L5 11L-1 19" stroke="${c}" stroke-width="3"/>` +
        `<g fill="${c}" stroke="none"><circle cx="1" cy="-19" r="2.8"/><circle cx="-1" cy="19" r="2.8"/></g>`
      );
    }
    const core = 'M0 -21 C-17 -7 17 7 0 21';
    const wrap =
      shape === 'bolt'
        ? 'M-14 -21L13 -14L-14 -3L13 5L-14 16L12 21'
        : 'M-12 -21C36 -10 -36 -5 0 4S-6 16 -9 21';
    return (
      `<path d="${core}" stroke="${c}" stroke-width="10" opacity=".26"/><path d="${core}" stroke="${c}" stroke-width="5"/><path d="${core}" stroke="#fff" stroke-width="1.3"/><circle cy="-21" r="3" stroke="none" fill="${c}"/><circle cy="21" r="3" stroke="none" fill="${c}"/>` +
      (shape === 'thread'
        ? ''
        : `<path d="${wrap}" stroke="#0b1726" stroke-width="7"/><path d="${wrap}" stroke="${hue[shape]}" stroke-width="3.5"/>`)
    );
  }
  const plate = '<rect class="plate" x="-28" y="-29" width="56" height="58" rx="17"/>';
  const pairedProbe = () => level.index === 4 && level.grip === 0;
  function probeLabelClass(i) {
    if (level.index !== 4) return '';
    if (i === level.grip) return 'trace';
    return pairedProbe() && i === 2 ? 'trace-contact' : '';
  }
  function marker(i) {
    if (!probeLabelClass(i)) return '';
    return '<path stroke="#d5bbff" d="M-30 -20l-4 4 4 4 4 -4Z"/>';
  }
  function entryComparison(completed) {
    const { index, grip } = level;
    if (!host?.story || ![3, 5].includes(index) || !edges.length) return null;
    // A winning draft can still be a different drawing. Match links and ink.
    if (
      completed?.length !== edges.length ||
      !completed.every(({ from, to, ink }) =>
        edges.some(
          (edge) =>
            edge.from === from && edge.to === to && JSON.stringify(edge.ink) === JSON.stringify(ink),
        ),
      )
    )
      return null;
    const outcome = Loom.run(Loom.scene(index - 1, grip), completed);
    return outcome.won
      ? outcome.actual.map((value, i) => (value === level.goals[i] ? null : value))
      : null;
  }
  // These are drawings of receivers and settled outputs, never a simulation of uncast edits.
  const effect = $('#effect');
  const region = (i) => 65 + i * 115;
  const titleAt = (x, y, text) => `<text x="${x}" y="${y}">${text}</text>`;
  const settle = (values) => {
    observed = values;
    paintField();
  };
  function column(values) {
    const [base, crest, hand] = values ?? [];
    const waterBody = 'M-65 76Q-77 72 -58 70C-26 65 -9 80 -13 60C-17 42 -5 33 -10 28Q0 21 10 28C16 39 5 48 13 61C19 78 43 70 48 74Q8 86 -65 76Z';
    const coil = [
      'M-14 68C-34 60 39 63 17 54S-36 51 9 48',
      'M9 48C-30 47 29 44 14 38S-24 34 8 30',
    ];
    return `<path d="${waterBody}" fill="url(#water-body)" stroke="#64beda" stroke-width="1.1"/>
      <path d="M-51 74Q-29 71 -16 74" stroke="#b0f3ff" opacity=".8"/>
      ${[base, crest].map((v, i) => `<path d="${i ? 'M5 46Q10 37 4 29' : 'M-5 67Q-11 60 -7 49'}" stroke="#b0f3ff" stroke-width="${v ? 2 : 1}" opacity="${v ? '.9' : '.25'}"/>` + (v === 'water:bolt'
        ? `<path class="violet-halo" d="${coil[i]}"/><path class="violet-core" d="${coil[i]}"/>`
        : v === 'bolt:water'
          ? `<path d="${i ? 'M0 49l5 -7 -8 -4 7 -4 -4 -7' : 'M1 70l-5 -7 8 -4 -5 -5 2 -5'}" stroke="#ecbbff" stroke-width="3"/>`
          : v === 'lost' ? `<path d="M-4 ${i ? 36 : 58}l8 6m-8 0 8 -6" stroke="#ffa399"/>` : '')).join('')}
      <path d="M51 74q8 -12 13 -9l4 2 11 -4 5 2m-13 12 13 -8" stroke="#b9a489" opacity=".7"/>
      <g transform="translate(69 53) scale(.48)">${signal(hand)}</g>`;
  }
  // One crest with three adjacent sections; the same shapes are used in each whole-wave sample.
  const crestPaths = ['M8 68C44 68 78 57 116 48', 'M116 48C165 36 198 25 244 42', 'M244 42C290 59 326 56 352 36'];
  const crestWake = ['L116 67C78 76 41 83 8 81Z', 'L244 62C200 54 162 56 116 67Z', 'L352 51C318 72 286 77 244 62Z'];
  function wavePart(i, material) {
    const x = region(i), y = [57, 34, 47][i];
    const path = crestPaths[i];
    const vapour = `<path d="${path} ${crestWake[i]}" fill="url(#wave-glow)"/>
      <path d="${path}" stroke="#fab668" stroke-width="1.1" stroke-dasharray="5 5" opacity=".86"/>`;
    if (material === 'fire:heat' || material === 'heat:fire') {
      const coil = 'M-38 10C-31 -14 -3 -20 18 -13C44 -5 31 16 6 18C-17 20 -29 4 -14 -5C-3 -13 14 -5 15 1';
      const echo = 'M-41 4C-32 -19 -2 -25 23 -16C49 -7 38 20 9 23';
      const hot = material === 'fire:heat';
      const wrap = hot
        ? `<path d="${echo}" stroke="#ffe2a5" stroke-width="1.7" opacity=".75"/><path d="${coil}" stroke="#fff0bb" stroke-width="3.1"/>`
        : `<path d="${coil}" stroke="#8e3017" stroke-width="9"/><path d="${coil}" stroke="#ff8034" stroke-width="5.1"/>`;
      const core = hot
        ? '<path d="M-14 8C-16 1 -11 -4 1 -6L12 -11Q11 -5 6 -2l13 -2q-4 9 -15 12c-7 3 -14 5 -18 0Z" fill="#ff7229" stroke="#ffba61" stroke-width="1.4"/><path d="M-7 8Q-4 3 8 0L3 6Z" fill="#fff1b1"/>'
        : '<path d="M-14 0q6 -5 13 -1t15 -2M-15 5q7 -5 14 -1t14 -2M-14 10q6 -5 13 -1t13 -2" fill="none" stroke="#ffebac" stroke-width="1.7"/>';
      return vapour + `<path d="${path}" stroke="${hot ? '#ffa25a' : '#ffd78c'}" opacity=".72" stroke-width="2.3"/><g transform="translate(${x} ${y})">${wrap}${core}</g>`;
    }
    if (material === 'fire:thread')
      return vapour + `<path d="${path}" stroke="#b64318" stroke-width="7" opacity=".5"/><path d="${path}" stroke="#ff8539" stroke-width="3.6"/><path d="${path}" stroke="#ffc078" stroke-width="1.2"/>`;
    if (material === 'heat')
      return vapour + `<g transform="translate(${x} ${y}) rotate(-9)" stroke="#ffd495" stroke-width="1.65">
        <path d="M-32 6Q-15 -5 0 2T34 -3M-34 14Q-15 3 0 10T34 5M-30 22Q-15 11 0 18T33 12"/></g>`;
    if (material === 'fire')
      return vapour + `<g transform="translate(${x} ${y}) rotate(-8)"><path d="M-24 8q-8 -7 0 -12C-14 -14 2 -3 25 -17Q21 -7 12 -3q12 -1 16 -5C19 7 3 16 -13 14Q-21 13 -24 8Z" fill="url(#ember)" stroke="#ffbb6d"/>
        <path d="M-19 8Q-15 0 6 1Q1 8 -6 11Z" fill="#fff2bd"/></g>`;
    if (material && material !== 'lost')
      return `<path d="${path}" stroke="#89674b" stroke-dasharray="3 4"/><g transform="translate(${x} ${y + 3}) scale(.67)">${signal(material)}</g>`;
    return `<path d="${path}" stroke="#bbaa94" stroke-width="1.35" stroke-dasharray="3 4"/>`;
  }
  const wave = (values) => crestPaths.map((_, i) => wavePart(i, values?.[i])).join('');
  const contour = {
    fire: 'M-21 7l5 -10 12 -5 9 2 11 1 4 10 -11 4 -14 -2 -10 4Z',
    heat: 'M-25 2Q-8 -13 14 -8Q33 -3 20 7Q5 16 -25 2Z',
    'fire:thread': 'M-31 6Q-19 -7 -6 -3T16 -4T32 -4',
    'water:thread': 'M-38 7C-23 4 -14 -5 1 -4S23 2 38 -7',
    'glass:thread': 'M-32 6L-21 -2 -12 1 1 -5 15 0 31 -6',
    'fire:heat': 'M-34 10C-43 -4 -14 -20 11 -14C33 -10 43 5 22 12C-4 22 -28 6 -14 -2C-6 -8 18 -6 18 0C18 6 2 8 -5 4',
  };
  function traceSurface(trace, revealed = false) {
    const d = contour[trace];
    const glass = trace === 'heat' || trace === 'glass:thread';
    const isGlass = glass || trace === 'fire:heat';
    const raw = glass ? '#9ccbb9' : trace === 'water:thread' ? '#eff9ee' : trace === 'fire' ? '#ebbf92' : '#cbb299';
    const soot = trace === 'fire', water = trace === 'water:thread';
    const stroke = revealed ? (glass ? hue.glass : soot ? '#e5b58c' : water ? '#e2f5ff' : hue.light) : raw;
    const facet = 'M-10 1l8 -6 11 2 -5 6 -10 2Z M-2 -5l-2 7 8 1';
    return `<path d="${d}" stroke="${revealed && !soot && !water ? stroke : '#100e0e'}" stroke-width="${revealed && !soot && !water ? 10 : 6}" opacity="${revealed && !soot && !water ? '.2' : '.85'}"/>
      <path d="${d}" fill="${soot ? '#191114' : 'none'}" stroke="${stroke}" stroke-width="${soot || water ? 1.8 : revealed ? 2.5 : 1.4}"/>
      ${water ? `<path d="M-41 10C-22 8 -16 0 1 0S22 6 40 -4" stroke="#a6dbe2" stroke-width="1.15" opacity=".87"/>` : ''}
      ${trace === 'fire:heat' || trace === 'heat' ? `<path d="${facet}" fill="${revealed ? '#94f5d875' : '#819c901b'}" stroke="${revealed ? '#afffe5' : '#96beb1'}" stroke-width="1.3"/>` : ''}
      ${revealed && isGlass ? `<path d="M-8 1l5 -4 4 1 -4 3 -2 1z M2 1l5 -3 -2 4z" fill="#d4fff0"/>
        <path d="M7 -9v4m-2 -2h4M-12 5v4m-2 -2h4" stroke="#b1ffe5" stroke-width="1.2"/>` : ''}
      ${trace === 'fire' ? `<path d="M-10 1h2m4 3h7m3 -6h3" stroke="${revealed ? '#fff1bb' : '#a38a7b'}" stroke-width="1.6"/>` : ''}
      ${revealed && soot ? '<path d="M-15 3l2 -1m6 -5 3 -1m11 1 3 1" stroke="#bc8460" stroke-width="1.2"/>' : ''}`;
  }
  function floor(values) {
    return `<path d="M99 24h162l96 53v25H3V77Z" fill="#262020"/>
      <path d="M116 25L67 101M157 25L145 101M203 25L215 101M244 25L293 101" stroke="#a48670" stroke-width="1.5" opacity=".62"/>
      <path d="M113 38q-6 15 -18 26m-.5 7 -12 19M141 48q-7 12 -5 22m-14-10 -12 31M166 61l-2 23m18 -40 -1 16m25 24 3 13m13 -60 8 18m10 11 15 25m13-34 7 11m20 6 18 18" stroke="#71554b" opacity=".7"/>
      <g fill="#150d0c" stroke="#7a5a4b" stroke-width=".62">
        <path d="M110 33l3 -2 5 1 -2 3 -5 1Z M124 29l3 -1 2 2 -3 2Z M118 40l4 -1 2 2 -5 2Z M224 37l4 -2 3 1 -1 3 -5 1Z M237 32l3 -2 2 2 -4 3Z"/>
      </g>
      <g stroke="#8faba5" stroke-width="1" opacity=".53">
        <path d="M135 40c8 -5 16 -1 25 -4 4 2 -2 4 -9 5m-12 1 4 1 M197 32c5 2 12 1 18 4 3 3 -6 3 -12 1m11 3 3 1"/>
      </g>
      <path d="M172 18L18 100h324L188 18Z" fill="url(#bracelet-light)"/>
      <ellipse cx="180" cy="15" rx="19" ry="8" fill="#3e655d" stroke="#b0ebcf" stroke-width="2"/>
      <ellipse cx="180" cy="13" rx="15" ry="5" fill="#233737" stroke="#d7fce3"/>
      <path d="M166 15l4 6 8 2m-3 -2 6 2 6 -1m1 -2 7 -4" stroke="#c6ffe2"/>
      ${level.wetAt < 0 ? '' : `<g transform="translate(${region(level.wetAt)} ${[73, 68, 72][level.wetAt]})">
        <path d="M-54 15C-40 13 -32 7 -21 3S-3 -10 15 -7 38 -5 53 -15C46 -5 32 4 16 1S-7 7 -18 11 -40 18 -54 15Z" fill="#7ea9bcad" stroke="#18171b" stroke-width="1.2"/>
        <path d="M-51 15C-31 10 -23 9 -9 1S7 -6 21 -4 43 -9 50 -12" stroke="#d6f7ff" stroke-width="1.5" opacity=".95"/>
        <path d="M-28 13l6 -2m33 -15 5 1m12 -1 7 -2" stroke="#effdff"/></g>`}
      ${level.marks.map((trace, i) => {
        const x = region(i), y = [73, 68, 72][i], value = values?.[i], match = value === level.goals[i];
        const color = value ? hue[value.split(':')[0]] : '#998478';
        const lightRay = match ? `M${x} 102V${y + 6}` : `M${x} 102Q${x - 6} ${y + 18} ${x + 25} ${y - 19}`;
        return (value && value !== 'lost'
          ? `<path d="${lightRay}" stroke="${color}" opacity=".18" stroke-width="10"/><path d="${lightRay}" stroke="${color}" opacity=".63" stroke-width="1.6"/>`
          : `<path d="M${x} 91v11" stroke="${color}" stroke-dasharray="2 3"/>`) +
          `<g transform="translate(${x} ${y})">${traceSurface(trace, match)}</g>` +
          (value && !match && value !== 'lost'
            ? `<g transform="translate(${x + 25} ${y - 20}) rotate(62) scale(.46)" opacity=".86">${signal(value)}</g>`
            : '');
      }).join('')}`;
  }
  const traceLabel = {
    fire: 'обугленное пятно', heat: 'блик на полу',
    'fire:thread': 'протяжка на полу', 'fire:heat': 'виток с бликом внутри',
    'water:thread': 'сплошной мокрый след', 'glass:thread': 'гранёная протяжка',
  };
  function paintField() {
    const index = level.index;
    effect.toggleAttribute('hidden', !fieldScene());
    if (!fieldScene()) return;
    effect.setAttribute('viewBox', `0 0 360 ${index === 5 ? 86 : index === 7 ? 120 : 102}`);
    let summary, drawing;
    if (index === 5) {
      const now = hasCast ? 'После пуска' : observed ? 'После пробы' : 'До пуска';
      summary = `${now}: ${(observed ?? []).map((v) => label[v] || 'нет потока').join(', ')}. Образец: цельная обмотка столба и отдельная искра.`;
      drawing = titleAt(85, 15, now) + titleAt(267, 15, 'Образец') +
        `<path d="M180 12v68" stroke="#7c7464" stroke-dasharray="2 5"/>
         <g transform="translate(81 0)">${column(observed)}</g>
         <g transform="translate(261 0)">${column(level.goals)}</g>`;
    } else if (index === 7) {
      summary = waveChoices + ' ' + (observed ? observed.map((v) => label[v] || 'нет потока').join(', ') : 'Фронт пуст.');
      drawing = titleAt(89, 13, 'Широкий гребень') + titleAt(271, 13, 'Плотный виток') +
        `<text x="180" y="29" class="wave-or">или</text>` +
        `<g transform="translate(14 18) scale(.44)">${wave(level.forms[0])}</g>
         <g transform="translate(193 18) scale(.44)">${wave(level.forms[1])}</g>
         <path d="M12 55h336" stroke="#867259" opacity=".55"/>
         <g transform="translate(0 41)">${wave(observed)}</g>`;
    } else {
      const lit = observed?.filter((v, i) => v === level.goals[i]).length ?? 0;
      summary = `Слева направо: ${level.marks.map((trace, i) => `${traceLabel[trace]}, образец: ${label[level.goals[i]]}`).join('; ')}. Проявлено следов: ${lit} из трёх.`;
      drawing = floor(observed);
    }
    effect.setAttribute('aria-label', summary);
    $('#effect-scene').innerHTML = drawing;
  }
  function socket(state = '') {
    const color = state === 'miss' ? '#ffb28e' : state === 'lit' ? '#fff2bd' : '#ebc18e';
    return `<path d="M0 -35v13m-13 10L0 -19l13 7M-22 8Q0 -4 22 8L0 23Z" stroke="${color}" fill="#182733" opacity=".86"/>
      <ellipse cy="8" rx="6" ry="3" stroke="${color}" ${state === 'lit' ? `fill="${color}"` : ''}/>`;
  }
  const entryGoalNames = { 'fire:water': 'Огонь внутри', 'water:bolt': 'Вода внутри', bolt: 'Искра' };
  const entryGoalName = (type) => entryGoalNames[type] ?? label[type];
  const usesSockets = () => level.index === 7;
  function target(i) {
    return usesSockets() ? socket() : `${plate}${marker(i)}<g class="wanted">${signal(level.goals[i])}</g>`;
  }
  function showEnd(i, actual, goal, compatible) {
    const b = button(level.ends[i]),
      match = compatible ?? (actual === goal);
    b.classList.toggle('lit', match);
    b.classList.toggle('miss', !match);
    if (usesSockets()) {
      b.querySelector('svg').innerHTML = socket(match ? 'lit' : 'miss') +
        (!match ? `<path d="${actual ? 'M14 -16l8 8m0 -8l-8 8' : 'M14 -12h8'}" stroke="#ffb28e" stroke-width="2.7"/>` : '');
      return;
    }
    b.querySelector('svg').innerHTML =
      plate +
      marker(i) +
      (match
        ? signal(actual) + '<path d="M16 -24l5 5 10 -12" stroke="#99ffda" stroke-width="3"/>'
        : `<path d="M-19 -18l7 7m0 -7l-7 7" stroke="#ffa399" stroke-width="2"/>
         <g transform="translate(-14 5) scale(.6)">${actual ? signal(actual) : '<path d="M-7 0H7"/>'}</g>
         <circle cx="14" cy="4" r="13" stroke="#ffda99" stroke-dasharray="2 3"/>
         <g transform="translate(14 4) scale(.54)">${signal(goal)}</g>`);
  }
  function add(id, [x, y]) {
    const b = document.createElement('button'),
      source = Loom.sources.includes(id),
      end = level.ends.indexOf(id);
    b.id = id;
    b.className = 'node ' + (source ? 'source' : end >= 0 ? 'end' : 'rune');
    b.style.left = x / 3.6 + '%';
    b.style.top = y / 3.8 + '%';
    if (source) b.style.setProperty('--tone', hue[id]);
    const mark = end >= 0 ? target(end) : '<circle class="plate" r="27"/>' + icons[id];
    b.innerHTML = `<svg aria-hidden="true" viewBox="-34 -34 68 68">${mark}</svg><span class="name">${level.names[id]}</span>`;
    if (entryBefore?.[end] && level.index !== 5) {
      b.classList.add('entry-changed');
      const goal = entryGoalName(level.goals[end]);
      if (goal !== level.names[id]) {
        const caption = document.createElement('span');
        caption.className = 'entry-caption';
        caption.textContent = goal;
        b.append(caption);
      }
    }
    const traceClass = probeLabelClass(end);
    if (traceClass) {
      if (pairedProbe()) b.classList.add('probe-contact');
      const trace = document.createElement('span');
      trace.className = traceClass;
      trace.textContent = level.mark;
      b.append(trace);
    }
    board.append(b);
    b.onclick = (e) => {
      if (e.detail === 0) tap(id);
    };
    b.onpointerdown = (e) => begin(e, id);
    b.onpointermove = move;
    b.onpointerup = finish;
    b.onpointercancel = b.onlostpointercapture = cancel;
  }
  function art(name) {
    if (host?.story) $('#scene-art').src = `../art/${name}.webp`;
    $('header').style.setProperty('--art', `url('../art/${name}.webp')`);
  }
  function load(data) {
    session++;
    ({ level, edges } = data);
    entryBefore = entryComparison(data.completed);
    hasCast = false;
    observed = null;
    if (level.index === 5) {
      const probe = Loom.scene(4, level.grip);
      const record = Loom.restore(probe, data.completed ?? edges);
      if (record) {
        const previous = Loom.run(probe, record);
        if (previous.won) observed = previous.actual;
      }
    }
    document.documentElement.classList.toggle('quiet', !!host?.quiet);
    document.documentElement.classList.remove('cast-once');
    document.documentElement.classList.toggle('field-scene', fieldScene());

    document.documentElement.dataset.scene = level.index;
    paintField();
    selected = tail = drag = null;
    history = [];
    mode = 'edit';
    $('#chapter').textContent = level.chapter;
    art(level.art);
    $('h1').textContent = level.title;
    const task = $('#task');
    if (host?.story && !level.control) {
      const quote = document.createElement('q');
      quote.textContent = level.task;
      task.replaceChildren(...(level.quoteBy ? [level.quoteBy + ': ', quote] : [quote]));
    } else task.textContent = level.task;
    $('#basis').hidden = !(host?.story && !host.quiet && level.index === 4 && level.goals[0] === 'water');
    $('#draft').removeAttribute('d');
    $('#draft-dir').removeAttribute('d');
    $('#pulses').replaceChildren();
    board.querySelectorAll('button').forEach((b) => b.remove());
    $('#swap').hidden = !level.choice;
    Object.entries(level.points).forEach(([id, pos]) => add(id, pos));
    $('#dictionary').innerHTML = (fieldDocs[level.index] ? `<p>${fieldDocs[level.index]}</p>` : '') +
      Object.entries(docs)
        .filter(([id]) => level.points[id])
        .map(
          ([id, text]) =>
            `<p><svg viewBox="-24 -24 48 48" aria-hidden="true">${icons[id]}</svg><span><b>${level.names[id]}.</b> ${text}</span></p>`,
        )
        .join('');
    refresh();
    save();
    say(
      host?.quiet
        ? ''
        : host?.story
          ? (level.index === 5 ? '' : level.hint)
        : [
            'Веди от знака к знаку или коснись их по очереди. Затем пусти эфир.',
            'Развилка даёт две копии того, что в неё входит.',
            '«Сплести» оборачивает свободную стихию вокруг нити.',
            'Повтори связь, чтобы снять её. Новая линия может заменить старую.',
            '',
            'Протяни линию в обратную сторону, чтобы развернуть поток.',
            'Смотри на форму и сердцевину каждого образца.',
          ][level.index],
    );
  }
  function line(edge) {
    const a = level.points[edge.from],
      b = level.points[edge.to];
    // Bend tap connections around unrelated signs; crossing a line is not a junction.
    const dx = b[0] - a[0],
      dy = b[1] - a[1],
      length = Math.hypot(dx, dy);
    let ink = edge.ink;
    if (!ink.length) {
      let best = -Infinity,
        control;
      for (const bend of [0, 70, -70, 120, -120, 170, -170]) {
        const cx = (a[0] + b[0]) / 2 - (dy * bend) / length,
          cy = (a[1] + b[1]) / 2 + (dx * bend) / length;
        let clear = 58;
        for (let i = 1; i < 20; i++) {
          const t = i / 20,
            u = 1 - t;
          const x = u * u * a[0] + 2 * u * t * cx + t * t * b[0],
            y = u * u * a[1] + 2 * u * t * cy + t * t * b[1];
          clear = Math.min(clear, 40 + x, 400 - x, 40 + y, 420 - y);
          for (const node of Object.values(level.points)) {
            if (node !== a && node !== b) clear = Math.min(clear, Math.hypot(x - node[0], y - node[1]));
          }
        }
        const score = clear - Math.abs(bend) * 0.06;
        if (score > best) {
          best = score;
          control = [cx, cy];
        }
      }
      return `M${a} Q${control} ${b}`;
    }
    let d = `M${a}`;
    ink.forEach(([x, y], i) => {
      const [u, v] = ink[i + 1] || b;
      d += `Q${x} ${y} ${(x + u) / 2} ${(y + v) / 2}`;
    });
    return d + `L${b}`;
  }
  function paint() {
    const area = $('#edges');
    area.replaceChildren();
    for (const edge of edges) {
      const d = line(edge);
      area.insertAdjacentHTML(
        'beforeend',
        `<g stroke-linecap="round"><path d="${d}" stroke="#08121e" stroke-width="9"/><path d="${d}" stroke="#e9b96e" stroke-width="2.6"/></g>`,
      );
    }
    // Place direction marks away from crossings, on top of all the strands.
    const paths = Array.from(area.children, (g) => g.lastElementChild);
    const samples = paths.map((p) =>
      Array.from({ length: 25 }, (_, i) => p.getPointAtLength((p.getTotalLength() * i) / 24)),
    );
    paths.forEach((path, index) => {
      const len = path.getTotalLength();
      let best = 0,
        mid = len / 2;
      for (const f of [0.5, 0.4, 0.6, 0.3, 0.7]) {
        const p = path.getPointAtLength(f * len);
        let space = Math.min(35, f * len, (1 - f) * len);
        for (const [j, row] of samples.entries())
          if (j !== index)
            for (const q of row) space = Math.min(space, Math.hypot(p.x - q.x, p.y - q.y));
        if (space > best) {
          best = space;
          mid = f * len;
        }
      }
      const p = path.getPointAtLength(mid - 1),
        q = path.getPointAtLength(mid + 1);
      area.insertAdjacentHTML(
        'beforeend',
        `<path d="M${p.x} ${p.y}L${q.x} ${q.y}" stroke="#fff3d4" stroke-width="1.7" marker-end="url(#arrow)"/>`,
      );
    });
  }
  function refresh() {
    if (mode === 'edit') paint();
    const outcome = mode === 'result' || mode === 'won' ? Loom.run(level, edges) : null;
    const outputsShown = outcome?.actual;
    for (const id of Object.keys(level.points)) {
      const b = button(id),
        i = level.ends.indexOf(id);
      b.classList.toggle('selected', selected === id);
      b.classList.toggle('tail', tail === id);
      if (Loom.outputs(id)) b.setAttribute('aria-pressed', String(selected === id));
      let desc = endName(id);
      if (i >= 0) {
        if (level.index === 8) desc += `, ${traceLabel[level.marks[i]]}, образец: ${label[level.goals[i]]}`;
        else if (level.index === 7) desc += ', участок фронта. ' + waveChoices;
        else desc += level.choice && !outcome
          ? ', один из двух концов столба'
          : ', цель: ' + label[(outcome?.goals ?? level.goals)[i]];
      }
      if (entryBefore?.[i]) desc += ', до перехода: ' + label[entryBefore[i]];
      if (probeLabelClass(i)) desc += ', ' + level.mark;
      if (host?.story && level.index === 4 && i === 0 && level.goals[i] === 'water')
        desc += ' у основания столба';
      if (level.index === 6 && i >= 0) desc += ', ' + ['слева', 'в центре', 'справа'][i];
      if (i >= 0 && outputsShown) desc += ', получено: ' + (label[outputsShown[i]] || 'нет потока');
      const next = edges.filter((e) => e.from === id).map((e) => endName(e.to));
      if (next.length) desc += ', ведёт к: ' + next.join(', ');
      b.setAttribute('aria-label', desc);
    }
    const busy = mode === 'run';
    undo.disabled = busy || (!edges.length && !history.length);
    help.disabled = busy;
    cast.disabled = busy;
    cast.textContent =
      mode === 'won'
        ? level.control
          ? 'Завершить пробу'
          : level.index === 6
          ? 'Другой узор'
          : level.index === 5 && !host?.story
            ? 'Испытать себя'
            : 'Дальше'
        : busy
          ? 'Эфир идёт…'
          : 'Пустить эфир';
    help.textContent = mode === 'won' && !host ? (level.index === 6 ? 'С начала' : 'Повторить') : 'Руны';
  }
  function edit(discardEntry = false) {
    selected = tail = null;
    if (discardEntry && level.index >= 7 && observed) settle(null);
    // Keep the incoming comparison through selection, but never predict a changed drawing.
    if (mode === 'edit' && !(discardEntry && entryBefore)) return;
    entryBefore = null;
    mode = 'edit';
    $('#swap').hidden = !level.choice;
    art(level.art);
    for (const n of board.querySelectorAll('button'))
      n.classList.remove('lit', 'miss', 'live', 'entry-changed');
    level.ends.forEach((id, i) => {
      const node = button(id);
      node.querySelector('.entry-caption')?.remove();
      node.querySelector('svg').innerHTML = target(i);
    });
  }
  function draw(route, byTap = false) {
    let working = edges;
    for (const { from, to, ink } of route) {
      const r = Loom.connect(level, working, from, to, ink);
      if (r.error) {
        selected = tail = null;
        refresh();
        say(r.error, 'fail');
        return;
      }
      working = r.edges;
    }
    const last = route.at(-1),
      removed = !working.some((e) => e.from === last.from && e.to === last.to);
    const detached = edges.filter((edge) => !working.includes(edge));
    history.push(edges);
    if (history.length > 60) history.shift();
    edges = working;
    edit(true);
    if (byTap && !removed && Loom.outputs(last.to) && !edges.some((e) => e.from === last.to))
      tail = last.to;
    play('glass');
    refresh();
    save();
    const links = route
      .map((e) => endName(e.from))
      .concat(endName(last.to))
      .join(' → ');
    const replaced = detached.filter((e) => !working.some((w) => w.from === e.to && w.to === e.from));
    const notice = replaced.length
      ? ' Снято: ' +
        replaced.map((e) => level.names[e.from] + ' → ' + level.names[e.to]).join(', ') +
        '.'
      : '';
    say(removed ? 'Связь снята: ' + links : links + (tail ? ' → …' : '.') + notice);
  }
  const runeDoc = (id) => docs[id] || docs[id === 'fork2' ? 'fork' : id === 'thread2' ? 'thread' : ''];
  function tap(id) {
    if (drag || mode === 'run') return;
    ignorePointerCastUntil = 0;
    // A just-shaped thread can fill the weave's other port. Do not silently
    // replace a connection or guess a port; an explicit start still takes precedence.
    const freeWeaveInput = (tail === 'thread' || tail === 'thread2') && id === 'weave' &&
      edges.filter((e) => e.to === id).length === 1 && !Loom.connect(level, edges, tail, id).error;
    const from = selected ?? (Loom.inputs(id) && (freeWeaveInput || !Loom.outputs(id) ||
      !edges.some((e) => e.to === id || e.from === id)) ? tail : null);
    if (from && from !== id) {
      draw([{ from, to: id, ink: [] }], true);
      return;
    }
    if (!Loom.outputs(id)) {
      say(
        endName(id) +
          ': ' +
          (level.choice
            ? 'одна нить с огнём, другая без.'
            : level.index === 7
              ? waveChoices
              : level.index === 8
                ? label[level.goals[level.ends.indexOf(id)]] + '.'
                : label[level.goals[level.ends.indexOf(id)]] + '. Веди сюда от знака ниже.'),
      );
      return;
    }
    const starting = id !== selected;
    if (mode !== 'result') edit();
    selected = starting ? id : null;
    refresh();
    say(
      !selected
        ? 'Выбор снят.'
        : endName(id) +
            '. ' +
            (runeDoc(id) || 'Куда направить поток?'),
    );
  }
  function local(e) {
    const r = board.getBoundingClientRect();
    return [((e.clientX - r.left) * 360) / r.width, ((e.clientY - r.top) * 380) / r.height];
  }
  const dist = ([a, b], [x, y]) => Math.hypot(x - a, y - b);
  const hit = (p, r) => Object.keys(level.points).find((id) => dist(level.points[id], p) < r);
  function begin(e, id) {
    if (drag || mode === 'run' || !e.isPrimary || e.button !== 0) return;
    drag = { id, pid: e.pointerId, start: local(e), points: [] };
    e.currentTarget.setPointerCapture(e.pointerId);
  }
  function direction(p, origin) {
    const [dx, dy] = [p[0] - origin[0], p[1] - origin[1]];
    const length = Math.hypot(dx, dy);
    if (length <= 8) return;
    const [u, v] = [dx / length, dy / length];
    const rect = board.getBoundingClientRect();
    const sx = rect.width / 360, sy = rect.height / 380;
    const bounds = [Math.max(0, -rect.left / sx), Math.max(0, -rect.top / sy),
      Math.min(360, (document.documentElement.clientWidth - rect.left) / sx),
      Math.min(380, (document.documentElement.clientHeight - rect.top) / sy)];
    const inward = Math.atan2((190 - p[1]) * sy, (180 - p[0]) * sx);
    const candidates = [[v, -u], [-v, u], ...Array.from({ length: 8 }, (_, i) => {
      const a = inward + (i % 2 ? -1 : 1) * Math.ceil(i / 2) * Math.PI / 4;
      return [Math.cos(a), Math.sin(a)];
    })];
    // Prefer a mark beside the stroke; at an edge move the whole arrow inwards.
    for (const [a, b] of candidates) {
      const x = p[0] + a * 48 / sx, y = p[1] + b * 48 / sy;
      if (x < bounds[0] + 18 || x > bounds[2] - 18 || y < bounds[1] + 18 || y > bounds[3] - 18) continue;
      return `M${x - u * 8} ${y - v * 8}L${x + u * 8} ${y + v * 8}`;
    }
  }
  function move(e) {
    if (drag?.pid !== e.pointerId) return;
    const p = local(e),
      pts = drag.points;
    if (dist(pts.at(-1) || drag.start, p) < (pts.length ? 4 : 9)) return;
    if (Loom.isPoint(p) && pts.length < 180) pts.push(p.map(Math.round));
    const dest = hit(p, 36);
    const origin = level.points[drag.id];
    $('#draft').setAttribute('d', `M${origin} L${pts.concat([p]).join(' ')}`);
    if (fieldScene()) {
      const arrow = direction(p, origin);
      if (arrow) $('#draft-dir').setAttribute('d', arrow);
      else $('#draft-dir').removeAttribute('d');
    }
    for (const id of Object.keys(level.points))
      button(id).classList.toggle('aim', dest === id || drag.id === id);
    say(endName(drag.id) + ' → ' + (dest && dest !== drag.id ? endName(dest) : '…'));
  }
  function cancel(e) {
    if (drag?.pid !== e.pointerId) return;
    drag = null;
    $('#draft').removeAttribute('d');
    $('#draft-dir').removeAttribute('d');
    board.querySelectorAll('.aim').forEach((el) => el.classList.remove('aim'));
    if (e.type !== 'pointerup') say('Жест прерван. Связи сохранены.');
  }
  function finish(e) {
    if (drag?.pid !== e.pointerId) return;
    const { id, start, points } = drag;
    cancel(e);
    const p = local(e),
      dest = hit(p, 36);
    if (!points.length && dist(p, start) < 9) {
      tap(id);
      return;
    }
    if (!dest || dest === id) {
      say('Отпусти на другом знаке. Рисунок не изменён.');
      return;
    }
    // A deliberate bend through a rune joins it. A straight line passing
    // behind another sign still connects only its two endpoints.
    const route = [];
    let from = id,
      ink = [];
    for (const pt of points) {
      const via = hit(pt, 21);
      if (via && via !== id && via !== dest && via !== from && Loom.inputs(via) && Loom.outputs(via)) {
        const a = level.points[from],
          b = level.points[dest],
          q = level.points[via];
        if (dist(a, q) + dist(q, b) - dist(a, b) > 22) {
          route.push({ from, to: via, ink });
          from = via;
          ink = [];
          continue;
        }
      }
      if (!via) ink.push(pt);
    }
    route.push({ from, to: dest, ink });
    for (const edge of route) {
      if (
        points.some((pt) => {
          const via = hit(pt, 24);
          return (
            via &&
            via !== edge.from &&
            via !== edge.to &&
            !route.some((e) => e.from === via || e.to === via)
          );
        })
      )
        edge.ink = [];
    }
    draw(route);
  }
  function travel(i, type) {
    const group = $('#edges').children[i],
      path = group.children[1],
      len = path.getTotalLength();
    const color = hue[type.split(':')[0]];
    path.setAttribute('stroke', color);
    path.setAttribute('stroke-width', 4);
    if (reduced.matches) return;
    group.insertAdjacentHTML(
      'beforeend',
      `<path class="current" d="${path.getAttribute('d')}" stroke="white" stroke-width="1.6"/>`,
    );
    const pulse = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    pulse.innerHTML =
      '<circle r="19" fill="#091321" opacity=".83"/><g transform="scale(.7)" stroke-width="2">' +
      signal(type) +
      '</g>';
    $('#pulses').append(pulse);
    return new Promise((resolve) => {
      const start = performance.now(),
        duration = Math.max(360, Math.min(800, len * 3));
      function tick(now) {
        const u = Math.min(1, (now - start) / duration),
          p = path.getPointAtLength(Math.max(0, len * u));
        pulse.setAttribute('transform', `translate(${p.x} ${p.y})`);
        if (u < 1) requestAnimationFrame(tick);
        else {
          pulse.remove();
          resolve();
        }
      }
      requestAnimationFrame(tick);
    });
  }
  async function run() {
    const currentSession = session;
    edit(true);
    hasCast = true;
    document.documentElement.classList.add('cast-once');
    if (level.index >= 7) settle(null);
    const arrivals = [];
    paint();
    mode = 'run';
    refresh();
    say('');
    const { won, result, waves, goals, actual } = Loom.run(level, edges);
    play(level.index === 7 ? 'spark' : level.index === 8 ? 'glass' : 'water');
    for (const wave of waves) {
      for (const [id, type] of wave) {
        const b = button(id),
          index = level.ends.indexOf(id);
        if (index === -1) b.classList.add(type === 'lost' ? 'miss' : 'live');
        else {
          arrivals[index] = type;
          if (!usesSockets()) showEnd(index, type, goals?.[index]);
        }
      }
      if (arrivals.length) settle(arrivals);
      await Promise.all(
        edges.map((e, i) => (wave.some(([id]) => id === e.from) ? travel(i, result[e.from]) : null)),
      );
      if (currentSession !== session) return;
    }
    const isWave = usesSockets();
    const validEdges = isWave && level.forms.flatMap((form) => [form, [...form].reverse()])
      .some((form) => [0, 2].every((i) => !actual[i] || actual[i] === form[i]));
    actual.forEach((value, i) => {
      if (isWave) showEnd(i, value, goals?.[i], i === 1 ? value === 'fire:heat' :
        Boolean(value && validEdges));
      else if (!value) showEnd(i, value, goals?.[i]);
    });
    settle(actual);
    mode = won ? 'won' : 'result';
    refresh();
    if (won) {
      $('#swap').hidden = true;
      if (!host?.story)
        art(['string', 'pillar', 'helix', 'steam', 'charge', 'filament', 'filament'][level.index]);
      say(isWave ? (actual.includes('fire:thread') ? 'Широкий гребень' : 'Плотный виток') : level.win, 'win');
      play(!host?.story && level.index === 3 ? 'steam' : 'unbind');
      cast.focus({ preventScroll: true });
      return;
    }
    if (level.index === 7) {
      const brief = { 'fire:heat': 'виток огня', 'heat:fire': 'виток жара', 'fire:thread': 'огненная нить' };
      say(actual.map((v) => brief[v] ?? label[v] ?? 'пусто').join(' · ') + '.', 'fail');
      return;
    }
    if (level.index === 8) {
      const i = actual.findIndex((value, i) => value && value !== goals[i]);
      say(i >= 0 ? `${level.names[level.ends[i]]} — ${label[actual[i]]}, след не проявился.` : 'Не на все следы лёг свет.', 'fail');
      return;
    }
    const bad = actual.findIndex((v, i) => v && v !== goals[i]);
    const missing = actual.findIndex((v) => !v);
    const stranded = edges.find((e) => result[e.from] && !result[e.to]);
    const wrong = Object.keys(result).find((k) => result[k] === 'lost');
    if (wrong)
      say(
        wrong === 'weave'
          ? 'Оболочка не получилась. Нужны нить и свободный поток другой стихии.'
          : 'Форма распалась: руна принимает свободную стихию.',
        'fail',
      );
    else if (bad !== -1)
      say(
        level.choice && actual[0] === actual[1] && [waterType, 'water:fire'].includes(actual[0])
          ? actual[0] === waterType
            ? 'Оба конца остались без огненной оболочки.'
            : 'Огонь охватил оба конца. На одном конце должна остаться нить воды без огня.'
          : `${level.names[level.ends[bad]]}: ${label[actual[bad]]}. Нужно: ${label[goals[bad]]}.`,
        'fail',
      );
    else if (stranded) say(`${level.names[stranded.to]}: не хватает второго потока.`, 'fail');
    else say(`${endName(level.ends[missing])}: сюда эфир не дошёл.${fieldScene() ? '' : ' Проверь линии от источника.'}`, 'fail');
  }
  const waterType = 'water:thread';
  cast.onclick = (event) => {
    if (event.detail > 0 && performance.now() < ignorePointerCastUntil) return;
    ignorePointerCastUntil = 0;
    if (drag || mode === 'run') return;
    if (mode === 'won') {
      if (host?.story) {
        host.onAdvance?.(edges);
        return;
      }
      const variant =
        level.index >= 5 ? Loom.randomVariant(level.index === 6 ? level.variant : undefined) : 0;
      load(Loom.next(level, edges, variant));
      $('h1').focus({ preventScroll: true });
      return;
    }
    if (!edges.length) {
      say('Соедини два знака, чтобы дать эфиру путь.');
      return;
    }
    run();
  };
  undo.onclick = () => {
    if (mode === 'run' || drag) return;
    ignorePointerCastUntil = 0;
    edit(true);
    edges = history.pop() ?? edges.slice(0, -1);
    refresh();
    save();
    say('Последний ход отменён.');
  };
  help.onclick = () => {
    if (drag || mode === 'run') return;
    if (mode === 'won' && !host) {
      load({ level: level.index === 6 ? Loom.scene(0) : level, edges: [] });
      return;
    }
    $('dialog').showModal();
  };
  board.addEventListener('pointerdown', () => {
    ignorePointerCastUntil = 0;
  });
  board.addEventListener('keydown', (event) => {
    ignorePointerCastUntil = 0;
    if (event.key !== 'Escape' || mode === 'run') return;
    if (drag) cancel({ pointerId: drag.pid, type: 'keydown' });
    else if (selected || tail) {
      selected = tail = null;
      refresh();
      say('Выбор снят.');
    }
  });
  if (window.parent !== window && new URLSearchParams(location.search).has('embed')) {
    document.documentElement.classList.add('embedded');
    $('#sound').hidden = true;
    $('#back').onclick = () => host?.onExit?.();
    window.LoomPlayer = {
      mount(data, options) {
        host = options;
        document.documentElement.classList.toggle('story', host.story);
        $('#scene-art').hidden = !host.story;
        $('#back').hidden = !host.onExit;
        load(data);
        $('dialog').close();
        window.scrollTo(0, 0);
        $('h1').focus({ preventScroll: true });
        // Pointer click counts can restart at one when the book hands off to this frame.
        ignorePointerCastUntil = host.story && host.fromReadPointer ? performance.now() + 320 : 0;
      },
    };
  } else {
    load(restore() ?? { level: Loom.scene(0), edges: [] });
  }
})();
