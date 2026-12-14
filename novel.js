'use strict';
const main = $('main'),
  scene = $('#scene'),
  read = $('#read'),
  start = $('#start');
const key = 'noon:evening:3';
const second = story.findIndex((beat) => beat[0] === 'adelina');
const third = story.findIndex((beat) => beat[0] === 'palms');
const fourth = story.findIndex((beat) => beat[0] === 'sunrise');
const fifth = story.findIndex((beat) => beat[0] === 'shortfire');
const contents = [
  [0, 'I · Чужой поток', 'duet'],
  [second, 'II · Совместимость', 'together'],
  [third, 'III · Следы', 'threshold'],
  [fourth, 'IV · На равных', 'standoff'],
  [fifth, 'V · Алхимический разбор', 'unpick'],
];
let page = 0,
  shotId = 0;
try {
  const saved = Number(localStorage.getItem(key));
  if (Number.isInteger(saved) && saved > 0 && saved < story.length) {
    page = saved;
    if (page > story.indexOf('water') && page < second && !recall('water'))
      page = story.indexOf('water');
    else if (page > story.indexOf('weave') && page <= story.indexOf('return') && !recall('weave'))
      page = story.indexOf('weave');
  }
} catch {}
const jump = contents.findIndex((_, i) => location.hash === '#chapter-' + (i + 1));
if (jump >= 0 && (page < contents[jump][0] || page >= (contents[jump + 1]?.[0] ?? story.length)))
  page = contents[jump][0];
if (page > story.indexOf('wave') && page <= story.indexOf('lens') && !traces.restore())
  page = story.indexOf('wave');
const magicFrames = {
  water: 'amina',
  weave: 'helix',
  return: 'core',
  pulse: 'together',
  density: 'coil',
  wave: 'palms',
  lens: 'braceletbeam',
  filter: 'sieve',
  intercept: 'divert',
  separate: 'unpick',
  diffuse: 'airflow',
  reveal: 'scrutiny',
};
const shot = (beat) => (typeof beat === 'string' ? magicFrames[beat] : beat?.[0]);
const revisedPortraits = new Set([
  'chuckle',
  'tease',
  'agreement',
  'quench',
  'departure',
  'glance',
  'searchglow',
  'crouch',
  'leaving',
  'pinch',
  'descent',
  'heat',
  'shield',
  'scent',
  'shrugging',
  'whose',
]);
const newArt = new Set([...story.slice(fourth, fifth).map(shot), 'weakpoint']);
const alchemyArt = new Set([...story.slice(fifth).map(shot), 'scatter']);
const imagePath = (name) =>
  'art/' +
  name +
  '.webp' +
  (alchemyArt.has(name)
    ? '?v=assay-4'
    : newArt.has(name)
      ? '?v=equal-2'
      : revisedPortraits.has(name)
        ? '?v=loupe-4'
        : '');
