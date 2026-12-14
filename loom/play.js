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
  icons.fork2 = icons.fork;
  const hue = { fire: '#ff9c46', water: '#74ebff', bolt: '#dab0ff', lost: '#ff9b90' };
  const label = {
    water: 'капля',
    fire: 'пламя',
    bolt: 'искра',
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
    (id.startsWith('fork') && level.points.fork2 ? (id === 'fork' ? ' слева' : ' справа') : '');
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
  function signal(type) {
    if (!type) return '';
    if (type === 'lost') return '<path d="M-9 -10L9 10M9 -10L-9 10" stroke="#ffa399" stroke-width="3"/>';
    const [element, shape] = type.split(':'),
      c = hue[element];
    if (!shape) return `<g color="${c}" stroke="${c}">${icons[element]}</g>`;
    if (shape === 'orb')
      return `<circle r="14" fill="#12638e" stroke="${c}"/><path d="M-9 -4q3 -6 9 -6" stroke="white"/>`;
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
  const entryGoalNames = { 'fire:water': 'Огонь внутри', 'water:bolt': 'Вода внутри', bolt: 'Искра' };
  const entryGoalName = (type) => entryGoalNames[type] ?? label[type];
  function target(i) {
    return `${plate}${marker(i)}<g class="wanted">${signal(level.goals[i])}</g>`;
  }
  function showEnd(i, actual, goal) {
    const b = button(level.ends[i]),
      match = actual === goal;
    b.classList.add(match ? 'lit' : 'miss');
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
    if (entryBefore?.[end]) {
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
    selected = tail = drag = null;
    history = [];
    mode = 'edit';
    $('#chapter').textContent = level.chapter;
    art(level.art);
    $('h1').textContent = level.title;
    const task = $('#task');
    if (host?.story) {
      const quote = document.createElement('q');
      quote.textContent = level.task;
      task.replaceChildren(...(level.quoteBy ? [level.quoteBy + ': ', quote] : [quote]));
    } else task.textContent = level.task;
    $('#basis').hidden = !(host?.story && level.index === 4 && level.goals[0] === 'water');
    $('#draft').removeAttribute('d');
    $('#pulses').replaceChildren();
    board.querySelectorAll('button').forEach((b) => b.remove());
    $('#swap').hidden = !level.choice;
    Object.entries(level.points).forEach(([id, pos]) => add(id, pos));
    $('#dictionary').innerHTML = Object.entries(docs)
      .filter(([id]) => level.points[id])
      .map(
        ([id, text]) =>
          `<p><svg viewBox="-24 -24 48 48" aria-hidden="true">${icons[id]}</svg><span><b>${level.names[id]}.</b> ${text}</span></p>`,
      )
      .join('');
    refresh();
    save();
    say(
      host?.story
        ? level.hint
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
      b.setAttribute('aria-pressed', String(selected === id));
      let desc = endName(id);
      if (i >= 0)
        desc +=
          level.choice && !outcome
            ? ', один из двух концов столба'
            : ', цель: ' + label[(outcome?.goals ?? level.goals)[i]];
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
        ? level.index === 6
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
  function tap(id) {
    if (drag || mode === 'run') return;
    ignorePointerCastUntil = 0;
    const from =
      selected ??
      (Loom.inputs(id) && (!Loom.outputs(id) || !edges.some((e) => e.to === id || e.from === id))
        ? tail
        : null);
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
            (docs[id] || docs[id === 'fork2' ? 'fork' : ''] || 'Куда направить поток?'),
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
  function move(e) {
    if (drag?.pid !== e.pointerId) return;
    const p = local(e),
      pts = drag.points;
    if (dist(pts.at(-1) || drag.start, p) < (pts.length ? 4 : 9)) return;
    if (Loom.isPoint(p) && pts.length < 180) pts.push(p.map(Math.round));
    const dest = hit(p, 36);
    $('#draft').setAttribute('d', `M${level.points[drag.id]} L${pts.concat([p]).join(' ')}`);
    for (const id of Object.keys(level.points))
      button(id).classList.toggle('aim', dest === id || drag.id === id);
    say(endName(drag.id) + ' → ' + (dest && dest !== drag.id ? endName(dest) : '…'));
  }
  function cancel(e) {
    if (drag?.pid !== e.pointerId) return;
    drag = null;
    $('#draft').removeAttribute('d');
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
    paint();
    mode = 'run';
    refresh();
    say('');
    const { won, result, waves, goals, actual } = Loom.run(level, edges);
    play('water');
    for (const wave of waves) {
      for (const [id, type] of wave) {
        const b = button(id),
          index = level.ends.indexOf(id);
        if (index === -1) b.classList.add(type === 'lost' ? 'miss' : 'live');
        else showEnd(index, type, goals[index]);
      }
      await Promise.all(
        edges.map((e, i) => (wave.some(([id]) => id === e.from) ? travel(i, result[e.from]) : null)),
      );
      if (currentSession !== session) return;
    }
    actual.forEach((value, i) => {
      if (!value) showEnd(i, value, goals[i]);
    });
    mode = won ? 'won' : 'result';
    refresh();
    if (won) {
      $('#swap').hidden = true;
      if (!host?.story)
        art(['string', 'pillar', 'helix', 'steam', 'charge', 'filament', 'filament'][level.index]);
      say(level.win, 'win');
      play(!host?.story && level.index === 3 ? 'steam' : 'unbind');
      cast.focus({ preventScroll: true });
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
    else say(`${endName(level.ends[missing])}: сюда эфир не дошёл. Проверь линии от источника.`, 'fail');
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
