'use strict';
// Add the icon before load without putting a resource-bearing tag in the packable shell.
const favicon = document.createElement('link');
const seal = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="8" fill="#0b121b"/><path d="M16 4l4 8 8 4-8 4-4 8-4-8-8-4 8-4Z" fill="none" stroke="#ffda99" stroke-width="1.7"/><circle cx="16" cy="16" r="3" fill="#ffda99"/></svg>';
favicon.rel = 'icon';
favicon.href = `data:image/svg+xml,${encodeURIComponent(seal)}`;
document.head.append(favicon);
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
const storage = {
  getItem: (id) => localStorage.getItem(id),
  setItem: (id, value) => localStorage.setItem(id, value),
};
const storyLoom = StoryLoom.restore(storage, key, story);
let page = storyLoom.page,
  shotId = 0;
let opticalShot = null;
const jump = contents.findIndex((_, i) => location.hash === '#chapter-' + (i + 1));
if (jump >= 0 && (page < contents[jump][0] || page >= (contents[jump + 1]?.[0] ?? story.length))) {
  storyLoom.startChapter(jump);
  page = contents[jump][0];
}
const magicFrames = {
  water: 'amina',
  'pillar-loom': 'amina',
  weave: 'snap',
  return: 'core',
  pulse: 'charge',
  density: 'together',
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
const revisedChapterThreeArt = new Set(['turn', 'laugh', 'bangle', 'charred']);
const imagePath = (name) =>
  'art/' +
  name +
  '.webp' +
  (alchemyArt.has(name)
    ? '?v=assay-4'
    : newArt.has(name)
      ? '?v=equal-2'
      : revisedChapterThreeArt.has(name)
        ? '?v=loom-iii-1'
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
function picture(name, close = false, instant = false, focus = '') {
  const id = ++shotId,
    file = imagePath(name),
    prior = scene.lastElementChild;
  const sameArt = (prior.querySelector('img') ?? prior).getAttribute('src') === file;
  if (sameArt && Boolean(prior.dataset.focus) === Boolean(focus)) {
    // A cut can reuse the puzzle background. Drop the lingering camera transform.
    if (instant) prior.classList.remove('enter');
    prior.classList.toggle('close', close);
    if (focus) prior.dataset.focus = focus;
    return;
  }
  const img = prime(name);
  img.alt = '';
  let cut = img;
  if (focus) {
    // Move the clean water insert and the original shot as one camera layer.
    cut = document.createElement('div');
    cut.className = 'helix-shot';
    cut.dataset.focus = focus;
    cut.append(img);
  }
  img.classList.toggle('framed', framed.has(name));
  cut.classList.toggle('close', close);
  function put() {
    if (id !== shotId) return;
    if (main.classList.contains('cinema')) {
      const cue = {
        burst: 'Столб вспыхнул белым паром.',
        coil: 'Между ладонями — вода и разряд.',
        bridge: 'Молния пробежала по воде спиралью.',
      }[name];
      if (cue) $('#cinematic-cue').textContent = cue;
    }
    if (instant || reduced.matches) {
      scene.replaceChildren(cut);
      return;
    }
    cut.classList.add('enter');
    scene.replaceChildren(prior, cut);
    if (alchemyArt.has(name))
      prior.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 320, fill: 'forwards' });
    setTimeout(() => prior.remove(), 440);
  }
  if (img.complete && img.naturalWidth) return put();
  return new Promise((resolve) => {
    img.onload = () => {
      put();
      resolve();
    };
    img.onerror = () => resolve();
  });
}
function show(screen) {
  opticalShot = null;
  if (screen !== 'loom') pendingLoom = null;
  if (screen !== 'cinema') $('#cinematic-cue').textContent = '';
  for (const id of [
    'title',
    'read',
    'puzzle',
    'ending',
    'loom',
    'conduit',
    'assay',
  ])
    $('#' + id).hidden = id !== screen;
  main.className = { title: 'cover', puzzle: 'magic', cinema: 'cinema', loom: 'loom-screen' }[screen] || '';
  window.scrollTo(0, 0);
}
const chapters = [
  ['string', 'argument'],
  [story.indexOf('pillar-loom') - 1, 'duel'],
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
].map(([frame, id]) => [
  typeof frame === 'number' ? frame : story.findIndex((b) => Array.isArray(b) && b[0] === frame),
  id,
]);
const burstBeat = story.findIndex((beat) => beat[4] === 'i-43-fire');

