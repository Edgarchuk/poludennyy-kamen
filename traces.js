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
  const label = ['Слева', 'Справа', 'Позади'];
  const flame = 'Проведи между искрами под ладонями Амира. Чем резче взмах, тем шире разлетится огонь.';
  const glass = 'Найди три ожога вне струи. Веди свет браслета и отпускай над каждым пятном.';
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
    if (lit) {
      const angle = Math.atan2(y - map.origin[1], x - map.origin[0]);
      const branch = Array.from({ length: 23 }, (_, j) => {
        const [u, v] = ThreadPath.lerp(map.origin, [x, y], j / 22);
        const twist = sin(j * 1.43 + index) * 4;
        return [u + sin(angle) * twist, v + cos(angle) * twist];
      });
      stroke(branch, '#ff9b4a', 2, 9);
      stroke(branch, '#fff7b2', 0.9);
      glint([x, y], 8, '#fff9db');
    }
  }
  function residue(reveal) {
    stroke(water, reveal ? '#86ecff' : '#8bd3f561', 2, 5);
    charge.forEach((p, i) => glint(p, 3 + i, reveal ? '#f8cbff' : '#cf91fbad'));
    ribbon(map.wake, 0.65);
    ring(map.origin, 7, '#ffeba0', 1.6);
    map.marks.forEach((p, i) => burn(p, i, reveal || record.found & (1 << i)));
  }
  function lens() {
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, 360, 230);
    ctx.clip();
    if (floor.naturalWidth) ctx.drawImage(floor, 0, 240, floor.naturalWidth, 560, 0, 0, 360, 230);
    ctx.fillStyle = '#061122b0';
    ctx.fillRect(0, 0, 360, 230);
    residue(false);
    if (record.found === 7) {
      ctx.restore();
      return;
    }
    ctx.save();
    const [x, y] = cursor;
    ctx.beginPath();
    ctx.arc(x, y, 42, 0, 2 * PI);
    ctx.clip();
    ctx.fillStyle = '#0a3446ea';
    ctx.fillRect(0, 0, 360, 230);
    flare(cursor, 48, '#45e9c059');
    ctx.translate(x, y);
    ctx.scale(1.22, 1.22);
    ctx.translate(-x, -y);
    residue(true);
    ctx.restore();
    const hot = Embers.locate(map, cursor) >= 0;
    ring(cursor, 42, hot ? '#ffdb93' : '#9bfff2', 2);
    ring(cursor, 38, '#f8f6dd94');
    glint([x - 27, y - 32], 6, '#ffffff');
    if (hint !== null) ring(map.marks[hint], 23, '#fff2a5', 2);
    ctx.restore();
  }
  function paint() {
    ctx.clearRect(0, 0, 360, 230);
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
    $('#cinematic-cue').textContent =
      'Пламя скручивается в спираль. Искры летят в стороны и даже назад.';
    setTimeout(next, effects.wave(map));
  }
  function resolved() {
    busy = true;
    help.style.visibility = 'hidden';
    note('Все три следа ведут к Амиру.');
    if (!reduced.matches)
      field.animate([{ opacity: 1, offset: 0.54 }, { opacity: 0 }], { duration: 1060, fill: 'none' });
    setTimeout(next, 1060);
  }
  function inspect() {
    const i = Embers.locate(map, cursor);
    if (i === -1) {
      if (map.wake.some((p) => distance(p, cursor) < 20))
        note('Это основной удар. Посмотри, куда ещё разлетелись искры.');
      else if (water.some((p) => distance(p, cursor) < 18))
        note('Здесь вода Амины. Ищи рваные рыжие пятна.');
      else note('Холодно. Ищи рыжие искры по бокам и позади струи.');
    } else if (record.found & (1 << i)) note('Этот ожог уже виден. Ищи пятно без золотой нити.');
    else {
      record.found |= 1 << i;
      hint = null;
      save();
      soundtrack.hit('glass', 0.49, 0.84 + i * 0.23);
      if (record.found === 7) resolved();
      else {
        const remaining = map.marks.filter((_, k) => !(record.found & (1 << k))).length;
        const clue =
          map.scatter > 0.67
            ? 'На изгибе огонь разлетелся веером.'
            : map.speed > 0.72
              ? 'Резкий взмах разбросал искры далеко.'
              : 'Плавный взмах. Искры остались ближе к Амиру.';
        note(
          (remaining === 2
            ? clue
            : ['Слева — след огня.', 'Справа тоже обуглено.', 'Огонь задел пол за спиной Амира.'][i]) +
            ' Ещё ' +
            (remaining === 2 ? 'два ожога.' : 'один ожог.'),
        );
      }
    }
    paint();
  }
  function tap(p) {
    if (stage === 'lens') {
      cursor = p;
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
    cursor = position(e);
    points = [cursor];
    paint();
  };
  function move(e) {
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
    paint();
  };
  field.onpointerup = (e) => {
    if (active !== e.pointerId) return;
    active = null;
    move(e);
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
      const i = Embers.locate(map, cursor);
      note(
        i < 0
          ? 'Стрелки — вести свет. Enter — проверить след.'
          : record.found & (1 << i)
            ? 'Уже найдено.'
            : 'Жар! Нажми Enter, чтобы проявить ожог.',
      );
    }
    paint();
  };
  field.onclick = (e) => {
    if (!busy && !e.detail && active === null) tap(cursor ?? [72, 147]);
  };
  help.onclick = () => {
    if (busy || active !== null) return;
    if (stage === 'wave') {
      first = null;
      cursor = null;
      points = [];
      note('Выбери две точки: откуда и куда махнуть. Можно стрелками и Enter.');
    } else {
      hint = map.marks.findIndex((_, i) => !(record.found & (1 << i)));
      cursor = map.marks[hint];
      note(label[hint] + ' от Амира виден ожог. Нажми на кольцо или Enter.');
    }
    field.focus({ preventScroll: true });
    paint();
  };
  function echoes() {
    const path = recall('water') || [
      [38, 45],
      [116, 107],
      [233, 53],
      [305, 94],
    ];
    const water = ThreadPath.sample(path, 61).map(([x, y]) => [x * 0.88 + 20, y * 0.52 + 39]);
    let offsets;
    try {
      offsets = JSON.parse(localStorage.getItem(key + ':pulse'));
    } catch {}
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
    cursor = wave ? null : [180, 141];
    if (!wave) {
      const saved = restore();
      if (!saved) {
        page = story.indexOf('wave');
        render();
        return;
      }
      map = Embers.project(saved);
      ({ water, charge } = echoes());
    }
    $('#caster').textContent = wave ? 'Амир · Огонь' : 'Лиза · Свет и стекло';
    help.style.visibility = '';
    help.textContent = wave ? 'По точкам' : 'Подсказка';
    field.setAttribute(
      'aria-label',
      wave
        ? 'Взмах огня. Стрелки и Enter для выбора двух точек.'
        : 'Свет браслета. Стрелки и Enter для поиска ожогов.',
    );
    note(wave ? flame : glass);
    field.focus({ preventScroll: true });
    paint();
    if (!wave && record.found === 7) resolved();
  }
  return { begin, restore, echoes };
})();
