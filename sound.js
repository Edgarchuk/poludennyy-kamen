'use strict';
// All cues are local. Unlock the mixer from the first user gesture (including iOS).
const soundtrack = (() => {
  const toggle = $('#sound'),
    Context = window.AudioContext || window.webkitAudioContext;
  const clips = new Map(),
    beds = new Map();
  const settings = {
    evening: [0.39, 0, 0.24],
    argument: [0.13, 0.37, 0.16],
    duel: [0, 0.56, 0.11],
    silence: [0, 0, 0.075],
    aftermath: [0.24, 0, 0.21],
    arrival: [0, 0, 0.19, 0.48, 0.04],
    listen: [0, 0, 0.09, 0.6, 0.1],
    harmony: [0, 0, 0.11, 0.6, 0.45],
    solo: [0, 0, 0.12, 0, 0, 0.52],
    prism: [0, 0, 0.17, 0, 0, 0, 0.46],
    quiet: [0, 0, 0.24, 0, 0, 0, 0.24],
    morning: [0, 0, 0.12, 0, 0, 0, 0, 0.43],
    counterpoint: [0, 0, 0.1, 0, 0, 0, 0, 0, 0.45],
    reprise: [0, 0, 0.1, 0.15, 0.16, 0, 0, 0, 0.21],
    assay: [0, 0, 0.1, 0, 0, 0, 0, 0, 0, 0.43],
    undertone: [0, 0, 0.1, 0, 0, 0, 0, 0, 0, 0, 0.54],
    question: [0, 0, 0.17, 0.42, 0.25],
  };
  let context,
    output,
    enabled = !!Context,
    scene = 'evening',
    revision = 0;
  try {
    if (localStorage.getItem('noon:mute') === 'yes') enabled = false;
  } catch {}
  function sync() {
    toggle.hidden = !Context;
    toggle.setAttribute('aria-pressed', String(enabled));
    toggle.setAttribute('aria-label', enabled ? 'Выключить звук' : 'Включить звук');
  }
  function clip(id) {
    if (!clips.has(id))
      clips.set(
        id,
        fetch(`audio/${id}.mp3`)
          .then((response) => {
            if (!response.ok) throw Error(id);
            return response.arrayBuffer();
          })
          .then((data) => context.decodeAudioData(data))
          .catch(() => {
            clips.delete(id);
            return null;
          }),
      );
    return clips.get(id);
  }
  function play(buffer, volume, loop = false, speed = 1, when = 0) {
    const source = context.createBufferSource(),
      gain = context.createGain();
    source.buffer = buffer;
    source.loop = loop;
    source.playbackRate.value = speed;
    gain.gain.value = volume;
    source.connect(gain);
    gain.connect(output);
    source.start(when);
    source.onended = () => {
      source.disconnect();
      gain.disconnect();
    };
    return { gain: gain.gain, source };
  }
  const tracks = [
    'saltimbocca',
    'undercurrent',
    'hearth',
    'tide',
    'arc',
    'flare',
    'prism',
    'morning',
    'counterpoint',
    'assay',
    'undertone',
  ];
  function fade(id, i) {
    beds
      .get(id)
      .gain.setTargetAtTime(
        settings[scene][i] || 0,
        context.currentTime,
        scene === 'silence' ? 0.07 : 0.42,
      );
  }
  async function mix(id, i) {
    if (!beds.has(id) && !settings[scene][i]) return;
    if (!beds.has(id)) {
      const buffer = await clip(id);
      if (!buffer) return;
      if (!beds.has(id)) beds.set(id, play(buffer, 0, true));
    }
    fade(id, i);
  }
  // Decode before starting either part. Both loop against one audio clock,
  // even when one part has been faded out for a stretch of dialogue.
  async function duet() {
    const pair = tracks.slice(3, 5);
    if (!beds.has('tide') && !settings[scene][3]) return;
    if (!beds.has('tide')) {
      const buffers = await Promise.all(pair.map(clip));
      if (!buffers[0]) return;
      if (!beds.has('tide')) {
        const when = context.currentTime + 0.04;
        buffers.forEach((buffer, i) => {
          if (buffer) beds.set(pair[i], play(buffer, 0, true, 1, when));
        });
      }
    }
    pair.forEach((name, i) => {
      if (beds.has(name)) fade(name, i + 3);
    });
  }
  function blend(ratio) {
    settings.listen[4] = 0.08 + 0.37 * ratio;
    if (enabled && beds.has('arc')) fade('arc', 4);
  }
  function set(name) {
    scene = name;
    if (context && enabled) {
      tracks.forEach((id, i) => {
        if (i !== 3 && i !== 4) mix(id, i);
      });
      if (scene === 'solo' || scene === 'counterpoint') clip('whoosh');
      if (scene === 'counterpoint') clip('crackle');
      if (scene === 'assay') clip('unbind');
      duet();
    }
  }
  function unlock() {
    if (!enabled) return;
    if (!context) {
      context = new Context();
      output = context.createDynamicsCompressor();
      output.threshold.value = -9;
      output.connect(context.destination);
      set(scene);
      ['water', 'stone', 'glass', 'spark', 'steam', 'tug', 'wood', 'door'].forEach(clip);
    }
    if (context.state !== 'running') context.resume().catch(() => {});
  }
  async function hit(id, volume = 0.6, speed = 1) {
    if (!context || !enabled || !id) return;
    const current = revision,
      timestamp = performance.now(),
      buffer = await clip(id);
    if (
      buffer &&
      current === revision &&
      enabled &&
      !document.hidden &&
      performance.now() - timestamp < 650
    )
      play(buffer, volume, false, speed);
  }
  toggle.onclick = () => {
    enabled = !enabled;
    revision++;
    sync();
    try {
      localStorage.setItem('noon:mute', enabled ? 'no' : 'yes');
    } catch {}
    if (enabled) {
      unlock();
      set(scene);
    } else context?.suspend();
  };
  document.addEventListener('visibilitychange', () => {
    if (!context) return;
    if (document.hidden) {
      revision++;
      context.suspend();
    } else if (enabled) unlock();
  });
  sync();
  return { unlock, hit, set, blend };
})();
function tone(event) {
  const [id, volume, speed] = {
    link: ['water', 0.21, 1.3],
    fail: ['wood', 0.36, 1],
    win: ['glass', 0.52, 1],
  }[event];
  soundtrack.hit(id, volume, speed);
}