function showOptics(name) {
  opticalShot = name;
  effects.optical(name, storyLoom.opticalMarks());
}
window.addEventListener('resize', () => {
  if (opticalShot) showOptics(opticalShot);
});

// One lazily created document, also used by the optional workshop. It never
// enters standalone mode, so it neither opens the lab slot nor owns audio.
const loom = $('#loom');
const loading = $('#loom-loading');
const retry = $('#loom-retry');
const back = $('#loom-back');
let frame, pendingLoom;
function attachLoom() {
  if (!pendingLoom || loom.hidden) return;
  let player;
  try { player = frame?.contentWindow?.LoomPlayer; } catch {}
  if (!player) {
    loading.textContent = 'Не удалось открыть конструктор.';
    retry.hidden = false;
    return;
  }
  const { data, options } = pendingLoom;
  frame.hidden = false;
  loading.textContent = '';
  retry.hidden = back.hidden = true;
  player.mount(data, options);
}
function loadLoom() {
  frame?.remove();
  const child = document.createElement('iframe');
  child.title = 'Рунная связка';
  child.hidden = true;
  child.addEventListener('load', () => {
    if (frame === child) attachLoom();
  }, { once: true });
  child.src = 'loom/?embed&v=story-12';
  frame = child;
  loom.append(child);
}
function openLoom(data, options) {
  show('loom');
  effects.scene('');
  pendingLoom = { data, options: { ...options, onSound: (cue) => soundtrack.hit(cue, 0.35) } };
  loading.textContent = 'Загрузка конструктора…';
  retry.hidden = true;
  back.hidden = !options.onExit;
  if (frame) attachLoom();
  else loadLoom();
}
retry.onclick = () => {
  loading.textContent = 'Загрузка конструктора…';
  retry.hidden = true;
  loadLoom();
};
back.onclick = () => pendingLoom?.options.onExit?.();

