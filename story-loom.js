'use strict';
// Story progress is separate from the standalone loom and the legacy trace slots.
const StoryLoom = ((rules) => {
  const beats = ['water', 'pillar-loom', 'weave', 'return', 'pulse', 'density'];
  const defaultGrip = 1;
  const panels = [
    [
      'Вода на пальцах',
      '…и лениво крутила в пальцах тонкую нитку воды.',
      'amina',
      'Амина',
      'Проведи линию или коснись двух знаков по очереди. Вытяни воду в нить.',
      'На пальцах — нить воды.',
    ],
    [
      'Водяной столб',
      '— Тогда мы сейчас это и проверим. Переходим от теории к практике?',
      'amina',
      'Амина',
      'Нить воды — от ладони до вершины.',
      'Нить держится на обоих концах столба.',
    ],
    [
      'Потянуть за воду',
      'На практике всё решает, кто умеет направлять. Смотри.',
      'snap',
      'Амир',
      'Обвей огнём один конец. На другом оставь нить воды.',
      'Пламя обвило один конец. На другом осталась нить воды.',
    ],
    [
      'Вернуть свою воду',
      'Просто перестала поддаваться.',
      'core',
      'Амина',
      'Огонь внутри, вода снаружи. По всему столбу.',
      'Вода обхватила пламя.',
    ],
    [
      'Проба разрядом',
      'Покажи, что у вас получилось. Я хочу проверить, в чём именно затык.',
      'charge',
      'Аделина',
    ],
    [
      'Совместная связка',
      'Мы просто работаем рядом и закрываем дыры друг у друга. Видишь разницу?',
      'together',
      'Амина и Аделина',
      'Обвей молнией весь столб. Сохрани искру на пальцах.',
      'Молния обвила весь столб.',
    ],
  ];
  const slot = (key, version = 3) => key + ':loom:' + version;
  const legacyOrder = (story) =>
    story.flatMap((beat, i) => (beat === 'pillar-loom' || (Array.isArray(beat) && beat[4]) ? [] : [i]));
  function read(storage, key) {
    try {
      return JSON.parse(storage.getItem(key));
    } catch {
      return null;
    }
  }
  function restore(storage, key, story) {
    const saved = read(storage, slot(key)) ?? read(storage, slot(key, 2));
    const legacy = read(storage, key);
    const page =
      Number.isInteger(saved?.page) && saved.page >= 0 && saved.page < story.length
        ? saved.page
        : (Number.isInteger(legacy) && legacyOrder(story)[legacy]) || 0;
    const done = [];
    let draft;
    const next = (index) => done[index] && rules.next(level(index), done[index]);
    const grip = () => next(2)?.level.grip ?? defaultGrip;
    const inherited = () => !!(done[2] && done[3]);
    function level(index) {
      return rules.scene(index, index === 3 || (index >= 4 && inherited()) ? grip() : defaultGrip);
    }
    for (let i = 0; i < beats.length; i++) {
      const valid = rules.restore(level(i), saved?.done?.[i]);
      if (valid && rules.run(level(i), valid).won) done[i] = valid;
    }
    const current = beats.indexOf(story[page]);
    if (current >= 0 && saved?.draft?.index === current) {
      const edges = rules.restore(level(current), saved.draft.edges);
      if (edges) draft = { index: current, edges };
    }
    function enter(index) {
      const [title, task, art, who, hint, win] = panels[index];
      const model = level(index);
      const carry = next(index - 1);
      const edges = draft?.index === index ? draft.edges : (carry?.edges ?? []);
      return {
        level: {
          ...model,
          chapter: `${index < 4 ? 'I' : 'II'} · ${who}`,
          title,
          task,
          art,
          hint: index === 5 && model.grip === 0 ? model.task : (hint ?? model.task),
          win: win ?? model.win,
          quoteBy: index === 5 ? 'Аделина' : '',
        },
        edges,
        completed: done[index - 1],
      };
    }
    function saveDraft(index, record) {
      const edges = rules.restore(level(index), record);
      if (edges) draft = { index, edges };
    }
    function accept(index, record) {
      const edges = rules.restore(level(index), record);
      if (!edges || !rules.next(level(index), edges)) return false;
      done.length = index + 1;
      done[index] = edges;
      draft = undefined;
      return true;
    }
    function startChapter(chapter) {
      draft = undefined;
      if (chapter === 0) done.length = 0;
      if (chapter === 1 && done.length > 4) done.length = 4;
    }
    function persist(cursor) {
      try {
        storage.setItem(
          slot(key),
          JSON.stringify({
            page: cursor,
            done,
            draft: beats[draft?.index] === story[cursor] ? draft : undefined,
          }),
        );
      } catch {}
    }
    function path(index, end, element, edges = done[index]) {
      return edges && rules.path(level(index), edges, end, element);
    }
    function echoes() {
      const water = path(0, 'end0', 'water');
      const charge = path(4, 'end' + level(4).grip, 'bolt');
      return { water, charge };
    }
    return { page, enter, saveDraft, accept, startChapter, persist, path, echoes };
  }
  return { beats, restore, read, slot };
})(typeof module === 'undefined' ? Loom : require('./loom/rules.js'));
if (typeof module !== 'undefined') module.exports = StoryLoom;
