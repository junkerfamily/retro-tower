/* Floor 10 (the Landlord) and the rooftop ending. */
(() => {
  const { W, H, TOP, clamp, rand, pick, text, sprite, rect, disc, fx, input: I } = RT;
  const GOLD = ['#e8b84a', '#ffe07a', '#fff6e0', '#a9781f'];

  const bell = (c, x, y, r) => {
    disc(c, x, y, r + 2, '#5a3b12'); disc(c, x, y, r, '#f2c14e'); disc(c, x - r * 0.3, y - r * 0.35, r * 0.32, '#fff6e0');
    rect(c, x - r, y + r * 0.3, r * 2, 2, '#a9781f');
  };

  function landlord(c, o) {
    const { x, y, t, mad, flash, open } = o, body = flash ? '#fff6e0' : '#c9973a', hi = flash ? '#ffffff' : '#f0cb74', lo = flash ? '#ffe9b0' : '#8a5f1d';
    // springy arms
    c.strokeStyle = '#6a7781'; c.lineWidth = 6; c.lineCap = 'round';
    for (const s of [-1, 1]) { const ax = x + s * 84, wy = y + 12 + Math.sin(t * 4 + s) * 9; c.beginPath(); c.moveTo(ax, y + 14); c.lineTo(ax + s * 14, y + 34); c.lineTo(ax + s * 26, wy); c.stroke(); disc(c, ax + s * 27, wy, 9, lo); disc(c, ax + s * 27, wy, 6, hi); }
    // price flag
    rect(c, x - 4, y - 62, 8, 14, lo); rect(c, x - 44, y - 74, 88, 20, '#17131c'); rect(c, x - 41, y - 71, 82, 14, '#12332e'); text(c, mad > 1 ? 'PAY UP!' : 'RENT DUE', x, y - 68, 1, '#7fe0b0', 'c');
    // sloped head
    c.fillStyle = body; c.beginPath(); c.moveTo(x - 66, y - 50); c.lineTo(x + 66, y - 50); c.lineTo(x + 82, y + 14); c.lineTo(x - 82, y + 14); c.fill();
    rect(c, x - 66, y - 50, 132, 5, hi);
    for (const s of [-1, 1]) {
      const ex = x + s * 31, ey = y - 22, look = clamp((o.lookX - ex) / 40, -5, 5);
      disc(c, ex, ey, 18, lo); disc(c, ex, ey, 15, '#fff6e0'); disc(c, ex + look, ey + 4, 6, mad > 1 ? '#c8323c' : '#17131c');
      c.fillStyle = lo; c.beginPath(); c.moveTo(ex - 19, ey - 17 - (s > 0 ? -1 : 1) * -9); c.lineTo(ex + 19, ey - 17 - (s > 0 ? 1 : -1) * -9); c.lineTo(ex + 19, ey - 26); c.lineTo(ex - 19, ey - 26); c.fill();
    }
    for (let i = 0; i < 7; i++) { const k = Math.floor(t * 6) % 7 === i; disc(c, x - 54 + i * 18, y + 5 + (k ? 2 : 0), 6, '#5a3b12'); disc(c, x - 54 + i * 18, y + 3 + (k ? 2 : 0), 5, i % 3 ? '#fff6e0' : '#c8323c'); }
    // drawer mouth
    rect(c, x - 88, y + 14, 176, 42, lo); rect(c, x - 84, y + 17, 168, 36, body);
    const m = 8 + open * 18; rect(c, x - 64, y + 22, 128, m + 4, '#17131c'); rect(c, x - 60, y + 24, 120, 5, '#fff6e0');
    for (let i = -50; i < 60; i += 15) rect(c, x + i, y + 24, 2, 5, '#17131c');
    if (open > 0.3) for (let i = 0; i < 5; i++) rect(c, x - 50 + i * 21, y + 32, 15, m - 10, i % 2 ? '#e8b84a' : '#c8323c');
    rect(c, x - 14, y + 26 + m, 28, 5, hi);
  }

  RT.floors.push({
    name: 'Rent Due', room: 'The Penthouse', color: '#f2c14e', pad: 'lra',
    goal: 'Beat the Landlord. Bounce gold bells back at him and dodge the red bills.',
    keys: 'Move with ← → or the mouse. Hold Space or click to launch and spray', touch: 'Drag to move, hold to spray',
    make(g) {
      const me = { x: 240, y: 596, w: 90 }, boss = { x: 240, y: 116, t: 0, flash: 0, open: 0 };
      const MAX = [4, 24, 5], s = { phase: 1, hp: 4, safe: 0, banner: 1.4, dying: 0, over: false, launched: false };
      let safes = [], ball = null, shots = [], bills = [], bells = [], cd = 0, atk = 2, n = 0, sp = 340 * g.ease, hitCd = 0;
      for (let r = 0; r < 2; r++) for (let k = 0; k < 8; k++) safes.push({ x: 4 + k * 59.4, y: 232 + r * 30, w: 56, h: 26 });
      const rack = () => { s.launched = false; sp = 340 * g.ease; ball = { x: me.x, y: me.y - 17, vx: 0, vy: 0 }; };
      rack();

      const damage = (x, y) => {
        s.hp--; boss.flash = 0.12; g.score(s.phase === 2 ? 50 : 250); g.sfx(s.phase === 2 ? 'bop' : 'boom'); fx.burst(x, y, GOLD, s.phase === 2 ? 6 : 24);
        if (s.phase !== 2) fx.shake = Math.max(fx.shake, 6);
        if (s.hp > 0) return;
        bills = []; bells = []; shots = []; ball = null;
        if (s.phase === 3) { s.dying = 1.6; g.score(2000); fx.say(240, 250, 'PAID IN FULL'); return; }
        if (safes.length) { safes.forEach((q) => fx.burst(q.x + 28, q.y + 13, ['#7c8a96', '#e8b84a'], 5)); safes = []; }
        s.phase++; s.hp = MAX[s.phase - 1]; s.banner = 1.8; s.safe = 2.2; atk = 1.2; g.sfx('power');
      };
      const hurt = () => {
        if (s.safe > 0) return;
        bills = []; s.safe = 2; atk = Math.max(atk, 1);
        if (g.hurt(me.x, me.y)) s.over = true; else if (s.phase === 1) rack();
      };
      const fan = (k, spread) => {
        boss.open = 1; g.sfx('zap');
        const a0 = Math.atan2(me.y - 170, me.x - boss.x);
        for (let i = 0; i < k; i++) { const a = a0 + (i - (k - 1) / 2) * spread, v = 172 * g.ease; bills.push({ x: boss.x, y: 165, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: rand(0, 6) }); }
      };

      return {
        s, me, boss, ball: () => ball, bills: () => bills, bells: () => bells, safes: () => safes,
        hud: () => (s.dying ? 'PAID!' : `ROUND ${s.phase}/3`),
        update(dt) {
          boss.t += dt; boss.flash -= dt; boss.open = Math.max(0, boss.open - dt * 2); cd -= dt; hitCd -= dt; s.safe -= dt;
          RT.steer(me, dt, 420, me.w / 2, W - me.w / 2);
          if (s.over) return;
          if (s.dying) {
            s.dying -= dt; boss.open = 1; boss.x += rand(-2, 2); boss.y += 18 * dt;
            if (Math.random() < 0.45) { fx.burst(boss.x + rand(-70, 70), boss.y + rand(-50, 50), GOLD, 12, 260); g.sfx(Math.random() < 0.3 ? 'coin' : 'pop'); }
            if (s.dying <= 0) { s.over = true; s.dying = 0.001; fx.burst(boss.x, boss.y, GOLD, 90, 380); g.sfx('boom'); g.win(); }
            return;
          }
          const w = [0.5, 0.95, 1.15][s.phase - 1] * g.ease;
          const bx = 240 + Math.sin(boss.t * w) * [60, 118, 110][s.phase - 1]; boss.x += clamp(bx - boss.x, -170 * dt, 170 * dt);
          if (s.phase === 1 && !s.launched) { ball.x = me.x; ball.y = me.y - 17; }
          if (s.banner > 0) { s.banner -= dt; return; }

          if (s.phase === 1) {
            if (!s.launched) { if (I.a || I.tap || (I.pDown && !I.touch)) { s.launched = true; RT.offPaddle(ball, { x: me.x - rand(-16, 16) }, 90, sp, true); g.sfx('bip'); } return; }
            const b = ball;
            for (let k = 0; k < 2; k++) {
              b.x += (b.vx * dt) / 2; b.y += (b.vy * dt) / 2;
              if (b.x < 9) { b.x = 9; b.vx = Math.abs(b.vx); g.sfx('tick'); }
              if (b.x > W - 9) { b.x = W - 9; b.vx = -Math.abs(b.vx); g.sfx('tick'); }
              if (b.y < TOP + 22) { b.y = TOP + 22; b.vy = Math.abs(b.vy); g.sfx('tick'); }
              if (b.vy > 0 && Math.abs(b.x - me.x) < me.w / 2 + 8 && b.y > me.y - 16 && b.y < me.y + 10) { sp = Math.min(sp + 6, 440 * g.ease); RT.offPaddle(b, me, me.w, sp, true); b.y = me.y - 17; g.sfx('bip'); }
              for (const q of safes) {
                const nx = clamp(b.x, q.x, q.x + q.w), ny = clamp(b.y, q.y, q.y + q.h), dx = b.x - nx, dy = b.y - ny;
                if (dx * dx + dy * dy > 81) continue;
                if (Math.abs(dx) > Math.abs(dy)) b.vx = Math.sign(dx) * Math.abs(b.vx); else b.vy = (Math.sign(dy) || -Math.sign(b.vy)) * Math.abs(b.vy);
                RT.fixAngle(b, sp); safes.splice(safes.indexOf(q), 1); g.score(50); g.sfx('pop'); fx.burst(q.x + 28, q.y + 13, ['#7c8a96', '#4c5964', '#e8b84a'], 12); break;
              }
              const nx = clamp(b.x, boss.x - 86, boss.x + 86), ny = clamp(b.y, boss.y - 50, boss.y + 56), dx = b.x - nx, dy = b.y - ny;
              if (dx * dx + dy * dy < 81) {
                if (Math.abs(dx) > Math.abs(dy)) { b.vx = Math.sign(dx) * Math.abs(b.vx); b.x = nx + Math.sign(dx) * 10; }
                else { const d = Math.sign(dy) || 1; b.vy = d * Math.abs(b.vy); b.y = (d > 0 ? boss.y + 56 : boss.y - 50) + d * 10; }
                b.x = clamp(b.x, 9, W - 9); RT.fixAngle(b, sp);
                if (hitCd <= 0) { hitCd = 0.5; damage(b.x, b.y); if (!ball) return; }
              }
            }
            if (b.y > H + 12) { s.safe = 0; hurt(); }
            return;
          }

          atk -= dt;
          if (s.phase === 2) {
            if ((I.a || I.pDown) && cd <= 0) { cd = 0.18; shots.push({ x: me.x, y: me.y - 20 }); g.sfx('shot'); }
            if (atk <= 0) { n++; const low = s.hp < 12; fan(low && n % 2 ? 5 : n % 2 ? 4 : 3, 0.34); atk = (low ? 1.25 : 1.5) / g.ease; }
          } else if (atk <= 0) {
            n++; atk = 1.5 / g.ease; boss.open = 1;
            if (n % 3 === 0) fan(3, 0.42);
            else { const v = 205 * g.ease, a = Math.atan2(me.y - 170, clamp(me.x + rand(-120, 120), 40, W - 40) - boss.x); bells.push({ x: boss.x, y: 170, vx: Math.cos(a) * v, vy: Math.sin(a) * v, up: false }); g.sfx('bop'); }
          }
          for (const q of shots) {
            q.y -= 560 * dt;
            if (Math.abs(q.x - boss.x) < 86 && q.y < boss.y + 56) { q.y = -99; damage(q.x, boss.y + 52); if (s.banner > 0) return; }
          }
          shots = shots.filter((q) => q.y > TOP);
          for (const b of bells) {
            b.x += b.vx * dt; b.y += b.vy * dt;
            if (b.x < 12) { b.x = 12; b.vx = Math.abs(b.vx); } if (b.x > W - 12) { b.x = W - 12; b.vx = -Math.abs(b.vx); }
            if (!b.up && Math.abs(b.x - me.x) < me.w / 2 + 11 && b.y > me.y - 18 && b.y < me.y + 12) { b.up = true; RT.offPaddle(b, me, me.w * 1.5, 440, true); b.y = me.y - 19; g.score(25); g.sfx('bip'); }
            else if (b.up && Math.abs(b.x - boss.x) < 98 && b.y < boss.y + 62) { b.gone = true; damage(b.x, b.y); if (s.dying) return; }
          }
          bells = bells.filter((b) => !b.gone && b.y > TOP - 20 && b.y < H + 16);
          let struck = false;
          for (const q of bills) { q.t += dt; q.x += q.vx * dt; q.y += q.vy * dt; if (Math.abs(q.x - me.x) < 24 && Math.abs(q.y - me.y - 6) < 20) struck = true; }
          bills = bills.filter((q) => q.y < H + 20 && q.x > -20 && q.x < W + 20);
          if (struck) hurt();
        },
        draw(c) {
          rect(c, 0, 0, W, H, '#231a35');
          for (let x = 0; x < W; x += 80) { rect(c, x, TOP, 40, H, '#2a2040'); rect(c, x + 38, TOP, 2, H, '#3a2c55'); }
          rect(c, 60, 300, 360, 170, '#131a35'); for (let i = 0; i < 5; i++) rect(c, 60 + i * 89, 300, 4, 170, '#6d4f86');
          for (let i = 0; i < 12; i++) { const h = 30 + ((i * 37) % 70); rect(c, 66 + i * 29, 470 - h, 24, h, '#0c1126'); if (i % 2) rect(c, 72 + i * 29, 478 - h, 4, 5, '#8f7b3c'); }
          rect(c, 60, 296, 360, 5, '#6d4f86'); rect(c, 60, 470, 360, 6, '#6d4f86');
          rect(c, 0, 616, W, 24, '#4a2036'); rect(c, 0, 616, W, 3, '#a9781f');
          for (const q of safes) { rect(c, q.x, q.y, q.w, q.h, '#4c5964'); rect(c, q.x + 2, q.y + 2, q.w - 4, q.h - 5, '#7c8a96'); disc(c, q.x + 28, q.y + 12, 7, '#4c5964'); disc(c, q.x + 28, q.y + 12, 4, '#cfd8de'); rect(c, q.x + 45, q.y + 8, 4, 9, '#e8b84a'); }
          if (!(s.over && s.dying)) landlord(c, { ...boss, mad: s.phase - 1, flash: boss.flash > 0, lookX: me.x });
          rect(c, 100, 37, 280, 9, '#17131c'); rect(c, 102, 39, (276 * Math.max(0, s.hp)) / MAX[s.phase - 1], 5, '#c8323c');
          for (const q of bills) { c.save(); c.translate(q.x, q.y); c.rotate(Math.sin(q.t * 5) * 0.35); rect(c, -10, -14, 20, 28, '#fff6e0'); rect(c, -8, -12, 16, 24, '#d8303c'); for (let i = 0; i < 3; i++) rect(c, -5, -7 + i * 6, 10, 2, '#fff6e0'); c.restore(); }
          for (const b of bells) bell(c, b.x, b.y, 11);
          if (ball) bell(c, ball.x, ball.y, 8);
          for (const q of shots) { rect(c, q.x - 2, q.y - 8, 4, 13, '#7fd6d0'); rect(c, q.x - 1, q.y - 10, 2, 4, '#fff'); }
          if (s.safe <= 0 || s.dying || Math.floor(s.safe * 10) % 2 === 0) {
            sprite(c, RT.PIP[0], me.x, me.y + 17, 2);
            if (s.phase === 2) { rect(c, me.x - 3, me.y - 18, 6, 16, '#9aa4ad'); rect(c, me.x - 15, me.y - 6, 30, 7, '#4d7a78'); }
            else { rect(c, me.x - me.w / 2, me.y - 7, me.w, 8, '#cfd8de'); rect(c, me.x - me.w / 2, me.y - 7, me.w, 3, '#ffffff'); rect(c, me.x - me.w / 2 + 8, me.y + 1, me.w - 16, 3, '#7c8a96'); }
          }
          if (s.banner > 0 && !s.dying) {
            const b = [['ROUND 1', 'CRACK THE SAFES'], ['ROUND 2', 'SPRAY HIM! DODGE RED'], ['ROUND 3', 'RETURN THE GOLD BELLS']][s.phase - 1];
            rect(c, 0, 340, W, 74, '#17131c'); rect(c, 0, 340, W, 3, '#e8b84a'); rect(c, 0, 411, W, 3, '#e8b84a');
            text(c, b[0], 240, 354, 3, '#ffe07a', 'c'); text(c, b[1], 240, 386, 2, '#fff6e0', 'c');
          } else if (s.phase === 1 && !s.launched && !s.over) text(c, 'LAUNCH!', 240, 520, 2, '#ffe07a', 'c');
        },
      };
    },
  });

  /* ===== ROOFTOP ===== */
  RT.roof = {
    make(g) {
      let t = 0, next = 0.3, rockets = [], sparks = [];
      const stars = Array.from({ length: 70 }, () => [rand(0, W), rand(0, 400), rand(0, 6)]);
      const city = [[0.5, '#1b2145', 90], [1, '#121734', 50]].map(([, col, base], k) => Array.from({ length: 13 }, (_, i) => ({ x: i * 40 - k * 18, w: 44, h: base + rand(0, 85 - k * 25), col, lit: Array.from({ length: 12 }, () => Math.random() < 0.4) })));
      const COLS = [['#e0564f', '#ffd0c4'], ['#e8b84a', '#fff6e0'], ['#7fd6d0', '#ffffff'], ['#b48be0', '#e5dcf0'], ['#6fbf5e', '#d7f5b0']];
      return {
        rockets: () => rockets, sparks: () => sparks,
        update(dt) {
          t += dt;
          if ((next -= dt) < 0) { next = RT.calm ? rand(2.2, 3.4) : rand(0.35, 0.95); rockets.push({ x: rand(50, 430), y: 440, v: rand(260, 330), top: rand(85, 290), c: pick(COLS) }); }
          for (const r of rockets) {
            r.y -= r.v * dt; if (r.y > r.top) continue;
            r.dead = true; if (g && g.sfx) g.sfx('pop');
            const n = RT.calm ? 18 : 42, v = RT.calm ? 50 : rand(80, 125);
            for (let i = 0; i < n; i++) { const a = (i / n) * 6.283, q = v * (i % 2 ? 1 : 0.6); sparks.push({ x: r.x, y: r.y, vx: Math.cos(a) * q, vy: Math.sin(a) * q, l: 1.4, c: r.c[i % 2] }); }
          }
          rockets = rockets.filter((r) => !r.dead);
          for (const p of sparks) { p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 1 - 0.9 * dt; p.vy = p.vy * (1 - 0.9 * dt) + 42 * dt; p.l -= dt; }
          sparks = sparks.filter((p) => p.l > 0);
        },
        draw(c) {
          ['#0d1230', '#141a3f', '#20234f', '#32295c', '#4a3063', '#683a64'].forEach((col, i) => rect(c, 0, i * 72, W, i === 5 ? H : 72, col));
          for (const [x, y, p] of stars) { c.globalAlpha = RT.calm ? 0.6 : 0.5 + 0.4 * Math.sin(t * 2 + p); rect(c, x, y, 2, 2, '#fff6e0'); } c.globalAlpha = 1;
          disc(c, 398, 250, 31, '#fff0c2'); disc(c, 388, 242, 6, '#ead9a4'); disc(c, 407, 260, 8, '#ead9a4'); disc(c, 409, 238, 4, '#ead9a4');
          for (const layer of city) for (const b of layer) { rect(c, b.x, 440 - b.h, b.w, 200 + b.h, b.col); b.lit.forEach((on, i) => { if (on) rect(c, b.x + 7 + (i % 3) * 12, 450 - b.h + Math.floor(i / 3) * 14, 5, 7, '#c9a24b'); }); }
          for (const r of rockets) { rect(c, r.x - 1, r.y, 3, 12, r.c[0]); rect(c, r.x - 1, r.y - 2, 3, 4, '#fff'); }
          for (const p of sparks) { c.globalAlpha = clamp(p.l, 0, 1); rect(c, p.x - 2, p.y - 2, 4, 4, p.c); } c.globalAlpha = 1;
          // water tower
          for (const x of [52, 92, 132]) rect(c, x, 372, 5, 70, '#2a1c22'); rect(c, 48, 402, 94, 4, '#2a1c22');
          rect(c, 44, 310, 102, 64, '#7a4a30'); for (let x = 44; x < 146; x += 17) rect(c, x, 310, 2, 64, '#593322'); rect(c, 44, 326, 102, 3, '#3a2620'); rect(c, 44, 356, 102, 3, '#3a2620');
          c.fillStyle = '#42303a'; c.beginPath(); c.moveTo(38, 311); c.lineTo(95, 276); c.lineTo(152, 311); c.fill();
          // ledge
          rect(c, 0, 440, W, 200, '#4d2a35'); rect(c, 0, 436, W, 10, '#c9973a'); rect(c, 0, 436, W, 3, '#f0cb74');
          for (let y = 452; y < H; y += 18) for (let x = ((y - 452) / 18) % 2 ? -20 : 0; x < W; x += 40) rect(c, x + 1, y, 38, 16, '#5d3440');
          // Pip waves
          const wave = Math.sin(t * (RT.calm ? 3 : 8)) * 7, py = 394;
          const body = RT.PIP[0].map((r, i) => (i === 7 || i === 8 ? r.slice(0, 9) + '.'.repeat(r.length - 9) : r));
          sprite(c, body, 260, py, 6);
          c.strokeStyle = '#c8323c'; c.lineWidth = 9; c.lineCap = 'round'; c.beginPath(); c.moveTo(278, 394); c.lineTo(300, 378); c.lineTo(305 + wave, 354); c.stroke(); disc(c, 305 + wave, 347, 7, '#f0c096');
        },
      };
    },
  };
})();
