/* HERO: "Zachlap litery" — Blot, the ink-blob mascot, paints the misregistered wordmark.
   Click a letter = Blot jumps on it. Drag = slingshot. Scroll = the camera dives into Blot's pupil. */
(() => {
  const { $, $$, RM, TOUCH, clamp, lerp, DPR, Sound, INK, pointer } = MP;
  const hero = $('#hero'), cv = $('#heroCanvas'), ctx = cv.getContext('2d');
  const off = document.createElement('canvas'), octx = off.getContext('2d');
  const WORD = 'MISPRINT';
  const WORDS = ['PLASK!', 'CHLUP!', 'BLURP!', 'KLEKS!', 'PAC!', 'CIAP!', 'SPLOT!'];
  let W = 0, H = 0, dpr = 1, fs = 100, G = 2400, floorY = 0;
  let letters = [], splats = [], parts = [], texts = [], word = { x0: 0, y0: 0, x1: 0, y1: 0 };
  let col = { a: INK.a, b: INK.b }, pat = null;
  let shake = 0, T = 0, lastInput = 0, started = false;
  const st = { painted: 0, shots: 0, done: false, scroll: 0, snap: 0 };
  const mis = { ax: 0, ay: 0, bx: 0, by: 0 };
  const blot = { x: 0, y: 0, vx: 0, vy: 0, r: 30, mode: 'fly', on: -1, lx: 0, sq: 0, sqv: 0, blink: 0, nextBlink: 2, lookX: 0, lookY: 0, grin: 0, hopT: 0 };
  let aim = null;

  const ease = t => t * t * (3 - 2 * t);
  const sstep = (a, b, v) => ease(clamp((v - a) / (b - a), 0, 1));

  function readInks() {
    const cs = getComputedStyle(document.documentElement);
    col.a = cs.getPropertyValue('--a').trim() || INK.a;
    col.b = cs.getPropertyValue('--b').trim() || INK.b;
    if (!document.documentElement.classList.contains('cmyk')) col = { a: INK.a, b: INK.b };
    makePattern();
  }
  function makePattern() {
    const p = document.createElement('canvas'), s = 7, d = dpr;
    p.width = p.height = Math.round(s * d);
    const x = p.getContext('2d'); x.fillStyle = col.b;
    x.beginPath(); x.arc(p.width / 2, p.height / 2, 1.25 * d, 0, 7); x.fill();
    pat = ctx.createPattern(p, 'repeat');
    pat.setTransform(new DOMMatrix().scale(1 / d).rotate(15));
  }

  /* ---------- layout ---------- */
  function setFont(size) { ctx.font = `900 ${size}px Anybody`; ctx.fontStretch = W < 700 ? 'semi-condensed' : 'normal'; }
  function layout() {
    dpr = DPR(); W = hero.clientWidth; H = hero.clientHeight;
    cv.width = W * dpr; cv.height = H * dpr; off.width = cv.width; off.height = cv.height;
    const lines = W < 700 ? ['MIS', 'PRINT'] : [WORD];
    setFont(100);
    const gap = 2.5;
    const widthAt100 = Math.max(...lines.map(l => [...l].reduce((s, c) => s + ctx.measureText(c).width + gap, -gap)));
    fs = Math.min((W * (W < 700 ? .9 : .86)) / widthAt100 * 100, H * (lines.length > 1 ? .28 : .42));
    setFont(fs);
    const capH = ctx.measureText('M').actualBoundingBoxAscent;
    const lh = capH * 1.22, blockH = capH + lh * (lines.length - 1);
    const top = H * (W < 700 ? .5 : .47) - blockH / 2;
    const old = letters; letters = [];
    lines.forEach((line, li) => {
      const g = gap * fs / 100;
      const total = [...line].reduce((s, c) => s + ctx.measureText(c).width + g, -g);
      let x = (W - total) / 2; const base = top + capH + li * lh;
      [...line].forEach(ch => {
        const m = ctx.measureText(ch), i = letters.length, prev = old[i];
        letters.push({
          ch, i, hx: x, hy: base, aL: m.actualBoundingBoxLeft, aR: m.actualBoundingBoxRight, asc: m.actualBoundingBoxAscent, desc: Math.max(0, m.actualBoundingBoxDescent),
          ox: prev ? prev.ox : 0, oy: prev ? prev.oy : 0, rot: 0, vox: 0, voy: 0, vr: 0, lift: 0,
          painted: prev ? prev.painted : false, paint: prev ? prev.paint : 0, ix: 0, iy: 0, delay: 0
        });
        x += m.width + g;
      });
    });
    word.x0 = Math.min(...letters.map(l => l.hx - l.aL)); word.x1 = Math.max(...letters.map(l => l.hx + l.aR));
    word.y0 = top; word.y1 = top + blockH;
    blot.r = clamp(fs * .17, 16, 38);
    G = 2400 * clamp(H / 900, .7, 1.3);
    floorY = H - 18;
    makePattern();
    if (blot.mode === 'idle' && blot.on >= 0) snapToLetter();
  }
  const rect = l => ({ x0: l.hx + l.ox - l.aL, x1: l.hx + l.ox + l.aR, y0: l.hy + l.oy - l.asc, y1: l.hy + l.oy + l.desc });

  /* ---------- game logic ---------- */
  function intro() {
    letters.forEach((l, i) => { l.oy = -H - 100 - i * 60; l.voy = 0; l.delay = .1 + i * .07; });
    const m = letters[0], r = rect(m);
    blot.x = (r.x0 + r.x1) / 2; blot.y = -200; blot.vx = 0; blot.vy = 0; blot.mode = 'wait'; blot.hopT = 1.05;
    started = true;
  }
  function jumpTo(tx, ty) {
    if (st.scroll > .02) return;
    const dx = tx - blot.x, dy = ty - blot.y;
    const T = clamp(Math.hypot(dx, dy) / 1150, .36, .78);
    blot.vx = dx / T; blot.vy = dy / T - .5 * G * T;
    launch();
  }
  function launch() {
    blot.mode = 'fly'; blot.on = -1; blot.sq = -.35; st.shots++;
    Sound.tone(260, .14, 'sine', .25, 400); hud();
  }
  function land(i) {
    blot.mode = 'idle'; blot.on = i; blot.vx = blot.vy = 0; blot.sqv = 0; blot.sq = .42;
    if (i >= 0) { const l = letters[i]; blot.lx = blot.x - (l.hx + l.ox); }
    snapToLetter();
  }
  function snapToLetter() {
    if (blot.on < 0) { blot.y = floorY - blot.r * .86; return; }
    const l = letters[blot.on], r = rect(l);
    blot.x = l.hx + l.ox + blot.lx;
    blot.x = clamp(blot.x, r.x0 + 2, r.x1 - 2);
    blot.y = r.y0 - blot.r * .86 + l.lift;
  }
  function hit(l, cx, cy, speed) {
    const local = { x: cx - (l.hx + l.ox), y: cy - (l.hy + l.oy) };
    if (speed > 140) {
      l.voy += clamp(blot.vy * .12, -260, 260); l.vox += clamp(blot.vx * .08, -200, 200); l.vr += clamp(blot.vx * .0006, -1.2, 1.2) + (Math.random() - .5) * .6;
      addSplat(l.i, local.x, local.y, speed);
      burst(cx, cy, speed);
      shake = Math.min(14, shake + speed / 160);
      Sound.splat();
      if (!l.painted || Math.random() < .5) texts.push({ x: cx, y: cy - blot.r, s: WORDS[(Math.random() * WORDS.length) | 0], t: 0, rot: (Math.random() - .5) * .5, c: Math.random() < .5 ? col.a : col.b });
    }
    if (!l.painted) {
      l.painted = true; l.ix = local.x; l.iy = local.y; l.paint = 0; st.painted++; blot.grin = 1;
      Sound.tone(500 + st.painted * 90, .18, 'triangle', .18, 200, .05);
      hud(true);
      if (st.painted === letters.length) complete();
    }
  }
  function addSplat(li, x, y, speed) {
    splats.push({ li, x, y, r: blot.r * (.55 + Math.min(speed, 1600) / 1600 * .8), seed: Math.random() * 10, c: Math.random() < .7 ? col.a : col.b, t: 0, drip: 8 + Math.random() * 30 });
    if (splats.length > 70) splats.shift();
  }
  function burst(x, y, speed, n = 14, big = 1) {
    for (let i = 0; i < n * (RM ? .4 : 1); i++) {
      const a = Math.random() * Math.PI * 2, v = (120 + Math.random() * 420) * Math.min(1.4, speed / 700 + .4) * big;
      parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 260, r: 2 + Math.random() * 6 * big, c: Math.random() < .6 ? col.a : col.b, t: 0, life: .6 + Math.random() * .6 });
    }
  }
  function complete() {
    st.done = true;
    Sound.chord();
    burst(W / 2, word.y0 + (word.y1 - word.y0) / 2, 1400, 90, 1.6);
    texts.push({ x: W / 2, y: word.y0 - 30, s: 'WYDRUK IDEALNY!', t: -.2, rot: -.06, c: col.a, big: true });
    gsap.to(st, { snap: 1, duration: .5, ease: 'back.out(2)', onComplete: () => gsap.to(st, { snap: 0, duration: 1.4, delay: 2.4, ease: 'elastic.out(1,.4)' }) });
    const best = +localStorage.getItem('mp-best') || 0;
    if (!best || st.shots < best) localStorage.setItem('mp-best', st.shots);
    MP.unlockBlot?.('Ukończona minigra');
    setTimeout(() => MP.toast(`Wydruk idealny w ${st.shots} ${st.shots === 1 ? 'skoku' : 'skokach'}. W zespole odblokowała się tajna postać.`, 4600), 600);
    hud();
  }
  function reset() {
    letters.forEach((l, i) => { l.painted = false; gsap.to(l, { paint: 0, duration: .4, delay: i * .05 }); l.voy -= 300; });
    splats.forEach(s => gsap.to(s, { r: 0, duration: .5, delay: Math.random() * .3 }));
    setTimeout(() => (splats = []), 900);
    st.painted = 0; st.shots = 0; st.done = false; Sound.whoosh(); hud();
  }

  /* ---------- HUD ---------- */
  const hudEl = $('.hud'), dots = $$('.hud__dots li'), nEl = $('.hud__n'), shotsEl = $('.hud__shots b'), resetBtn = $('.hud__reset');
  function hud(pop) {
    dots.forEach((d, i) => d.classList.toggle('on', i < st.painted));
    nEl.textContent = st.painted; shotsEl.textContent = st.shots;
    hudEl.classList.toggle('done', st.done); resetBtn.hidden = !st.done;
    if (pop && !RM) gsap.fromTo(nEl, { scale: 1.8, rotate: -12 }, { scale: 1, rotate: 0, duration: .6, ease: 'elastic.out(1,.4)' });
  }
  resetBtn.addEventListener('click', reset);

  /* ---------- input ---------- */
  const local = e => { const r = cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  let down = null;
  cv.addEventListener('pointerdown', e => {
    if (st.scroll > .02 || !started) return;
    Sound.ctx?.resume();
    down = { ...local(e), id: e.pointerId, touch: e.pointerType !== 'mouse' };
    lastInput = T;
  });
  cv.addEventListener('pointermove', e => {
    const p = local(e);
    if (down && !down.touch && Math.hypot(p.x - down.x, p.y - down.y) > 14) {
      if (!aim) { cv.setPointerCapture(e.pointerId); MP.setCursorLabel('Puść!'); }
      aim = { sx: down.x, sy: down.y, x: p.x, y: p.y };
    }
    if (!down) {
      const over = letterAt(p.x, p.y, 10);
      MP.setCursorLabel(over ? 'Skacz' : (Math.hypot(p.x - blot.x, p.y - blot.y) < blot.r * 2 ? 'Ciągnij' : ''));
    }
  });
  const end = e => {
    if (!down) return;
    const p = local(e);
    if (aim) {
      const k = 6.2; let vx = (aim.sx - aim.x) * k, vy = (aim.sy - aim.y) * k;
      const sp = Math.hypot(vx, vy), max = 2300; if (sp > max) { vx *= max / sp; vy *= max / sp; }
      blot.vx = vx; blot.vy = vy; launch(); aim = null; MP.setCursorLabel('');
    } else if (e.type === 'pointerup') {
      const l = letterAt(p.x, p.y, 16);
      if (l) { const r = rect(l); jumpTo(clamp(p.x, r.x0 + blot.r * .4, r.x1 - blot.r * .4), r.y0 - blot.r); }
      else { jumpTo(p.x, Math.min(p.y, floorY - blot.r)); ripple(p.x, p.y); }
    }
    down = null;
  };
  cv.addEventListener('pointerup', end);
  cv.addEventListener('pointercancel', () => { down = null; aim = null; });
  function letterAt(x, y, pad) {
    return letters.find(l => { const r = rect(l); return x > r.x0 - pad && x < r.x1 + pad && y > r.y0 - pad && y < r.y1 + pad; });
  }
  const ripples = [];
  const ripple = (x, y) => ripples.push({ x, y, t: 0 });

  /* ---------- simulation ---------- */
  function step(dt) {
    T += dt;
    // letters: springs + hover lift
    letters.forEach(l => {
      if (l.delay > 0) { l.delay -= dt; return; }
      const r = rect(l);
      const hov = !TOUCH && st.scroll < .02 && pointer.x > r.x0 && pointer.x < r.x1 && pointer.y - hero.getBoundingClientRect().top > r.y0 - 40 && pointer.y - hero.getBoundingClientRect().top < r.y1;
      l.lift = lerp(l.lift, hov ? -fs * .05 : 0, .2);
      const k = 170, c = 11;
      l.vox += (-k * l.ox - c * l.vox) * dt; l.voy += (-k * l.oy - c * l.voy) * dt; l.vr += (-k * l.rot - c * l.vr) * dt;
      l.ox += l.vox * dt; l.oy += l.voy * dt; l.rot += l.vr * dt;
      if (l.painted && l.paint < 1) l.paint = Math.min(1, l.paint + dt * 2.4);
    });
    // blot
    const b = blot;
    b.sqv += (-260 * b.sq - 14 * b.sqv) * dt; b.sq += b.sqv * dt;
    b.grin = Math.max(0, b.grin - dt * 1.2);
    if ((b.nextBlink -= dt) < 0) { b.blink = 1; b.nextBlink = 2 + Math.random() * 3.5; }
    b.blink = Math.max(0, b.blink - dt * 7);
    if (b.mode === 'wait') { if ((b.hopT -= dt) <= 0) { b.mode = 'fly'; b.vy = 300; } return; }
    if (b.mode === 'idle') {
      snapToLetter();
      if (b.on >= 0) { const l = letters[b.on], r = rect(l); if (b.x < r.x0 - 1 || b.x > r.x1 + 1) b.mode = 'fly'; }
      if (st.scroll < .02 && T - lastInput > 5 && (b.hopT -= dt) < 0) { b.hopT = 2.6 + Math.random() * 2; b.vy = -520; b.vx = (Math.random() - .5) * 120; b.mode = 'fly'; b.on = -1; }
    }
    if (b.mode !== 'fly') return;
    if (st.scroll > .02) { b.vx *= .9; }
    b.vy += G * dt; b.x += b.vx * dt; b.y += b.vy * dt;
    if (b.x < b.r) { b.x = b.r; b.vx = Math.abs(b.vx) * .6; }
    if (b.x > W - b.r) { b.x = W - b.r; b.vx = -Math.abs(b.vx) * .6; }
    if (b.y < -H) { b.y = -H; b.vy = Math.abs(b.vy) * .2; }
    for (const l of letters) {
      if (l.delay > 0) continue;
      const r = rect(l);
      const cx = clamp(b.x, r.x0, r.x1), cy = clamp(b.y, r.y0, r.y1);
      let dx = b.x - cx, dy = b.y - cy, d = Math.hypot(dx, dy);
      if (d >= b.r) continue;
      let nx, ny;
      if (d < .001) { nx = 0; ny = -1; b.y = r.y0 - b.r; } else { nx = dx / d; ny = dy / d; b.x += nx * (b.r - d); b.y += ny * (b.r - d); }
      const vn = b.vx * nx + b.vy * ny;
      if (vn < 0) {
        const speed = -vn;
        hit(l, cx, cy, speed);
        if (ny < -.6 && speed < 1500) { land(l.i); return; }
        b.vx -= 1.5 * vn * nx; b.vy -= 1.5 * vn * ny; b.sq = .3; b.sqv = 0;
      }
    }
    if (b.y > floorY - b.r) {
      b.y = floorY - b.r;
      if (b.vy > 140) { addSplat(-1, b.x, floorY, b.vy); burst(b.x, floorY, b.vy, 6); Sound.splat(); shake = Math.min(10, shake + b.vy / 300); }
      if (Math.abs(b.vy) < 650) land(-1); else { b.vy = -b.vy * .4; b.vx *= .7; b.sq = .4; }
    }
  }
  function stepFx(dt) {
    parts.forEach(p => { p.t += dt; p.vy += G * .7 * dt; p.x += p.vx * dt; p.y += p.vy * dt; });
    parts = parts.filter(p => p.t < p.life);
    texts.forEach(t => t.t += dt); texts = texts.filter(t => t.t < (t.big ? 2.4 : 1));
    ripples.forEach(r => r.t += dt); while (ripples.length && ripples[0].t > .8) ripples.shift();
    splats.forEach(s => s.t += dt);
    shake *= Math.pow(.02, dt);
    const tA = st.done ? 0 : 1;
    const snap = 1 - st.snap;
    const base = fs * .028 * snap * tA + fs * .012;
    mis.ax = lerp(mis.ax, (base + pointer.nx * fs * .025) * snap, .12);
    mis.ay = lerp(mis.ay, (base * .6 + pointer.ny * fs * .02) * snap, .12);
    mis.bx = lerp(mis.bx, (-base * .3 - pointer.nx * fs * .012) * snap, .12);
    mis.by = lerp(mis.by, (-pointer.ny * fs * .01) * snap, .12);
  }

  /* ---------- drawing ---------- */
  function letterXform(l, s) {
    // scroll choreography: letters drift apart, tilt, misregister wildly
    const cx = W / 2, spread = sstep(0, .55, s);
    const dx = (l.hx - cx) * spread * .9, dy = Math.sin(l.i * 1.7) * spread * H * .25 - spread * H * .05;
    return { x: l.hx + l.ox + dx, y: l.hy + l.oy + l.lift + dy, rot: l.rot + (l.i % 2 ? 1 : -1) * spread * .35 };
  }
  function drawWord(plate) {
    const s = st.scroll, ex = sstep(0, .5, s) * fs * .35;
    const ox = plate === 'a' ? mis.ax + ex : mis.bx - ex, oy = plate === 'a' ? mis.ay + ex * .5 : mis.by - ex * .4;
    setFont(fs); ctx.textBaseline = 'alphabetic';
    letters.forEach(l => {
      if (l.delay > 0 && l.oy < -H) return;
      const f = letterXform(l, s);
      ctx.save(); ctx.translate(f.x + ox + (l.aR - l.aL) / 2, f.y + oy - l.asc / 2); ctx.rotate(f.rot); ctx.translate(-(l.aR - l.aL) / 2, l.asc / 2);
      if (plate === 'b') {
        if (l.paint < 1) {
          ctx.fillStyle = pat; ctx.fillText(l.ch, 0, 0);
          ctx.lineWidth = Math.max(1.5, fs * .012); ctx.strokeStyle = col.b; ctx.strokeText(l.ch, 0, 0);
        }
        if (l.paint > 0) { ctx.globalAlpha = l.paint; ctx.fillStyle = col.b; ctx.fillText(l.ch, 0, 0); ctx.globalAlpha = 1; }
      } else if (l.paint > 0) {
        if (l.paint >= 1) { ctx.fillStyle = col.a; ctx.fillText(l.ch, 0, 0); }
        else {
          // ink flood from impact point, clipped to the glyph via offscreen compositing
          octx.setTransform(1, 0, 0, 1, 0, 0); octx.clearRect(0, 0, off.width, off.height);
          octx.setTransform(ctx.getTransform());
          octx.font = ctx.font; octx.fontStretch = ctx.fontStretch; octx.fillStyle = col.a; octx.fillText(l.ch, 0, 0);
          octx.globalCompositeOperation = 'destination-in';
          octx.beginPath(); octx.arc(l.ix, l.iy, (l.paint * l.paint) * fs * 1.6, 0, 7); octx.fill();
          octx.globalCompositeOperation = 'source-over';
          ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(off, 0, 0); ctx.restore();
        }
      }
      ctx.restore();
    });
  }
  function drawSplats() {
    splats.forEach(s => {
      let x = s.x, y = s.y, rot = 0;
      if (s.li >= 0) { const l = letters[s.li]; if (!l) return; const f = letterXform(l, st.scroll); x += f.x; y += f.y; rot = f.rot; }
      const g = Math.min(1, s.t * 9), r = s.r * (.3 + .7 * (1 - Math.pow(1 - g, 3)));
      ctx.fillStyle = s.c; ctx.globalAlpha = .9;
      MP.blobPath(ctx, x, y, r, s.seed, 7); ctx.fill();
      const dl = Math.min(s.drip, s.t * 30);
      if (s.li >= 0 && dl > 1) { ctx.fillRect(x - r * .12, y, r * .24, r * .5 + dl); ctx.beginPath(); ctx.arc(x, y + r * .5 + dl, r * .16, 0, 7); ctx.fill(); }
      ctx.globalAlpha = 1;
    });
  }
  function blotBody(x, y, r, sx, sy) {
    ctx.beginPath();
    for (let i = 0; i <= 36; i++) {
      const a = i / 36 * Math.PI * 2, k = 1 + .05 * Math.sin(a * 3 + T * 2.2) + .035 * Math.sin(a * 5 - T * 3.1);
      let px = Math.cos(a) * r * k, py = Math.sin(a) * r * k;
      if (py > 0) { py *= .86; px *= 1.06; }
      i ? ctx.lineTo(x + px * sx, y + py * sy) : ctx.moveTo(x + px * sx, y + py * sy);
    }
    ctx.closePath();
  }
  function eyeGeom(i) {
    const b = blot, sp = Math.hypot(b.vx, b.vy), str = b.mode === 'fly' ? Math.min(.28, sp / 4500) : 0;
    const sx = 1 + b.sq * .5 - str * .2, sy = 1 - b.sq * .45 + str;
    return { x: b.x + (i ? .3 : -.3) * b.r * sx, y: b.y - .16 * b.r * sy, rx: .2 * b.r, ry: .26 * b.r * sy, sx, sy };
  }
  function drawBlot(zoomZ) {
    const b = blot, { sx, sy } = eyeGeom(0);
    ctx.globalCompositeOperation = 'multiply';
    ctx.fillStyle = col.b; blotBody(b.x - b.r * .08, b.y - b.r * .05, b.r, sx, sy); ctx.fill();
    ctx.fillStyle = col.a; blotBody(b.x + b.r * .08, b.y + b.r * .04, b.r, sx, sy); ctx.fill();
    // little drip under body when idle
    if (b.mode === 'idle') { const d = (Math.sin(T * 1.4) * .5 + .5) * b.r * .25; ctx.fillRect(b.x + b.r * .3, b.y + b.r * .6, b.r * .12, d); ctx.beginPath(); ctx.arc(b.x + b.r * .36, b.y + b.r * .6 + d, b.r * .1, 0, 7); ctx.fill(); }
    ctx.globalCompositeOperation = 'source-over';
    // eyes look at cursor (or camera when zooming, or along velocity)
    const rr = hero.getBoundingClientRect();
    let lx = pointer.x - rr.left - b.x, ly = pointer.y - rr.top - b.y;
    if (b.mode === 'fly') { lx = b.vx; ly = b.vy; }
    const ll = Math.hypot(lx, ly) || 1, m = Math.min(1, ll / 200);
    b.lookX = lerp(b.lookX, lx / ll * m * (1 - zoomZ), .2); b.lookY = lerp(b.lookY, ly / ll * m * (1 - zoomZ), .2);
    const blink = zoomZ > 0 ? 1 : 1 - Math.sin(b.blink * Math.PI) * .92;
    for (let i = 0; i < 2; i++) {
      const e = eyeGeom(i), wid = 1 + zoomZ * .25;
      ctx.fillStyle = INK.paper; ctx.beginPath(); ctx.ellipse(e.x, e.y, e.rx * wid, e.ry * blink * wid, 0, 0, 7); ctx.fill();
      if (blink > .3) {
        const px = e.x + b.lookX * e.rx * .45, py = e.y + b.lookY * e.ry * .4 * blink;
        ctx.fillStyle = INK.night; ctx.beginPath(); ctx.ellipse(px, py, e.rx * .55, e.rx * .55 * Math.min(1, blink * 1.3), 0, 0, 7); ctx.fill();
        ctx.fillStyle = INK.paper; ctx.beginPath(); ctx.arc(px - e.rx * .2, py - e.rx * .22, e.rx * .14, 0, 7); ctx.fill();
      }
    }
    // mouth
    ctx.strokeStyle = INK.night; ctx.lineWidth = Math.max(1.5, b.r * .07); ctx.lineCap = 'round';
    ctx.beginPath();
    if (b.mode === 'fly') { ctx.fillStyle = INK.night; ctx.ellipse(b.x, b.y + b.r * .22, b.r * .09, b.r * .12, 0, 0, 7); ctx.fill(); }
    else { const g = .1 + b.grin * .22; ctx.moveTo(b.x - b.r * .18, b.y + b.r * .18); ctx.quadraticCurveTo(b.x, b.y + b.r * (.18 + g), b.x + b.r * .18, b.y + b.r * .18); ctx.stroke(); }
  }
  function drawAim() {
    if (!aim) return;
    const k = 6.2; let vx = (aim.sx - aim.x) * k, vy = (aim.sy - aim.y) * k;
    const sp = Math.hypot(vx, vy); if (sp > 2300) { vx *= 2300 / sp; vy *= 2300 / sp; }
    let x = blot.x, y = blot.y;
    ctx.fillStyle = col.a;
    for (let i = 0; i < 26; i++) {
      const dt = .028; vy += G * dt; x += vx * dt; y += vy * dt;
      if (i % 2) continue;
      ctx.globalAlpha = 1 - i / 26; ctx.beginPath(); ctx.arc(x, y, 4.5 - i * .14, 0, 7); ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.strokeStyle = col.b; ctx.setLineDash([4, 5]); ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(blot.x, blot.y); ctx.lineTo(blot.x - (aim.sx - aim.x), blot.y - (aim.sy - aim.y)); ctx.stroke(); ctx.setLineDash([]);
  }
  function drawMarks(s) {
    // registration targets + slug line, like a real print sheet
    const a = 1 - sstep(0, .3, s); if (a <= 0) return;
    ctx.globalAlpha = a; ctx.lineWidth = 1.2;
    const m = Math.max(28, fs * .25);
    [[word.x0 - m, word.y0 - m], [word.x1 + m, word.y0 - m], [word.x0 - m, word.y1 + m], [word.x1 + m, word.y1 + m]].forEach(([x, y], i) => {
      [[col.b, mis.bx, mis.by], [col.a, mis.ax * .6, mis.ay * .6]].forEach(([c, ox, oy]) => {
        ctx.strokeStyle = c; ctx.beginPath(); ctx.arc(x + ox, y + oy, 9, 0, 7);
        ctx.moveTo(x + ox - 16, y + oy); ctx.lineTo(x + ox + 16, y + oy); ctx.moveTo(x + ox, y + oy - 16); ctx.lineTo(x + ox, y + oy + 16); ctx.stroke();
      });
    });
    ctx.fillStyle = INK.ink; ctx.font = '500 10px "IBM Plex Mono"'; ctx.fontStretch = 'normal';
    ctx.fillText(`MISPRINT / ARKUSZ 01 / BĘBNY: A+B / ${st.painted}/8`, word.x0 - m + 22, word.y1 + m + 4);
    ctx.globalAlpha = 1;
  }
  function drawFx() {
    parts.forEach(p => { ctx.fillStyle = p.c; ctx.globalAlpha = 1 - p.t / p.life; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill(); });
    ctx.globalAlpha = 1;
    ripples.forEach(r => { ctx.strokeStyle = col.b; ctx.globalAlpha = 1 - r.t / .8; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(r.x, r.y, 6 + r.t * 90, 0, 7); ctx.stroke(); });
    ctx.globalAlpha = 1;
    texts.forEach(t => {
      if (t.t < 0) return;
      const sz = (t.big ? fs * .32 : clamp(fs * .2, 22, 46)), p = Math.min(1, t.t * 6);
      const sc = t.big ? .6 + .4 * (1 - Math.pow(1 - p, 3)) + Math.sin(Math.min(1, t.t * 3) * Math.PI) * .2 : .4 + .6 * p + Math.sin(p * Math.PI) * .3;
      ctx.save(); ctx.translate(t.x, t.y - t.t * (t.big ? 10 : 60)); ctx.rotate(t.rot); ctx.scale(sc, sc);
      ctx.globalAlpha = 1 - Math.max(0, (t.t - (t.big ? 1.8 : .55)) / .45);
      ctx.font = `900 ${sz}px Anybody`; ctx.fontStretch = 'condensed'; ctx.textAlign = 'center';
      ctx.fillStyle = INK.paper; ctx.lineWidth = sz * .16; ctx.strokeStyle = INK.paper; ctx.strokeText(t.s, 0, 0);
      ctx.globalCompositeOperation = 'multiply';
      ctx.fillStyle = col.b; ctx.fillText(t.s, -sz * .04, -sz * .03);
      ctx.fillStyle = t.c === col.b ? col.a : t.c; ctx.fillText(t.s, sz * .04, sz * .03);
      ctx.restore(); ctx.textAlign = 'left'; ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    });
  }
  function drawHint() {
    if (st.shots > 0 || st.scroll > .02 || T - lastInput < 4 || blot.mode !== 'idle' || T < 3) return;
    const txt = TOUCH ? 'Stuknij literę!' : 'Kliknij literę!';
    ctx.font = '500 12px "IBM Plex Mono"'; ctx.fontStretch = 'normal';
    const w = ctx.measureText(txt).width + 20, x = blot.x - w / 2, y = blot.y - blot.r * 2.4 - 26 + Math.sin(T * 3) * 3;
    ctx.fillStyle = col.a; ctx.fillRect(x + 4, y + 4, w, 28);
    ctx.fillStyle = INK.paper; ctx.strokeStyle = INK.ink; ctx.lineWidth = 1.5; ctx.fillRect(x, y, w, 28); ctx.strokeRect(x, y, w, 28);
    ctx.beginPath(); ctx.moveTo(blot.x - 6, y + 28); ctx.lineTo(blot.x, y + 37); ctx.lineTo(blot.x + 6, y + 28); ctx.fill(); ctx.stroke();
    ctx.fillStyle = INK.ink; ctx.fillText(txt.toUpperCase(), x + 10, y + 18);
  }

  function render() {
    const s = st.scroll, z = sstep(.12, 1, s);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    // camera: dive into Blot's right pupil
    const e = eyeGeom(1), px = e.x + blot.lookX * e.rx * .45, py = e.y;
    const Smax = Math.hypot(W, H) / (e.rx * .55) * .75;
    const S = Math.exp(Math.log(Smax) * Math.pow(z, 2.4));
    const k = sstep(0, .6, z), cx = lerp(px, W / 2, k), cy = lerp(py, H / 2, k);
    const shx = (Math.random() - .5) * shake, shy = (Math.random() - .5) * shake;
    ctx.translate(cx + shx, cy + shy); ctx.scale(S, S); ctx.translate(-px, -py);
    ctx.globalCompositeOperation = 'multiply';
    drawMarks(s);
    drawWord('b'); drawWord('a');
    drawSplats();
    ctx.globalCompositeOperation = 'source-over';
    drawFx();
    drawBlot(z);
    drawAim();
    drawHint();
    if (z > .9) { ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.globalAlpha = (z - .9) / .1; ctx.fillStyle = INK.night; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1; }
  }

  function init() {
    layout(); readInks(); intro(); hud();
    addEventListener('resize', () => { layout(); });
    MP.on('cmyk', readInks);
    MP.on('sneeze', () => { if (st.scroll < .02) { blot.vy = -900; blot.vx = (Math.random() - .5) * 600; blot.mode = 'fly'; blot.on = -1; } });
    MP.loop(hero, dt => { step(dt); stepFx(dt); render(); });

    if (!RM) {
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: hero, start: 'top top', end: '+=150%', pin: true, scrub: true,
          onUpdate: self => { st.scroll = self.progress; },
        }
      });
      tl.to('.hero__ui', { opacity: 0, y: -40, duration: .15, ease: 'none' }, 0)
        .to({}, { duration: .85 });
      gsap.from('.hero__claim', { y: 40, opacity: 0, duration: 1, delay: .3, ease: 'expo.out' });
      gsap.from('.hud', { y: 60, rotate: 4, opacity: 0, duration: 1, delay: .5, ease: 'expo.out' });
      gsap.from('.hero__eyebrow span', { y: -20, opacity: 0, stagger: .08, duration: .7, delay: .2, ease: 'back.out(2)' });
    }
  }
  MP.initHero = init;
  MP.heroState = st;
})();