async function leaveLoom(index, edges) {
  const at = page;
  if (loom.hidden || story[at] !== StoryLoom.beats[index]) return;
  if (!storyLoom.accept(index, edges)) return;
  if (index === 5) {
    show('cinema');
    await picture('coil', false, true);
    effects.scene('coil');
    await new Promise((resolve) => setTimeout(resolve, reduced.matches ? 600 : 420));
    await picture('bridge', false, true);
    effects.fusion();
    await new Promise((resolve) => setTimeout(resolve, reduced.matches ? 850 : 2550));
  }
  const beat = story[at];
  if (beat === 'wave' || beat === 'lens') {
    storyLoom.persist(at + 1);
    show('cinema');
    if (beat === 'wave') {
      await picture('vortex', false, true);
      if (page !== at) return;
      const map = Embers.project(traces.restore());
      soundtrack.hit('whoosh', 0.62, 0.9 + map.speed * 0.23);
      $('#cinematic-cue').textContent = 'Огненная волна скручивается в спираль.';
      await new Promise((resolve) => setTimeout(resolve, effects.wave(map)));
    } else {
      await picture('braceletbeam', false, true);
      if (page !== at) return;
      soundtrack.hit('glass', 0.47);
      $('#cinematic-cue').textContent = 'Свет браслета проявил пятна на полу.';
      effects.scene('');
      await new Promise((resolve) => setTimeout(resolve, reduced.matches ? 320 : 650));
    }
  }
  if (page !== at) return;
  if (index === 4) soundtrack.blend(1);
  page++;
  render({ afterWave: beat === 'wave' });
}
function render({ fromReadPointer = false, afterWave = false } = {}) {
  const beat = story[page];
  if (page === second) soundtrack.blend(0);
  if (page === fourth) exchange.startOver();
  if (page === fifth) assay.reset();
  storyLoom.persist(beat === undefined ? 0 : page);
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
  const focus = name === 'helix'
    ? storyLoom.path(2, 'end0', 'fire') ? 'base' : storyLoom.path(2, 'end1', 'fire') ? 'crest' : ''
    : '';
  // Cut directly to the aftermath; don't leave the burst underneath the reading frame.
  const floorCut = name === 'crouch' || name === 'charred';
  const painted = picture(name, name === previous, page === burstBeat + 1 || floorCut, focus);
  const upcoming = story
    .slice(page + 1, page + 4)
    .map(shot)
    .find((s) => s !== name);
  if (upcoming) prime(upcoming);
  if (beat === 'weave') prime('charge'); // Clean water insert for either end of the helix.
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
    const index = StoryLoom.beats.indexOf(beat);
    if (index >= 0) {
      if (beat === 'return') prime('burst');
      if (beat === 'density') {
        prime('coil');
        prime('bridge');
      }
      if (beat === 'pulse') soundtrack.blend(0);
      if (beat === 'wave' || beat === 'lens') prime(beat === 'wave' ? 'vortex' : 'braceletbeam');
      openLoom(storyLoom.enter(index), {
        story: true,
        fromReadPointer: fromReadPointer && !read.hidden,
        onChange(edges) {
          storyLoom.saveDraft(index, edges);
          storyLoom.persist(page);
        },
        onAdvance: (edges) => leaveLoom(index, edges),
      });
      return;
    }
  }
  if (page === burstBeat) prime('burst');
  const [, who, line, cue] = beat;
  show('read');
  const record = ['empty', 'traceswall', 'hotwall'].includes(name) ? traces.restore() : null;
  if (floorCut) {
    effects.scene('');
    const cursor = page;
    Promise.resolve(painted).then(() => {
      if (page === cursor && !read.hidden) showOptics(name);
    });
  } else if (record) effects.remnants(Embers.project(record), traces.echoes(), name !== 'empty');
  else effects.scene(afterWave ? '' : name);
  if (cue) soundtrack.hit(cue);
  const [first, speech, after] = line.split('\n');
  const action = speech === undefined ? '' : first;
  $('#action').textContent = action;
  $('#after-action').textContent = after ?? '';
  $('#who').textContent = action ? '' : who;
  $('#who').className = 'small ' + ({ Амина: 'water', Лиза: 'water', Аделина: 'visitor' }[who] || '');
  $('#line').textContent = speech ?? first;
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
contents.forEach(([index, title], chapter) => {
  const item = document.createElement('button');
  item.textContent = title;
  item.onclick = () => {
    storyLoom.startChapter(chapter);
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
  if (page === 0) storyLoom.startChapter(0);
  if (/^#chapter-[1-5]$/.test(location.hash))
    history.replaceState(null, '', location.pathname + location.search);
  soundtrack.unlock();
  render();
};
read.onclick = async (event) => {
  if (read.hidden) return;
  if (page === burstBeat) {
    const end = 'end' + storyLoom.enter(3).level.grip;
    const fit = (path) => path?.map(([x, y]) => [x, y * 230 / 380]);
    const water = fit(storyLoom.path(3, end, 'water'));
    const fire = fit(storyLoom.path(3, end, 'fire'));
    await effects.burst(water && fire ? ThreadPath.impact(water, fire) : { power: 1, drift: 0 });
  }
  page++;
  render({ fromReadPointer: event.detail > 0 });
};
cast.onclick = () => {
  if (mode === 'won') {
    if (level < lessons.length - 1) practice(level + 1);
    else render();
  }
};
const workshop = $('#workshop');
const workshopAvailable = () => mode === 'won' && level === lessons.length - 1;
new MutationObserver(() => { workshop.hidden = !workshopAvailable(); })
  .observe(cast, { attributes: true, attributeFilter: ['hidden'] });
workshop.onclick = () => {
  if (!workshopAvailable()) return;
  openLoom({ level: Loom.scene(6, 0, Loom.randomVariant()), edges: [] }, {
    story: false,
    onExit() {
      show('puzzle');
      workshop.focus({ preventScroll: true });
    },
  });
};
$('#training').onclick = () => practice(0);
$('#restart').onclick = () => {
  storyLoom.startChapter(0);
  page = 0;
  storyLoom.persist(page);
  soundtrack.set('evening');
  cover();
  start.focus({ preventScroll: true });
};
cover();
