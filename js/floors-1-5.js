/* Floors 1-5. Each floor: { name, room, color, goal, keys, touch, pad, make(g) -> { update(dt), draw(c), hud() } } */
(() => {
  const { W, H, TOP, clamp, rand, pick, text, sprite, rect, disc, fx, input: I } = RT;

  /* keep a ball from settling into an endless sideways bounce */
  const fixAngle = (b, sp) => {
    const a = Math.hypot(b.vx, b.vy) || 1; b.vx *= sp / a; b.vy *= sp / a;
    const m = sp * 0.38;
    if (Math.abs(b.vy) < m) { b.vy = (b.vy < 0 ? -1 : 1) * m; b.vx = Math.sign(b.vx || 1) * Math.sqrt(sp * sp - m * m); }
  };
  RT.fixAngle = fixAngle;
  const offPaddle = (b, p, w, sp, up) => {
    const a = clamp((b.x - p.x) / (w / 2), -1, 1) * 1.05;
    b.vx = Math.sin(a) * sp; b.vy = Math.cos(a) * sp * (up ? -1 : 1);
  };
  RT.offPaddle = offPaddle;

  /* ===== 1. LOBBY ===== */
  RT.floors.push({
    name: 'Front Desk Rally', room: 'The Lobby', color: '#e0564f', pad: 'lr',
    goal: 'Knock the bell past the doorman five times. Watch the revolving door.',
    keys: 'Move with ← → or the mouse', touch: 'Drag to move',
    make(g) {
      const me = { x: 240, y: 598, w: 86 }, him = { x: 240, y: 62, w: 78 };
      let b, sp, wait, pts = 0, ang = 0.4, trail = [];
      const serve = () => { b = { x: 240, y: 480, vx: 0, vy: 0, cd: 0 }; sp = 290 * g.ease; wait = 0.9; trail = []; };
      serve();
      return {
        hud: () => `BELLS ${pts}/5`, b: () => b, me,
        update(dt) {
          ang += dt * 0.9;
          RT.steer(me, dt, 400, me.w / 2, W - me.w / 2);
          const hs = (150 + pts * 14) * g.ease, tx = b.vy < 0 ? b.x : 240;
          him.x = clamp(him.x + clamp(tx - him.x, -hs * dt, hs * dt), him.w / 2, W - him.w / 2);
          if (wait > 0) { wait -= dt; b.x = me.x; b.y = 570; if (wait <= 0) { offPaddle(b, { x: b.x - rand(-25, 25) }, 80, sp, true); g.sfx('bip'); } return; }
          b.x += b.vx * dt; b.y += b.vy * dt;
          trail.push([b.x, b.y]); if (trail.length > 9) trail.shift();
          if (b.x < 8) { b.x = 8; b.vx = Math.abs(b.vx); g.sfx('tick'); }
          if (b.x > W - 8) { b.x = W - 8; b.vx = -Math.abs(b.vx); g.sfx('tick'); }
          for (let k = 0; k < 2; k++) { // revolving door wings
            const a = ang + (k * Math.PI) / 2, ux = Math.cos(a), uy = Math.sin(a), rx = b.x - 240, ry = b.y - 325;
            const t = clamp(rx * ux + ry * uy, -56, 56), nx = rx - t * ux, ny = ry - t * uy, d = Math.hypot(nx, ny) || 1;
            if (d < 12) {
              const X = nx / d, Y = ny / d, vn = b.vx * X + b.vy * Y;
              if (vn < 0) { b.vx -= 2 * vn * X; b.vy -= 2 * vn * Y; g.sfx('tick'); }
              b.x += X * (12 - d); b.y += Y * (12 - d); fixAngle(b, sp);
            }
          }
          const bump = (p, up) => {
            if (Math.abs(b.x - p.x) < p.w / 2 + 8 && Math.abs(b.y - p.y) < 15 && (up ? b.vy > 0 : b.vy < 0)) {
              sp = Math.min(sp + 14, 500 * g.ease); offPaddle(b, p, p.w, sp, up); b.y = p.y + (up ? -16 : 16);
              g.sfx(up ? 'bip' : 'bop'); if (up) g.score(10);
            }
          };
          bump(me, true); bump(him, false);
          if (b.y < TOP - 10) { pts++; g.score(200); g.sfx('ding'); fx.burst(b.x, 46, ['#e8b84a', '#fff6e0'], 24); if (pts >= 5) g.win(); else serve(); }
          else if (b.y > H + 12) { if (!g.hurt(b.x, 620)) serve(); }
        },
        draw(c) {
          rect(c, 0, 0, W, H, '#2a1620');
          for (let y = 0; y < 17; y++) for (let x = 0; x < 12; x++) if ((x + y) % 2) rect(c, x * 40, y * 40, 40, 40, '#321b27');
          rect(c, 200, TOP, 80, H, '#5f1f2b'); rect(c, 204, TOP, 3, H, '#a9781f'); rect(c, 273, TOP, 3, H, '#a9781f');
          disc(c, 240, 325, 66, '#1c0f17'); c.strokeStyle = '#a9781f'; c.lineWidth = 3; c.beginPath(); c.arc(240, 325, 66, 0, 7); c.stroke();
          c.lineWidth = 7; c.lineCap = 'round'; c.strokeStyle = '#9fd3d6';
          for (let k = 0; k < 2; k++) { const a = ang + k * 1.5708, x = Math.cos(a) * 56, y = Math.sin(a) * 56; c.beginPath(); c.moveTo(240 - x, 325 - y); c.lineTo(240 + x, 325 + y); c.stroke(); }
          disc(c, 240, 325, 7, '#e8b84a');
          const tray = (p, col, hi) => { rect(c, p.x - p.w / 2, p.y - 6, p.w, 12, col); rect(c, p.x - p.w / 2, p.y - 6, p.w, 4, hi); };
          tray(me, '#c8323c', '#f08078'); sprite(c, RT.HEAD, me.x, me.y + 17, 3);
          tray(him, '#3c7a3a', '#8fca74'); sprite(c, ['..EEEEEE..', '..EggggE..', 'kkkkkkkkkk', '..sksksk..', '..kkkkkk..', '..ssssss..'], him.x, him.y - 13, 2.5);
          trail.forEach((t, i) => { c.globalAlpha = i / 22; disc(c, t[0], t[1], 6, '#ffe07a'); }); c.globalAlpha = 1;
          disc(c, b.x, b.y, 8, '#e8b84a'); disc(c, b.x - 2, b.y - 3, 3, '#fff6e0');
        },
      };
    },
  });

  /* ===== 2. MAIL ROOM ===== */
  RT.floors.push({
    name: 'Parcel Pile-Up', room: 'The Mail Room', color: '#e08a3c', pad: 'lra',
    goal: 'Bounce the rubber ball to clear every parcel. Knock one out and the stack tumbles down.',
    keys: 'Move with ← → or the mouse. Space or click launches', touch: 'Drag to move, tap to launch',
    make(g) {
      const me = { x: 240, y: 596, w: 88 }, PW = 48, PH = 24, X0 = 24, SHELF = 340;
      const cols = [4, 6, 7, 5, 7, 5, 7, 6, 4].map((n, c) => Array.from({ length: n }, (_, r) => {
        const q = Math.random(); return { c, y: SHELF - (r + 1) * PH, hp: q < 0.22 ? 2 : 1, strap: q < 0.22, ex: q > 0.86, vy: 0 };
      }));
      if (!cols.flat().some((p) => p.ex)) { cols[4][3].ex = true; cols[4][3].hp = 1; cols[4][3].strap = false; }
      let balls, drops = [], wide = 0, held, sp = 330 * g.ease;
      const reset = () => { balls = [{ x: 240, y: 580, vx: 0, vy: 0 }]; held = true; sp = 330 * g.ease; drops = []; };
      reset();
      const left = () => cols.reduce((a, c) => a + c.length, 0);
      return {
        hud: () => `PARCELS ${left()}`, me, balls: () => balls, drops: () => drops,
        update(dt) {
          wide = Math.max(0, wide - dt); me.w = wide > 0 ? 132 : 88;
          RT.steer(me, dt, 430, me.w / 2, W - me.w / 2);
          if (held) {
            balls[0].x = me.x; balls[0].y = me.y - 15;
            if (I.hit.a || I.tap || (I.pDown && !I.touch)) { held = false; offPaddle(balls[0], { x: me.x - rand(-14, 14) }, 88, sp, true); g.sfx('bip'); }
          }
          for (const col of cols) col.forEach((p, r) => { // stacks settle onto the shelf
            const ty = SHELF - (r + 1) * PH;
            if (p.y < ty) { p.vy += 900 * dt; p.y = Math.min(ty, p.y + p.vy * dt); if (p.y === ty) p.vy = 0; }
          });
          if (!held) for (const b of balls) for (let s = 0; s < 2; s++) {
            b.x += (b.vx * dt) / 2; b.y += (b.vy * dt) / 2;
            if (b.x < 7) { b.x = 7; b.vx = Math.abs(b.vx); g.sfx('tick'); }
            if (b.x > W - 7) { b.x = W - 7; b.vx = -Math.abs(b.vx); g.sfx('tick'); }
            if (b.y < TOP + 7) { b.y = TOP + 7; b.vy = Math.abs(b.vy); g.sfx('tick'); }
            if (b.vy > 0 && Math.abs(b.x - me.x) < me.w / 2 + 6 && b.y > me.y - 13 && b.y < me.y + 8) { offPaddle(b, me, me.w, sp, true); b.y = me.y - 14; g.sfx('bip'); }
            const ci = Math.floor((b.x - X0) / PW);
            scan: for (let c = ci - 1; c <= ci + 1; c++) if (cols[c]) for (const p of cols[c]) {
              const x = X0 + c * PW, nx = clamp(b.x, x, x + PW), ny = clamp(b.y, p.y, p.y + PH), dx = b.x - nx, dy = b.y - ny;
              if (dx * dx + dy * dy > 49) continue;
              if (Math.abs(dx) > Math.abs(dy)) b.vx = Math.sign(dx) * Math.abs(b.vx); else b.vy = (Math.sign(dy) || Math.sign(b.y - p.y - PH / 2) || 1) * Math.abs(b.vy);
              fixAngle(b, sp);
              if (--p.hp <= 0) {
                cols[c].splice(cols[c].indexOf(p), 1); g.score(50); g.sfx('pop'); fx.burst(x + PW / 2, p.y + PH / 2, ['#c99a62', '#a87442', '#fff6e0'], 10);
                sp = Math.min(sp + 2, 450 * g.ease);
                if (p.ex) drops.push({ x: x + PW / 2, y: p.y, k: pick(['W', 'M', 'S']) });
                if (!left()) return g.win();
              } else g.sfx('bop');
              break scan;
            }
          }
          balls = balls.filter((b) => b.y < H + 12);
          for (const d of drops) {
            d.y += 130 * dt;
            if (Math.abs(d.x - me.x) < me.w / 2 + 12 && Math.abs(d.y - me.y) < 16) {
              d.y = 999; g.score(100); g.sfx('power');
              if (d.k === 'W') { wide = 14; fx.say(me.x, 560, 'WIDE'); }
              if (d.k === 'S') { sp = 290 * g.ease; balls.forEach((b) => !held && fixAngle(b, sp)); fx.say(me.x, 560, 'SLOW'); }
              if (d.k === 'M' && !held && balls[0]) { const b = balls[0]; balls.push({ ...b, vx: -b.vx || 90 }, { ...b, vx: b.vx * 0.4 + 60 }); balls.forEach((q) => fixAngle(q, sp)); fx.say(me.x, 560, 'TRIPLE'); }
            }
          }
          drops = drops.filter((d) => d.y < H);
          if (!balls.length && !g.hurt(me.x, 610)) reset();
        },
        draw(c) {
          rect(c, 0, 0, W, H, '#1f2a33'); for (let x = 0; x < W; x += 60) rect(c, x, TOP, 2, H, '#283641');
          for (let x = 30; x < W; x += 70) { rect(c, x, 420, 44, 60, '#19222a'); rect(c, x, 448, 44, 3, '#283641'); }
          rect(c, 0, SHELF, 14, 8, '#6a7781'); rect(c, W - 14, SHELF, 14, 8, '#6a7781');
          for (const col of cols) for (const p of col) {
            const x = X0 + p.c * PW, y = Math.round(p.y);
            rect(c, x + 1, y + 1, PW - 2, PH - 2, p.ex ? '#d2504a' : '#c99a62'); rect(c, x + 1, y + PH - 6, PW - 2, 5, p.ex ? '#9c3338' : '#a87442');
            rect(c, x + 20, y + 1, 8, PH - 2, p.ex ? '#ffe07a' : '#e0bd8c');
            if (p.strap) { const s = p.hp > 1 ? '#3f6fb0' : '#7d5a3a'; rect(c, x + 8, y + 1, 4, PH - 2, s); rect(c, x + PW - 12, y + 1, 4, PH - 2, s); if (p.hp > 1) rect(c, x + 1, y + 10, PW - 2, 4, s); }
          }
          for (const d of drops) { rect(c, d.x - 12, d.y - 9, 24, 18, '#ffe07a'); rect(c, d.x - 12, d.y + 6, 24, 3, '#a9781f'); text(c, d.k, d.x + 1, d.y - 7, 2, '#8c1f2c', 'c'); }
          rect(c, me.x - me.w / 2, me.y - 7, me.w, 14, '#4a5a66'); for (let x = -me.w / 2 + 4; x < me.w / 2 - 4; x += 10) rect(c, me.x + x, me.y - 7, 6, 4, '#9fb2bf');
          sprite(c, RT.HEAD, me.x, me.y + 18, 3);
          for (const b of balls) { disc(c, b.x, b.y, 7, '#e0564f'); disc(c, b.x - 2, b.y - 2, 2.5, '#ffd0c4'); }
          if (held) text(c, 'LAUNCH!', 240, 500, 2, '#ffe07a', 'c');
        },
      };
    },
  });

  /* ===== 3. JANITOR'S CLOSET ===== */
  RT.floors.push({
    name: 'Dust-Up', room: "The Janitor's Closet", color: '#b48be0', pad: 'dpad+a',
    goal: 'Blast the dust bunnies from your hover-vac. Big ones break into smaller ones.',
    keys: '← → turn, ↑ thrust, Space fires. Or hold the mouse to aim and fire', touch: 'Pad steers. Or hold a finger on the screen to aim and fire',
    make(g) {
      const R = [0, 13, 23, 39], me = { x: 240, y: 340, vx: 0, vy: 0, a: -1.57 };
      let dust = [], shots = [], cd = 0, safe = 2, wave = 0, sock = null, sockT = 14, thrust = false;
      const add = (x, y, n) => { const a = rand(0, 6.28), v = [0, 92, 64, 40][n] * rand(0.8, 1.2) * g.ease; dust.push({ x, y, n, vx: Math.cos(a) * v, vy: Math.sin(a) * v, rot: rand(0, 6), w: rand(-0.6, 0.6), sh: Array.from({ length: 18 }, () => rand(0.84, 1.12)) }); };
      const next = () => { wave++; for (let i = 0; i < wave + 2; i++) { let x, y; do { x = rand(0, W); y = rand(TOP, H); } while (Math.hypot(x - me.x, y - me.y) < 150); add(x, y, 3); } safe = Math.max(safe, 1.5); fx.say(240, 200, 'WAVE ' + wave); };
      const wrap = (o, m = 0) => { if (o.x < -m) o.x = W + m; if (o.x > W + m) o.x = -m; if (o.y < TOP - m) o.y = H + m; if (o.y > H + m) o.y = TOP - m; };
      next();
      return {
        hud: () => `WAVE ${wave}/2`, me, dust: () => dust,
        update(dt) {
          cd -= dt; safe -= dt;
          const aim = I.pDown;
          if (aim) { let d = Math.atan2(I.py - me.y, I.px - me.x) - me.a; d = Math.atan2(Math.sin(d), Math.cos(d)); me.a += clamp(d, -6 * dt, 6 * dt); }
          else me.a += ((I.r ? 1 : 0) - (I.l ? 1 : 0)) * 4 * dt;
          thrust = I.u;
          if (thrust) { me.vx += Math.cos(me.a) * 230 * dt; me.vy += Math.sin(me.a) * 230 * dt; if (Math.random() < 0.5) fx.burst(me.x - Math.cos(me.a) * 14, me.y - Math.sin(me.a) * 14, '#7fd6d0', 1, 50); }
          const br = I.d ? 0.12 : 0.62; me.vx *= Math.pow(br, dt); me.vy *= Math.pow(br, dt);
          me.x += me.vx * dt; me.y += me.vy * dt; wrap(me);
          if ((I.a || aim) && cd <= 0 && shots.length < 6) { cd = 0.2; shots.push({ x: me.x + Math.cos(me.a) * 17, y: me.y + Math.sin(me.a) * 17, vx: Math.cos(me.a) * 430, vy: Math.sin(me.a) * 430, l: 0.85 }); g.sfx('shot'); }
          for (const s of shots) { s.x += s.vx * dt; s.y += s.vy * dt; s.l -= dt; wrap(s); }
          const born = [];
          for (const d of dust) {
            d.x += d.vx * dt; d.y += d.vy * dt; d.rot += d.w * dt; wrap(d, R[d.n] * 0.6);
            for (const s of shots) if (s.l > 0 && Math.hypot(s.x - d.x, s.y - d.y) < R[d.n] + 3) { s.l = 0; d.dead = true; g.score([0, 100, 50, 25][d.n]); g.sfx('pop'); fx.burst(d.x, d.y, ['#b9a9cc', '#8d7da5', '#e5dcf0'], 8 + d.n * 4); if (d.n > 1) born.push(d, d); break; }
            if (!d.dead && safe <= 0 && Math.hypot(me.x - d.x, me.y - d.y) < R[d.n] + 9) hit();
          }
          dust = dust.filter((d) => !d.dead); born.forEach((d) => add(d.x + rand(-8, 8), d.y + rand(-8, 8), d.n - 1));
          if (!sock && (sockT -= dt) < 0) sock = { x: -20, y: rand(80, 560), t: 0, s: 1 };
          if (sock) {
            sock.t += dt; sock.x += 70 * g.ease * dt; sock.y += clamp(me.y - sock.y, -26, 26) * dt + Math.sin(sock.t * 4) * 1.2;
            for (const s of shots) if (s.l > 0 && Math.hypot(s.x - sock.x, s.y - sock.y) < 17) { s.l = 0; sock.s = 0; g.score(300); fx.say(sock.x, sock.y, '300'); fx.burst(sock.x, sock.y, ['#e58ab0', '#fff6e0'], 18); g.sfx('coin'); }
            if (sock.s && safe <= 0 && Math.hypot(me.x - sock.x, me.y - sock.y) < 20) hit();
            if (!sock.s || sock.x > W + 20) { sock = null; sockT = rand(12, 18); }
          }
          shots = shots.filter((s) => s.l > 0);
          if (!dust.length) wave >= 2 ? g.win() : next();
          function hit() { if (!g.hurt(me.x, me.y)) { me.x = 240; me.y = 340; me.vx = me.vy = 0; safe = 2.6; } else safe = 9; }
        },
        draw(c) {
          rect(c, 0, 0, W, H, '#1d1730'); for (let y = TOP; y < H; y += 46) rect(c, 0, y, W, 2, '#251d3c');
          for (let x = 23; x < W; x += 92) rect(c, x, TOP, 2, H, '#251d3c');
          for (const d of dust) {
            const r = R[d.n]; c.save(); c.translate(d.x, d.y);
            c.fillStyle = '#8d7da5'; c.beginPath(); c.ellipse(-r * 0.38, -r * 0.95, r * 0.18, r * 0.5, -0.2, 0, 7); c.ellipse(r * 0.38, -r * 0.95, r * 0.18, r * 0.5, 0.2, 0, 7); c.fill();
            c.fillStyle = '#b9a9cc'; c.beginPath(); d.sh.forEach((k, i) => { const a = d.rot + (i / 18) * 6.283; c.lineTo(Math.cos(a) * r * k, Math.sin(a) * r * k); }); c.fill();
            rect(c, -r * 0.4, -r * 0.2, Math.max(3, r * 0.16), Math.max(3, r * 0.22), '#1d1730'); rect(c, r * 0.24, -r * 0.2, Math.max(3, r * 0.16), Math.max(3, r * 0.22), '#1d1730'); rect(c, -r * 0.1, r * 0.15, r * 0.2, Math.max(2, r * 0.1), '#e58ab0');
            c.restore();
          }
          if (sock) sprite(c, ['.wwww.', '.pppp.', '.wwww.', '.pppp.', '.wwwwww', '.ppppppp', '..wwwwk'].map((r) => r.padEnd(8, '.')), sock.x, sock.y, 4);
          for (const s of shots) disc(c, s.x, s.y, 3, '#7fd6d0');
          if (safe <= 0 || Math.floor(safe * 10) % 2 === 0) {
            c.save(); c.translate(me.x, me.y); c.rotate(me.a);
            disc(c, -2, 0, 13, '#c8323c'); disc(c, -2, 0, 8, '#f08078'); rect(c, 6, -4, 11, 8, '#9aa4ad'); rect(c, 15, -7, 4, 14, '#e8b84a'); disc(c, -2, 0, 4, '#17131c');
            if (thrust) rect(c, -22, -4, 8, 8, '#7fd6d0');
            c.restore();
          }
        },
      };
    },
  });

  /* ===== 4. OFFICE ===== */
  const MAZE = ['#######.#######', '#.............#', '#.###.#.#.###.#', '#o#...#.#...#o#', '#.#.###.###.#.#', '#.............#', '###.#.###.#.###', '#...#.#-#.#...#', '#.###.#-#.###.#', '#.............#', '#.#.###.###.#.#', '#.#...#.#...#.#', '#.###.#.#.###.#', '#o...........o#', '#.#.###.###.#.#', '#.............#', '#######.#######'];
  const DIR = { l: [-1, 0], r: [1, 0], u: [0, -1], d: [0, 1] }, BACK = { l: 'r', r: 'l', u: 'd', d: 'u' };
  RT.MAZE = MAZE;
  RT.floors.push({
    name: 'Overtime', room: 'The Office', color: '#e9cf4e', pad: 'dpad',
    goal: 'Collect every sticky note and dodge the briefcases. Coffee lets you bump them back into a meeting.',
    keys: 'Arrow keys or WASD. The shaft connects top to bottom', touch: 'Swipe or use the pad',
    make(g) {
      const T = 32, OY = 60, RW = 17, notes = new Map();
      MAZE.forEach((r, y) => [...r].forEach((ch, x) => { if (ch === '.' || ch === 'o') notes.set(x + ',' + y, ch); }));
      const total = notes.size, me = {}, cases = [];
      let want, buzz = 0, combo = 0, time = 0, safe = 0;
      const open = (c, r, pen) => { const ch = MAZE[(r + RW) % RW][c]; return ch && ch !== '#' && (ch !== '-' || pen); };
      const reset = () => {
        Object.assign(me, { c: 7, r: 13, dir: null, t: 0, face: 'r' }); want = null; buzz = 0; safe = 1.2;
        cases.length = 0;
        ['#c8323c', '#3f6fb0', '#3c8a4a'].forEach((col, i) => cases.push({ c: 7, r: i ? 7 : 8, dir: null, t: 0, col, i, wait: 0.6 + i * 4, pen: true, scared: false }));
      };
      reset();
      const pos = (e) => { const [dx, dy] = e.dir ? DIR[e.dir] : [0, 0]; return [(e.c + dx * e.t) * T + T / 2, (e.r + dy * e.t) * T + T / 2 + OY]; };
      const advance = (e, v, dt, choose) => {
        if (!e.dir) { e.dir = choose(); e.t = 0; if (!e.dir) return; }
        e.t += (v * dt) / T;
        if (e.t >= 1) { const [dx, dy] = DIR[e.dir]; e.c += dx; e.r = (e.r + dy + RW) % RW; const rest = e.t - 1; e.t = 0; const was = e.dir; e.dir = null; e.was = was; arrive(e); e.dir = choose(was); if (e.dir) e.t = rest; }
      };
      const arrive = (e) => {
        if (e !== me) { if (e.pen && e.r === 9) e.pen = false; return; }
        const k = me.c + ',' + me.r, n = notes.get(k); if (!n) return;
        notes.delete(k); g.score(n === 'o' ? 50 : 10);
        if (n === 'o') { buzz = 6.5 / Math.sqrt(g.ease); combo = 0; g.sfx('power'); cases.forEach((q) => { if (!q.pen) { q.scared = true; if (q.dir) { const [dx, dy] = DIR[q.dir]; q.c += dx; q.r = (q.r + dy + RW) % RW; q.t = 1 - q.t; q.dir = BACK[q.dir]; } } }); } else g.sfx('tick');
        if (!notes.size) g.win();
      };
      return {
        hud: () => `NOTES ${total - notes.size}/${total}`, me, cases, notes, open, setWant: (d) => (want = d),
        update(dt) {
          time += dt; safe -= dt;
          const h = RT.dirHit(); if (h) want = h; else if (!I.swipe) for (const k of 'lrud') if (I[k] && !I[me.dir]) want = k;
          if (want && me.dir && want === BACK[me.dir]) { const [dx, dy] = DIR[me.dir]; me.c += dx; me.r = (me.r + dy + RW) % RW; me.t = 1 - me.t; me.dir = want; }
          // forgive a turn pressed just after the corner
          else if (want && me.dir && want !== me.dir && me.t < 0.28 && open(me.c + DIR[want][0], me.r + DIR[want][1])) { me.dir = want; me.t = 0; }
          if (me.dir === 'l' || me.dir === 'r') me.face = me.dir;
          advance(me, buzz > 0 ? 150 : 128, dt, (was) => { for (const d of [want, was]) if (d && open(me.c + DIR[d][0], me.r + DIR[d][1])) return d; return null; });
          if (buzz > 0 && (buzz -= dt) <= 0) cases.forEach((q) => (q.scared = false));
          const scatter = time % 24 < 5, [mx, my] = pos(me);
          for (const q of cases) {
            if ((q.wait -= dt) > 0) continue;
            const sp = (q.scared ? 62 : 100 + (1 - notes.size / total) * 16) * g.ease;
            advance(q, sp, dt, (was) => {
              let ds = Object.keys(DIR).filter((d) => d !== BACK[was] && open(q.c + DIR[d][0], q.r + DIR[d][1], q.pen));
              if (!ds.length) ds = was ? [BACK[was]] : ['d'];
              let tx = me.c, ty = me.r;
              if (q.pen) { tx = 7; ty = 12; }
              else if (scatter) { tx = [13, 1, 7][q.i]; ty = [1, 15, 15][q.i]; }
              else if (q.i === 1 && me.dir) { tx += DIR[me.dir][0] * 4; ty += DIR[me.dir][1] * 4; }
              else if (q.i === 2 && Math.hypot(q.c - me.c, q.r - me.r) < 5) { tx = 1; ty = 15; }
              if (!q.pen && Math.random() < 0.14) return pick(ds);
              const sc = (d) => Math.hypot(q.c + DIR[d][0] - tx, q.r + DIR[d][1] - ty) * (q.scared ? -1 : 1);
              return ds.sort((a, b) => sc(a) - sc(b))[0];
            });
            const [x, y] = pos(q);
            if (Math.hypot(x - mx, y - my) < 19) {
              if (q.scared) { combo++; g.score(200 * combo); fx.say(x, y, 200 * combo); fx.burst(x, y, ['#fff6e0', q.col], 22); g.sfx('coin'); Object.assign(q, { c: 7, r: 7, dir: null, t: 0, wait: 4, pen: true, scared: false }); }
              else if (safe <= 0 && !q.pen) { if (!g.hurt(mx, my)) reset(); return; }
            }
          }
        },
        draw(c) {
          rect(c, 0, 0, W, H, '#243a3c');
          MAZE.forEach((r, y) => [...r].forEach((ch, x) => {
            const X = x * T, Y = y * T + OY;
            if (ch === '#') { rect(c, X, Y, T, T, '#4d7a78'); rect(c, X, Y, T, 5, '#86b5ac'); if (!MAZE[y + 1] || MAZE[y + 1][x] !== '#') rect(c, X, Y + T - 8, T, 8, '#33585a'); }
            if (ch === '-') rect(c, X, Y, T, T, '#5a2f38');
          }));
          text(c, 'MEETING', 240, OY + 6 * T + 12, 1, '#17292b', 'c');
          for (const [k, n] of notes) {
            const [x, y] = k.split(',').map(Number), X = x * T + 16, Y = y * T + 16 + OY;
            if (n === 'o') sprite(c, ['.ww.ww..', '..ww.w..', 'wwwwww..', 'wnnnnwww', 'wwwwww.w', 'wwwwwwww', '.wwww...'], X, Y + Math.sin(time * 4) * 2, 3);
            else { rect(c, X - 4, Y - 4, 8, 8, '#ffe07a'); rect(c, X, Y, 4, 4, '#d9b23e'); }
          }
          for (const q of cases) {
            const [x, y] = pos(q), leg = Math.floor(time * 8) % 2 ? 2 : -2, blink = q.scared && buzz < 1.8 && Math.floor(buzz * 6) % 2;
            const col = q.scared ? (blink ? '#fff6e0' : '#8fa5b5') : q.col;
            rect(c, x - 8 + leg, y + 7, 4, 6, '#17131c'); rect(c, x + 4 - leg, y + 7, 4, 6, '#17131c');
            rect(c, x - 5, y - 13, 10, 3, '#17131c'); rect(c, x - 13, y - 10, 26, 18, '#17131c'); rect(c, x - 11, y - 8, 22, 14, col);
            rect(c, x - 11, y, 22, 2, '#17131c'); rect(c, x - 2, y - 1, 4, 4, '#e8b84a');
            rect(c, x - 8, y - 7, 6, 5, '#fff'); rect(c, x + 2, y - 7, 6, 5, '#fff');
            const o = q.scared ? [0, 0] : q.dir ? DIR[q.dir] : [0, 0]; rect(c, x - 6 + o[0] * 2, y - 6 + o[1] * 2, 2, 3, '#17131c'); rect(c, x + 4 + o[0] * 2, y - 6 + o[1] * 2, 2, 3, '#17131c');
          }
          const [x, y] = pos(me); if (buzz > 0) { c.globalAlpha = 0.3; disc(c, x, y, 18 + Math.sin(time * 20) * 2, '#ffe07a'); c.globalAlpha = 1; }
          if (safe <= 0 || Math.floor(safe * 10) % 2 === 0) sprite(c, RT.PIP[me.dir ? Math.floor(time * 10) % 2 : 0], x, y, 2, { flip: me.face === 'l' });
        },
      };
    },
  });

  /* ===== 5. CONSERVATORY ===== */
  RT.floors.push({
    name: 'Vine Line', room: 'The Conservatory', color: '#6fbf5e', pad: 'dpad+a',
    goal: 'A runaway vine is winding down through the flowerpots. Spray every last leaf of it, twice.',
    keys: 'Arrow keys move, hold Space to spray. Or use the mouse and hold the button', touch: 'Drag to move and spray',
    make(g) {
      const T = 24, C = 20, RN = 24, OY = 46, pots = new Map(), me = { x: 240, y: 590 }, K = (c, r) => c + ',' + r;
      let segs = [], shots = [], cd = 0, st = 0, wave = 0, safe = 1, wasp = null, waspT = 9, tm = 0;
      const step = () => (wave === 1 ? 0.125 : 0.105) / g.ease;
      const grow = (n) => { segs = Array.from({ length: n }, (_, i) => ({ c: -1 - i, r: 0, pc: -2 - i, pr: 0, dir: 1, v: 1 })); st = 0; };
      const next = () => { wave++; grow(wave === 1 ? 10 : 13); fx.say(240, 200, 'VINE ' + wave); };
      for (let i = 0; i < 30; i++) pots.set(K(Math.floor(rand(0, C)), Math.floor(rand(2, 19))), { hp: 3, f: pick(['#e58ab0', '#e0564f', '#ffe07a', '#b48be0']) });
      next();
      const sp = (s) => { const t = clamp(st / step(), 0, 1); return [(s.pc + (s.c - s.pc) * t) * T + 12, (s.pr + (s.r - s.pr) * t) * T + 12 + OY]; };
      return {
        hud: () => `LEAVES ${segs.length}  VINE ${wave}/2`, me, segs: () => segs, sp, wasp: () => wasp,
        update(dt) {
          cd -= dt; safe -= dt; tm += dt;
          const keys = I.l || I.r || I.u || I.d;
          if (keys) { me.x += ((I.r ? 1 : 0) - (I.l ? 1 : 0)) * 300 * dt; me.y += ((I.d ? 1 : 0) - (I.u ? 1 : 0)) * 260 * dt; }
          else if (I.pLive) { const ty = I.py - (I.touch ? 46 : 0); me.x += clamp(I.px - me.x, -640 * dt, 640 * dt); me.y += clamp(ty - me.y, -520 * dt, 520 * dt); }
          me.x = clamp(me.x, 12, W - 12); me.y = clamp(me.y, OY + 19 * T, H - 22);
          if ((I.a || I.pDown) && cd <= 0) { cd = 0.17; shots.push({ x: me.x, y: me.y - 18 }); g.sfx('shot'); }
          st += dt;
          if (st >= step()) {
            st -= step();
            for (const s of segs) {
              s.pc = s.c; s.pr = s.r;
              const n = s.c + s.dir;
              if ((n < 0 && s.dir < 0) || n >= C || pots.has(K(n, s.r))) {
                if (s.r >= RN - 1) s.v = -1; else if (s.r <= 18) s.v = 1;
                s.r += s.v; s.dir = -s.dir; pots.delete(K(s.c, s.r));
              } else s.c = n;
            }
          }
          for (const s of shots) {
            for (let k = 0; k < 2 && !s.dead; k++) {
              s.y -= 310 * dt;
              const c = Math.floor(s.x / T), r = Math.floor((s.y - OY) / T), p = pots.get(K(c, r));
              if (p) { s.dead = true; if (--p.hp <= 0) { pots.delete(K(c, r)); g.score(5); fx.burst(s.x, s.y, ['#c96f43', p.f], 8); g.sfx('bop'); } else g.sfx('tick'); break; }
              for (const q of segs) { const [x, y] = sp(q); if (Math.abs(x - s.x) < 14 && Math.abs(y - s.y) < 14) {
                s.dead = true; segs.splice(segs.indexOf(q), 1); g.score(50); g.sfx('pop'); fx.burst(x, y, ['#6fb454', '#c5e58a', '#7fd6d0'], 12);
                if (q.c >= 0 && q.c < C) pots.set(K(q.c, q.r), { hp: 3, f: '#fff6e0' });
                break; } }
              if (wasp && !s.dead && Math.hypot(wasp.x - s.x, wasp.y - s.y) < 18) { s.dead = true; g.score(300); fx.say(wasp.x, wasp.y, '300'); fx.burst(wasp.x, wasp.y, ['#ffe07a', '#17131c'], 16); g.sfx('coin'); wasp = null; waspT = rand(8, 13); }
            }
            if (s.y < TOP) s.dead = true;
          }
          shots = shots.filter((s) => !s.dead);
          if (!segs.length) return wave >= 2 ? g.win() : next();
          if (!wasp && (waspT -= dt) < 0) { const d = Math.random() < 0.5 ? 1 : -1; wasp = { x: d > 0 ? -16 : W + 16, y: 520, d, t: rand(0, 6) }; }
          if (wasp) { wasp.t += dt; wasp.x += wasp.d * 95 * g.ease * dt; wasp.y = 540 + Math.sin(wasp.t * 2.6) * 62; if (wasp.x < -20 || wasp.x > W + 20) { wasp = null; waspT = rand(8, 13); } }
          if (safe <= 0 && (segs.some((s) => { const [x, y] = sp(s); return Math.hypot(x - me.x, y - me.y) < 20; }) || (wasp && Math.hypot(wasp.x - me.x, wasp.y - me.y) < 20))) {
            if (!g.hurt(me.x, me.y)) { grow(segs.length); wasp = null; waspT = 8; safe = 2; shots = []; }
          }
        },
        draw(c) {
          rect(c, 0, 0, W, H, '#16302a'); for (let x = 0; x < W; x += 96) { rect(c, x, TOP, 3, H, '#1f4239'); } for (let y = 94; y < H; y += 96) rect(c, 0, y, W, 3, '#1f4239');
          rect(c, 0, OY + 19 * T - 2, W, H, '#2b3a22'); rect(c, 0, OY + 19 * T - 2, W, 3, '#4b6234');
          for (const [k, p] of pots) { const [a, b] = k.split(',').map(Number), x = a * T, y = b * T + OY; disc(c, x + 12, y + 7, 3 + p.hp * 1.6, p.f); disc(c, x + 12, y + 7, 2.5, '#7a4d1e'); rect(c, x + 4, y + 13, 16, 4, '#e08a5c'); rect(c, x + 6, y + 17, 12, 6, '#b5592f'); }
          for (let i = segs.length - 1; i >= 0; i--) {
            const s = segs[i], [x, y] = sp(s), head = !segs.some((q) => q !== s && q.r === s.r && q.c === s.c + s.dir);
            disc(c, x, y, 11, '#2f6b35'); disc(c, x, y, 9, head ? '#a8d860' : '#6fb454');
            if (head) { rect(c, x + s.dir * 3 - 4, y - 4, 3, 4, '#17131c'); rect(c, x + s.dir * 3 + 2, y - 4, 3, 4, '#17131c'); } else { rect(c, x - 1, y - 8, 2, 16, '#3c7a3a'); rect(c, x - 14, y - 2, 5, 4, '#c5e58a'); rect(c, x + 9, y - 2, 5, 4, '#c5e58a'); }
          }
          for (const s of shots) { rect(c, s.x - 2, s.y - 7, 4, 12, '#7fd6d0'); rect(c, s.x - 1, s.y - 9, 2, 4, '#fff'); }
          if (wasp) sprite(c, Math.floor(tm * 16) % 2 ? ['.c.c.....', '..c.c....', 'kyykyykk.', 'kyykyykwk', 'kyykyykk.'] : ['.........', '..ccc....', 'kyykyykk.', 'kyykyykwk', 'kyykyykk.'], wasp.x, wasp.y, 3, { flip: wasp.d < 0 });
          if (safe <= 0 || Math.floor(safe * 10) % 2 === 0) { rect(c, me.x + 7, me.y - 20, 4, 20, '#9aa4ad'); sprite(c, RT.PIP[0], me.x, me.y, 2); }
        },
      };
    },
  });
})();
