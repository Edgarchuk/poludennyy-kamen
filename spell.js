'use strict';
const weave = $('#weave'),
  thread = $('#thread'),
  trace = $('#trace'),
  gesture = $('#gesture');
const wave = Array.from({ length: 96 }, (_, i) => [
  14 + (332 * i) / 95,
  115 - 46 * Math.sin((i / 95) * 2 * Math.PI),
]);
const example = wave.map(([x, y]) => [x, 230 - y]);
let drawing = [],
  recorded = example,
  activePointer = null,
  stage,
  busy = false;
function stroke(path, points) {
  path.setAttribute('d', 'M' + points.join(' L'));
}
function follow(points) {
  stroke(trace, points);
  stroke(
    thread,
    points.map(([x, y]) => [x, y + 9]),
  );
}
function weaveScene(beat) {
  stage = beat;
  drawing = [];
  busy = false;
  activePointer = null;
  if (stage === 'weave') {
    trace.removeAttribute('d');
    stroke(thread, wave);
    gesture.textContent = 'Нарисуй огнём любую линию на воде. Или коснись волны.';
  } else {
    try {
      const saved = JSON.parse(localStorage.getItem(key + ':stroke'));
      if (
        Array.isArray(saved) &&
        saved.length > 1 &&
        saved.length <= 300 &&
        saved.every((p) => Array.isArray(p) && p.length === 2 && p.every(Number.isFinite))
      )
        recorded = saved;
    } catch {}
    follow(recorded);
    gesture.textContent = 'Теперь ты Амина. Коснись своей воды и отпусти.';
  }
  weave.setAttribute('aria-label', gesture.textContent);
  weave.focus({ preventScroll: true });
}
function point(e) {
  const pt = new DOMPoint(e.clientX, e.clientY).matrixTransform(thread.getScreenCTM().inverse());
  return [Math.min(354, Math.max(6, Math.round(pt.x))), Math.min(214, Math.max(6, Math.round(pt.y)))];
}
weave.onpointerdown = (e) => {
  if (!e.isPrimary || e.button !== 0 || busy || activePointer !== null) return;
  activePointer = e.pointerId;
  weave.setPointerCapture(e.pointerId);
  if (stage === 'weave') drawing = [point(e)];
};
weave.onpointermove = (e) => {
  if (activePointer !== e.pointerId || stage !== 'weave' || drawing.length >= 300) return;
  const [x, y] = point(e),
    [a, b] = drawing.at(-1);
  if (Math.hypot(x - a, y - b) < 2) return;
  drawing.push([x, y]);
  follow(drawing);
};
weave.onpointercancel = weave.onlostpointercapture = (e) => {
  if (activePointer === e.pointerId) weaveScene(stage);
};
weave.onpointerup = (e) => {
  if (e.pointerId !== activePointer) return;
  activePointer = null;
  release();
};
weave.onclick = (e) => {
  if (!e.detail && !busy && activePointer === null) release();
};
async function release() {
  busy = true;
  if (stage === 'weave') {
    recorded = drawing.length > 3 ? drawing : example;
    try {
      localStorage.setItem(key + ':stroke', JSON.stringify(recorded));
    } catch {}
    follow(recorded);
    tone('link');
    gesture.textContent = 'Вода повторяет каждый твой изгиб.';
    await new Promise((done) => setTimeout(done, 1200));
  } else {
    gesture.textContent = 'Вода увлекает огонь за собой.';
    const start = performance.now();
    await new Promise((done) => {
      function draw(t) {
        const u = reduced.matches ? 1 : Math.min(1, Math.max(0, t - start) / 850);
        const points = recorded.map(([x, y], i) => {
          const [a, b] = wave[Math.round((i * 95) / (recorded.length - 1))];
          return [x + (a - x) * u, y + (b - y) * u];
        });
        follow(points);
        if (u < 1) requestAnimationFrame(draw);
        else done();
      }
      requestAnimationFrame(draw);
    });
    await new Promise((done) => setTimeout(done, 400));
  }
  page++;
  render();
}
