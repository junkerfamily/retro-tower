/* Retro Tower - shared engine: input, sound, pixel font, sprites, particles. */
(() => {
  const RT = (window.RT = { W: 480, H: 640, TOP: 34, floors: [] });

  RT.clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  RT.rand = (a, b) => a + Math.random() * (b - a);
  RT.pick = (a) => a[Math.floor(Math.random() * a.length)];
  RT.calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- input ---------- */
  // l r u d a: held.  hit.*: pressed this step.  px/py: pointer in game coords.
  const I = (RT.input = {
    l: false, r: false, u: false, d: false, a: false,
    hit: {}, px: 240, py: 320, pLive: false, pDown: false, tap: false, swipe: null, touch: false,
  });
  const KEYS = {
    ArrowLeft: 'l', ArrowRight: 'r', ArrowUp: 'u', ArrowDown: 'd',
    KeyA: 'l', KeyD: 'r', KeyW: 'u', KeyS: 'd',
    Space: 'a', KeyZ: 'a', KeyX: 'a', Enter: 'a',
  };
  RT.active = () => false; // main.js: is a game taking input right now?
  RT.press = (k) => { if (!I[k]) I.hit[k] = true; I[k] = true; if (k !== 'a') I.pLive = false; };
  RT.release = (k) => { I[k] = false; };
  RT.clearInput = () => { 'lruda'.split('').forEach((k) => (I[k] = false)); I.pDown = I.pLive = false; RT.endStep(); };
  RT.endStep = () => { I.hit = {}; I.tap = false; I.swipe = null; };
  addEventListener('keydown', (e) => {
    const k = KEYS[e.code];
    if (!k || !RT.active() || e.metaKey || e.ctrlKey) return;
    e.preventDefault();
    if (!e.repeat) RT.press(k);
  });
  addEventListener('keyup', (e) => { const k = KEYS[e.code]; if (k) RT.release(k); });

  RT.bindPointer = (cv) => {
    let ax = 0, ay = 0, swiped = false;
    const at = (e) => {
      const b = cv.getBoundingClientRect();
      I.px = ((e.clientX - b.left) / b.width) * RT.W;
      I.py = ((e.clientY - b.top) / b.height) * RT.H;
      I.touch = e.pointerType !== 'mouse';
    };
    cv.addEventListener('pointerdown', (e) => {
      at(e); ax = I.px; ay = I.py; swiped = false;
      I.pDown = I.pLive = true;
      try { cv.setPointerCapture(e.pointerId); } catch (_) {}
      e.preventDefault();
    });
    cv.addEventListener('pointermove', (e) => {
      at(e); I.pLive = true;
      if (!I.pDown) return;
      const dx = I.px - ax, dy = I.py - ay;
      if (Math.hypot(dx, dy) > 26) {
        I.swipe = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'r' : 'l') : dy > 0 ? 'd' : 'u';
        swiped = true; ax = I.px; ay = I.py;
      }
    });
    const up = () => {
      if (I.pDown && !swiped) I.tap = true;
      I.pDown = false;
      if (I.touch) I.pLive = false;
    };
    cv.addEventListener('pointerup', up);
    cv.addEventListener('pointercancel', () => { I.pDown = false; });
  };

  // Slide something left/right with keys or by following the pointer.
  RT.steer = (p, dt, speed, min, max) => {
    const x0 = p.x;
    if (I.l || I.r) p.x += ((I.r ? 1 : 0) - (I.l ? 1 : 0)) * speed * dt;
    else if (I.pLive) { const m = speed * 2.4 * dt; p.x += RT.clamp(I.px - p.x, -m, m); }
    p.x = RT.clamp(p.x, min, max);
    return p.x - x0;
  };
  RT.dirHit = () => I.swipe || (I.hit.l && 'l') || (I.hit.r && 'r') || (I.hit.u && 'u') || (I.hit.d && 'd') || null;

  /* ---------- sound ---------- */
  let ac = null, master = null, muzakTimer = 0, beat = 0, nextT = 0, muzakGain = null;
  RT.muted = false;
  RT.wakeAudio = () => {
    if (!ac) {
      const C = window.AudioContext || window.webkitAudioContext;
      if (!C) return;
      ac = new C(); master = ac.createGain(); master.gain.value = RT.muted ? 0 : 0.5; master.connect(ac.destination);
    }
    if (ac.state === 'suspended') ac.resume();
  };
  RT.setMuted = (m) => { RT.muted = m; if (master) master.gain.value = m ? 0 : 0.5; };
  function tone(f, len, { type = 'square', vol = 0.12, to = f, at = 0, out = master } = {}) {
    if (!ac) return;
    const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t);
    if (to !== f) o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + len);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0008, t + len);
    o.connect(g).connect(out); o.start(t); o.stop(t + len + 0.02);
  }
  function noise(len, vol = 0.2, freq = 1200) {
    if (!ac) return;
    const n = Math.floor(ac.sampleRate * len), b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = b; f.type = 'lowpass'; f.frequency.value = freq; g.gain.value = vol;
    s.connect(f).connect(g).connect(master); s.start();
  }
  const SFX = {
    bip: () => tone(420, 0.06), bop: () => tone(300, 0.07), tick: () => tone(880, 0.03, { vol: 0.06 }),
    shot: () => tone(900, 0.1, { to: 260, vol: 0.07 }), pop: () => { noise(0.12, 0.18, 2400); tone(240, 0.1, { to: 90, vol: 0.1 }); },
    boom: () => { noise(0.35, 0.35, 700); tone(120, 0.3, { to: 40, type: 'triangle', vol: 0.3 }); },
    jump: () => tone(260, 0.16, { to: 560, vol: 0.09 }), coin: () => { tone(780, 0.07); tone(1170, 0.14, { at: 0.06 }); },
    power: () => [440, 554, 659, 880].forEach((f, i) => tone(f, 0.1, { at: i * 0.06 })),
    hurt: () => { tone(330, 0.4, { to: 70, type: 'sawtooth', vol: 0.15 }); noise(0.2, 0.2, 900); },
    win: () => [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, 0.16, { at: i * 0.1, vol: 0.1 })),
    lose: () => [392, 349, 311, 233].forEach((f, i) => tone(f, 0.28, { at: i * 0.2, vol: 0.1 })),
    ding: () => { tone(1319, 1.1, { type: 'sine', vol: 0.3 }); tone(1047, 1.3, { type: 'sine', vol: 0.25, at: 0.22 }); },
    doors: () => noise(0.55, 0.14, 420), zap: () => { noise(0.14, 0.14, 5000); tone(1400, 0.1, { to: 200, type: 'sawtooth', vol: 0.06 }); },
  };
  RT.sfx = (n) => { if (ac && SFX[n]) SFX[n](); };

  // Elevator music: an original eight-bar lounge loop, two eighth-notes per beat.
  const N = (m) => 440 * Math.pow(2, (m - 69) / 12);
  const CH = [[53, 64, 69, 72], [50, 65, 69, 72], [55, 65, 70, 74], [48, 64, 70, 74], [57, 64, 67, 72], [50, 66, 69, 72], [55, 65, 70, 74], [48, 64, 70, 75]];
  const MEL = '76 - 77 - 81 - - 79 | 77 - - 74 - 72 - - | 74 - 77 - 82 - 81 - | 79 - - - 76 - 74 - | 72 - 76 - 79 - - 78 | 78 - 76 - 74 - - 72 | 74 - 70 - 77 - 74 - | 72 - - - - - - -'
    .split('|').flatMap((b) => b.trim().split(/\s+/));
  RT.muzak = (on) => {
    if (!ac) return;
    if (!on) {
      if (!muzakTimer) return;
      clearInterval(muzakTimer); muzakTimer = 0;
      muzakGain.gain.setTargetAtTime(0, ac.currentTime, 0.12);
      return;
    }
    if (muzakTimer) return;
    muzakGain = ac.createGain(); muzakGain.gain.value = 0.55; muzakGain.connect(master);
    beat = 0; nextT = ac.currentTime + 0.1;
    muzakTimer = setInterval(() => {
      if (nextT < ac.currentTime - 1) nextT = ac.currentTime + 0.05;
      while (nextT < ac.currentTime + 0.3) {
        const at = nextT - ac.currentTime, bar = Math.floor(beat / 8) % 8, s = beat % 8, c = CH[bar], out = muzakGain;
        if (s === 0 || s === 3 || s === 4 || s === 7) tone(N(c[0] - (s > 3 ? 5 : 0)), 0.28, { type: 'triangle', vol: 0.2, at, out });
        if (s === 0 || s === 3 || s === 6) c.slice(1).forEach((m) => tone(N(m), 0.3, { type: 'sine', vol: 0.06, at, out }));
        const m = MEL[beat % 64];
        if (m !== '-') tone(N(+m), 0.5, { type: 'triangle', vol: 0.11, at, out });
        beat++; nextT += 0.21;
      }
    }, 90);
  };

  /* ---------- 5x7 pixel font (column bytes, low bit on top) ---------- */
  const F = {};
  `A7E1111117E B7F49494936 C3E41414122 D7F4141221C E7F49494941 F7F09090101 G3E41415132 H7F0808087F I00417F4100 J2040413F01 K7F08142241 L7F40404040 M7F0204027F N7F0408107F O3E4141413E P7F09090906 Q3E4151215E R7F09192946 S4649494931 T01017F0101 U3F4040403F V1F2040201F W7F2018207F X6314081463 Y0304780403 Z6151494543 03E5149453E 100427F4000 27249494946 321414D4933 41814127F10 52745454539 63C4A494931 74121110907 83649494936 9464949291E !00005F0000 '0000070000 .0060600000 ,0050300000 :0036360000 -0808080808 +08083E0808 /2010080402 %2313086462 ?0201590906 $242A7F2A12`
    .split(/\s+/).forEach((s) => (F[s[0]] = s.slice(1).match(/../g).map((h) => parseInt(h, 16))));
  F['3'] = [0x21, 0x41, 0x45, 0x4b, 0x31];
  RT.text = (c, str, x, y, s = 2, col = '#fff', align = 'l') => {
    str = String(str).toUpperCase();
    const w = str.length * 6 * s - s;
    x = Math.round(align === 'c' ? x - w / 2 : align === 'r' ? x - w : x); y = Math.round(y);
    c.fillStyle = col;
    for (const ch of str) {
      const g = F[ch];
      if (g) for (let i = 0; i < 5; i++) for (let j = 0; j < 7; j++) if ((g[i] >> j) & 1) c.fillRect(x + i * s, y + j * s, s, s);
      x += 6 * s;
    }
  };

  /* ---------- sprites: rows of palette letters ---------- */
  const PAL = { r: '#c8323c', R: '#8c1f2c', g: '#e8b84a', G: '#a9781f', s: '#f0c096', k: '#17131c', w: '#fff6e0', b: '#3f6fb0', B: '#27457a', o: '#e57a2e', e: '#6fb454', E: '#3c7a3a', n: '#8a5a34', N: '#5c3a22', y: '#ffe07a', p: '#e58ab0', a: '#9aa4ad', A: '#5f6a75', c: '#7fd6d0', v: '#8f7bd0' };
  const cache = new Map();
  RT.sprite = (c, rows, x, y, s = 2, { flip = false, pal = null } = {}) => {
    const key = rows.join('') + s + flip + (pal ? JSON.stringify(pal) : '');
    let im = cache.get(key);
    if (!im) {
      im = document.createElement('canvas');
      const w = rows[0].length; im.width = w * s * 2; im.height = rows.length * s * 2;
      const k = im.getContext('2d'), P = { ...PAL, ...pal };
      rows.forEach((r, j) => [...r].forEach((ch, i) => { if (P[ch]) { k.fillStyle = P[ch]; k.fillRect((flip ? w - 1 - i : i) * s * 2, j * s * 2, s * 2, s * 2); } }));
      cache.set(key, im);
    }
    const w = im.width / 2, h = im.height / 2;
    c.drawImage(im, Math.round(x - w / 2), Math.round(y - h / 2), w, h); // centred on x,y
  };
  // Pip, the bellhop you play as.
  RT.PIP = [
    ['...rrrrrr...', '...rggggr...', '...rrrrrr...', '..kkkkkkkk..', '...ssksk....', '...sssss....', '..rrrgrrr...', '.srrrgrrrs..', '.srrrgrrrs..', '..ggggggg...', '..BBBBBBB...', '..BB...BB...', '..BB...BB...', '..kkk..kkk..'],
    ['...rrrrrr...', '...rggggr...', '...rrrrrr...', '..kkkkkkkk..', '...ssksk....', '...sssss....', '..rrrgrrr...', '..rrrgrrrs..', '.srrrgrrr...', '..ggggggg...', '..BBBBBBB...', '...BBBBB....', '...BBkkk....', '...kkk......'],
  ];
  RT.HEAD = RT.PIP[0].slice(0, 6);

  /* ---------- particles ---------- */
  RT.fx = {
    p: [], t: [], shake: 0,
    clear() { this.p = []; this.t = []; this.shake = 0; },
    burst(x, y, col, n = 12, v = 130) {
      for (let i = 0; i < n; i++) { const a = RT.rand(0, 6.28), s = RT.rand(0.3, 1) * v; this.p.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, l: RT.rand(0.25, 0.6), c: Array.isArray(col) ? RT.pick(col) : col, s: RT.pick([2, 3, 4]) }); }
      if (this.p.length > 500) this.p.splice(0, this.p.length - 500);
    },
    say(x, y, str, col = '#ffe07a') { this.t.push({ x, y, str, col, l: 0.9 }); },
    update(dt) {
      this.shake = RT.calm ? 0 : Math.max(0, this.shake - dt * 22);
      for (const p of this.p) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 160 * dt; p.l -= dt; }
      for (const t of this.t) { t.y -= 34 * dt; t.l -= dt; }
      this.p = this.p.filter((p) => p.l > 0); this.t = this.t.filter((t) => t.l > 0);
    },
    draw(c) {
      for (const p of this.p) { c.fillStyle = p.c; c.fillRect(p.x - p.s / 2, p.y - p.s / 2, p.s, p.s); }
      for (const t of this.t) RT.text(c, t.str, RT.clamp(t.x, 30, 450), t.y, 2, t.col, 'c');
    },
  };
  RT.rect = (c, x, y, w, h, col) => { c.fillStyle = col; c.fillRect(x, y, w, h); };
  RT.disc = (c, x, y, r, col) => { c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, 6.2832); c.fill(); };
})();
