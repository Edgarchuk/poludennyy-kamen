'use strict';
const traces = (() => {
  const section = $('#traces'),
    field = $('#field'),
    help = $('#guide-trace');
  const ctx = field.querySelector('canvas').getContext('2d');
  ctx.scale(2, 2);
  const floor = new Image();
  floor.src = 'art/floorlight.webp';
  const { sin, cos, PI } = Math;
  const distance = ThreadPath.distance;
  const note = (text) => ($('#intent').textContent = text);
  let lines, drag, prior, before, previousCursor;
  floor.onload = () => {
    if (stage === 'lens' && !section.hidden) paint();
  };
  const flame = 'Проведи между искрами. Направление и резкость взмаха зададут форму огненной волны.';
  const glass = 'Тяни лупу за ручку. От развилки веди стекло по тонким золотым нитям до ожогов.';
  let record, map, stage, busy, cursor, active, points, first, started, hint, water, charge;
  function restore() {
    if (record) return record;
    try {
      const saved = JSON.parse(localStorage.getItem(key + ':wave'));
      if (Embers.valid(saved)) record = saved;
    } catch {}
    return record;
  }
  function save() {
    try {
      localStorage.setItem(key + ':wave', JSON.stringify(record));
    } catch {}
  }
  function stroke(path, color, width, blur = 0) {
    ctx.strokeStyle = ctx.shadowColor = color;
    ctx.shadowBlur = blur;
    ctx.lineWidth = width;
    ctx.lineJoin = ctx.lineCap = 'round';
    ctx.beginPath();
    for (const p of path) ctx.lineTo(...p);
    ctx.stroke();
    ctx.shadowBlur = 0;
  }
  function ring([x, y], size, color, thickness = 1) {
    ctx.strokeStyle = color;
    ctx.lineWidth = thickness;
    ctx.beginPath();
    ctx.arc(x, y, size, 0, 2 * PI);
    ctx.stroke();
  }
  function flare([x, y], r, color) {
    const glow = ctx.createRadialGradient(x, y, 0, x, y, r);
    glow.addColorStop(0, color);
    glow.addColorStop(1, color.slice(0, 7) + '00');
    ctx.fillStyle = glow;
    ctx.fillRect(x - r, y - r, 2 * r, 2 * r);
  }
  function glint([x, y], r, color) {
    stroke(
      [
        [x - r, y],
        [x + r, y],
      ],
      color,
      1.3,
      5,
    );
    stroke(
      [
        [x, y - r * 1.35],
        [x, y + r * 1.35],
      ],
      color,
      1.3,
      5,
    );
  }
  function ribbon(line, power = 1) {
    stroke(line, '#ff44088c', 11 * power, 21);
    stroke(line, '#ff932d', 4 * power, 9);
    stroke(line, '#fff6b4', 1.8 * power);
    line.forEach(([x, y], i) => {
      const size = 6 + sin(i * 37) * 5;
      stroke(
        [
          [x, y],
          [x + cos(i) * 8 * power, y - size * power * 1.7],
        ],
        '#ffbf57a0',
        1.5,
      );
    });
  }
  function fire() {
    if (points.length > 1) ribbon(ThreadPath.sample(points, 32));
    else {
      // Paired jets on the two hands; no target path to trace.
      for (const side of [-1, 1]) {
        const x = 180 + side * 114;
        flare([x, 120], 79, '#ff4508ac');
        for (let i = 0; i < 5; i++) {
          const strand = Array.from({ length: 32 }, (_, j) => {
            const t = j / 31;
            return [
              x + side * (cos(t * 6 + i) * 16 * (1 - t) - t * t * 38),
              157 - t * (58 + 9 * i) + sin(i + t * 7) * 4,
            ];
          });
          stroke(strand, i % 2 ? '#ffcd56' : '#ff751e', 3, 10);
        }
        glint([x, 148], 8, '#fff9c9');
      }
    }
    if (first) {
      ring(first, 13, '#fff3b7', 2);
      glint(first, 6, '#ffd680');
    }
    if (cursor) {
      ring(cursor, 10, '#ffeeab', 2);
      flare(cursor, 18, '#ffbb4a');
    }
  }
  // Every small cinder has a stable place, even after a reload or resize.
  function burn([x, y], index, lit) {
    const seed = x * 7 + y * 13;
    const r = 9 + map.scatter * 9;
    flare([x, y], r * 1.8, '#100803');
    if (lit) flare([x, y], r * 2, '#ff7117e5');
    for (let i = 0; i < 17; i++) {
      const a = seed + i * 3.48,
        d = r * (0.6 + 0.38 * cos(i * 12.7));
      const p = [x + cos(a) * d, y + sin(a) * d * 0.68];
      stroke([p, [p[0] + sin(a) * 5, p[1] - 3 - (i % 4)]], lit ? '#ffbe40' : '#da754dba', (i % 3) + 0.7);
    }
    if (lit) glint([x, y], 8, '#fff9db');
  }
  function residue(reveal) {
    stroke(water, reveal ? '#86ecff' : '#8bd3f56b', 2, 5);
    charge.forEach((p, i) => glint(p, 4 + i, reveal ? '#f8cbff' : '#cf91fbad'));
    ctx.save();
    ctx.globalAlpha = reveal ? 0.46 : 0.58;
    ribbon(map.wake, 0.51);
    ctx.restore();
    ring(map.origin, 7, '#ffeba0', 1.6);
    lines.forEach((path, i) => {
      const n = record.survey[i],
        done = record.found & (1 << i);
      const open = path.slice(0, n + 1);
      if (reveal || hint === i) {
        stroke(path, '#ff8526', 3, 6);
        stroke(path, '#fff3a3', 1);
      }
      if (n) {
        stroke(open, '#e77a26', 3, 6);
        stroke(open, '#ffe699', 1.4);
      }
      if (!done) {
        const tip = path[Math.max(n, 1)];
        flare(tip, 13, '#ff803a');
        glint(tip, 5, '#fff1ac');
      }
      burn(map.marks[i], i, done || reveal);
    });
  }
  function boards() {
    if (floor.naturalWidth) ctx.drawImage(floor, 0, 240, floor.naturalWidth, 560, 0, 0, 360, 230);
    ctx.fillStyle = '#061122b8';
    ctx.fillRect(0, 0, 360, 230);
  }
  function lens() {
    ctx.save();
    ctx.translate(0, Loupe.inset);
    ctx.save();
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(0, 0, 360, 230, 16);
    else ctx.rect(0, 0, 360, 230);
    ctx.clip();
    boards();
    residue(false);
    ctx.restore();
    if (busy) {
      ctx.restore();
      return;
    }
    const [x, y] = cursor,
      handle = Loupe.grip(cursor),
      r = Loupe.radius;
    const hot = lines.some((path, i) =>
      path.some((p, j) => j > record.survey[i] && distance(p, cursor) < 31),
    );
    const color = hot ? '#ffdc89' : '#93faef';
    // Grip lies below the optical axis, including at the rear edge of the floor.
    const shaft = [[x, y + r - 2], handle];
    stroke(shaft, '#100e19', 22, 10);
    stroke(shaft, '#ac7849', 18);
    stroke(shaft, '#16474c', 14);
    stroke(
      [
        [x - 4, y + r + 3],
        [x - 4, handle[1]],
      ],
      '#83e6d9',
      2,
    );
    for (const dy of [47, 51, 71, 87])
      stroke(
        [
          [x - 10, y + dy],
          [x + 10, y + dy],
        ],
        '#ffc678',
        3,
      );
    const base = ctx.createRadialGradient(x - 4, handle[1] - 6, 0, x, handle[1], 17);
    base.addColorStop(0, '#bcfff7');
    base.addColorStop(0.45, '#358b91');
    base.addColorStop(1, '#081729');
    ctx.fillStyle = base;
    ctx.beginPath();
    ctx.arc(...handle, 16, 0, 2 * PI);
    ctx.fill();
    ring(handle, 16, '#f5bd79', 2);
    glint(handle, 6, '#fff9d2');
    if (active === null) ring(handle, 21, '#9ce6da9f');
    ctx.save();
    ctx.beginPath();
    ctx.arc(x, y, r, 0, 2 * PI);
    ctx.clip();
    ctx.fillStyle = '#153541';
    ctx.fillRect(x - r, y - r, 2 * r, 2 * r);
    ctx.translate(x, y);
    ctx.scale(1.48, 1.48);
    ctx.translate(-x, -y);
    boards();
    flare(cursor, 36, '#289586b3');
    residue(true);
    ctx.restore();
    ring(cursor, r + 2, '#21131a', 6);
    ring(cursor, r + 2, '#efbf76', 3);
    ring(cursor, r - 2, color, 2);
    ctx.beginPath();
    ctx.arc(x, y, 35, PI * 1.13, PI * 1.54);
    ctx.strokeStyle = '#f5fffdac';
    ctx.lineWidth = 3;
    ctx.stroke();
    glint([x - 27, y - 33], 6, '#fff6cc');
    ctx.restore();
  }
  function paint() {
    ctx.clearRect(0, 0, 360, Loupe.height);
    if (stage === 'wave') fire();
    else lens();
  }
  function next() {
    page++;
    render();
  }
  function release(spell) {
    busy = true;
    record = spell;
    save();
    map = Embers.project(record);
    show('cinema');
    picture('vortex', false, true);
    soundtrack.hit('whoosh', 0.62, 0.9 + map.speed * 0.23);
    $('#cinematic-cue').textContent = 'Огненная волна скручивается в спираль.';
    setTimeout(next, effects.wave(map));
  }
  function resolved() {
    busy = true;
    help.style.visibility = 'hidden';
    note('Свет браслета проявил весь след.');
    if (!reduced.matches)
      field.animate([{ opacity: 1, offset: 0.54 }, { opacity: 0 }], { duration: 1060, fill: 'none' });
    setTimeout(next, 1060);
  }
  function scan(p) {
    const steps = Loupe.scan(lines, record.survey, p);
    if (steps.every((n, i) => n === record.survey[i])) return;
    const prev = record.found;
    record.survey = steps;
    record.found = Loupe.found(lines, steps);
    if (prev !== record.found) {
      hint = null;
      save();
      soundtrack.hit(
        'glass',
        0.47,
        0.82 + 0.19 * steps.filter((n, i) => n === lines[i].length - 1).length,
      );
    }
  }
  function inspect() {
    scan(cursor);
    save();
    const missing = lines.filter((_, i) => !(record.found & (1 << i))).length;
    if (!missing) {
      resolved();
      paint();
      return;
    }
    if (record.found !== before) {
      const clue =
        map.scatter > 0.67
          ? 'Огонь Амира разошёлся веером.'
          : map.speed > 0.72
            ? 'Искры от взмаха Амира улетели далеко.'
            : 'Искры остались рядом с Амиром.';
      note(
        missing === 2
          ? 'Есть след! ' + clue + ' Вернись к развилке.'
          : 'Ещё один след! От развилки осталась одна ветвь.',
      );
    } else if (record.survey.some((n, i) => n > prior[i]))
      note('След проявился. Продолжай от золотой искры до конца ветви.');
    else if (Embers.locate(map, cursor) !== -1)
      note('Откуда взялся этот ожог? Веди лупу от золотой искры к пятну.');
    else if (charge.some((p) => distance(p, cursor) < 17))
      note('Фиолетовые звёздочки — разряды Аделины. Ищи золотую нить.');
    else if (water.some((p) => distance(p, cursor) < 17))
      note('Голубая нить — вода Амины. Вернись к золотой искре.');
    else note('Начни у золотой искры. Можно касаться досок по точкам вдоль следа.');
    paint();
  }
  function checkpoint() {
    before = record.found;
    prior = record.survey.slice();
  }
  function tap(p) {
    if (stage === 'lens') {
      cursor = Loupe.clamp(p);
      inspect();
      return;
    }
    if (first) {
      const spell = Embers.cast([first, p], 470);
      if (spell) {
        release(spell);
        return;
      }
      note('Слишком близко. Выбери точку подальше от кольца.');
    } else {
      first = p;
      note('Теперь укажи конец взмаха подальше от кольца.');
    }
    paint();
  }
  function position(e) {
    const r = field.getBoundingClientRect();
    if (stage === 'lens')
      return [
        ((e.clientX - r.left) * 360) / r.width,
        ((e.clientY - r.top) * Loupe.height) / r.height - Loupe.inset,
      ];
    return [
      Math.max(0, Math.min(360, ((e.clientX - r.left) * 360) / r.width)),
      Math.max(0, Math.min(230, ((e.clientY - r.top) * 230) / r.height)),
    ];
  }
  field.onpointerdown = (e) => {
    if (busy || active !== null || e.button !== 0) return;
    field.setPointerCapture(e.pointerId);
    active = e.pointerId;
    started = e.timeStamp;
    if (stage === 'lens') {
      checkpoint();
      previousCursor = cursor;
      drag = Loupe.grab(position(e), cursor);
      return;
    }
    cursor = position(e);
    points = [cursor];
    paint();
  };
  function move(e) {
    if (stage === 'lens') {
      const p = position(e);
      if (!drag.moved && distance(drag.point, p) < 5) return;
      const target = Loupe.move(drag, p);
      // Only bridge samples from one continuous drag, never between taps.
      const from = drag.moved ? cursor : Loupe.move(drag, drag.point);
      const count = Math.max(1, Math.ceil(distance(from, target) / 5));
      for (let j = 0; j <= count; j++) scan(ThreadPath.lerp(from, target, j / count));
      drag.moved = true;
      cursor = target;
      return;
    }
    cursor = position(e);
    if (stage === 'wave' && distance(points.at(-1), cursor) > 1) {
      if (points.length >= 512) points = ThreadPath.sample(points, 128);
      points.push(cursor);
    }
  }
  field.onpointermove = (e) => {
    if (active === e.pointerId) {
      move(e);
      paint();
    }
  };
  field.onlostpointercapture = field.onpointercancel = (e) => {
    if (active !== e.pointerId) return;
    active = null;
    points = [];
    if (stage === 'lens') {
      cursor = previousCursor;
      record.survey = prior;
      record.found = before;
      save();
    }
    paint();
  };
  field.onpointerup = (e) => {
    if (active !== e.pointerId) return;
    active = null;
    move(e);
    if (stage === 'lens') {
      if (!drag.moved && !drag.held) cursor = Loupe.clamp(position(e));
      inspect();
      return;
    }
    if (stage === 'wave' && points.length > 1 && ThreadPath.length(points) > 20) {
      const spell = Embers.cast(points, e.timeStamp - started);
      if (spell) release(spell);
      else {
        points = [];
        note('Расставь концы взмаха шире. Попробуй ещё раз.');
        paint();
      }
    } else tap(cursor);
  };
  field.onkeydown = (e) => {
    if (busy || active !== null) return;
    const delta = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (!delta) return;
    e.preventDefault();
    cursor ??= [180, 115];
    cursor = cursor.map((n, i) => Math.max(6, Math.min(i ? 224 : 354, n + delta[i] * 18)));
    if (stage === 'wave')
      note(first ? 'Enter — выпустить огонь.' : 'Стрелки — прицел. Enter — начало и конец взмаха.');
    else {
      cursor = Loupe.clamp(cursor);
      checkpoint();
      scan(cursor);
      save();
      if (record.found === 7) resolved();
      else if (before !== record.found) note('Ветвь проявилась. Вернись к развилке.');
      else
        note(
          record.survey.some((n, i) => n > prior[i])
            ? 'Золотой след. Продолжай.'
            : 'Веди лупу стрелками. Подсказка покажет путь.',
        );
    }
    paint();
  };
  field.onclick = (e) => {
    if (!busy && !e.detail && active === null) {
      if (stage === 'lens') checkpoint();
      tap(cursor ?? [72, 147]);
    }
  };
  help.onclick = () => {
    if (busy || active !== null) return;
    if (stage === 'wave') {
      first = null;
      cursor = null;
      points = [];
      note('Выбери две точки: откуда и куда махнуть. Можно стрелками и Enter.');
    } else {
      hint = lines.findIndex((_, i) => !(record.found & (1 << i)));
      const n = record.survey[hint];
      cursor = lines[hint][n + 1];
      const [dx, dy] = lines[hint].at(-1).map((v, i) => v - cursor[i]);
      const direction =
        Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'вправо' : 'влево') : dy > 0 ? 'вниз' : 'вверх';
      note('Подсветила ветвь. Веди ручку ' + direction + ' по изгибу или нажми Enter для шага.');
    }
    field.focus({ preventScroll: true });
    paint();
  };
  function echoes() {
    const loom = storyLoom.echoes();
    const project = ([x, y]) => [x * 0.88 + 20, y * 0.52 + 39];
    const fromLoom = ([x, y]) => project([x, y * 230 / 380]);
    const legacy = StoryLoom.read(storage, key + ':water');
    const path = ThreadPath.usable(legacy) ? legacy : [
      [38, 45],
      [116, 107],
      [233, 53],
      [305, 94],
    ];
    const water = loom.water
      ? ThreadPath.sample(loom.water, 61).map(fromLoom)
      : ThreadPath.sample(path, 61).map(project);
    if (loom.charge)
      return { water, charge: ThreadPath.sample(loom.charge, 4).slice(1).map(fromLoom) };
    const offsets = StoryLoom.read(storage, key + ':pulse');
    const charge = [20, 40, 60].map((n, i) => {
      const offset = offsets?.[i];
      const lag = Number.isFinite(offset) ? Math.max(-1, Math.min(1, offset)) : 0;
      return water[n - Math.round(Math.abs(lag) * 5)];
    });
    return { water, charge };
  }
  function begin(beat) {
    stage = section.dataset.stage = beat;
    busy = false;
    active = first = hint = null;
    points = [];
    const wave = stage === 'wave';
    ctx.canvas.height = 2 * (wave ? 230 : Loupe.height);
    ctx.setTransform(2, 0, 0, 2, 0, 0);
    cursor = wave ? null : [180, 141];
    if (!wave) {
      const saved = restore();
      if (!saved) {
        page = story.indexOf('wave');
        render();
        return;
      }
      map = Embers.project(saved);
      lines = Loupe.paths(map);
      record.survey = Loupe.progress(record, lines);
      ({ water, charge } = echoes());
    }
    $('#caster').textContent = wave ? 'Амир · Огонь' : 'Лиза · Свет и стекло';
    help.style.visibility = '';
    help.textContent = wave ? 'По точкам' : 'Подсказка';
    field.setAttribute(
      'aria-label',
      wave
        ? 'Взмах огня. Стрелки и Enter для выбора двух точек.'
        : 'Лупа Лизы. Двигай стрелками от развилки по золотым нитям. Подсказка и Enter для движения по шагам.',
    );
    note(wave ? flame : glass);
    field.focus({ preventScroll: true });
    paint();
    if (!wave && record.found === 7) resolved();
  }
  return { begin, restore, echoes };
})();
