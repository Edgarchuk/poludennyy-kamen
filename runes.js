'use strict';
const $ = (s) => document.querySelector(s);
const board = $('#board'),
  cast = $('#cast'),
  help = $('#help'),
  undo = $('#undo');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const icons = {
  fire: '<path fill="url(#ember)" stroke="#ffbe6b" d="M-3 -18C-2 -6 -15 -3 -12 7C-10 19 10 19 12 6Q14 0 9 -7Q9 0 5 1Q7 -10 -3 -18Z"/><path d="M0 14Q-6 10 0 1Q6 10 0 14" fill="#fff7c0"/>',
  orb: '<circle r="15"/><ellipse rx="7.5" ry="15" transform="rotate(35)"/><path d="M-19 0H19" transform="rotate(35)"/><circle r="2.5" fill="currentColor"/>',
  fork: '<path d="M0 16V4L-13 -10M0 4L13 -10M-14 -3V-11H-6M6 -11H14V-3"/><circle cy="16" r="2" fill="currentColor"/>',
  lamp: '<path fill="#151d29" d="M-16 -10L0 -23L16 -10L12 14L0 23L-12 14Z"/><path d="M-16 -10H16M-12 14H12M0 -23V-28M-10 -10L-7 14M10 -10L7 14M0 23V27"/><circle class="flame" cy="2" r="5"/>',
  candle:
    '<path d="M-8 -3H8V18H-8ZM-15 18Q0 28 15 18ZM-4 -1V6M3 -2V2M0 -4V-8"/><path class="flame" d="M0 -8Q-11 -10 1 -23Q0 -19 4 -14Q6 -8 0 -8Z"/>',
};
const labels = { fire: 'Огонь', orb: 'Сфера', fork: 'Разделить', lamp: 'Фонарь', candle: 'Свеча' };
const lessons = [
  {
    title: 'Зажги фонарь огненным шаром',
    targets: ['lamp'],
    hint: 'Коснись огня, затем сферы и фонаря.',
    win: 'Искра свернулась в шар. В стекле вспыхнул свет.',
  },
  {
    title: 'Два фонаря. Каждому по шару.',
    targets: ['lamp', 'lamp'],
    hint: 'Раздели уже готовый шар. Проведи от развилки две линии к фонарям.',
    win: 'Оба фонаря вспыхнули разом.',
  },
  {
    title: 'Фонарю нужен шар, свече — искра',
    targets: ['lamp', 'candle'],
    hint: 'Раздели огонь до сферы. К свече веди прямо, к фонарю — через сферу.',
    win: 'В фонаре висит шар. На фитиле дрожит маленький огонёк.',
  },
];
let level = 0,
  nodes = {},
  edges = [],
  selected = null,
  drag = null,
  mode = 'edit';
