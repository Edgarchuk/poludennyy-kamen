'use strict';
// One bit per turn of the spiral. A change propagates exactly one turn.
const ResonanceRules = (() => {
  const links = [0b011, 0b111, 0b110];
  const press = (state, index) => state ^ links[index];
  const solved = 0b111;
  const solutions = new Map([[solved, []]]);
  for (const [state, moves] of solutions) {
    links.forEach((_, i) => {
      const next = press(state, i);
      if (!solutions.has(next)) solutions.set(next, [...moves, i]);
    });
  }
  // Inaccurate pulses leave a different pair of turns out of tune.
  function initial(offsets) {
    const worst = Math.max(...offsets.map(Math.abs));
    if (worst < 0.5) return 2;
    return [6, 5, 3][offsets.findIndex((n) => Math.abs(n) === worst)];
  }
  return { press, solved, initial, solution: (state) => solutions.get(state) };
})();
if (typeof module !== 'undefined') module.exports = ResonanceRules;

const resonance = (() => {
  if (typeof document === 'undefined') return;
  const pulse = $('#pulse'),
    density = $('#density'),
    help = $('#assist');
  const turns = [...density.children];
  const message = (text) => {
    $('#direction').textContent = text;
  };
  const ctx = pulse.querySelector('canvas').getContext('2d');
  ctx.scale(2, 2);
  ctx.lineWidth = 2;
  ctx.lineJoin = ctx.lineCap = 'round';
  let frame, points, offsets, state, started, duration, misses, manual, busy, ready, moves;
  const framesPerPhrase = 60;
  const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  const catchText = 'Дай разряд. Коснись экрана, когда кольцо станет золотым.';

  // While casting, the whole stage is a target, not just the moving light.
  $('main').addEventListener('click', (e) => {
    if (!$('#resonance').hidden && !pulse.hidden && !e.target.closest('button')) catchPulse();
  });
  const fallback = Array.from({ length: 101 }, (_, i) => [
    25 + i * 3.1,
    115 - 59 * Math.sin((i * Math.PI) / 50),
  ]);
  function stop() {
    cancelAnimationFrame(frame);
  }
  // Preserve the silhouette of the thread, including backward loops. Leave
  // space round the edges for the filigree even for screen-wide gestures.
  function fit(path) {
    const xs = path.map((p) => p[0]),
      ys = path.map((p) => p[1]);
    const left = Math.min(...xs),
      right = Math.max(...xs),
      top = Math.min(...ys),
      bottom = Math.max(...ys);
    const scale = Math.min(286 / (right - left), 120 / (bottom - top));
    return ThreadPath.sample(path, 3 * framesPerPhrase + 1).map(([x, y]) => [
      180 + (x - (left + right) / 2) * scale,
      95 + (y - (top + bottom) / 2) * scale,
    ]);
  }
  function line(path, color, width, blur = 0) {
    ctx.strokeStyle = color;
    ctx.shadowColor = color;
    ctx.shadowBlur = blur;
    ctx.lineWidth = width;
    ctx.beginPath();
    for (const [x, y] of path) ctx.lineTo(x, y);
    ctx.stroke();
  }
  function ring([x, y], r, color, width) {
    ctx.strokeStyle = color;
    ctx.shadowColor = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.stroke();
  }
  function star([x, y], r) {
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const size = i % 2 ? r * 0.28 : r;
      ctx.lineTo(x + Math.cos((i * Math.PI) / 4) * size, y + Math.sin((i * Math.PI) / 4) * size);
    }
    ctx.fillStyle = '#fffae7';
    ctx.fill();
  }
  function paint(progress, active) {
    const n = offsets.length * framesPerPhrase,
      end = n + framesPerPhrase;
    ctx.clearRect(0, 0, 360, 190);
    line(points, '#205d86', 6, 18);
    line(points, '#79ddeb', 1.8);
    const live = points.slice(0, n + 1);
    if (n) {
      line(live, '#bc81ff', 4, 15);
      line(live, '#ffecff', 1.5);
      for (let j = framesPerPhrase; j <= n; j += framesPerPhrase) star(points[j], 9);
    }
    if (n === points.length - 1) return;
    const target = points[end];
    const i = n + Math.round(progress * framesPerPhrase);
    const orb = points[i];
    ctx.shadowBlur = 12;
    ring(target, 23, active ? '#fff5b4' : '#e5adff', active ? 3 : 2);
    ctx.setLineDash([1, 5]);
    ring(target, 29, active ? '#ffe9b6' : '#bfa3f1', 1.5);
    ctx.setLineDash([]);
    if (!manual) ring(target, 24 + (1 - progress) * 19, '#ffda9966', 1);
    if (active) {
      for (const [a, b] of [
        [0, 1],
        [0, -1],
        [1, 0],
        [-1, 0],
      ]) {
        star([target[0] + a * 28, target[1] + b * 28], 4.6);
      }
    }
    line(points.slice(Math.max(n, i - 8), i + 1), '#58fff7', 4, 13);
    ctx.shadowBlur = 20;
    ctx.shadowColor = '#36ffff';
    const glow = ctx.createRadialGradient(...orb, 0, ...orb, 18);
    glow.addColorStop(0, '#ffffff');
    glow.addColorStop(0.35, '#92ffff');
    glow.addColorStop(1, '#08d5fe00');
    ctx.fillStyle = glow;
    ctx.fillRect(orb[0] - 18, orb[1] - 18, 36, 36);
    star(orb, active ? 15 : 9);
    ctx.shadowBlur = 0;
  }
  function discharge() {
    if (reduced.matches) return;
    const n = offsets.length * framesPerPhrase;
    const origin = performance.now();
    const path = points.slice(n - framesPerPhrase, n + 1);
    function draw(now) {
      paint(0, false);
      const u = Math.max(0, (now - origin) / 320);
      if (u >= 1) return;
      const forks = path.map(([x, y], i) => {
        const strength = Math.sin((i * Math.PI) / framesPerPhrase) * (1 - u) * 7;
        return [x + strength * Math.sin(i * 18 + u * 5), y + strength * Math.cos(i * 17 - u * 6)];
      });
      ctx.save();
      ctx.globalAlpha = 1 - u;
      line(forks, '#aa68ff', 5, 16);
      line(forks, '#fffaff', 1.7);
      ring(points[n], 22 + u * 21, '#e0c3ff', 1.6);
      ctx.restore();
      frame = requestAnimationFrame(draw);
    }
    frame = requestAnimationFrame(draw);
  }
  function resetClock(delay = 0) {
    stop();
    ready = false;
    const i = offsets.length * framesPerPhrase;
    const phrase = points.slice(i, i + framesPerPhrase + 1);
    const bends = ThreadPath.length(phrase) - ThreadPath.distance(phrase[0], phrase.at(-1));
    duration = 1000 + Math.min(900, ThreadPath.length(phrase) * 2.8 + bends * 2);
    started = performance.now() + delay;
    if (manual) {
      paint(1, true);
      return;
    }
    paint(0, false);
    frame = requestAnimationFrame(tick);
  }
  function tick(now) {
    const progress = Math.min(1, Math.max(0, (now - started) / duration));
    if (progress === 1 && !ready) {
      ready = true;
      soundtrack.hit('glass', 0.14, [1, 1.1892, 1.4983][offsets.length]);
    }
    paint(progress, ready);
    if (now > started + duration + windowMs()) resetClock(250);
    else frame = requestAnimationFrame(tick);
  }
  function windowMs() {
    return 510 + Math.min(misses, 3) * 160;
  }
  function assist() {
    manual = true;
    help.hidden = true;
    message('Кольцо удержит огонёк. Дай разряд, когда будешь готов.');
    pulse.focus({ preventScroll: true });
    resetClock();
  }
  async function catchPulse() {
    if (busy) return;
    const delta = performance.now() - started - duration;
    if (!manual && (delta < -125 || delta > windowMs())) {
      misses++;
      soundtrack.hit('spark', 0.16, 0.65);
      message(
        delta < 0 && delta > -duration
          ? 'Рано. Дождись, пока кольцо станет золотым.'
          : 'Попробуй ещё раз. Нажми, когда кольцо станет золотым.',
      );
      resetClock(180);
      return;
    }
    busy = true;
    stop();
    help.hidden = true;
    offsets.push(manual ? 0 : delta / windowMs());
    soundtrack.blend(offsets.length / 3);
    soundtrack.hit('spark', 0.33, 1.12);
    soundtrack.hit('water', 0.44, [0.8333, 1, 1.25][offsets.length - 1]);
    paint(0, false);
    discharge();
    if (offsets.length === 3) {
      message('Вода держит разряд.');
      try {
        localStorage.setItem(key + ':pulse', JSON.stringify(offsets));
      } catch {}
      await wait(920);
      page++;
      render();
      return;
    }
    message(
      manual
        ? 'Следующее кольцо готово. Дай разряд.'
        : offsets.length === 1
          ? 'Есть! Теперь дождись второго золотого кольца.'
          : 'Ещё один разряд.',
    );
    await wait(330);
    help.hidden = manual;
    busy = false;
    resetClock(140);
  }
  function refreshTurns() {
    turns.forEach((button, i) => button.setAttribute('aria-pressed', String(!!(state & (1 << i)))));
  }
  function suggest() {
    const next = ResonanceRules.solution(state)[0];
    message(`Коснись ${['левого', 'среднего', 'правого'][next]} витка. Он изменит и соседние.`);
  }
  async function toggle(i) {
    if (busy) return;
    state = ResonanceRules.press(state, i);
    refreshTurns();
    moves++;
    soundtrack.hit('water', 0.48, [0.84, 1, 1.26][i]);
    if (state !== ResonanceRules.solved) {
      if (moves === 1) message('Каждый виток меняет и соседние. Зажги все три звезды.');
      else message('Зажги три звезды одновременно. Крайний виток меняет только себя и средний.');
      return;
    }
    busy = true;
    help.hidden = true;
    message('Обе стихии держат друг друга.');
    soundtrack.hit('glass', 0.45, 1.15);
    await wait(620);
    show('cinema');
    picture('bridge', false, true);
    $('#cinematic-cue').textContent = 'Получилось. Вода и молния сплелись в светящуюся нить.';
    effects.fusion();
    await wait(reduced.matches ? 1300 : 2550);
    page++;
    render();
  }
  for (const [i, button] of turns.entries()) {
    button.innerHTML = `<svg viewBox="0 0 100 100" aria-hidden="true">
      <circle class="orbit" cx="50" cy="50" r="36"/>
      <circle class="drop" cx="50" cy="50" r="20"/>
      <path class="ripple" stroke="#adf7ff" d="M37 50Q43 43 50 50T63 50M40 56Q45 50 50 56T60 56"/>
      <path class="star" d="M50 24Q52 48 73 50Q52 52 50 76Q48 52 27 50Q48 48 50 24Z"/>
    </svg>`;
    button.onclick = () => toggle(i);
  }
  pulse.onclick = catchPulse;
  function begin(beat) {
    stop();
    busy = false;
    help.hidden = false;
    const first = beat === 'pulse';
    pulse.hidden = !first;
    density.hidden = first;
    $('#sorcerer').textContent = first ? 'Аделина · Молния' : 'Амина · Вода';
    if (first) {
      manual = reduced.matches;
      misses = 0;
      offsets = [];
      soundtrack.blend(0);
      points = fit(recall('water') || fallback);
      pulse.setAttribute('aria-label', 'Дать разряд');
      help.textContent = 'Без таймера';
      help.onclick = assist;
      if (manual) assist();
      else {
        message(catchText);
        resetClock(650);
      }
      pulse.focus({ preventScroll: true });
    } else {
      let record = offsets;
      try {
        record ??= JSON.parse(localStorage.getItem(key + ':pulse'));
      } catch {}
      if (!Array.isArray(record) || record.length !== 3 || !record.every(Number.isFinite))
        record = [0, 0, 0];
      state = ResonanceRules.initial(record);
      moves = 0;
      refreshTurns();
      message('Зажги три звезды. Каждый виток воды меняет и соседние.');
      help.textContent = 'Подсказка';
      help.onclick = suggest;
      turns[0].focus({ preventScroll: true });
    }
  }
  document.addEventListener('visibilitychange', () => {
    if (pulse.hidden || $('#resonance').hidden || busy) return;
    if (document.hidden) stop();
    else resetClock(500);
  });
  return { begin, stop };
})();
