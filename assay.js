'use strict';
const assay = (() => {
  const field = $('#assay-map'),
    notes = $('#assay-note'),
    controls = $('#assay-points');
  const gold = '#ffbd65',
    ice = '#94f5ed',
    violet = '#ecb5ff';
  const slot = ':alchemy';
  let path,
    cuts,
    open,
    air,
    busy,
    tip,
    session = 0,
    memory,
    lens;
  function readSlot(suffix) {
    try {
      return JSON.parse(localStorage.getItem(key + suffix));
    } catch {
      return null;
    }
  }
  function reset() {
    memory = {};
    try {
      localStorage.removeItem(key + slot);
    } catch {}
  }
  function save() {
    memory = { cuts, open, angles: lens?.offsets };
    try {
      localStorage.setItem(key + slot, JSON.stringify(memory));
    } catch {}
  }
  const point = (i) => [58 + 112 * (path[i] % 3), 58 + 112 * Math.floor(path[i] / 3)];
  const edges = () => (air ? Alchemy.vents : Alchemy.seams);
  function middle([a, b]) {
    const [x, y] = point(a),
      [u, v] = point(b);
    return [(x + u) / 2, (y + v) / 2];
  }
  const circle = (r, color, fill = 'none', w = 1) =>
    `<circle r="${r}" stroke="${color}" stroke-width="${w}" fill="${fill}"/>`;
  function strand(a, b, muted, which) {
    const [x, y] = point(a),
      [u, v] = point(b),
      rotation = (Math.atan2(v - y, u - x) * 180) / Math.PI;
    const ink = air ? (muted ? '#869cad' : ice) : gold;
    return `<g transform="translate(${x} ${y}) rotate(${rotation})">
      <path d="M0 0H112" stroke="#91acc6" stroke-width="1.7" stroke-dasharray="3 5"/>
      ${air && which < 5 && !cuts.includes(which) ? '<path d="M0 0H112" stroke="#fd8f3b" stroke-width="4" opacity=".94"/>' : ''}
      ${
        muted
          ? ''
          : `<path d="M0 0 Q28 -10 56 0T112 0 M0 0 Q28 10 56 0T112 0" stroke="${ink}" stroke-width="2" opacity=".8"/>
      <path d="M0 0H112" stroke="${ink}" stroke-width="4" opacity=".35"/>
      <path d="M0 0H112" stroke="#fffada" stroke-width="1.7" class="pulse-line" style="animation-delay:${which * 65}ms"/>`
      }
    </g>`;
  }
  function flame() {
    return `<g><path fill="url(#fire-dye)" d="M-2 -25 Q6 -13 -6 -5 L-10 -12 C-25 23 25 21 11 -9 L8 -5 Q9 -17 -2 -25"/><path fill="#fff9cf" d="M1 -10 C-1 -5 -12 8 0 11 Q10 9 1 -10"/></g>`;
  }
  function describe(n) {
    return n > 0
      ? n === 2
        ? 'две искры лишнего жара'
        : 'искра лишнего жара'
      : n === 0
        ? 'равновесие'
        : 'лишний вихрь';
  }
  function airNode(n, lit, i) {
    const ring = circle(25, n < 0 ? violet : n ? gold : ice, '#111f31', 1.6);
    const spark =
      '<path d="M0 -9Q1 -2 6 0Q1 2 0 9Q-1 2 -6 0Q-1 -2 0 -9" fill="#ffdf8a" stroke="#ff921b"/>';
    const marks =
      n < 0
        ? '<path d="M-7 -7L7 7M-7 7L7 -7" stroke="#efc4ff" stroke-width="3"/>'
        : n === 2
          ? '<g transform="translate(-8 0)">' +
            spark +
            '</g><g transform="translate(8 0)">' +
            spark +
            '</g>'
          : n
            ? spark
            : circle(7, ice, 'none', 2);
    return (
      ring +
      marks +
      (lit
        ? '<g transform="translate(' + (i === 0 ? 36 : -36) + ' 0) scale(.74)">' + flame() + '</g>'
        : '')
    );
  }
  function drawLens() {
    const { marks, offsets, aligned, solved } = lens;
    let art =
      '<g transform="translate(170 170)">' +
      circle(164, '#d7b474', '#091826ec', 2) +
      circle(157, '#726750');
    for (let j = 0; j < 2; j++) {
      const color = j ? ice : gold,
        radius = j ? 74 : 136;
      const seal = j
        ? 'M-10 0Q-5 -14 5 -9T9 6Q1 14 -6 6Q-10 -1 -3 -4Q3 -6 3 1'
        : 'M-10 0L0 -13L10 0L0 13Z';
      art += circle(radius, '#213246', 'none', 36) + circle(radius, color, 'none', 1);
      if (tip === j) art += circle(radius + 18, '#fffada', 'none', 3);
      for (let i = 0; i < 7; i++) {
        const target = marks[j].includes(i),
          lit = marks[j].includes((i - offsets[j] + 7) % 7);
        art += '<g transform="rotate(' + (i * 360) / 7 + ') translate(0 -' + radius + ')">';
        art += circle(17, target ? color : '#364656', '#0d1926', target ? 2 : 1);
        if (target) art += '<path d="M-7 22L0 17L7 22Z M-7 -22L0 -17L7 -22Z" fill="' + color + '"/>';
        if (target && lit) art += circle(15, 'none', color);
        if (lit || target)
          art +=
            '<path d="' +
            seal +
            '" stroke="' +
            (lit && target ? '#111827' : color) +
            '" stroke-width="' +
            (lit ? 3 : 1.5) +
            '" ' +
            (lit ? '' : 'stroke-dasharray="2 3"') +
            ' fill="' +
            (!j && lit ? (target ? '#172434' : color) : 'none') +
            '"/>';
        art += '</g>';
      }
      controls.children[j].setAttribute(
        'aria-label',
        (j ? 'Повернуть внутреннее кольцо' : 'Повернуть оба кольца') +
          '. Совпадает: ' +
          aligned[j] +
          ' из ' +
          marks[j].length,
      );
    }
    art += circle(41, '#579594', '#0d2636', 2) + circle(36, '#94ede1');
    if (solved) art += circle(29, ice, '#1c4952', 2);
    else art += '<path d="M-18 17 Q0 4 18 -17 M-18 -14 Q0 13 19 18" stroke="#c6fbef" opacity=".55"/>';
    field.innerHTML = art + '</g>';
  }
  function examine() {
    drawLens();
    const [outside, inside] = lens.offsets;
    notes.textContent = outside
      ? 'Совмести знаки с контурами. Касание — шаг по часовой. Внешнее кольцо тянет оба.'
      : inside
        ? 'Разрывы совпали. Теперь совмести следы вихрей на внутреннем кольце.'
        : 'Оба кольца совмещены.';
    if (!lens.solved) return;
    const id = session;
    busy = true;
    $('#assay-help').style.visibility = 'hidden';
    soundtrack.hit('glass', 0.54, 0.72);
    setTimeout(() => {
      if (id === session) {
        page++;
        render();
      }
    }, 1350);
  }
  function inspect(saved) {
    lens = Alchemy.lens(cuts, open, saved?.angles);
    $('#assay-title').textContent = 'Лиза · Стекло браслета';
    prime('whisper');
    controls.replaceChildren(
      ...[0, 1].map((j) => {
        const button = document.createElement('button');
        button.className = j ? 'inside' : 'outside';
        button.onclick = () => {
          if (busy) return;
          tip = null;
          lens = Alchemy.lens(cuts, open, Alchemy.rotate(lens.offsets, j));
          save();
          soundtrack.hit('glass', 0.26, j ? 1.18 : 0.91);
          examine();
        };
        return button;
      }),
    );
    examine();
    controls.firstElementChild.focus({ preventScroll: true });
  }
  function draw() {
    const lights = Alchemy.flames(path),
      levels = Alchemy.heat(cuts, open);
    let art = `<defs><linearGradient id="fire-dye" x2="0" y2="1"><stop stop-color="#ffea7c"/><stop offset="1" stop-color="#ff5916"/></linearGradient><radialGradient id="aura"><stop stop-color="#ff7623" stop-opacity=".69"/><stop offset="1" stop-color="#f64d08" stop-opacity="0"/></radialGradient></defs>`;
    edges().forEach(([a, b], i) => {
      art += strand(a, b, air ? !open.includes(i) : cuts.includes(i), i);
    });
    path.forEach((_, i) => {
      const level = air ? levels[i] : Number(lights.includes(i));
      art += `<g transform="translate(${point(i)})">`;
      if (air) art += airNode(level, lights.includes(i), i);
      else if (level > 0) art += circle(43, 'none', 'url(#aura)') + flame();
      else art += circle(5, gold, '#0e1b28', 2);
      art += '</g>';
    });
    edges().forEach((edge, i) => {
      const [a, b] = edge,
        [x, y] = middle(edge),
        selected = (air ? open : cuts).includes(i);
      const color = air ? ice : gold,
        button = controls.children[i];
      const label = (j) => (air ? describe(levels[j]) : lights.includes(j) ? 'огонёк' : 'узел');
      button.setAttribute('aria-pressed', String(selected));
      button.setAttribute(
        'aria-label',
        `${air ? 'Вихрь' : 'Связь'} ${i + 1}, между ${a + 1} (${label(a)}) и ${b + 1} (${label(b)})`,
      );
      art += `<g transform="translate(${x} ${y})">`;
      if (tip === i) art += circle(29, '#fff7b2', 'none', 3);
      art += circle(19, selected ? ice : color, selected ? '#265461' : '#0a1a2a', selected ? 3 : 1.6);
      if (air)
        art += `<path d="M-12 0C-8 -14 15 -13 11 2C7 17 -13 11 -6 0Q-2 -5 3 0" stroke="${ice}" stroke-width="2.5"/>`;
      else
        art += selected
          ? `<path d="M-7 6L5 -6M0 10L10 0" stroke="${ice}" stroke-width="2.5"/>`
          : `<path d="M-9 0L0 -9L9 0L0 9Z" stroke="${gold}" stroke-width="2"/>`;
      art += '</g>';
    });
    field.innerHTML = art;
  }
  const instructions = () =>
    air
      ? 'Убери искры вдоль целых нитей. Вихрь забирает по искре из двух соседних кругов.'
      : 'Раздели нить на три части, по огоньку в каждой. Коснись двух колец.';
  function status() {
    if (air) {
      const levels = Alchemy.heat(cuts, open);
      if (levels.some((n) => n < 0))
        return 'Крестик — вихрей слишком много. Коснись соседнего вихря, чтобы его убрать.';
      return instructions();
    }
    if (cuts.length === 2) return 'На одном отрезке нет огня. Верни одну связь и разомкни другую.';
    return cuts.length ? 'Теперь раздели два огонька, которые ещё связаны.' : instructions();
  }
  function update() {
    draw();
    if (!(air ? Alchemy.cool(cuts, open) : Alchemy.split(path, cuts))) {
      notes.textContent = status();
      return;
    }
    busy = true;
    const id = session;
    $('#assay-help').style.visibility = 'hidden';
    notes.textContent = air ? 'Воздух вокруг огня изменён.' : 'У каждого огонька своя нить.';
    soundtrack.hit('unbind', 0.82, air ? 0.83 : 1);
    setTimeout(
      () => {
        if (id !== session) return;
        show('cinema');
        const frame = air ? 'scatter' : 'sunder';
        picture(frame, false, true);
        effects.scene(frame);
        $('#cinematic-cue').textContent = air
          ? 'В воздухе вокруг огня кружатся искры.'
          : 'Три огонька больше не связаны.';
        setTimeout(
          () => {
            if (id === session) {
              page++;
              render();
            }
          },
          reduced.matches ? 850 : 1450,
        );
      },
      reduced.matches ? 550 : 850,
    );
  }
  function touch(i) {
    if (busy) return;
    tip = null;
    if (air) open = Alchemy.toggle(open, i, 6);
    else cuts = Alchemy.toggle(cuts, i, 2);
    save();
    soundtrack.hit(air ? 'glass' : 'tug', 0.32, 0.82 + i * 0.08);
    update();
  }
  $('#assay-help').onclick = () => {
    if (busy) return;
    if (lens) {
      tip = lens.offsets[0] ? 0 : 1;
      notes.textContent =
        (tip ? 'Внутреннее' : 'Внешнее') +
        ' кольцо. Осталось поворотов: ' +
        (7 - lens.offsets[tip]) +
        '.';
      drawLens();
      controls.children[tip].focus({ preventScroll: true });
      return;
    }
    tip = Alchemy.hint(path, cuts, open);
    const undo = (air ? open : cuts).includes(tip);
    notes.textContent = air
      ? undo
        ? 'Закрой выделенный вихрь.'
        : 'Открой выделенный вихрь. С обеих сторон уйдёт по искре.'
      : undo
        ? 'Верни выделенную связь.'
        : 'Разомкни выделенную связь между огоньками.';
    draw();
    controls.children[tip].focus({ preventScroll: true });
  };
  function begin(beat) {
    session++;
    busy = false;
    tip = null;
    air = beat === 'diffuse';
    path = Alchemy.pattern(exchange.history(), Conduit);
    const saved = memory ?? readSlot(slot);
    ({ cuts, open } = Alchemy.restore(path, saved));
    lens = null;
    $('#assay-help').style.visibility = '';
    if (beat !== 'separate' && !Alchemy.split(path, cuts)) {
      page = story.indexOf('separate');
      render();
      return;
    }
    if (beat === 'reveal') {
      if (!Alchemy.cool(cuts, open)) {
        page = story.indexOf('diffuse');
        render();
        return;
      }
      inspect(saved);
      return;
    }
    if (!air) open = [];
    prime(air ? 'scatter' : 'sunder');
    $('#assay-title').textContent = air ? 'Аделина · Воздух' : 'Аделина · Разбор';
    controls.replaceChildren(
      ...edges().map((edge, i) => {
        const button = document.createElement('button'),
          [x, y] = middle(edge);
        button.style.left = (x / 340) * 100 + '%';
        button.style.top = (y / 340) * 100 + '%';
        button.onclick = () => touch(i);
        return button;
      }),
    );
    update();
    controls.firstElementChild.focus({ preventScroll: true });
  }
  return { begin, reset };
})();
