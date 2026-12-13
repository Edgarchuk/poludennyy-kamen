'use strict';
const main = $('main'),
  scene = $('#scene'),
  read = $('#read'),
  start = $('#start');
const key = 'noon:evening:3';
const second = story.findIndex((beat) => beat[0] === 'adelina');
const third = story.findIndex((beat) => beat[0] === 'palms');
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
if (location.hash === '#chapter-2' && (page < second || page >= third)) page = second;
if (location.hash === '#chapter-3' && page < third) page = third;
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
const imagePath = (name) => `art/${name}.webp${revisedPortraits.has(name) ? '?v=loupe-4' : ''}`;
function prime(name) {
  const img = new Image();
  img.src = imagePath(name);
  return img;
}
function picture(name, close = false, instant = false) {
  const id = ++shotId,
    file = imagePath(name),
    prior = scene.lastElementChild;
  if (prior.getAttribute('src') === file) {
    prior.classList.toggle('close', close);
    return;
  }
  const img = prime(name);
  img.alt = '';
  img.classList.toggle('close', close);
  function put() {
    if (id !== shotId) return;
    if (instant || reduced.matches) {
      scene.replaceChildren(img);
      return;
    }
    img.classList.add('enter');
    scene.replaceChildren(prior, img);
    setTimeout(() => prior.remove(), 440);
  }
  if (img.complete && img.naturalWidth) put();
  else img.onload = put;
}
function show(screen) {
  if (screen !== 'resonance') resonance.stop();
  if (screen !== 'cinema') $('#cinematic-cue').textContent = '';
  for (const id of ['title', 'read', 'puzzle', 'ending', 'spell', 'resonance', 'traces'])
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
].map(([frame, id]) => [story.findIndex((b) => shot(b) === frame), id]);
function render() {
  const beat = story[page];
  if (page === second) soundtrack.blend(0);
  try {
    localStorage.setItem(key, beat === undefined ? '0' : String(page));
  } catch {}
  if (beat === undefined) {
    picture('empty');
    show('ending');
    effects.scene('empty');
    soundtrack.set('quiet');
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
  if (name === 'empty' && traces.restore())
    effects.remnants(Embers.project(traces.restore()), traces.echoes());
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
function cover() {
  const chapterThree = page >= third,
    chapterTwo = page >= second && !chapterThree;
  const art = chapterThree ? 'threshold' : chapterTwo ? 'together' : 'duet';
  picture(art);
  show('title');
  effects.scene(art);
  $('#chapter-name').textContent = chapterThree
    ? 'Глава III · Следы'
    : chapterTwo
      ? 'Глава II · Совместимость'
      : 'Первый вечер';
  $('#chapter-jump').textContent = page >= second ? 'С начала книги' : 'II · Совместимость';
  $('#last-jump').textContent = chapterThree ? 'II · Совместимость' : 'III · Следы';
  start.textContent = page && page !== second && page !== third ? 'Продолжить' : 'Начать';
}
function practice(n) {
  show('puzzle');
  effects.scene('');
  restoreUndo();
  load(n);
  $('#task').focus({ preventScroll: true });
}
$('#chapter-jump').onclick = () => {
  page = page >= second ? 0 : second;
  start.click();
};
$('#last-jump').onclick = () => {
  page = page >= third ? second : third;
  start.click();
};
start.onclick = () => {
  if (['#chapter-2', '#chapter-3'].includes(location.hash))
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
