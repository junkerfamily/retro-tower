/* Floors 8-9. */
(() => {
  const { W, H, TOP, clamp, rand, pick, text, sprite, rect, disc, fx, input: I } = RT;

  /* ===== 8. WINDOW LEDGE ===== */
  const BIRD = [
    ['...aaa.....', '..akaaa....', '.oaaaaa....', '...evaaaa..', '..aaAAAAaaA', '..aaaAAAaA.', '...aaaaa...', '....o.o....'],
    ['...aaa.AA..', '..akaaAAA..', '.oaaaAAA...', '...evAAaa..', '..aaaaaaaaA', '..aaaaaaaA.', '...aaaaa...', '...o...o...'],
  ];
  const COATS = [{ a: '#c3b6cc', A: '#8d7da5' }, { a: '#aeb9c4', A: '#6f7d8c' }, { a: '#d9b49a', A: '#a5765c' }, { a: '#9fb0bd', A: '#566675' }];
  const GOLD = { a: '#ffe07a', A: '#e8b84a', e: '#fff6e0', v: '#fff6e0' };

  RT.floors.push({
    name: 'Pigeon Panic', room: 'The Window Ledge', color: '#5fa8d8', pad: 'lra',
    goal: 'Soap every pigeon off the building before the flock reaches your gondola.',
    keys: '← → or the mouse moves. Hold Space or the button to spray', touch: 'Drag to move and spray',
    make(g) {
      const me = { x: 240, y: 598 }, SX = 46, SY = 38, HOME = 74, GOAL = 545;
      const flock = { x: 79, y: HOME, dir: 1 };
      const birds = [];
      for (let r = 0; r < 4; r++) for (let c = 0; c < 8; c++) birds.push({ c, r, x: 0, y: 0, dive: null });
      const awn = []; // awning cells: 9 across, 4 down, 8px each
      for (let k = 0; k < 4; k++) for (let i = 0; i < 9; i++) for (let j = 0; j < 4; j++) {
        if ((j === 0 && (i === 0 || i === 8)) || (j === 3 && i % 2)) continue;
        awn.push({ x: 60 + k * 120 - 36 + i * 8, y: 488 + j * 8, i });
      }
      let shots = [], splats = [], cd = 0, safe = 1, tm = 0, dropT = 1.6, diveT = 5, gold = null, goldT = rand(9, 14);
      const chip = (s) => { // eat a small bite out of an awning
        const n = awn.findIndex((a) => s.x > a.x - 3 && s.x < a.x + 11 && s.y > a.y - 2 && s.y < a.y + 10);
        if (n < 0) return false;
        const a = awn[n]; awn.splice(n, 1); fx.burst(a.x + 4, a.y + 4, a.i % 2 ? '#fff6e0' : '#e0564f', 4, 70); return true;
      };
      const ouch = () => { safe = 2; splats = []; return g.hurt(me.x, me.y); };
      return {
        hud: () => `PIGEONS ${birds.length}`, me, birds: () => birds, splats: () => splats, flock, gold: () => gold, awnings: awn,
        update(dt) {
          tm += dt; cd -= dt; safe -= dt;
          RT.steer(me, dt, 290, 24, W - 24);
          if ((I.a || I.pDown) && cd <= 0 && shots.length < 4) { cd = 0.26; shots.push({ x: me.x + 9, y: me.y - 26 }); g.sfx('shot'); }

          const gone = 1 - birds.length / 32;
          flock.x += flock.dir * (26 + gone * gone * 120) * g.ease * dt;
          let lo = 1e9, hi = -1e9, low = 0;
          for (const b of birds) { lo = Math.min(lo, flock.x + b.c * SX); hi = Math.max(hi, flock.x + b.c * SX); low = Math.max(low, flock.y + b.r * SY); }
          if ((hi > W - 20 && flock.dir > 0) || (lo < 20 && flock.dir < 0)) { flock.dir *= -1; flock.y += 13; }

          if ((diveT -= dt) < 0) {
            diveT = rand(3.2, 5.4) / g.ease;
            const q = birds.filter((b) => !b.dive);
            if (q.length) { pick(q).dive = { t: 0, tx: me.x, bend: rand(50, 110) * (Math.random() < 0.5 ? -1 : 1) }; g.sfx('jump'); }
          }
          for (const b of birds) {
            const hx = flock.x + b.c * SX, hy = flock.y + b.r * SY;
            b.x = hx; b.y = hy;
            if (b.dive) { // out and back along a loop that always ends at the bird's own perch
              const d = b.dive; d.t += (dt / 3.1) * g.ease;
              if (d.t >= 1) { b.dive = null; continue; }
              const s = Math.sin(d.t * Math.PI), k = s * s * (3 - 2 * s);
              b.x = clamp(hx + (d.tx - hx) * k + Math.sin(d.t * Math.PI * 2) * d.bend, 16, W - 16);
              b.y = hy + (604 - hy) * k;
            }
          }
          if ((dropT -= dt) < 0) {
            dropT = rand(0.75, 1.35) / g.ease;
            const fronts = birds.filter((b) => !b.dive && !birds.some((q) => q.c === b.c && q.r > b.r));
            if (fronts.length && splats.length < 6) { // half the time the nearest column has a go
              const b = Math.random() < 0.5 ? fronts.reduce((a, q) => (Math.abs(q.x - me.x) < Math.abs(a.x - me.x) ? q : a)) : pick(fronts);
              splats.push({ x: b.x, y: b.y + 14 });
            }
          }
          if (!gold && (goldT -= dt) < 0) { const d = Math.random() < 0.5 ? 1 : -1; gold = { x: d > 0 ? -20 : W + 20, y: 52, d }; g.sfx('tick'); }
          if (gold) { gold.x += gold.d * 105 * g.ease * dt; gold.y = 54 + Math.sin(tm * 5) * 5; if (gold.x < -24 || gold.x > W + 24) { gold = null; goldT = rand(14, 22); } }

          for (const s of shots) {
            s.y -= 460 * dt;
            if (s.y < TOP || chip(s)) { s.dead = true; continue; }
            if (gold && Math.abs(gold.x - s.x) < 18 && Math.abs(gold.y - s.y) < 13) {
              s.dead = true; g.score(500); fx.say(gold.x, gold.y + 20, '500'); fx.burst(gold.x, gold.y, ['#ffe07a', '#fff6e0'], 26); g.sfx('coin'); gold = null; goldT = rand(14, 22); continue;
            }
            const n = birds.findIndex((b) => Math.abs(b.x - s.x) < 17 && Math.abs(b.y - s.y) < 13);
            if (n >= 0) {
              const b = birds[n], pts = b.dive ? 120 : 40 + (3 - b.r) * 10; birds.splice(n, 1); s.dead = true;
              g.score(pts); if (b.dive) fx.say(b.x, b.y, pts); g.sfx('pop'); fx.burst(b.x, b.y, ['#fff6e0', '#bfe6ee', COATS[b.r].a], 12);
            }
          }
          shots = shots.filter((s) => !s.dead);
          if (!birds.length) return g.win();

          for (const s of splats) {
            s.y += 185 * g.ease * dt;
            if (chip(s)) s.dead = true;
            else if (safe <= 0 && Math.abs(s.x - me.x) < 15 && Math.abs(s.y - me.y) < 18) { ouch(); return; }
            else if (s.y > 618) { s.dead = true; fx.burst(s.x, 616, '#fff6e0', 4, 50); }
          }
          splats = splats.filter((s) => !s.dead);
          if (safe <= 0 && birds.some((b) => b.dive && Math.abs(b.x - me.x) < 23 && Math.abs(b.y - me.y) < 22)) { ouch(); return; }
          if (low > GOAL - 14) { flock.y = HOME; birds.forEach((b) => (b.dive = null)); ouch(); }
        },
        draw(c) {
          ['#3b3358', '#5b4069', '#8a5070', '#c06d6c', '#e39a6c'].forEach((col, i) => rect(c, 0, TOP + i * 84, W, 86, col));
          disc(c, 372, 400, 34, '#ffd79a');
          const sky = [[0, 300, 54], [48, 344, 46], [98, 274, 40], [146, 356, 62], [214, 316, 44], [262, 370, 60], [326, 334, 34], [388, 290, 50], [440, 350, 40]];
          for (const [x, y, w] of sky) { rect(c, x, y, w, 130, '#4c3a5c'); for (let i = x + 7; i < x + w - 6; i += 12) for (let j = y + 8; j < 440; j += 16) if ((i * 7 + j * 3) % 5 < 2) rect(c, i, j, 4, 6, '#f2c27c'); }
          rect(c, 0, 454, W, H, '#7a4a48'); rect(c, 0, 454, W, 6, '#b27a66'); rect(c, 0, 460, W, 3, '#54302f');
          for (let y = 474; y < H; y += 12) for (let x = (y / 12) % 2 ? 0 : 14; x < W; x += 28) rect(c, x, y, 12, 2, '#6a3f3f');
          for (let k = 0; k < 4; k++) { const x = 60 + k * 120; rect(c, x - 31, 486, 62, 92, '#d8b48c'); rect(c, x - 27, 490, 54, 84, '#2f4c63'); rect(c, x - 27, 490, 54, 34, '#3d627c'); rect(c, x - 2, 490, 4, 84, '#d8b48c'); rect(c, x - 27, 530, 54, 4, '#d8b48c'); rect(c, x - 35, 576, 70, 6, '#e6c9a0'); }
          for (const a of awn) { rect(c, a.x, a.y, 8, 8, a.i % 2 ? '#fff6e0' : '#e0564f'); rect(c, a.x, a.y + 6, 8, 2, a.i % 2 ? '#d9cdb0' : '#a83a3c'); }
          const flap = Math.floor(tm * 3) % 2;
          for (const b of birds) if (!b.dive) sprite(c, BIRD[(flap + b.c) % 2], b.x, b.y, 3, { flip: flock.dir > 0, pal: COATS[b.r] });
          for (const b of birds) if (b.dive) sprite(c, BIRD[Math.floor(tm * 12) % 2], b.x, b.y, 3, { flip: b.x < me.x, pal: COATS[b.r] });
          if (gold) sprite(c, BIRD[Math.floor(tm * 10) % 2], gold.x, gold.y, 3, { flip: gold.d > 0, pal: GOLD });
          for (const s of splats) { disc(c, s.x, s.y, 5, '#fff6e0'); rect(c, s.x - 2, s.y - 10, 4, 8, '#fff6e0'); disc(c, s.x, s.y + 1, 2, '#9aa4ad'); }
          for (const s of shots) { disc(c, s.x, s.y, 5, '#bfe6ee'); disc(c, s.x + 1, s.y + 8, 3, '#8fcfe0'); rect(c, s.x - 2, s.y - 3, 2, 2, '#fff'); }
          rect(c, me.x - 26, TOP, 2, me.y - TOP, 'rgba(23,19,28,.45)'); rect(c, me.x + 24, TOP, 2, me.y - TOP, 'rgba(23,19,28,.45)');
          if (safe <= 0 || Math.floor(safe * 10) % 2 === 0) { sprite(c, RT.PIP[0], me.x, me.y, 2); rect(c, me.x + 8, me.y - 18, 3, 18, '#9aa4ad'); rect(c, me.x + 5, me.y - 21, 9, 4, '#e8b84a'); }
          rect(c, me.x - 30, me.y + 12, 60, 8, '#e8b84a'); rect(c, me.x - 30, me.y + 17, 60, 4, '#a9781f'); rect(c, me.x - 30, me.y + 2, 60, 2, '#a9781f');
          rect(c, me.x - 25, me.y + 3, 10, 10, '#3f6fb0'); rect(c, me.x - 26, me.y + 1, 12, 3, '#fff6e0');
        },
      };
    },
  });

  /* ===== 9. SCAFFOLDING ===== */
  RT.floors.push({
    name: 'Wet Paint', room: 'The Scaffolding', color: '#e57fa4', pad: 'dpad+a',
    goal: 'The paint is rising! Leap from plank to plank up to the hatch. Each brush you grab mops some of it back down.',
    keys: '← → move, Space or ↑ jumps. Striped planks give way', touch: 'Use the pad and the jump button',
    make(g) {
      const GAP = 84, ROWS = 23, yOf = (k) => 600 - k * GAP, planks = [{ k: 0, x: 240, w: 480, kind: 'solid', y: 600 }];
      const brushes = [], buckets = [];
      let px = 240, side = 1;
      for (let k = 1; k < ROWS; k++) {
        if (px < 130) side = 1; else if (px > 350) side = -1; else if (Math.random() < 0.35) side = -side;
        px = clamp(px + side * rand(85, 150), 62, W - 62);
        const kind = k > 2 && k % 4 === 0 ? 'slide' : k > 3 && k % 5 === 3 ? 'weak' : 'solid';
        planks.push({ k, x: px, x0: px, w: kind === 'slide' ? 104 : rand(92, 128), kind, y: yOf(k), ph: rand(0, 6), spring: k === 6 || k === 15 });
        if ([5, 11, 17].includes(k)) brushes.push({ x: px, y: yOf(k) - 26, got: false });
        if ([9, 14, 19].includes(k)) buckets.push({ x: W - px, y: yOf(k) - 120, len: 84, ph: rand(0, 6) });
      }
      const topY = yOf(ROWS); planks.push({ k: ROWS, x: 240, w: 200, kind: 'solid', y: topY });
      const me = { x: 240, y: 600, vy: 0, on: planks[0], face: 1, best: 0 };
      let paint = 760, cam = 0, safe = 1, tm = 0, coyote = 0, want = 0, walk = 0, over = false;
      const bob = (b) => { const a = Math.sin(tm * 1.7 + b.ph) * 0.9; return [b.x + Math.sin(a) * b.len, b.y + Math.cos(a) * b.len]; };
      const hurt = () => {
        if (g.hurt(me.x, clamp(me.y - cam, 60, 620))) { over = true; return; }
        const q = planks.find((p) => p.k === Math.max(0, me.best - 1)); q.gone = 0; q.kind = q.kind === 'weak' ? 'solid' : q.kind;
        me.x = q.x; me.y = q.y; me.vy = 0; me.on = q; paint = Math.max(paint, q.y + 290); safe = 2.2;
      };
      return {
        hud: () => `CLIMB ${Math.round((me.best / ROWS) * 100)}%`, me, planks, brushes, buckets, bob, paint: () => paint,
        update(dt) {
          tm += dt; safe -= dt; if (over) return;
          const dx = (I.r ? 1 : 0) - (I.l ? 1 : 0); if (dx) { me.face = dx; walk += dt; }
          for (const p of planks) {
            if (p.kind === 'slide') { const x = clamp(p.x0 + Math.sin(tm * 1.1 * g.ease + p.ph) * 46, p.w / 2, W - p.w / 2); if (me.on === p) me.x += x - p.x; p.x = x; }
            if (p.shake > 0 && (p.shake -= dt) <= 0) { p.gone = 2.5; if (me.on === p) me.on = null; g.sfx('bop'); fx.burst(p.x, p.y - cam, ['#e8b84a', '#f7ecd0'], 10); }
            if (p.gone > 0) p.gone -= dt;
          }
          me.x = clamp(me.x + dx * 200 * dt, 12, W - 12);
          if (me.on && Math.abs(me.x - me.on.x) > me.on.w / 2 + 7) me.on = null;
          coyote = me.on ? 0.1 : coyote - dt; want = I.hit.a || I.hit.u ? 0.13 : want - dt;
          if (want > 0 && coyote > 0) { me.vy = -480; me.on = null; want = coyote = 0; g.sfx('jump'); }
          if (!me.on) {
            const y0 = me.y; me.vy = Math.min(me.vy + 900 * dt, 620); me.y += me.vy * dt;
            if (me.vy > 0) for (const p of planks) if (!(p.gone > 0) && y0 <= p.y && me.y >= p.y && Math.abs(me.x - p.x) < p.w / 2 + 7) {
              me.y = p.y; me.vy = 0; me.on = p;
              if (p.spring && Math.abs(me.x - p.x) < 20) { me.vy = -690; me.on = null; g.sfx('power'); p.boing = 0.2; }
              else if (p.kind === 'weak' && !(p.shake > 0)) p.shake = 0.75 / g.ease;
              if (p.k > me.best) { g.score((p.k - me.best) * 40); me.best = p.k; }
              break;
            }
          }
          for (const p of planks) if (p.boing > 0) p.boing -= dt;
          for (const b of brushes) if (!b.got && Math.hypot(b.x - me.x, b.y - me.y + 14) < 30) { b.got = true; paint += 170; g.score(300); g.sfx('coin'); fx.say(b.x, b.y - cam, 'MOPPED!'); fx.burst(b.x, b.y - cam, ['#e57fa4', '#fff6e0'], 18); }
          paint = Math.min(paint - (24 + me.best * 0.9) * g.ease * dt, me.y + 430);
          cam += (Math.min(0, me.y - 400) - cam) * Math.min(1, dt * 6);
          if (me.best === ROWS && me.on && me.on.k === ROWS && Math.abs(me.x - 240) < 34) { over = true; g.score(brushes.every((b) => b.got) ? 500 : 0); g.win(); return; }
          if (me.y > paint + 8) return hurt();
          if (safe <= 0 && buckets.some((b) => { const [x, y] = bob(b); return Math.hypot(x - me.x, y - me.y + 14) < 24; })) hurt();
        },
        draw(c) {
          rect(c, 0, 0, W, H, '#bcd9c8');
          c.save(); c.translate(0, -Math.round(cam));
          const y0 = Math.floor((cam - 200) / 168) * 168;
          for (let y = y0; y < cam + H + 168; y += 168) { // half-painted facade, with round windows
            rect(c, 0, y, W, 5, '#a3c6b4');
            for (let x = 60; x < W; x += 120) { disc(c, x, y + 84, 27, '#93b8a6'); disc(c, x, y + 84, 22, '#3d6670'); rect(c, x - 22, y + 82, 44, 3, '#93b8a6'); disc(c, x - 8, y + 74, 4, '#8fc0c4'); }
          }
          for (const x of [4, 471]) rect(c, x, cam, 5, H, '#f7ecd0');
          rect(c, 208, topY - 62, 64, 62, '#27457a'); rect(c, 214, topY - 56, 52, 56, '#ffe07a'); rect(c, 238, topY - 56, 4, 56, '#27457a'); text(c, 'HATCH', 240, topY - 76, 2, '#27457a', 'c');
          for (const p of planks) {
            if (p.y < cam - 30 || p.y > cam + H + 30 || p.gone > 0) continue;
            const x = p.x - p.w / 2 + (p.shake > 0 ? rand(-2, 2) : 0), w = p.w;
            if (p.k) { rect(c, x + 8, p.y - 60, 1.5, 60, '#7d9c8c'); rect(c, x + w - 9, p.y - 60, 1.5, 60, '#7d9c8c'); }
            rect(c, x, p.y, w, 11, p.kind === 'slide' ? '#3f6fb0' : '#f7ecd0'); rect(c, x, p.y + 8, w, 4, p.kind === 'slide' ? '#27457a' : '#b59a6a');
            if (p.kind === 'weak') for (let k = 4; k < w - 8; k += 16) rect(c, x + k, p.y, 8, 8, '#e0564f');
            if (p.spring) { const h = p.boing > 0 ? 4 : 9; rect(c, p.x - 14, p.y - h, 28, h, '#8f7bd0'); rect(c, p.x - 16, p.y - h - 2, 32, 4, '#d9cef7'); }
          }
          for (const b of brushes) if (!b.got) { const y = b.y + Math.sin(tm * 4 + b.x) * 3; rect(c, b.x - 3, y, 6, 18, '#8a5a34'); rect(c, b.x - 9, y - 4, 18, 5, '#5f6a75'); rect(c, b.x - 9, y - 15, 18, 11, '#e57fa4'); rect(c, b.x - 9, y - 15, 18, 3, '#fff6e0'); }
          for (const b of buckets) { const [x, y] = bob(b); c.strokeStyle = '#5c3a22'; c.lineWidth = 2; c.beginPath(); c.moveTo(b.x, b.y); c.lineTo(x, y - 10); c.stroke(); rect(c, b.x - 12, b.y - 4, 24, 5, '#5c3a22'); rect(c, x - 13, y - 10, 26, 22, '#c8323c'); rect(c, x - 13, y - 10, 26, 5, '#fff6e0'); rect(c, x + 4, y - 5, 5, 11, '#fff6e0'); }
          if (safe <= 0 || Math.floor(safe * 10) % 2 === 0) sprite(c, RT.PIP[!me.on || ((I.l || I.r) && Math.floor(walk * 10) % 2) ? 1 : 0], me.x, me.y - 14, 2, { flip: me.face < 0 });
          c.fillStyle = '#e57fa4'; c.beginPath(); c.moveTo(0, cam + H + 9);
          for (let x = 0; x <= W; x += 12) c.lineTo(x, paint + Math.sin(x * 0.045 + tm * 2.4) * 5); c.lineTo(W, cam + H + 9); c.fill();
          for (let x = 18; x < W; x += 66) rect(c, x, paint + 16 + Math.sin(x + tm) * 4, 22, 4, '#f5b3cb');
          c.restore();
        },
      };
    },
  });
})();
