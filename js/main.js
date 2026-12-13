/* Retro Tower - the elevator: menus, riding between floors, saving, main loop. */
(() => {
  const $ = (s) => document.querySelector(s), { W, H, TOP, text, rect, fx, input: I, floors } = RT;
  const cv = $('#screen'), ctx = cv.getContext('2d'), body = document.body, N = floors.length;
  RT.bindPointer(cv);

  /* ---------- save ---------- */
  const KEY = 'retro-tower-1';
  let save = { open: 1, stars: {}, best: {}, chill: false, muted: false, top: false };
  try { save = { ...save, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch (_) {}
  const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (_) {} };
  const totalScore = () => Object.values(save.best).reduce((a, b) => a + b, 0);
  const totalStars = () => Object.values(save.stars).reduce((a, b) => a + b, 0);
  RT.setMuted(save.muted);

  /* ---------- state ---------- */
  // mode: menu (doors shut) | ready | play | won | lost | roof
  let mode = 'menu', paused = false, at = 0, car = 0, game = null, score = 0, lives = 3, lost = 0, timer = 0, flash = 0, fails = 0, clock = 0;
  const maxLives = () => (save.chill ? 5 : 3);
  const g = {
    get ease() { return save.chill ? 0.75 : 1; },
    sfx: RT.sfx,
    score(n) { score += Math.round(n); },
    win() { if (mode !== 'play') return; mode = 'won'; timer = 1.9; score += lives * 250; RT.sfx('win'); fx.burst(240, 320, ['#ffe07a', '#e0564f', '#7fd6d0', '#fff6e0'], 70, 320); },
    hurt(x = 240, y = 320) {
      if (mode !== 'play') return true;
      lives--; lost++; flash = 0.25; fx.shake = 8; fx.burst(x, y, ['#c8323c', '#ffe07a', '#fff6e0'], 26, 190); RT.sfx('hurt');
      if (lives <= 0) { mode = 'lost'; timer = 1.7; RT.sfx('lose'); return true; }
      return false;
    },
  };
  RT.active = () => (mode === 'play' || mode === 'ready' || mode === 'roof') && !paused;
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));

  /* ---------- plaque ---------- */
  const plaque = $('#plaque');
  function show({ room = '', title, stars = '', goal = '', keys = '', btns, low = false }) {
    $('#p-room').textContent = room; $('#p-title').textContent = title; $('#p-stars').textContent = stars;
    $('#p-goal').textContent = goal; $('#p-keys').textContent = keys;
    const box = $('#p-btns'); box.replaceChildren();
    btns.forEach(([label, fn]) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = label; b.onclick = () => { RT.wakeAudio(); fn(); }; box.append(b); });
    plaque.classList.toggle('low', low); plaque.classList.remove('hide');
    box.firstChild.focus({ preventScroll: true });
  }
  const hide = () => plaque.classList.add('hide');
  const doors = (open) => { if ($('#frame').classList.contains('open') !== open) RT.sfx('doors'); $('#frame').classList.toggle('open', open); };
  const starText = (n) => '★'.repeat(n) + '☆'.repeat(3 - n);
  const coarse = matchMedia('(pointer:coarse)').matches;

  function title() {
    mode = 'menu'; sync();
    const going = save.open > 1;
    show({
      title: 'Retro Tower', goal: 'Ten floors. An arcade game on each one. Win to ride the elevator up, all the way to the roof.',
      stars: going ? `★ ${totalStars()} / ${N * 3}` : '',
      btns: going ? [[save.open > N ? 'To the penthouse' : `Back to floor ${save.open}`, () => ride(Math.min(save.open, N) - 1)], ['Start from the lobby', () => ride(0)]] : [['Going up', () => ride(0)]],
    });
  }

  /* ---------- riding ---------- */
  let busy = false;
  async function ride(to) {
    if (busy) return; busy = true;
    hide(); paused = false; mode = 'menu'; RT.clearInput(); sync();
    const shut = $('#frame').classList.contains('open'); doors(false); if (shut) await wait(RT.calm ? 50 : 900);
    game = null; RT.muzak(true);
    const from = car, dist = Math.abs(to - from);
    if (dist > 0.01) {
      body.classList.add('riding');
      const ms = RT.calm ? 300 : 1100 + dist * 650, t0 = performance.now();
      await new Promise((done) => { const f = () => { const t = Math.min(1, (performance.now() - t0) / ms); car = from + (to - from) * (t * t * (3 - 2 * t)); needle(); t < 1 ? setTimeout(f, 16) : done(); }; f(); });
      body.classList.remove('riding');
    } else if (from === to) await wait(250);
    if (to !== at) fails = 0;
    car = at = to; needle(); RT.sfx('ding'); busy = false;
    if (to >= N) return roof();
    const f = floors[to], st = save.stars[to];
    sync();
    show({ room: `Floor ${to + 1}: ${f.room}`, title: f.name, stars: st ? starText(st) : '', goal: f.goal, keys: coarse ? f.touch : f.keys, btns: [['Open the doors', enter]] });
  }
  function enter() {
    if (busy) return;
    RT.muzak(false); hide(); score = 0; lives = maxLives(); lost = 0; flash = 0; fx.clear(); RT.clearInput();
    game = floors[at].make(g); mode = 'ready'; timer = 1.15; paused = false; doors(true); sync();
    document.activeElement && document.activeElement.blur();
  }
  function cleared() {
    const st = lost === 0 ? 3 : lost === 1 ? 2 : 1;
    save.stars[at] = Math.max(save.stars[at] || 0, st); save.best[at] = Math.max(save.best[at] || 0, score); save.open = Math.max(save.open, at + 2); fails = 0; keep();
    ride(at + 1);
  }
  async function failed() {
    fails++; mode = 'menu'; doors(false); sync(); busy = true; await wait(RT.calm ? 50 : 900); busy = false; game = null; RT.muzak(true);
    const btns = [['Try again', enter]];
    if (fails >= 3) btns.push(['Take the stairs', () => { save.open = Math.max(save.open, at + 2); keep(); ride(at + 1); }]);
    show({ room: `Floor ${at + 1}: ${floors[at].room}`, title: 'Not this time', goal: fails >= 3 ? 'Stuck? The stairs skip this floor, but earn no stars. You can also switch the speed to Chill.' : `You scored ${score.toLocaleString()}. The doorman says have another go.`, btns });
  }
  function roof() {
    save.top = true; keep(); fx.clear(); game = RT.roof.make(g); mode = 'roof'; doors(true); sync();
    setTimeout(() => { if (mode === 'roof') show({ title: 'Top of the tower', goal: totalStars() >= N * 3 ? 'Every star in the building. The view is all yours.' : `You collected ${totalStars()} of ${N * 3} stars. Revisit any floor for the rest.`, btns: [['Ride back down', () => ride(0)]], low: true }); }, 2200);
  }
  function pause(p) {
    if (!['play', 'ready'].includes(mode) || p === paused) return;
    paused = p; RT.clearInput(); sync();
    if (p) show({ room: `Floor ${at + 1}: ${floors[at].room}`, title: 'Paused', goal: floors[at].goal, keys: coarse ? floors[at].touch : floors[at].keys, btns: [['Keep playing', () => pause(false)], ['Restart floor', async () => { paused = false; mode = 'menu'; ride(at); }]] });
    else { hide(); document.activeElement && document.activeElement.blur(); }
  }

  /* ---------- button panel ---------- */
  const panel = $('#floors');
  for (let r = Math.ceil(N / 2) - 1; r >= 0; r--) for (let k = 0; k < 2; k++) {
    const i = r * 2 + k, b = document.createElement('button'); b.type = 'button'; b.dataset.i = i; b.style.setProperty('--o', i < N / 2 ? i + 20 : i); b.innerHTML = `${i + 1}<small></small>`;
    b.onclick = () => { RT.wakeAudio(); RT.sfx('tick'); ride(i); }; panel.append(b);
  }
  function sync() {
    const playing = mode === 'play' || mode === 'ready';
    body.classList.toggle('playing', playing && !paused);
    for (const b of panel.children) {
      const i = +b.dataset.i, st = save.stars[i];
      b.disabled = i + 1 > save.open; b.classList.toggle('done', !!st); b.classList.toggle('now', i === at);
      b.lastChild.textContent = st ? '★'.repeat(st) : ''; b.setAttribute('aria-label', `Floor ${i + 1}${b.disabled ? ', locked' : ': ' + floors[i].name}`);
    }
    $('#b-pause').disabled = !playing; $('#b-pause').textContent = paused ? 'Resume' : 'Pause';
    $('#b-sound').textContent = save.muted ? 'Sound off' : 'Sound on'; $('#b-sound').setAttribute('aria-pressed', !save.muted);
    $('#b-mode').textContent = save.chill ? 'Speed: Chill' : 'Speed: Normal';
    $('#best').textContent = totalScore() ? `Best total ${totalScore().toLocaleString()}` : '';
    $('#pad').className = floors[at] ? floors[at].pad.replace('+a', '').replace('dpad', floors[at].pad === 'dpad' ? 'dpad' : 'dpada') : '';
  }
  $('#b-pause').onclick = (e) => { pause(!paused); e.currentTarget.blur(); };
  $('#b-sound').onclick = (e) => { RT.wakeAudio(); save.muted = !save.muted; RT.setMuted(save.muted); keep(); sync(); e.currentTarget.blur(); };
  $('#b-mode').onclick = (e) => { save.chill = !save.chill; keep(); sync(); e.currentTarget.blur(); };
  addEventListener('keydown', (e) => {
    if (e.code === 'Escape' || e.code === 'KeyP') { pause(!paused); e.preventDefault(); }
    if (e.code === 'KeyM') $('#b-sound').click();
  });
  addEventListener('blur', () => { if (!RT.dbg.hold) pause(true); });
  document.addEventListener('visibilitychange', () => { if (document.hidden && !RT.dbg.hold) pause(true); });

  /* touch pad: slide between buttons without lifting */
  const pad = $('#pad'), held = new Map();
  const padAt = (e) => { const el = document.elementFromPoint(e.clientX, e.clientY); return el && el.dataset && el.closest('#pad') ? el.dataset.k : null; };
  const setPad = (id, k) => {
    const old = held.get(id); if (old === k) return;
    if (k) held.set(id, k); else held.delete(id);
    if (old && ![...held.values()].includes(old)) { RT.release(old); pad.querySelector(`[data-k=${old}]`).classList.remove('on'); }
    if (k) { RT.press(k); pad.querySelector(`[data-k=${k}]`).classList.add('on'); }
  };
  pad.addEventListener('pointerdown', (e) => { e.preventDefault(); if (e.target.releasePointerCapture && e.target.hasPointerCapture(e.pointerId)) e.target.releasePointerCapture(e.pointerId); if (RT.active()) setPad(e.pointerId, padAt(e)); });
  addEventListener('pointermove', (e) => { if (held.has(e.pointerId)) { const k = padAt(e); if (k) setPad(e.pointerId, k); } });
  ['pointerup', 'pointercancel'].forEach((t) => addEventListener(t, (e) => setPad(e.pointerId, null)));

  /* ---------- floor dial ---------- */
  const P = (i, r) => { const u = i / (N / 2) - 1; return [240 + u * r * 3.05, 88 - Math.sqrt(1 - u * u * 0.72) * r]; };
  {
    let s = '<path d="M14 92V74Q30 4 240 2Q450 4 466 74V92Z" fill="#d9a945"/><path d="M26 92V76Q44 14 240 12Q436 14 454 76V92Z" fill="#f7ecd0"/>';
    for (let i = 0; i <= N; i++) { const [x, y] = P(i, 60); s += `<text x="${x}" y="${y + 7}" text-anchor="middle" font-family="Limelight,Georgia,serif" font-size="${i === N ? 24 : 20}" fill="${i === N ? '#c8323c' : '#1b1712'}">${i === N ? '★' : i + 1}</text>`; }
    $('#dial').innerHTML = s + '<path id="needle" fill="#c8323c"/><circle cx="240" cy="90" r="11" fill="#8b6424"/>';
  }
  function needle() { const [x, y] = P(car, 47), dx = x - 240, dy = y - 88, l = Math.hypot(dx, dy), nx = (-dy / l) * 4, ny = (dx / l) * 4; $('#needle').setAttribute('d', `M${240 + nx} ${88 + ny}L${x} ${y}L${240 - nx} ${88 - ny}Z`); }

  /* ---------- the tower itself ---------- */
  const tw = $('#tower').getContext('2d');
  const SK = Array.from({ length: 40 }, (_, i) => [(i * 97) % 220, (i * 53) % 420, i % 3 ? 1 : 2]);
  function drawTower() {
    const c = tw; c.setTransform(2, 0, 0, 2, 0, 0); c.clearRect(0, 0, 220, 640);
    for (const s of SK) { c.globalAlpha = 0.3 + 0.3 * Math.sin(clock * 1.5 + s[0]); rect(c, s[0], s[1], s[2], s[2], '#f7ecd0'); } c.globalAlpha = 1;
    rect(c, 108, 14, 4, 60, '#d9a945'); rect(c, 102, 48, 16, 30, '#b98a38'); rect(c, 84, 70, 52, 12, '#d9a945');
    if (save.top || Math.sin(clock * 3) > 0) RT.disc(c, 110, 13, 4, '#e0564f');
    const FH = 52;
    for (let i = N - 1; i >= 0; i--) {
      const w = 176 - Math.floor((i + 1) / 3) * 22, x = 110 - w / 2, y = 82 + (N - 1 - i) * FH, done = save.stars[i], open = i < save.open;
      rect(c, x, y, w, FH, '#234e4b'); rect(c, x, y, 4, FH, '#356b66'); rect(c, x + w - 4, y, 4, FH, '#173734'); rect(c, x - 3, y + FH - 5, w + 6, 5, '#d9a945');
      const n = Math.floor((w - 44) / 2 / 18);
      for (let s = 0; s < 2; s++) for (let k = 0; k < n; k++) { const wx = s ? 110 + 20 + k * 18 : 110 - 20 - 12 - k * 18; rect(c, wx, y + 10, 12, 26, done ? floors[i].color : open ? '#8fa08a' : '#12302d'); if (done) rect(c, wx, y + 10, 12, 4, '#fff3c4'); rect(c, wx + 5, y + 10, 2, 26, '#234e4b'); }
    }
    rect(c, 96, 82, 28, N * FH, '#0a1c1c'); rect(c, 109, 70, 2, 12 + Math.max(0, (N - 1 - car) * FH), '#8b6424');
    const cy = 82 + (N - 1 - car) * FH; rect(c, 97, cy + 4, 26, 42, '#d9a945'); rect(c, 100, cy + 9, 20, 34, '#fff3c4'); RT.sprite(c, RT.PIP[0], 110, cy + 29, 1.5);
    for (let i = 0; i < N; i++) text(c, i + 1, 12, 82 + (N - 1 - i) * FH + 18, 2, i === at ? '#ffe07a' : '#4f7c77', 'c');
    rect(c, 0, 82 + N * FH, 220, 38, '#0a1c1c'); rect(c, 0, 82 + N * FH, 220, 3, '#d9a945'); text(c, 'RETRO TOWER', 110, 82 + N * FH + 13, 2, '#d9a945', 'c');
  }

  /* ---------- loop ---------- */
  const DT = 1 / 60;
  function tick() {
    if (paused || !game) return;
    flash = Math.max(0, flash - DT);
    if (mode === 'ready') { timer -= DT; if (timer <= 0) { mode = 'play'; RT.endStep(); } }
    else if (mode === 'play' || mode === 'roof') { game.update(DT); fx.update(DT); RT.endStep(); }
    else if (mode === 'won' || mode === 'lost') { fx.update(DT); timer -= DT; if (timer <= 0) { const w = mode === 'won'; mode = 'menu'; w ? cleared() : failed(); } }
  }
  const HEART = ['.rr.rr.', 'rrrrrrr', 'rrrrrrr', '.rrrrr.', '..rrr..', '...r...'];
  function draw() {
    const c = ctx; c.setTransform(2, 0, 0, 2, 0, 0);
    if (!game) return rect(c, 0, 0, W, H, '#0a1416');
    c.save(); if (fx.shake > 0) c.translate(RT.rand(-1, 1) * fx.shake, RT.rand(-1, 1) * fx.shake);
    game.draw(c); fx.draw(c); c.restore();
    if (flash > 0) { c.globalAlpha = flash * 1.6; rect(c, 0, 0, W, H, '#c8323c'); c.globalAlpha = 1; }
    if (mode === 'roof') { text(c, 'YOU MADE IT!', 240, 76, 5, '#ffe07a', 'c'); text(c, 'TOTAL ' + totalScore(), 240, 130, 3, '#fff6e0', 'c'); return; }
    rect(c, 0, 0, W, TOP, '#120f16'); rect(c, 0, TOP - 2, W, 2, '#d9a945');
    text(c, score, 10, 10, 2, '#fff6e0'); text(c, game.hud ? game.hud() : '', 240, 10, 2, '#ffe07a', 'c');
    for (let i = 0; i < lives; i++) RT.sprite(c, HEART, 468 - i * 18, 16, 2);
    const banner = (a, b, col) => { c.globalAlpha = 0.82; rect(c, 0, 264, W, 112, '#120f16'); c.globalAlpha = 1; rect(c, 0, 264, W, 3, col); rect(c, 0, 373, W, 3, col); text(c, a, 240, 288, 5, col, 'c'); text(c, b, 240, 340, 2, '#fff6e0', 'c'); };
    if (mode === 'ready') banner('READY?', floors[at].name, '#ffe07a');
    if (mode === 'won') banner('FLOOR CLEAR', `SCORE ${score}`, '#ffe07a');
    if (mode === 'lost') banner('OUT OF LIVES', `SCORE ${score}`, '#e0564f');
  }
  let last = 0, acc = 0;
  function frame(t) {
    requestAnimationFrame(frame);
    const d = Math.min(0.1, (t - last) / 1000 || 0); last = t; clock += d;
    if (!RT.dbg.hold) { acc += d; while (acc >= DT) { acc -= DT; tick(); } }
    draw(); drawTower();
  }
  // Used for play-testing from the console.
  RT.dbg = { hold: false, tick, draw, get s() { return { mode, at, lives, score, paused, busy }; }, get game() { return game; }, play(i) { at = car = i; needle(); enter(); mode = 'play'; }, ride, enter };
  needle(); title(); requestAnimationFrame(frame);
})();
