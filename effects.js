'use strict';
const effects = (() => {
  const canvas = $('#effects'),
    c = canvas.getContext('2d');
  const fog = new Image();
  fog.src = 'art/vapor.webp';
  const { sin, cos, PI } = Math;
  let frame, w, h;
  function fit() {
    const r = canvas.getBoundingClientRect(),
      scale = Math.min(devicePixelRatio, 2);
    w = r.width;
    h = r.height;
    canvas.width = Math.round(w * scale);
    canvas.height = Math.round(h * scale);
    c.setTransform(scale, 0, 0, scale, 0, 0);
    c.lineCap = 'round';
  }
  function stop() {
    cancelAnimationFrame(frame);
    fit();
  }
  function streak(x, y, u, v, size, color, alpha) {
    c.globalAlpha = Math.max(0, Math.min(1, alpha));
    c.strokeStyle = color;
    c.lineWidth = size;
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(x + u, y + v);
    c.stroke();
  }
  function animate(duration, paint, done) {
    const start = performance.now();
    function tick(now) {
      const time = (now - start) / 1000;
      c.clearRect(0, 0, w, h);
      if (time >= duration || reduced.matches) {
        done?.();
        return;
      }
      c.save();
      paint(time);
      c.restore();
      frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
  }
  // Short, shot-specific overlays. Nothing loops while the reader is idle.
  function scene(name) {
    stop();
    if (!name || reduced.matches) return;
    const aqua = [
      'airflow',
      'scatter',
      'strain',
      'whisper',
      'influence',
      'sieve',
      'partners',
      'coverpair',
      'chargeup',
      'atmosphere',
      'divert',
      'still',
      'shield',
      'searchglow',
      'bangle',
      'braceletbeam',
      'lightglass',
      'floorlight',
      'empty',
      'string',
      'pillar',
      'helix',
      'gather',
      'amina',
      'steam',
      'floor',
      'unease',
      'together',
      'coil',
      'charge',
      'steady',
      'reply',
      'lastdrop',
    ].includes(name);
    const sparks = [
      'shortfire',
      'sunder',
      'influence',
      'grit',
      'deepline',
      'hotwall',
      'hands',
      'duel',
      'pressure',
      'broken',
      'refused',
      'space',
      'regain',
      'pursuit',
      'palms',
      'boast',
      'vortex',
      'twirl',
      'heat',
      'smug',
      'grin',
      'amir',
      'snap',
      'helix',
      'duet',
      'core',
      'base',
      'ember',
      'defence',
    ].includes(name);
    const count = sparks ? 44 : aqua ? 33 : 15;
    const motes = Array.from({ length: count }, () => [Math.random(), Math.random(), Math.random()]);
    animate(4.5, (t) => {
      c.globalCompositeOperation = 'lighter';
      for (const [x, y, z] of motes) {
        const brightness = Math.min(1, t * 3, 4.5 - t) * (0.46 + 0.32 * sin(t * 4 + 33 * z));
        const drift = x * w + sin(t * 2 + y * 12) * (4 + z * 13);
        if (aqua && (!sparks || x < 0.5)) {
          const fall = (y * 0.6 + t * (0.1 + 0.14 * z)) % 0.62;
          streak(drift, fall * h, 1, 1 + z * 4, 1.3 + z, '#79daff', brightness * 0.72);
        } else {
          const up = y * 0.67 - t * (sparks ? 0.07 : 0.018) * (1 + z);
          streak(
            drift,
            up * h,
            1,
            sparks ? -z * 4 : 0,
            1.3 + z,
            '#ffb057',
            brightness * (sparks ? 0.87 : 0.42),
          );
        }
      }
    });
  }
  function trail(x, y, water) {
    if (reduced.matches) return;
    stop();
    const sparks = Array.from({ length: 22 }, () => [Math.random() * PI * 2, 10 + Math.random() * 55]);
    animate(0.52, (t) => {
      c.globalCompositeOperation = 'lighter';
      for (const [a, d] of sparks) {
        streak(
          x + cos(a) * d * t * 2,
          y + sin(a) * d * t * 2 + t * t * 90,
          cos(a) * 3,
          sin(a) * 3,
          1.8,
          water ? '#78f2ff' : '#ffb847',
          1 - t * 2,
        );
      }
    });
  }
  async function burst({ power, drift }) {
    stop();
    show('cinema');
    if (reduced.matches) {
      await picture('burst', false, true);
      soundtrack.hit('steam', 0.74);
      await new Promise((r) => setTimeout(r, 850));
      return;
    }
    picture('core', false, true);
    soundtrack.hit('tug', 0.68, 0.78);
    const drops = Array.from({ length: Math.round(160 * power) }, () => [
      Math.random() * 2 * PI,
      0.2 + Math.random() * 0.95,
      Math.random() * 2.2 + 0.65,
    ]);
    const clouds = Array.from({ length: Math.round(27 * power) }, (_, i) => [
      i * 2.4,
      0.15 + Math.random() * 0.55,
      Math.random() * 1.7,
      Math.random() * 0.38,
    ]);
    const x = w * 0.5,
      y = h * 0.44,
      size = Math.min(w, h * 0.85);
    let hit = false;
    $('#scene').animate([{ transform: 'scale(1)' }, { transform: 'scale(1.34)' }], {
      duration: 480,
      easing: 'ease-in',
    });
    await new Promise((resolve) =>
      animate(
        2.62,
        (time) => {
          const t = time - 0.48;
          if (t < 0) {
            c.globalCompositeOperation = 'lighter';
            for (const [a, d, s] of drops) {
              const angle = a + time * 5,
                dist = size * d * -t;
              streak(
                x + cos(angle) * dist,
                y + sin(angle) * dist,
                -sin(angle) * 16,
                cos(angle) * 16,
                s,
                a < PI ? '#5fedff' : '#ff9b20',
                time * 2,
              );
            }
            return;
          }
          if (!hit) {
            hit = true;
            picture('burst', false, true);
            soundtrack.hit('steam', 0.74 * power, 1.14 - 0.14 * power);
            main
              .querySelector('#scene')
              .animate(
                [
                  { transform: 'scale(1.32)' },
                  { transform: 'scale(1.09) translate(2%, -2%)', offset: 0.11 },
                  { transform: 'scale(1.11) translate(-2%,1%)', offset: 0.18 },
                  { transform: 'scale(1.06) translate(.7%,.5%)', offset: 0.29 },
                  { transform: 'scale(1)' },
                  { transform: 'scale(1.055)' },
                ],
                { duration: 1480, easing: 'ease-out' },
              );
          }
          if (fog.naturalWidth) {
            for (const [a, d, s, delay] of clouds) {
              const u = t - delay;
              if (u < 0) continue;
              const expansion = 1 - Math.exp(-u * 3.1),
                radius = size * (0.1 + expansion * (0.4 + s * 0.24));
              c.save();
              c.translate(
                x + (cos(a) * d + drift * 0.26) * size * expansion,
                y + sin(a) * size * d * expansion - size * u * 0.21,
              );
              c.rotate(a + 0.47 * u);
              c.globalAlpha = Math.min(0.59, u * 3, Math.max(0, (2.14 - t) * 0.63));
              c.drawImage(fog, -radius / 2, -radius / 2, radius, radius);
              c.restore();
            }
          }
          c.globalCompositeOperation = 'lighter';
          for (const [a, d, s] of drops) {
            const dist = size * d * (1 - Math.exp(-3.2 * power * t)),
              fall = size * (0.55 * t * t - 0.2 * t);
            const dx = cos(a),
              dy = sin(a),
              tail = 32 * Math.exp(-t * 6);
            const alpha = 1 - t / (0.64 + s * 0.34);
            if (alpha > 0)
              streak(
                x + dist * (dx + drift * 0.4),
                y + dist * dy + fall,
                dx * tail,
                dy * tail + t * 7,
                s,
                s < 1.6 ? '#ff8b21' : '#91eaff',
                alpha,
              );
          }
        },
        resolve,
      ),
    );
  }
  function fusion() {
    stop();
    soundtrack.hit('spark', 0.38, 0.79);
    soundtrack.hit('glass', 0.48, 0.85);
    if (reduced.matches) return;
    const scale = Math.min(w, h * 0.8);
    // The cinema can letterbox the bridge on tall phones. Use the painted
    // frame to keep the overlay clear of the floor there as well.
    const art = $('#scene').lastElementChild.getBoundingClientRect();
    const floor = Math.min(0.88 * h, art.top - canvas.getBoundingClientRect().top + 0.88 * art.height);
    const fade = c.createLinearGradient(0, floor - 0.17 * h, 0, floor - 0.02 * h);
    fade.addColorStop(0, '#fff');
    fade.addColorStop(1, '#fff0');
    const seeds = Array.from({ length: 86 }, () => [Math.random(), Math.random() - 0.5, Math.random()]);
    animate(2.5, (t) => {
      c.globalCompositeOperation = 'lighter';
      const glow = Math.min(1, t * 3, (2.5 - t) * 1.3);
      // Two intertwined streams narrow to a filament along the painted column.
      for (const side of [-1, 1]) {
        let last;
        for (let i = 0; i < 150; i++) {
          const u = i / 150,
            phase = 18 * u - 5 * t;
          const amplitude = scale * 0.116 * Math.pow(Math.max(0, 1 - t * 0.58), 2);
          const x =
            w * 0.5 +
            side * (amplitude * sin(phase) + sin(i * 4 + Math.floor(t * 12)) * amplitude * 0.055);
          const y = h * u;
          if (last)
            streak(
              x,
              y,
              last - x,
              -h / 150,
              1.8 + side * cos(phase),
              side < 0 ? '#84ecff' : '#cfa2ff',
              glow * 0.84,
            );
          last = x;
        }
      }
      for (const [a, d, s] of seeds) {
        const age = Math.max(0, t - 0.65 * a);
        const x = w * 0.5 + scale * d * (1 - Math.exp(-age * 1.6));
        const y = h * (0.84 * a + 0.18 - 0.19 * age * s);
        streak(
          x,
          y,
          -d * 5,
          1.3 + s * 3,
          1 + s * 1.4,
          d < 0 ? '#cfaaff' : '#97faff',
          glow * (0.36 + 0.32 * sin(4 * t + 12 * a)),
        );
      }
      c.globalCompositeOperation = 'destination-in';
      c.globalAlpha = 1;
      c.fillStyle = fade;
      c.fillRect(0, 0, w, h);
    });
  }
  function wave(map) {
    stop();
    if (reduced.matches) return 680;
    const art = $('#scene').lastElementChild;
    if (!art.naturalWidth || !art.naturalHeight) return 0;
    let x0, y0, aw, ah;
    const broad = map.front.some((part) => part.material === 'fire:thread');
    const span = broad ? 3.05 : 2.0;
    const start = 4.28 - span / 2 + map.lean * 0.43;
    const duration = broad ? 1.9 : 1.55;
    const limit = (x) => Math.min(1, Math.max(0, x));
    const noise = (i) => (sin(i * 42.37 + 0.24) + 1) / 2;
    function track(q, r) {
      const i = Math.min(2, Math.floor(limit(q) * 3));
      const { line } = map.front[i];
      const t = limit(q * 3 - i) * (line.length - 1);
      const j = Math.floor(t);
      const y = line[j][1] + ((line[j + 1]?.[1] ?? line[j][1]) - line[j][1]) * (t - j);
      const bend = y - line[0][1] - (line.at(-1)[1] - line[0][1]) * t / (line.length - 1);
      const a = start + q * span;
      const radius = r + bend * 0.0015 * sin(q * PI);
      // Trace the upper painted swoop, stopping before either hand or the floor.
      return [x0 + aw * (0.49 + 0.424 * cos(a) * radius),
        y0 + ah * (0.35 + 0.233 * sin(a) * radius)];
    }
    function tongue(q, tail, radius, width, glow) {
      const [x, y] = track(q, radius);
      const [u, v] = track(q - tail, radius);
      const fire = c.createLinearGradient(u, v, x, y);
      fire.addColorStop(0, '#ff8b3200');
      fire.addColorStop(0.48, '#ff832a');
      fire.addColorStop(0.82, '#ffbd61');
      fire.addColorStop(1, '#fff0bd00');
      c.beginPath();
      for (let i = 0; i <= 40; i++) {
        const f = i <= 20 ? i / 20 : (40 - i) / 20;
        const belly = sin(f * PI) ** 1.5;
        const edge = (i <= 20 ? 1 : -1) * width * belly;
        c.lineTo(...track(q - tail * (1 - f), radius + edge + 0.038 * belly * sin(f * 4 + q * 9)));
      }
      c.closePath();
      c.globalAlpha = glow;
      c.fillStyle = fire;
      c.fill();
    }
    animate(duration, (seconds) => {
      const box = art.getBoundingClientRect(), surface = canvas.getBoundingClientRect();
      if (surface.width !== w || surface.height !== h) fit();
      // The cinema uses the whole painting, so image and ribbon share its box.
      ({ width: aw, height: ah } = box);
      x0 = box.left - surface.left;
      y0 = box.top - surface.top;
      const t = seconds / duration;
      const glow = Math.min(1, t * 8, (1 - t) * 4);
      c.globalCompositeOperation = 'screen';
      for (let i = 0; i < (broad ? 20 : 13); i++) {
        const q = t * (broad ? 1.19 : 1.38) + noise(i + 11) * 0.68 - 0.46;
        if (q <= 0.04 || q >= 1) continue;
        const localGlow = Math.min(q * 9, (1 - q) * 7, 1) * glow;
        const iPart = Math.min(2, Math.floor(q * 3));
        const material = map.front[iPart].material;
        tongue(q, Math.min(q - 0.01, 0.16 + noise(i + 12) * 0.19),
          0.77 + noise(i) * 0.25, 0.027 + noise(i + 4) * 0.072,
          localGlow * (material === 'heat' ? 0.22 : 0.48));
      }
      for (let i = 0; i < 68; i++) {
        const q = t * (0.68 + noise(i + 9) * 0.56) + noise(i) - 0.57;
        if (q <= 0.02 || q >= 0.99) continue;
        const radius = 0.77 + noise(i + 21) * 0.29;
        const [x, y] = track(q, radius), [u, v] = track(q - 0.011, radius);
        streak(x, y, u - x, v - y, 0.5 + noise(i + 30) * 1.85,
          i % 3 ? '#ffae58' : '#ffe5a1', glow * noise(i + 20) * 0.78);
      }
    });
    return duration * 1000;
  }
  // These are reflections on the wood, not the socket symbols or a map of the cast.
  const boardTraces = {
    'water:thread': new Path2D('M-34 3C-18 -1 -14 -7 -3 -5S18 1 36 -8C23 1 9 6 -4 1S-23 7 -34 3Z'),
    'fire:thread': new Path2D('M-29 5C-21 -2 -12 -3 -3 -1S11 2 17 -3 25 -4 30 -5'),
    'fire:heat': new Path2D('M-27 8C-35 -1 -15 -14 10 -11S39 1 21 9 -26 13 -15 1 -3 -6 15 -3 16 6 -5 3'),
    fire: new Path2D('M-20 1l4 -6 7 1 5 -4 12 3 9 -1 4 5 -2 5 -8 3 -8 -2 -9 3 -11 -3Z'),
    heat: new Path2D('M-22 4C-17 -2 -4 -6 7 -6S27 -2 19 2 1 8 -22 4Z'),
  };
  function optical(shot, marks) {
    stop();
    if (!marks && shot !== 'charred') return;
    const art = $('#scene').lastElementChild;
    if (!art?.naturalWidth) return;
    const r = art.getBoundingClientRect(), surface = canvas.getBoundingClientRect();
    const x0 = r.left - surface.left, y0 = r.top - surface.top;
    const onArt = ([x, y]) => [x0 + x * r.width, y0 + y * r.height];
    function glow(x, y, rx, ry, color) {
      c.save();
      c.translate(x, y);
      c.scale(rx, ry);
      const fill = c.createRadialGradient(0, 0, 0, 0, 0, 1);
      fill.addColorStop(0, color);
      fill.addColorStop(1, '#0000');
      c.fillStyle = fill;
      c.fillRect(-1, -1, 2, 2);
      c.restore();
    }
    let positions, scale, angle;
    if (shot === 'crouch') {
      positions = [[.26, .905], [.53, .911], [.79, .936]].map(onArt);
      scale = r.width / 410;
      angle = -.24;
    } else {
      positions = [[.27, .426], [.50, .448], [.72, .406]].map(onArt);
      scale = r.width / 410;
      angle = -.53;
      // Only this line of dialogue calls attention to the existing burns.
      c.save();
      c.globalCompositeOperation = 'screen';
      for (const p of [[.23, .341], [.67, .235], [.776, .523], [.432, .626]]) {
        glow(...onArt(p), r.width * .071, r.height * .038, '#c4aa7e36');
      }
      c.restore();
    }
    c.save();
    for (const [i, mark] of (marks ?? []).entries()) {
      const shape = boardTraces[mark];
      if (!shape) continue;
      const [x, y] = positions[i];
      c.save();
      c.translate(x, y);
      c.rotate(angle + (i - 1) * .035);
      c.scale(scale, scale * .67);
      const water = mark === 'water:thread', soot = mark === 'fire', glass = mark === 'heat';
      if (soot || water || glass) {
        c.fillStyle = soot ? '#17100de8' : water ? '#739aaf9c' : '#9ad9c84e';
        c.fill(shape);
      }
      if (soot || water) {
        c.lineWidth = 2.5;
        c.strokeStyle = '#121117b8';
        c.stroke(shape);
      }
      c.globalCompositeOperation = 'screen';
      c.lineWidth = 1.4;
      c.strokeStyle = soot ? '#ba8761a8' : water ? '#e2f5ffbf' : glass ? '#acf7dbc7' : '#ffe4aaab';
      c.shadowColor = water ? '#a9d8f6' : glass ? '#9df8d6' : '#ffcb82';
      c.shadowBlur = 3 * scale;
      c.stroke(shape);
      if (mark === 'fire:heat') {
        c.strokeStyle = '#afffe095';
        c.lineWidth = 1.3;
        c.stroke(new Path2D('M-11 0q4 -3 10 -3m1 4 5 -2m2 3 5 -2'));
      }
      if (glass || soot) {
        c.fillStyle = soot ? '#bb866a90' : '#d8ffebbc';
        for (const [a, b, d] of [[-12, 0, 1.7], [-4, -2, 1.1], [6, 1, 1.3], [13, -2, .8]]) {
          c.beginPath();
          c.ellipse(a, b, d * 1.5, d * .7, 0, 0, 2 * PI);
          c.fill();
        }
      }
      c.restore();
    }
    c.restore();
  }
  function remnants(map, { water, charge }, wall = false) {
    // The last shot remembers the marks without requiring a second puzzle.
    stop();
    c.save();
    c.globalCompositeOperation = 'lighter';
    // Project the same floor into the receding space between the benches.
    const landscape = w > h && h <= 520;
    const project = wall
      ? ([x, y]) => [
          (landscape ? 0.25 : 0.5) * w + ((x - 180) / 360) * Math.min(w * 0.68, h * 0.46),
          h * (0.14 + (y / 230) * 0.39),
        ]
      : ([x, y]) => [
          (landscape ? 0.26 : 0.5) * w +
            ((x - 180) / 360) * Math.min(w * 0.5, h * 0.31) * (0.64 + y / 280),
          h * ((landscape ? 0.64 : 0.49) + (y / 230) * 0.16),
        ];
    const trace = (line, color) => {
      c.beginPath();
      for (const p of line) c.lineTo(...project(p));
      c.strokeStyle = c.shadowColor = color;
      c.shadowBlur = 9;
      c.lineWidth = 1.5;
      c.globalAlpha = 0.67;
      c.stroke();
    };
    trace(water, '#74cbe8');
    trace(map.wake, '#ffb45c');
    for (const p of charge) {
      const [x, y] = project(p);
      streak(x - 4, y, 8, 0, 1.3, '#da9cff', 0.8);
      streak(x, y - 4, 0, 8, 1.3, '#cf93ed', 0.78);
    }
    for (const mark of map.marks) {
      const [x, y] = project(mark);
      c.shadowColor = '#ff6a17';
      for (let j = 0; j < 12; j++)
        streak(
          x + cos(j * 3.4) * j * 0.82,
          y + sin(j * 3.4) * j * 0.32,
          1,
          -1.4 - (j % 3),
          1.4,
          '#ff9437',
          0.67,
        );
    }
    c.restore();
  }
  function exchange(branch, counter) {
    stop();
    if (reduced.matches) return;
    const sign = branch === 1 ? -1 : 1;
    const size = Math.min(w, h);
    const strands = Array.from({ length: 42 }, (_, i) => [
      Math.cos(i * 2.39),
      Math.sin(i * 2.39),
      0.2 + Math.random() * 0.8,
    ]);
    animate(1.38, (t) => {
      c.globalCompositeOperation = 'lighter';
      const power = Math.min(1, t * 9, (1.38 - t) * 2);
      const x = w * (counter ? 0.63 : 0.87),
        y = h * (counter ? 0.39 : 0.43);
      // Let the painted lightning carry the main flash. Smaller forks
      // fall to the side chosen by the player's route through the filter.
      for (let j = 0; j < 3; j++) {
        let last = [x, y];
        const length = 0.16 + j * 0.066;
        for (let i = 1; i <= 12; i++) {
          const u = i / 12;
          const noise = sin(i * 17.31 + j * 4.86 + Math.floor(t * 7)) * size * 0.025;
          const px = x + size * (u * (j === 1 ? 0.12 : -0.14) + noise / size);
          const py = y + sign * size * length * u + noise * 0.45;
          streak(
            ...last,
            px - last[0],
            py - last[1],
            1.7 - u,
            counter && j === 0 ? '#ff933c' : '#d7adff',
            power * (1 - u) * 0.88,
          );
          last = [px, py];
        }
      }
      for (const [a, b, v] of strands) {
        const distance = size * t * v * 0.44;
        streak(
          x + a * distance,
          y + b * distance,
          7 * a,
          7 * b,
          1.8,
          a > 0 ? '#ffa959' : '#be96ff',
          power * 0.82,
        );
      }
    });
  }
  return { scene, trail, burst, fusion, wave, optical, remnants, exchange };
})();
