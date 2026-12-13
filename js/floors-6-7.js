/* Floors 6-7: a wiring puzzle and a lane-crossing dash. */
(() => {
  const { W, H, TOP, clamp, rand, pick, text, sprite, rect, disc, fx, input: I } = RT;

  /* ===== 6. ELECTRICAL ROOM ===== */
  // Wire ends per tile, clockwise from the top: 1 up, 2 right, 4 down, 8 left.
  const STEP = [[0, -1], [1, 0], [0, 1], [-1, 0]];
  const turn = (m, k) => { for (; k > 0; k--) m = ((m << 1) | (m >> 3)) & 15; return m; };
  RT.floors.push({
    name: 'Fuse Box', room: 'The Electrical Room', color: '#4fc3c9', pad: 'dpad+a',
    goal: 'Turn the wires so power from the breaker lights every lamp. Two boxes to fix before the fuse burns down.',
    keys: 'Click a tile to turn it. Or use arrow keys and Space', touch: 'Tap a tile to turn it',
    make(g) {
      let n, tiles, src, live, board = 0, time, full, done = 0, over = false, tm = 0, keysUsed = false;
      const cur = { c: 0, r: 0 }, at = (c, r) => (c < 0 || r < 0 || c >= n || r >= n ? null : tiles[r * n + c]);
      const ends = (t) => turn(t.sol, t.rot);
      const flow = () => {
        live = new Set([src]); const q = [src];
        while (q.length) { const t = q.pop(); STEP.forEach(([dx, dy], k) => {
          const o = at(t.c + dx, t.r + dy);
          if (o && !live.has(o) && ends(t) & (1 << k) && ends(o) & (1 << (k + 2) % 4)) { live.add(o); q.push(o); }
        }); }
      };
      const lamps = () => tiles.filter((t) => t.lamp), lit = () => lamps().filter((t) => live.has(t)).length;
      const build = () => {
        board++; n = board === 1 ? 4 : 6; full = time = (board === 1 ? 75 : 150) / g.ease; done = 0;
        tiles = Array.from({ length: n * n }, (_, i) => ({ c: i % n, r: Math.floor(i / n), sol: 0, rot: 0, ang: 0, lamp: false }));
        src = at(n >> 1, n >> 1); cur.c = src.c; cur.r = src.r;
        const seen = new Set([src]), q = [src]; // grow a random tree out from the breaker
        while (q.length) {
          const i = Math.random() < 0.6 ? q.length - 1 : Math.floor(Math.random() * q.length), t = q[i];
          const ks = [0, 1, 2, 3].filter((k) => { const o = at(t.c + STEP[k][0], t.r + STEP[k][1]); return o && !seen.has(o); });
          if (!ks.length) { q.splice(i, 1); continue; }
          const k = pick(ks), o = at(t.c + STEP[k][0], t.r + STEP[k][1]);
          t.sol |= 1 << k; o.sol |= 1 << (k + 2) % 4; seen.add(o); q.push(o);
        }
        tiles.forEach((t) => (t.lamp = t !== src && [1, 2, 4, 8].includes(t.sol)));
        let tries = 0;
        do { tiles.forEach((t) => { t.rot = Math.floor(Math.random() * 4); t.ang = t.rot; }); flow(); } while (lit() > lamps().length / 3 && ++tries < 200);
        if (lit() === lamps().length) { const t = lamps()[0]; t.rot = t.ang = (t.rot + 2) % 4; flow(); }
        fx.say(240, 300, 'BOX ' + board);
      };
      build();
      const geo = () => { const s = Math.floor(408 / n); return { s, x: (W - s * n) / 2, y: 126 }; };
      const spin = (t) => {
        const before = lit(); t.rot = (t.rot + 1) % 4; t.ang -= 1; if (t.ang < t.rot - 4) t.ang += 4;
        // ang chases rot clockwise, so it always starts one quarter-turn (or more) behind
        if (t.ang > t.rot) t.ang -= 4;
        flow(); const now = lit(); g.sfx('bop');
        if (now > before) { const { s, x, y } = geo(); g.sfx('coin'); lamps().filter((l) => live.has(l) && !l.was).forEach((l) => fx.burst(x + l.c * s + s / 2, y + l.r * s + s / 2, ['#ffe07a', '#fff6e0'], 10)); }
        lamps().forEach((l) => (l.was = live.has(l)));
        if (now === lamps().length) { done = 1.1; g.sfx('zap'); g.score(250 * board + Math.round(time) * 5); fx.say(240, 320, 'ALL LIT'); }
      };
      return {
        hud: () => `LAMPS ${lit()}/${lamps().length}  BOX ${board}/2`,
        cur, tiles: () => tiles, size: () => n, geo, turnsLeft: (t) => (4 - t.rot) % 4, time: () => time, setTime: (v) => (time = v), busy: () => done > 0 || over,
        update(dt) {
          tm += dt;
          for (const t of tiles) if (t.ang !== t.rot) { t.ang += dt * 9; if (t.ang >= t.rot) t.ang = t.rot; }
          if (over) return;
          if (done > 0) { if ((done -= dt) <= 0) { if (board >= 2) { over = true; g.win(); } else build(); } return; }
          const d = RT.dirHit();
          if (d) { const [dx, dy] = STEP['urdl'.indexOf(d)]; cur.c = (cur.c + dx + n) % n; cur.r = (cur.r + dy + n) % n; keysUsed = true; g.sfx('tick'); }
          if (I.hit.a) { keysUsed = true; spin(at(cur.c, cur.r)); }
          else if (I.tap) { const { s, x, y } = geo(), t = at(Math.floor((I.px - x) / s), Math.floor((I.py - y) / s)); if (t) { cur.c = t.c; cur.r = t.r; keysUsed = false; spin(t); } }
          if (done > 0) return;
          const was = time; time -= dt;
          if (time < 10 && Math.ceil(time) !== Math.ceil(was)) g.sfx('tick');
          if (time <= 0) { if (g.hurt(240, 84)) { over = true; return; } time = 60 / g.ease; full = Math.max(full, time); fx.say(240, 110, '+60 SECONDS'); }
        },
        draw(c) {
          const { s, x: X, y: Y } = geo(), won = done > 0 || over;
          rect(c, 0, 0, W, H, '#232a35');
          for (let y = TOP; y < H; y += 24) for (let x = (y / 24) % 2 > 1 ? -24 : 0; x < W; x += 48) rect(c, x, y, 46, 22, '#28303c');
          // conduit running in from the ceiling
          rect(c, 60, TOP, 14, 80, '#4a5666'); rect(c, 63, TOP, 3, 80, '#6d7b8d'); rect(c, 406, TOP, 14, 80, '#4a5666'); rect(c, 409, TOP, 3, 80, '#6d7b8d');
          rect(c, 16, 104, 448, 452, '#171b22'); rect(c, 20, 108, 440, 444, '#5b6878'); rect(c, 20, 108, 440, 4, '#8593a4'); rect(c, X - 5, Y - 5, s * n + 10, s * n + 10, '#141820');
          [[28, 116], [446, 116], [28, 538], [446, 538]].forEach(([x, y]) => { rect(c, x, y, 7, 7, '#39434f'); rect(c, x, y + 3, 7, 1, '#8593a4'); });
          // the fuse itself is the clock
          const f = clamp(time / full, 0, 1), hot = time < 15 && Math.floor(tm * 6) % 2, fw = 280 * f;
          rect(c, 92, 62, 296, 22, '#141820'); rect(c, 84, 58, 12, 30, '#b9a27a'); rect(c, 384, 58, 12, 30, '#b9a27a');
          rect(c, 100, 69, fw, 8, hot ? '#ff6a55' : '#e8b84a'); rect(c, 100, 69, fw, 2, '#fff6e0');
          if (!won) disc(c, 100 + fw, 73, 5 + Math.sin(tm * 30) * 1.5, '#ffe07a');
          text(c, Math.max(0, Math.ceil(time)), 240, 42, 2, hot ? '#ff6a55' : '#fff6e0', 'c');
          const w = s * 0.13;
          for (const t of tiles) {
            const on = live.has(t), x = X + t.c * s, y = Y + t.r * s, m = t.sol;
            rect(c, x + 1, y + 1, s - 2, s - 2, on ? '#2e4450' : '#2b333f'); rect(c, x + 1, y + 1, s - 2, 3, on ? '#3f5c69' : '#37414e');
            c.save(); c.translate(x + s / 2, y + s / 2); c.rotate(t.ang * 1.570796);
            for (const [lw, col] of on ? [[w * 2.3, 'rgba(255,224,122,.18)'], [w, '#e8b84a'], [w * 0.35, '#fff6e0']] : [[w, '#6b5140'], [w * 0.35, '#8f6f56']])
              for (let k = 0; k < 4; k++) if (m & (1 << k)) { c.save(); c.rotate(k * 1.570796); rect(c, -lw / 2, -s / 2 + 1, lw, s / 2 - 1 + lw / 2, col); c.restore(); }
            c.restore();
            const cx = x + s / 2, cy = y + s / 2;
            if (t === src) {
              const q = s * 0.5; rect(c, cx - q / 2, cy - q / 2, q, q, '#8c1f2c'); rect(c, cx - q / 2 + 3, cy - q / 2 + 3, q - 6, q - 6, '#c8323c');
              c.fillStyle = '#ffe07a'; c.beginPath(); const z = q / 12; [[1, -5], [-4, 1], [-1, 1], [-2, 5], [4, -1], [1, -1]].forEach(([a, b]) => c.lineTo(cx + a * z, cy + b * z)); c.fill();
            } else if (t.lamp) {
              const r = s * 0.21; if (on) { c.globalAlpha = 0.22 + Math.sin(tm * 5 + t.c) * 0.05; disc(c, cx, cy, r * 1.9, '#ffe07a'); c.globalAlpha = 1; }
              disc(c, cx, cy, r + 3, '#141820'); disc(c, cx, cy, r, on ? '#ffe07a' : '#4b5563'); disc(c, cx - r * 0.3, cy - r * 0.35, r * 0.28, on ? '#fff' : '#75808f');
            }
          }
          if (keysUsed && !won) { const x = X + cur.c * s, y = Y + cur.r * s, k = s * 0.26; c.fillStyle = '#7fe6ea'; [[0, 0], [1, 0], [0, 1], [1, 1]].forEach(([a, b]) => { c.fillRect(a ? x + s - k : x, b ? y + s - 4 : y, k, 4); c.fillRect(a ? x + s - 4 : x, b ? y + s - k : y, 4, k); }); }
          sprite(c, RT.PIP[0], 240, 598, 3); rect(c, 150, 619, 180, 6, '#171b22');
          if (won) text(c, 'POWER ON', 240, 568, 2, '#ffe07a', 'c');
        },
      };
    },
  });

  /* ===== 7. PARKING GARAGE ===== */
  RT.floors.push({
    name: 'Valet Dash', room: 'The Parking Garage', color: '#f0a63a', pad: 'dpad',
    goal: 'Cross the ramps, then ride the car lifts over the open shaft. Bring back all four sets of keys.',
    keys: 'Hop with the arrow keys or WASD', touch: 'Swipe to hop, tap to hop up',
    make(g) {
      const S = 40, OY = 60, LAST = 13, yOf = (r) => OY + r * S + S / 2;
      const COL = ['#c8323c', '#3f6fb0', '#e9cf4e', '#6fb454', '#8f7bd0', '#e6ddc8'];
      const lane = (row, v, len, count, gap, kind) => ({ row, v: v * g.ease, len, span: Math.max(count * gap, W + len), off: rand(0, gap), kind, cols: Array.from({ length: count }, () => pick(COL)) });
      const lanes = [
        lane(1, -52, 130, 3, 215, 'lift'), lane(2, 66, 150, 3, 240, 'lift'), lane(3, -44, 120, 4, 180, 'lift'), lane(4, 54, 160, 3, 235, 'lift'),
        lane(6, -96, 62, 3, 215, 'car'), lane(7, 78, 94, 3, 230, 'van'), lane(8, -66, 62, 4, 165, 'car'),
        lane(10, 108, 62, 3, 225, 'car'), lane(11, -72, 94, 3, 235, 'van'), lane(12, 56, 62, 4, 170, 'car'),
      ];
      const laneAt = (r) => lanes.find((l) => l.row === r);
      const items = (l, ahead = 0) => l.cols.map((col, i) => ({ x: ((((l.off + l.v * ahead + (i * l.span) / l.cols.length) % l.span) + l.span) % l.span) - l.len, col }));
      const hooks = [60, 180, 300, 420].map((x, i) => ({ x, got: false, col: COL[i] }));
      const me = { x: 240, row: LAST, t: 0, fx: 240, fy: yOf(LAST), face: 'r', best: LAST };
      let queue = null, tm = 0, over = false, fall = null;
      const home = () => { Object.assign(me, { x: 240, row: LAST, t: 0, best: LAST }); queue = null; };
      const keys = () => hooks.filter((h) => h.got).length;
      const ride = (l, x, slack = 9) => items(l).find((q) => x > q.x - slack && x < q.x + l.len + slack);
      const pos = () => { const k = clamp(me.t / 0.11, 0, 1); return [me.x + (me.fx - me.x) * k, yOf(me.row) + (me.fy - yOf(me.row)) * k - Math.sin(k * Math.PI) * 9]; };
      const hop = (d) => {
        const ox = me.x, oy = yOf(me.row);
        if (d === 'l' || d === 'r') { me.face = d; const nx = clamp(me.x + (d === 'r' ? S : -S), 16, W - 16); if (Math.abs(nx - me.x) < 2) return; me.x = nx; }
        else if (d === 'd') { if (me.row >= LAST) return; me.row++; }
        else if (me.row === 1) {
          const h = hooks.filter((q) => !q.got && Math.abs(q.x - me.x) < 38).sort((a, b) => Math.abs(a.x - me.x) - Math.abs(b.x - me.x))[0];
          if (!h) { g.sfx('bop'); return; } // no key in reach: stay on the lift
          h.got = true; g.score(250); g.sfx('coin'); fx.say(h.x, 100, '250'); fx.burst(h.x, 80, ['#e8b84a', '#fff6e0', h.col], 20);
          home(); if (keys() === 4) { over = true; g.win(); } return;
        } else me.row--;
        if (me.row < me.best) { me.best = me.row; g.score(10); }
        me.fx = ox; me.fy = oy; me.t = 0.11; g.sfx('jump');
      };
      return {
        hud: () => `KEYS ${keys()}/4`, me, lanes, hooks, items, laneAt, ride,
        update(dt) {
          tm += dt; if (over) return;
          for (const l of lanes) l.off = (((l.off + l.v * dt) % l.span) + l.span) % l.span;
          if (fall) { if ((fall.t -= dt) <= 0) { const f = fall; fall = null; if (g.hurt(f.x, f.y)) over = true; else home(); } return; }
          const d = RT.dirHit() || (I.tap ? 'u' : null); if (d) queue = d;
          const on = laneAt(me.row);
          if (on && on.kind === 'lift') { me.x += on.v * dt; me.fx += on.v * dt; }
          if (me.t > 0) me.t = Math.max(0, me.t - dt);
          if (me.t <= 0 && queue) { const q = queue; queue = null; hop(q); if (over) return; }
          const l = laneAt(me.row); if (!l) return;
          if (l.kind === 'lift') {
            if (me.t <= 0 && (!ride(l, me.x) || me.x < -6 || me.x > W + 6)) { fall = { x: clamp(me.x, 12, W - 12), y: yOf(me.row), t: 0.4 }; g.sfx('bop'); }
          } else if (me.t < 0.05 && items(l).some((q) => me.x > q.x - 5 && me.x < q.x + l.len + 5)) { if (g.hurt(me.x, yOf(me.row))) over = true; else home(); }
        },
        draw(c) {
          rect(c, 0, 0, W, H, '#55565c');
          const hazard = (y) => { rect(c, 0, y, W, 6, '#f0c23a'); c.fillStyle = '#26262b'; for (let x = -6; x < W; x += 20) { c.beginPath(); c.moveTo(x, y + 6); c.lineTo(x + 6, y); c.lineTo(x + 16, y); c.lineTo(x + 10, y + 6); c.fill(); } };
          const walk = (r) => { const y = OY + r * S; rect(c, 0, y, W, S, '#8b8a86'); rect(c, 0, y, W, 3, '#a5a39d'); rect(c, 0, y + S - 4, W, 4, '#6a6966'); for (let x = 80; x < W; x += 80) rect(c, x, y + 3, 1, S - 7, '#777571'); };
          // key cabinet
          rect(c, 0, TOP, W, OY + S - TOP, '#6b4630'); rect(c, 0, TOP, W, 4, '#8f6040'); rect(c, 0, OY + S - 6, W, 6, '#462c1e');
          text(c, 'VALET KEYS', 240, 42, 1, '#e8c9a0', 'c');
          hooks.forEach((h, i) => {
            rect(c, h.x - 34, 54, 68, 38, '#462c1e'); rect(c, h.x - 31, 57, 62, 32, '#573724'); rect(c, h.x - 2, 58, 4, 7, '#c3c8cc');
            if (h.got) { text(c, 'OK', h.x, 70, 2, '#a8d860', 'c'); return; }
            const y = 70 + Math.sin(tm * 3 + i) * 1.5; disc(c, h.x - 9, y + 5, 7, '#e8b84a'); disc(c, h.x - 9, y + 5, 3, '#573724'); rect(c, h.x - 3, y + 3, 17, 4, '#e8b84a'); rect(c, h.x + 7, y + 6, 3, 5, '#e8b84a'); rect(c, h.x + 12, y + 6, 3, 4, '#e8b84a'); rect(c, h.x - 13, y - 5, 8, 4, h.col);
          });
          // open lift shaft: girders and cables fading down into the dark
          const sy = OY + S; rect(c, 0, sy, W, S * 4, '#15161d');
          for (let x = 30; x < W; x += 105) { rect(c, x, sy, 16, S * 4, '#1f212b'); for (let y = 0; y < S * 4; y += 20) { c.strokeStyle = '#2a2d39'; c.lineWidth = 2; c.beginPath(); c.moveTo(x, sy + y); c.lineTo(x + 16, sy + y + 20); c.stroke(); } }
          for (let r = 1; r < 5; r++) rect(c, 0, OY + r * S + 19, W, 2, '#3a3e4c');
          for (const r of [5, 9, 13]) walk(r);
          hazard(OY + 5 * S);
          for (const b of [6, 10]) { // ramps with painted bays and arrows
            const y = OY + b * S; rect(c, 0, y, W, S * 3, '#47484e');
            for (let x = 0; x < W; x += 60) { rect(c, x, y, 2, 11, '#c9c7bd'); rect(c, x, y + S * 3 - 11, 2, 11, '#c9c7bd'); }
            for (let k = 0; k < 3; k++) { const l = laneAt(b + k), s = Math.sign(l.v), cy = y + k * S + 20; c.fillStyle = '#63646b'; for (let x = 60; x < W; x += 120) { rect(c, x - 14, cy - 2, 24, 4, '#63646b'); c.beginPath(); c.moveTo(x + s * 20, cy); c.lineTo(x + s * 8, cy - 8); c.lineTo(x + s * 8, cy + 8); c.fill(); } }
          }
          text(c, 'START', 240, OY + LAST * S + 46, 1, '#c9c7bd', 'c');
          for (const l of lanes) for (const q of items(l)) {
            const y = OY + l.row * S, L = l.len, s = Math.sign(l.v);
            if (l.kind === 'lift') {
              rect(c, q.x, y + 4, L, 32, '#7d8794'); rect(c, q.x, y + 4, L, 3, '#b3bcc7'); rect(c, q.x, y + 32, L, 5, '#4a5260');
              for (let x = 22; x < L - 22; x += 12) { rect(c, q.x + x, y + 13, 6, 2, '#96a0ad'); rect(c, q.x + x + 5, y + 22, 6, 2, '#96a0ad'); }
              for (const e of [0, L - 12]) for (let k = 0; k < 4; k++) rect(c, q.x + e, y + 7 + k * 6, 12, 6, k % 2 ? '#26262b' : '#f0c23a');
            } else {
              rect(c, q.x + 3, y + 33, L - 4, 4, '#36373c');
              for (const e of [10, L - 22]) { rect(c, q.x + e, y + 4, 12, 32, '#17131c'); }
              rect(c, q.x, y + 7, L, 26, q.col); rect(c, q.x, y + 7, L, 3, 'rgba(255,255,255,.35)'); rect(c, q.x, y + 29, L, 4, 'rgba(0,0,0,.25)');
              const nose = s > 0 ? q.x + L - 4 : q.x, tail = s > 0 ? q.x : q.x + L - 3;
              rect(c, nose, y + 9, 4, 6, '#fff3b8'); rect(c, nose, y + 25, 4, 6, '#fff3b8'); rect(c, tail, y + 9, 3, 5, '#8c1f2c'); rect(c, tail, y + 26, 3, 5, '#8c1f2c');
              const wx = s > 0 ? q.x + L - 24 : q.x + 14; rect(c, wx, y + 10, 10, 20, '#26384a'); rect(c, wx + 2, y + 11, 3, 18, '#54718c');
              if (l.kind === 'van') { const bx = s > 0 ? q.x + 6 : q.x + 30; rect(c, bx, y + 11, L - 36, 18, 'rgba(255,255,255,.2)'); for (let k = 8; k < L - 40; k += 12) rect(c, bx + k, y + 11, 2, 18, 'rgba(0,0,0,.2)'); }
              else rect(c, s > 0 ? q.x + 9 : q.x + L - 16, y + 11, 7, 18, '#26384a');
            }
          }
          if (fall) { const k = fall.t / 0.4; c.save(); c.globalAlpha = Math.max(0, k); c.translate(fall.x, fall.y); c.scale(Math.max(0.05, k), Math.max(0.05, k)); c.rotate((1 - k) * 4); sprite(c, RT.PIP[0], 0, 0, 2); c.restore(); return; }
          const [x, y] = pos(); c.globalAlpha = 0.3; disc(c, x, yOf(me.row) + 14, 9, '#000'); c.globalAlpha = 1;
          sprite(c, RT.PIP[me.t > 0 ? 1 : 0], x, y, 2, { flip: me.face === 'l' });
        },
      };
    },
  });
})();