function prime(name) {
  const img = new Image();
  img.src = imagePath(name);
  return img;
}
// Keep hands in frame when the phone is taller than the painted scene.
const framed = new Set([
  'probe',
  'halt',
  'warning',
  'strain',
  'blink',
  'edgar',
  'scrutiny',
  'influence',
]);
function picture(name, close = false, instant = false) {
  const id = ++shotId,
    file = imagePath(name),
    prior = scene.lastElementChild;
  if (prior.getAttribute('src') === file) {
    // A cut can reuse the puzzle background. Drop the lingering camera transform.
    if (instant) prior.classList.remove('enter');
    prior.classList.toggle('close', close);
    return;
  }
  const img = prime(name);
  img.alt = '';
  img.classList.toggle('framed', framed.has(name));
  img.classList.toggle('close', close);
  function put() {
    if (id !== shotId) return;
    if (instant || reduced.matches) {
      scene.replaceChildren(img);
      return;
    }
    img.classList.add('enter');
    scene.replaceChildren(prior, img);
    if (alchemyArt.has(name))
      prior.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 320, fill: 'forwards' });
    setTimeout(() => prior.remove(), 440);
  }
  if (img.complete && img.naturalWidth) put();
  else img.onload = put;
}
function show(screen) {
  if (screen !== 'resonance') resonance.stop();
  if (screen !== 'cinema') $('#cinematic-cue').textContent = '';
  for (const id of [
    'title',
    'read',
    'puzzle',
    'ending',
    'spell',
    'resonance',
    'traces',
    'conduit',
    'assay',
  ])
    $('#' + id).hidden = id !== screen;
  main.className = { title: 'cover', puzzle: 'magic', cinema: 'cinema' }[screen] || '';
  window.scrollTo(0, 0);
}
const chapters = [
  ['string', 'argument'],
  ['pillar', 'duel'],
  ['core', 'silence'],
  ['floor', 'aftermath'],
  ['adelina', 'arrival'],
  ['charge', 'listen'],
  ['wonder', 'harmony'],
  ['doubt', 'question'],
  ['lastdrop', 'silence'],
  ['ember', 'duel'],
  ['folded', 'aftermath'],
  ['palms', 'solo'],
  ['descent', 'silence'],
  ['threshold', 'prism'],
  ['quench', 'quiet'],
  ['empty', 'silence'],
  ['sunrise', 'morning'],
  ['smirk', 'silence'],
  ['hands', 'counterpoint'],
  ['traceswall', 'reprise'],
  ['standoff', 'silence'],
  ['shortfire', 'assay'],
  ['grit', 'silence'],
  ['airflow', 'assay'],
  ['daydoor', 'undertone'],
  ['hotwall', 'silence'],
].map(([frame, id]) => [story.findIndex((b) => shot(b) === frame), id]);
function render() {
  const beat = story[page];
  if (page === second) soundtrack.blend(0);
  if (page === fourth) exchange.startOver();
  if (page === fifth) assay.reset();
  try {
    localStorage.setItem(key, beat === undefined ? '0' : String(page));
  } catch {}
  if (beat === undefined) {
    picture('hotwall');
    show('ending');
    effects.scene('hotwall');
    soundtrack.set('undertone');
    $('#restart').focus({ preventScroll: true });
    return;
  }
  const name = shot(beat),
    previous = shot(story[page - 1]);
  const music = chapters.reduce((mix, [from, id]) => (page >= from ? id : mix), 'evening');
  soundtrack.set(music);
  picture(name, name === previous);
  const upcoming = story
    .slice(page + 1, page + 4)
    .map(shot)
    .find((s) => s !== name);
  if (upcoming) prime(upcoming);
  if (typeof beat === 'string') {
    if (beat === 'separate' || beat === 'diffuse' || beat === 'reveal') {
      show('assay');
      effects.scene('');
      assay.begin(beat);
      return;
    }
    if (beat === 'filter' || beat === 'intercept') {
      show('conduit');
      effects.scene('');
      if (beat === 'filter') prime('weakpoint');
      exchange.begin(beat);
      return;
    }
    if (beat === 'wave' || beat === 'lens') {
      show('traces');
      effects.scene('');
      traces.begin(beat);
      return;
    }
    if (beat === 'pulse' || beat === 'density') {
      show('resonance');
      effects.scene('');
      if (beat === 'density') prime('bridge');
      resonance.begin(beat);
      return;
    }
    if (beat === 'return') {
      prime('burst');
      prime('steam');
    }
    show('spell');
    effects.scene(name);
    weaveScene(beat);
    return;
  }
  const [, who, line, cue] = beat;
  show('read');
  if ((name === 'empty' || name === 'traceswall' || name === 'hotwall') && traces.restore())
    effects.remnants(Embers.project(traces.restore()), traces.echoes(), name !== 'empty');
  else effects.scene(name);
  if (cue) soundtrack.hit(cue);
  const parts = line.split('\n');
  const action = parts.length === 2 ? parts[0] : '';
  $('#action').textContent = action;
  $('#who').textContent = action ? '' : who;
  $('#who').className = 'small ' + ({ Амина: 'water', Лиза: 'water', Аделина: 'visitor' }[who] || '');
  $('#line').textContent = parts.at(-1);
  read.classList.toggle('dense', line.length > 112);
  read.setAttribute('aria-label', (who && !action ? who + '. ' : '') + line + ' Далее');
  if (document.activeElement !== read) read.focus({ preventScroll: true });
  if (!reduced.matches) $('#passage').animate([{ opacity: 0.18 }, { opacity: 1 }], { duration: 245 });
}
const menu = $('#chapter-links');
const contentsButton = $('#contents');
function openMenu(open) {
  menu.hidden = !open;
  contentsButton.setAttribute('aria-expanded', String(open));
  contentsButton.textContent = open ? 'Закрыть' : 'Оглавление';
  $('#title').classList.toggle('expanded', open);
}
contentsButton.onclick = () => openMenu(menu.hidden);
contents.forEach(([index, title]) => {
  const item = document.createElement('button');
  item.textContent = title;
  item.onclick = () => {
    page = index;
    start.click();
  };
  menu.append(item);
});
function cover() {
  const [index, title, art] = contents.findLast(([i]) => page >= i);
  picture(art);
  show('title');
  effects.scene(art);
  openMenu(false);
  $('#chapter-name').textContent = 'Глава ' + title;
  start.textContent = page === index ? 'Начать' : 'Продолжить';
}
function practice(n) {
  show('puzzle');
  effects.scene('');
  restoreUndo();
  load(n);
  $('#task').focus({ preventScroll: true });
}
start.onclick = () => {
  if (/^#chapter-[1-5]$/.test(location.hash))
    history.replaceState(null, '', location.pathname + location.search);
  soundtrack.unlock();
  render();
};
read.onclick = () => {
  page++;
  render();
};
cast.onclick = () => {
  if (mode === 'won') {
    if (level < lessons.length - 1) practice(level + 1);
    else render();
  }
};
$('#training').onclick = () => practice(0);
$('#restart').onclick = () => {
  page = 0;
  soundtrack.set('evening');
  cover();
  start.focus({ preventScroll: true });
};
cover();
