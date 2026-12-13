'use strict';
// A short prologue leads into the first encounter in the book.
const story = [
  [
    'amina',
    '',
    'К вечеру в «Сальтимбокке» погас свет. Амина сидела на краю стола и лениво крутила в пальцах тонкую нитку воды.',
  ],
  ['amina', 'Амина', '— Амир, ты там у камина для красоты стоишь? Зажги над нами фонарь, а?'],
  ['amir', 'Амир', '— Один? Да я тебе хоть всю таверну.'],
  [
    'amir',
    '',
    'Амир поднял палец. Под ногтем вспыхнула искра. На стекле фонаря проступили старые руны.',
  ],
  0,
  ['amir', 'Амир', '— Видишь? Полсекунды.'],
  ['amina', 'Амина', '— Я-то вижу. А вон те двое в углу уже минут пять играют в карты на ощупь.'],
  1,
  [
    'light',
    '',
    'В дальнем углу один из игроков быстро вытащил карту из рукава и сунул обратно в колоду.',
  ],
  ['amina', 'Амина', '— А теперь у окна. Там только один фонарь. И свечка на столе.'],
  ['amir', 'Амир', '— Да я уже понял, что ты меня бесплатно наняла.'],
  2,
  ['light', '', 'В «Сальтимбокке» снова стало светло. Амина отхлебнула чай.'],
  ['amina', 'Амина', '— А нафига ты на последней связке порядок поменял?'],
  ['amir', 'Амир', '— Ну ты чего. Я ж не могу послать в свечку то же, что и в фонарь.'],
  ['amina', 'Амина', '— О. Запомни, что ты сейчас сказал.'],
  ['amina', '', 'Водяная нитка в пальцах Амины натянулась.'],
  ['amina', 'Амина', '— А если с другим магом работаешь? Тоже смотришь, что ему нужно?'],
  [
    'amir',
    'Амир',
    '— Если человек сам не тянет и только мешает, почему бы мне его не направить? Меньше трения, быстрее результат.',
  ],
  ['duet', 'Амина', '— Результат-то чей?'],
  ['duet', 'Амир', '— Теория теорией. На практике всё решает, кто умеет направлять. Смотри.'],
  'weave',
  ['duet', 'Амир', '— Видишь? Я не ломаю. Я просто… корректирую. Делаю сильнее. Точнее.', true],
  ['duet', 'Амина', '— Ты не усиливаешь. Ты перехватываешь.', true],
  ['duet', 'Амир', '— Давай без драмы. Просто попробуй не сопротивляться. Будет имба.'],
  ['duet', 'Амина', '— Хорошо. Тогда давай поменяемся.'],
  'return',
  ['steam', '', 'Амина разжала пальцы. Вода потянула пламя внутрь себя. Столб вспыхнул белым паром.'],
  ['steam', 'Амир', '— Чё за…', true],
  [
    'steam',
    'Амина',
    '— Ты сказал «не сопротивляться». Я и не сопротивлялась. Просто перестала тебе помогать.',
  ],
  ['steam', '', 'С полей Амининой шляпы капало на стол. В дверном проёме кто-то остановился.'],
  ['steam', 'Аделина', '— О. А что у вас тут происходит?'],
];
let audio,
  enabled = false;
const sound = $('#sound');
function tone(event) {
  if (!enabled) return;
  const notes = {
    link: [494],
    win: [392, 494, 587, 784],
    fail: [294, 220],
    open: [196, 294, 392, 494],
    turn: [330],
    steam: [165, 98],
  };
  notes[event].forEach((frequency, i) => {
    const o = audio.createOscillator(),
      g = audio.createGain(),
      t = audio.currentTime + i * 0.095;
    o.frequency.value = frequency;
    o.type = 'sine';
    o.connect(g);
    g.connect(audio.destination);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(event === 'turn' ? 0.018 : 0.09, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + (event === 'turn' ? 0.15 : 1.35));
    o.start(t);
    o.stop(t + 1.4);
  });
}
if (!window.AudioContext) sound.hidden = true;
sound.onclick = () => {
  audio ??= new AudioContext();
  enabled = !enabled;
  if (enabled) audio.resume();
  else audio.suspend();
  sound.setAttribute('aria-pressed', String(enabled));
  sound.setAttribute('aria-label', enabled ? 'Выключить звук' : 'Включить звук');
  tone('open');
};
const main = $('main'),
  scene = $('#scene'),
  read = $('#read'),
  start = $('#start');
const key = 'noon:lanterns:1';
let page = 0;
try {
  const saved = Number(localStorage.getItem(key));
  if (Number.isInteger(saved) && saved > 0 && saved < story.length) page = saved;
} catch {}
function picture(name, close = false) {
  const file = 'art/' + name + '.webp';
  let img = scene.firstElementChild;
  if (img.getAttribute('src') !== file) {
    img = new Image();
    img.src = file;
    img.alt = '';
    img.className = 'enter';
    scene.replaceChildren(img);
  }
  img.classList.toggle('close', close);
  scene.classList.toggle('steam', name === 'steam');
}
function show(screen) {
  for (const id of ['title', 'read', 'puzzle', 'ending', 'spell']) $('#' + id).hidden = id !== screen;
  main.className = { title: 'cover', puzzle: 'magic' }[screen] || '';
  window.scrollTo(0, 0);
}
function render() {
  const beat = story[page];
  try {
    localStorage.setItem(key, beat === undefined ? '0' : String(page));
  } catch {}
  if (beat === undefined) {
    picture('light');
    show('ending');
    $('#restart').focus({ preventScroll: true });
    tone('win');
    return;
  }
  if (typeof beat === 'string') {
    picture('duet');
    show('spell');
    weaveScene(beat);
    return;
  }
  if (typeof beat === 'number') {
    show('puzzle');
    restoreUndo();
    load(beat);
    $('#task').focus({ preventScroll: true });
    return;
  }
  const [name, who, line, close] = beat;
  show('read');
  picture(name, close);
  $('#who').textContent = who;
  $('#who').classList.toggle('water', who === 'Амина');
  $('#line').textContent = line;
  read.setAttribute('aria-label', (who ? who + '. ' : '') + line + ' Далее');
  if (document.activeElement !== read) read.focus({ preventScroll: true });
  if (!reduced.matches) $('#passage').animate([{ opacity: 0.25 }, { opacity: 1 }], { duration: 240 });
  if (name === 'steam' && story[page - 1]?.[0] !== 'steam') tone('steam');
  const next = story[page + 1];
  if (Array.isArray(next)) new Image().src = 'art/' + next[0] + '.webp';
  if (next === 'return') new Image().src = 'art/steam.webp';
}
function cover() {
  picture('duet');
  show('title');
  start.textContent = page ? 'Продолжить' : 'Начать';
}
start.onclick = () => {
  tone('open');
  render();
};
read.onclick = () => {
  page++;
  render();
};
cast.onclick = () => {
  if (mode === 'won') {
    page++;
    render();
  }
};
$('#restart').onclick = () => {
  page = 0;
  cover();
  start.focus({ preventScroll: true });
};
cover();
