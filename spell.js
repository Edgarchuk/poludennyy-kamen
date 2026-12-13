'use strict';
const { recall, weaveScene } = (() => {
  const weave = $('#weave'),
    thread = $('#thread'),
    trace = $('#trace'),
    gesture = $('#gesture');
  const guide = $('#guide'),
    ends = $('#ends'),
    tip = $('#tip'),
    miss = $('#miss'),
    cursor = $('#cursor');
  const finishThread = $('#finish-thread');
  const prompts = {
    water: 'Нарисуй нить воды одним движением. Позже её придётся повторить.',
    weave: 'Повтори нить Амины огнём. Веди от одного кольца до другого.',
    return: 'Амина. Коснись нити там, где хочешь стянуть огонь.',
  };
  const paths = {};
  let stage, drawing, activePointer, busy, match, water, cursorPoint, attempts, tapping;
  function remember(id, p) {
    paths[id] = p;
    try {
      localStorage.setItem(key + ':' + id, JSON.stringify(p));
    } catch {}
  }
  function recall(id) {
    if (paths[id]) return paths[id];
    try {
      const p = JSON.parse(localStorage.getItem(key + ':' + id));
      if (
        id === 'water'
          ? ThreadPath.usable(p)
          : Array.isArray(p) &&
            p.length === 128 &&
            p.every((q) => Array.isArray(q) && q.length === 2 && q.every(Number.isFinite))
      )
        return (paths[id] = p);
    } catch {}
    return null;
  }
  function stroke(path, points) {
    if (points.length) path.setAttribute('d', 'M' + points.join(' L'));
    else path.removeAttribute('d');
  }
  function marker(el, p) {
    el.toggleAttribute('hidden', !p);
    if (p) el.setAttribute('transform', `translate(${p[0]} ${p[1]})`);
  }
  function hint(text, failed = false) {
    gesture.textContent = text;
    weave.dataset.failed = String(failed);
  }
  function resetStroke() {
    drawing = [];
    tapping = false;
    match = null;
    finishThread.hidden = true;
    marker(miss);
    marker(tip);
    stroke(trace, []);
    hint(
      stage === 'weave' && ThreadPath.distance(water[0], water.at(-1)) < 22
        ? 'Начни с кольца и обведи всю петлю огнём.'
        : prompts[stage],
    );
    if (stage === 'water') stroke(thread, []);
    if (stage === 'weave') match = ThreadPath.matcher(water, attempts < 2 ? 22 : 30);
  }
  function weaveScene(beat) {
    stage = beat;
    busy = false;
    activePointer = null;
    attempts = 0;
    weave.dataset.stage = beat;
    water = recall('water');
    if ((beat !== 'water' && !water) || (beat === 'return' && !recall('weave'))) {
      page = story.indexOf(water ? 'weave' : 'water');
      render();
      return;
    }
    resetStroke();
    marker(cursor);
    cursorPoint = null;
    ends.toggleAttribute('hidden', beat !== 'weave');
    if (beat === 'water') {
      guide.setAttribute('d', 'M40 118 Q110 28 180 118 T320 118');
    } else {
      stroke(thread, water);
      stroke(guide, water);
      marker(ends.firstElementChild, water[0]);
      marker(ends.lastElementChild, water.at(-1));
      if (beat === 'return') stroke(trace, recall('weave'));
    }
    weave.setAttribute(
      'aria-label',
      prompts[beat] +
        (beat === 'return'
          ? ' Стрелки выбирают точку. Enter стягивает огонь.'
          : ' Стрелки перемещают курсор, Enter ставит точку.'),
    );
    weave.focus({ preventScroll: true });
  }
  function clamp([x, y]) {
    return [Math.min(346, Math.max(14, Math.round(x))), Math.min(216, Math.max(14, Math.round(y)))];
  }
  function point(e) {
    const pt = new DOMPoint(e.clientX, e.clientY).matrixTransform(
      weave.querySelector('svg').getScreenCTM().inverse(),
    );
    return clamp([pt.x, pt.y]);
  }
  function touch(e) {
    const rect = main.getBoundingClientRect();
    effects.trail(e.clientX - rect.left, e.clientY - rect.top, stage !== 'weave');
  }
  function add(p) {
    if (match?.result.error || drawing.length >= 1024) return;
    if (drawing.length && ThreadPath.distance(drawing.at(-1), p) < 2) return;
    drawing.push(p);
    marker(tip, p);
    if (stage === 'water') stroke(thread, drawing);
    else {
      stroke(trace, drawing);
      const result = match.push(p);
      if (result.error) {
        marker(miss, result.at);
        marker(tip);
        hint(
          result.error === 'start'
            ? 'Начни с любого светлого кольца.'
            : 'Огонь сошёл с нити. Попробуй ещё раз от кольца.',
          true,
        );
      }
    }
  }
  function fail(text) {
    attempts++;
    tapping = false;
    finishThread.hidden = true;
    if (text) hint(text, true);
    soundtrack.hit('wood', 0.22, 0.84);
  }
  function finish() {
    if (busy) return;
    if (stage === 'water') {
      if (ThreadPath.length(drawing) > 1500) return fail('Слишком много витков. Нарисуй нить покороче.');
      if (!ThreadPath.usable(drawing))
        return fail('Слишком коротко. Протяни нить хотя бы на треть поля.');
      water = drawing.slice();
      remember('water', water);
      stroke(thread, water);
    } else if (stage === 'weave') {
      if (match.result.error) return fail();
      if (!match.result.complete) {
        marker(miss, drawing.at(-1));
        marker(tip);
        return fail('Нить оборвалась. Начни с кольца и обведи весь путь.');
      }
      const fire = ThreadPath.sample(drawing, 128);
      remember('weave', match.result.reverse ? fire.reverse() : fire);
    }
    release();
  }
  // Taps place vertices as an alternative to holding a finger down. The same
  // ordered path check runs for every segment, including between taps.
  function placePoint(p) {
    if (stage === 'return') {
      release(p);
      return;
    }
    if (!tapping) resetStroke();
    tapping = true;
    add(p);
    if (match?.result.error || match?.result.complete) {
      finish();
      return;
    }
    if (stage === 'water') {
      if (ThreadPath.length(drawing) > 1500) return fail('Слишком много витков. Нарисуй нить покороче.');
      finishThread.hidden = !ThreadPath.usable(drawing);
      hint('Касайся поля, чтобы вытянуть нить по точкам.');
    } else hint('Касайся нити по порядку до второго кольца.');
  }
  weave.onpointerdown = (e) => {
    if (!e.isPrimary || e.button !== 0 || busy || activePointer) return;
    marker(cursor);
    cursorPoint = null;
    activePointer = { id: e.pointerId, start: point(e), moved: false };
    weave.setPointerCapture(e.pointerId);
    touch(e);
  };
  function dragTo(p) {
    if (stage === 'return') return;
    if (!activePointer.moved) {
      if (ThreadPath.distance(p, activePointer.start) < 7) return;
      activePointer.moved = true;
      resetStroke();
      add(activePointer.start);
    }
    add(p);
  }
  weave.onpointermove = (e) => {
    if (activePointer?.id === e.pointerId) dragTo(point(e));
  };
  weave.onpointercancel = weave.onlostpointercapture = (e) => {
    if (activePointer?.id !== e.pointerId) return;
    activePointer = null;
    resetStroke();
  };
  weave.onpointerup = (e) => {
    if (activePointer?.id !== e.pointerId) return;
    const p = point(e);
    dragTo(p);
    const moved = activePointer.moved;
    activePointer = null;
    if (!match?.result.error) touch(e);
    if (moved) finish();
    else placePoint(p);
  };
  weave.onkeydown = (e) => {
    const step = e.shiftKey ? 30 : 10;
    const delta = {
      ArrowLeft: [-step, 0],
      ArrowRight: [step, 0],
      ArrowUp: [0, -step],
      ArrowDown: [0, step],
    }[e.key];
    if (!delta || busy || activePointer) return;
    e.preventDefault();
    const [x, y] =
      cursorPoint || (stage === 'return' ? [180, 115] : stage === 'weave' ? water[0] : [60, 115]);
    cursorPoint = clamp([x + delta[0], y + delta[1]]);
    marker(cursor, cursorPoint);
  };
  weave.onclick = (e) => {
    if (e.detail || busy || activePointer) return;
    cursorPoint ??= stage === 'return' ? [180, 115] : stage === 'weave' ? water[0] : [60, 115];
    marker(cursor, cursorPoint);
    placePoint(cursorPoint);
  };
  finishThread.onclick = () => {
    if (!activePointer && stage === 'water') finish();
  };
  async function release(anchor) {
    busy = true;
    finishThread.hidden = true;
    marker(tip);
    marker(cursor);
    if (stage !== 'return') {
      soundtrack.hit(stage === 'water' ? 'water' : 'tug', 0.8);
      hint(stage === 'weave' ? 'Огонь обхватил нить.' : 'Нить держится.');
      await new Promise((done) => setTimeout(done, stage === 'weave' ? 980 : 720));
    } else {
      const fire = recall('weave'),
        original = ThreadPath.sample(water, fire.length);
      const focus = original.reduce((best, p) =>
        ThreadPath.distance(p, anchor) < ThreadPath.distance(best, anchor) ? p : best,
      );
      const impact = ThreadPath.impact(water, fire);
      impact.drift = 0.4 * impact.drift + (0.6 * (focus[0] - 180)) / 166;
      soundtrack.hit('water');
      hint('Вода утягивает пламя внутрь.');
      const start = performance.now();
      await new Promise((done) => {
        function draw(t) {
          const u = reduced.matches ? 1 : Math.min(1, Math.max(0, t - start) / 820);
          const inward = (p, i) =>
            ThreadPath.lerp(p, focus, u * u * (1 - 0.17 * (1 - u) * Math.sin(i * 0.12)));
          stroke(thread, original.map(inward));
          stroke(
            trace,
            fire.map((p, i) => inward(ThreadPath.lerp(p, original[i], u), i)),
          );
          if (u < 1) requestAnimationFrame(draw);
          else done();
        }
        requestAnimationFrame(draw);
      });
      await effects.burst(impact);
    }
    page++;
    render();
  }
  return { recall, weaveScene };
})();
