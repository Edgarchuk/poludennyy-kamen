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
    const duration = 2.25 - map.speed * 0.53;
    if (reduced.matches) return 930;
    const size = Math.min(w, h);
    // Wind flame tongues around the painted vortex, then follow the
    // three escaping jets into the same places that Lisa can recover.
    const seeds = Array.from({ length: 164 }, (_, i) => [i % 3, Math.random(), Math.random() - 0.5]);
    animate(duration, (seconds) => {
      const t = seconds / duration,
        fade = Math.min(t * 6, 1, (1 - t) * 4);
      c.globalCompositeOperation = 'lighter';
      const [dx, dy] = map.wake[Math.min(31, Math.floor(t * 52))];
      const cx = w * (0.43 + (dx - 180) / 1200),
        cy = h * (0.26 + dy / 1200);
      // Fine, tapered ribbons of light pick out the brushwork rather than covering it.
      for (let i = 0; i < 12; i++) {
        c.beginPath();
        for (let j = 0; j <= 96; j++) {
          const q = (j > 48 ? 96 - j : j) / 48,
            angle = i * 2.39 + q * 1.72 - t * 5.7;
          const width = (j > 48 ? -1 : 1) * (0.004 + 0.009 * (i % 3)) * sin(q * PI);
          const radius = size * (0.11 + 0.4 * q + 0.037 * sin(i + t * 7 + q * 9) + width) * (0.6 + t);
          c.lineTo(cx + cos(angle) * radius, cy + sin(angle) * radius * 0.86);
        }
        c.globalAlpha = fade * 0.5;
        c.fillStyle = i % 3 ? '#eb5d08' : '#ffc95c';
        c.fill();
      }
      for (const [i, s, d] of seeds) {
        const age = t - s * 0.34,
          [x, y] = map.marks[i];
        if (age < 0) continue;
        const vx = (x - 180) / 120 + d * 0.55,
          vy = (y - 100) / 120 + s * 0.23;
        streak(
          cx + w * vx * age,
          cy + h * vy * age,
          -vx * size * 0.038,
          -vy * size * 0.04,
          1.3 + 2 * s,
          '#ffb24c',
          fade * (0.84 + 0.16 * sin(t * 24 + d * 23)),
        );
      }
    });
    return duration * 1000;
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
  return { scene, trail, burst, fusion, wave, remnants, exchange };
})();