function say(text, state = '') {
  const el = $('#feedback');
  el.dataset.state = state;
  el.textContent = text;
}
function add(id, type, x, y) {
  const b = document.createElement('button');
  b.type = 'button';
  b.id = id;
  b.className = 'node';
  b.style.left = (x / 340) * 100 + '%';
  b.style.top = (y / 304) * 100 + '%';
  const receiver = ['lamp', 'candle'].includes(type);
  const name = labels[type] + (receiver && level === 1 ? (id === 'left' ? ' слева' : ' справа') : '');
  b.innerHTML = `<svg aria-hidden="true" viewBox="-34 -34 68 68"><circle class="shine" r="54" fill="url(#halo)"/>${receiver ? '' : '<circle class="plate" r="27"/><circle r="23" opacity=".35" stroke-dasharray="2 4"/>'}${icons[type]}</svg><span class="caption">${labels[type]}</span>`;
  if (receiver) $('#chains').insertAdjacentHTML('beforeend', `<path d="M${x} 0V${y - 23}"/>`);
  board.append(b);
  nodes[id] = { type, x, y, b, name, capacity: receiver ? 0 : type === 'fork' ? 2 : 1 };
  b.onclick = (e) => {
    if (e.detail === 0) tap(id);
  };
  b.onpointerdown = (e) => begin(e, id);
  b.onpointermove = move;
  b.onpointerup = finish;
  b.onpointercancel = b.onlostpointercapture = cancel;
}
function load(n) {
  level = n;
  selected = null;
  mode = 'edit';
  edges = [];
  nodes = {};
  drag = null;
  board.querySelectorAll('button').forEach((b) => b.remove());
  for (const s of ['#chains', '#edges', '#pulses']) $(s).replaceChildren();
  $('#draft').removeAttribute('d');
  $('#task').textContent = lessons[n].title;
  add('fire', 'fire', 170, 248);
  add('orb', 'orb', n ? 71 : 103, 145);
  if (n) add('fork', 'fork', 269, 145);
  add('left', 'lamp', n ? 71 : 212, 39);
  if (n) add('right', lessons[n].targets[1], 269, 39);
  refresh();
  say(
    [
      'Проведи от огня к сфере. Можно просто нажать на оба знака.',
      'Развилка создаёт две копии того, что в неё вошло.',
      'Одна сфера, одна развилка. Что должно быть первым?',
    ][n],
  );
}
const outgoing = (id) => edges.filter((e) => e.from === id);
const connected = (id) => id === 'fire' || edges.some((e) => e.to === id);
const available = (id) => connected(id) && nodes[id].capacity > outgoing(id).length;
function refresh() {
  for (const [id, n] of Object.entries(nodes)) {
    n.b.classList.toggle('active', selected === id);
    n.b.classList.toggle('ready', mode === 'edit' && !selected && available(id));
    n.b.classList.toggle(
      'waiting',
      mode === 'edit' && selected === 'fork' && !connected(id) && n.capacity === 0,
    );
    const next = outgoing(id).map((e) => nodes[e.to].name);
    n.b.setAttribute(
      'aria-label',
      n.name +
        (selected === id ? ', выбран' : '') +
        (next.length ? ', ведёт к: ' + next.join(', ') : ''),
    );
  }
  undo.disabled = !edges.length || mode === 'run';
  help.disabled = mode === 'run';
  cast.hidden = mode !== 'won';
  help.hidden = undo.hidden = !cast.hidden;
}
function clearResult() {
  if (mode === 'run') return;
  mode = 'edit';
  $('#pulses').replaceChildren();
  for (const n of Object.values(nodes)) n.b.classList.remove('lit', 'miss', 'live');
}
function choose(id) {
  selected = null;
  if (!connected(id)) say('Начни от огня или от руны, к которой уже подвели эфир.');
  else if (!available(id))
    say(
      nodes[id].capacity
        ? 'Все выходы заняты. Стрелка внизу отменяет последнюю линию.'
        : 'Это конец пути. Продолжи от светящегося знака.',
    );
  else {
    selected = id;
    say(`${nodes[id].name}: выбери, куда пойдёт поток.`);
  }
  refresh();
}
function tap(id) {
  if (mode !== 'edit' || drag) return;
  clearResult();
  if (selected && !connected(id)) link(selected, id, []);
  else choose(id);
}
function link(from, to, points) {
  if (!available(from) || connected(to)) {
    selected = null;
    refresh();
    say('Начни с подключённой руны и веди к свободному знаку.', 'fail');
    return;
  }
  const a = nodes[from],
    b = nodes[to];
  const d = `M${a.x} ${a.y} ` + points.map(([x, y]) => `L${x} ${y}`).join(' ') + ` L${b.x} ${b.y}`;
  const group = document.createElementNS('http://www.w3.org/2000/svg', 'g');
  group.innerHTML = `<path d="${d}" stroke="#ebb461" stroke-width="7" opacity=".15"/><path d="${d}" stroke="#efc67d" stroke-width="1.8" stroke-linejoin="round"/>`;
  $('#edges').append(group);
  const path = group.firstElementChild,
    len = path.getTotalLength();
  const p = path.getPointAtLength(len * 0.5),
    q = path.getPointAtLength(len * 0.5 + 3);
  group.insertAdjacentHTML(
    'beforeend',
    `<path d="M${p.x} ${p.y}L${q.x} ${q.y}" stroke="#ffdc95" stroke-width="1.6" marker-end="url(#arrow)"/>`,
  );
  edges.push({ from, to, path, len, group });
  tone('link');
  const next = Object.keys(nodes).filter(available);
  selected = available(to) ? to : next[0] || null;
  refresh();
  if (!next.length) {
    run();
    return;
  }
  if (!level) say('Теперь от сферы к фонарю.');
  else if (b.type === 'fork') say('Проведи две линии от развилки, по одной за раз.');
  else
    say(
      nodes[selected].type === 'fork'
        ? 'Осталась вторая ветка. Продолжи от развилки.'
        : 'От сферы продолжи путь шара.',
    );
}
function local(e) {
  const r = board.getBoundingClientRect();
  return [((e.clientX - r.left) * 340) / r.width, ((e.clientY - r.top) * 304) / r.height];
}
function begin(e, id) {
  if (mode !== 'edit' || drag || !e.isPrimary || e.button !== 0) return;
  drag = { id, pid: e.pointerId, start: local(e), points: [] };
  e.currentTarget.setPointerCapture(e.pointerId);
}
function move(e) {
  if (!drag || drag.pid !== e.pointerId) return;
  const [x, y] = local(e),
    pts = drag.points,
    [a, b] = pts.at(-1) || drag.start;
  if (Math.hypot(x - a, y - b) < (pts.length ? 3 : 7) || pts.length >= 450) return;
  pts.push([Math.max(1, Math.min(339, x)), Math.max(1, Math.min(303, y))]);
  const n = nodes[drag.id];
  $('#draft').setAttribute('d', `M${n.x} ${n.y} L` + pts.join(' '));
}
function cancel(e) {
  if (drag?.pid === e.pointerId) {
    drag = null;
    $('#draft').removeAttribute('d');
  }
}
function finish(e) {
  if (!drag || drag.pid !== e.pointerId) return;
  const { id, points, start } = drag;
  cancel(e);
  const [x, y] = local(e);
  if (!points.length && Math.hypot(x - start[0], y - start[1]) < 8) {
    tap(id);
    return;
  }
  clearResult();
  const target = Object.keys(nodes).find(
    (k) => k !== id && Math.hypot(x - nodes[k].x, y - nodes[k].y) < 43,
  );
  if (!target && Math.hypot(x - nodes[id].x, y - nodes[id].y) < 34) {
    tap(id);
    return;
  }
  if (!target) {
    refresh();
    say('Отпусти палец на следующем знаке.', 'fail');
    return;
  }
  // Allow tracing several connected runes without lifting a finger.
  let from = id,
    segment = [];
  for (const p of points) {
    segment.push(p);
    const via = Object.keys(nodes).find(
      (k) =>
        k !== target &&
        nodes[k].capacity &&
        !connected(k) &&
        Math.hypot(p[0] - nodes[k].x, p[1] - nodes[k].y) < 21,
    );
    if (via && available(from)) {
      link(from, via, segment);
      from = via;
      segment = [];
    }
  }
  link(from, target, segment);
}
// A rune transforms its incoming state once; each outlet receives a copy.
async function flow(id, shape, results) {
  const n = nodes[id];
  n.b.classList.add('live');
  if (n.type === 'orb') shape = 'sphere';
  if (!n.capacity) {
    const ok = (n.type === 'lamp') === (shape === 'sphere');
    n.b.classList.add(ok ? 'lit' : 'miss');
    results[id] = ok;
    return;
  }
  await Promise.all(
    outgoing(id).map(async (edge) => {
      if (!reduced.matches) await travel(edge, shape);
      await flow(edge.to, shape, results);
    }),
  );
}
function travel({ path, len }, shape) {
  const pulse = document.createElementNS('http://www.w3.org/2000/svg', 'g');
  pulse.innerHTML =
    '<circle r="25" fill="url(#halo)"/>' +
    (shape === 'sphere'
      ? '<circle r="10" fill="url(#ember)" stroke="#ffea97"/>'
      : '<path d="M0 -11Q-12 8 0 8Q10 7 0 -11" fill="url(#ember)"/>');
  $('#pulses').append(pulse);
  return new Promise((resolve) => {
    const start = performance.now();
    function tick(now) {
      const u = Math.min(1, Math.max(0, (now - start) / 650)),
        p = path.getPointAtLength(len * u);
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
  clearResult();
  selected = null;
  mode = 'run';
  refresh();
  say('');
  const results = {};
  await flow('fire', 'spark', results);
  const targets = Object.keys(nodes).filter((k) => !nodes[k].capacity);
  const misses = targets.filter((id) => results[id] === false);
  const missing = targets.find((id) => !(id in results));
  const fail = misses.length || missing;
  mode = fail ? 'failed' : 'won';
  refresh();
  tone(fail ? 'fail' : 'win');
  if (!fail) {
    say(lessons[level].win, 'win');
    cast.focus({ preventScroll: true });
    return;
  }
  if (misses.length)
    say(
      nodes[misses[0]].type === 'lamp'
        ? 'Искра проскочила мимо. Фонарю нужен шар.'
        : 'Шар не зажигает фитиль. Сюда нужна искра.',
      'fail',
    );
  else say(nodes[missing].name + ': сюда огонь не дошёл. Нужна вторая ветка.', 'fail');
  undo.textContent = 'Начать заново';
  undo.setAttribute('aria-label', 'Начать связку заново');
}
const arrow = undo.innerHTML;
function restoreUndo() {
  undo.innerHTML = arrow;
  undo.setAttribute('aria-label', 'Отменить линию');
}
undo.onclick = () => {
  if (mode === 'run' || drag || !edges.length) return;
  if (mode === 'failed') {
    restoreUndo();
    load(level);
    return;
  }
  clearResult();
  edges.pop().group.remove();
  selected = null;
  refresh();
  say('Линия стёрта. Продолжи от светящегося знака.');
};
help.onclick = () => {
  if (mode === 'edit' || mode === 'failed') say(lessons[level].hint);
};
