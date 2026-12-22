/* GAMES: horizontal print run through three worlds, each with its own inks and its own toy */
(() => {
  const { $, $$, RM, TOUCH, clamp, lerp, DPR, Sound } = MP;

  /* shared canvas helper */
  function stage(el) {
    const cv = el.querySelector('canvas'), ctx = cv.getContext('2d');
    const S = { cv, ctx, W: 0, H: 0, dpr: 1, px: -1, py: -1, inside: false, down: false };
    const fit = () => { S.dpr = DPR(); S.W = cv.clientWidth; S.H = cv.clientHeight; cv.width = S.W * S.dpr; cv.height = S.H * S.dpr; S.onFit?.(); };
    const loc = e => { const r = cv.getBoundingClientRect(); S.px = e.clientX - r.left; S.py = e.clientY - r.top; };
    cv.addEventListener('pointermove', e => { loc(e); S.inside = true; });
    cv.addEventListener('pointerleave', () => { S.inside = false; S.down = false; });
    cv.addEventListener('pointerdown', e => { loc(e); S.inside = true; S.down = true; S.onDown?.(e); });
    addEventListener('pointerup', () => { S.down = false; });
    addEventListener('resize', fit);
    S.fit = fit; fit();
    return S;
  }

  /* ================= 01 MOTHLIGHT ================= */
  function moth(el) {
    const S = stage(el), { ctx } = S;
    const Y = '#FFE14A', TE = '#2EC4B6', BG = '#0D1A3A', PA = '#F3EEE3';
    const moths = Array.from({ length: RM ? 40 : 110 }, () => ({ x: Math.random() * 1400, y: Math.random() * 800, vx: 0, vy: 0, ph: Math.random() * 6, s: .6 + Math.random() * .8 }));
    const rain = Array.from({ length: 90 }, () => ({ x: Math.random(), y: Math.random(), l: .02 + Math.random() * .04, v: .6 + Math.random() * .6 }));
    const lamp = { x: 0, y: 0, flash: 0 }; let beamPat = null, t = 0, bolt = 0, boltPts = [], beam = 0;
    S.onDown = () => {
      lamp.flash = 1; Sound.tone(880, .3, 'sine', .2, -500); Sound.noise(.15, 4000, .1);
      moths.forEach(m => { const dx = m.x - lamp.x, dy = m.y - lamp.y, d = Math.hypot(dx, dy) + 1; m.vx += dx / d * 520; m.vy += dy / d * 520; });
    };
    function tick(dt) {
      t += dt; const { W, H } = S;
      const tx = S.inside ? S.px : W * (.62 + .18 * Math.sin(t * .35)), ty = S.inside ? S.py : H * (.42 + .16 * Math.sin(t * .6));
      lamp.x = lerp(lamp.x || tx, tx, .18); lamp.y = lerp(lamp.y || ty, ty, .18); lamp.flash *= Math.pow(.05, dt);
      if (!RM && Math.random() < dt * .08) { bolt = 1; const bx = W * (.3 + Math.random() * .6); boltPts = [[bx, 0]]; let y = 0, x = bx; while (y < H * .7) { y += 30 + Math.random() * 50; x += (Math.random() - .5) * 80; boltPts.push([x, y]); } Sound.noise(.6, 300, .25); }
      bolt *= Math.pow(.004, dt); beam += dt * .9;
      moths.forEach((m, i) => {
        const dx = lamp.x - m.x, dy = lamp.y - m.y, d = Math.hypot(dx, dy) + 1;
        const orbit = 60 + (i % 7) * 14;
        const pull = (d - orbit) / d * 6;
        m.vx += (dx * pull + -dy / d * 140) * dt + Math.sin(t * 3 + m.ph) * 30 * dt * 10;
        m.vy += (dy * pull + dx / d * 140) * dt + Math.cos(t * 2.4 + m.ph) * 30 * dt * 10;
        m.vx *= .94; m.vy *= .94; m.x += m.vx * dt; m.y += m.vy * dt;
      });
      draw();
    }
    function draw() {
      const { W, H, dpr } = S, horizon = H * (W < 900 ? .8 : .9);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = BG; ctx.fillRect(0, 0, W, H);
      if (bolt > .3) { ctx.fillStyle = `rgba(243,238,227,${(bolt - .3) * .35})`; ctx.fillRect(0, 0, W, H); }
      // lighthouse beam (halftone wedge)
      const lhx = W * .86, lhy = horizon - Math.min(H * .42, 330);
      const ang = Math.sin(beam) * .9 + Math.PI;
      ctx.save(); ctx.beginPath(); ctx.moveTo(lhx, lhy); ctx.arc(lhx, lhy, W * 1.2, ang - .12, ang + .12); ctx.closePath(); ctx.clip();
      if (!beamPat) { const k = document.createElement('canvas'); k.width = k.height = 16; const x = k.getContext('2d'); x.fillStyle = Y; x.beginPath(); x.arc(8, 8, 3.2, 0, 7); x.fill(); beamPat = ctx.createPattern(k, 'repeat'); }
      ctx.fillStyle = beamPat; ctx.globalAlpha = .8; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1; ctx.restore();
      // cursor light: halftone glow
      halftone(lamp.x, lamp.y, 230 + lamp.flash * 260, Y, 13, 1);
      // rain
      ctx.strokeStyle = TE; ctx.globalAlpha = .45; ctx.lineWidth = 1.3; ctx.beginPath();
      rain.forEach(r => { r.y += r.v * .016; if (r.y > 1) { r.y = 0; r.x = Math.random(); } const x = r.x * W, y = r.y * H; ctx.moveTo(x, y); ctx.lineTo(x - r.l * H * .4, y + r.l * H); });
      ctx.stroke(); ctx.globalAlpha = 1;
      // lightning bolt
      if (bolt > .05) { ctx.strokeStyle = PA; ctx.globalAlpha = bolt; ctx.lineWidth = 3; ctx.beginPath(); boltPts.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.stroke(); ctx.strokeStyle = Y; ctx.translate(4, 3); ctx.stroke(); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.globalAlpha = 1; }
      // lighthouse
      const tw = Math.min(70, W * .05), th = horizon - lhy;
      ctx.fillStyle = PA; ctx.beginPath(); ctx.moveTo(lhx - tw * .55, horizon); ctx.lineTo(lhx - tw * .35, lhy + 20); ctx.lineTo(lhx + tw * .35, lhy + 20); ctx.lineTo(lhx + tw * .55, horizon); ctx.fill();
      ctx.fillStyle = TE; for (let i = 0; i < 4; i++) { const y0 = lhy + 30 + i * th / 4.3, y1 = y0 + th / 9; const w0 = tw * (.35 + .2 * (y0 - lhy) / th), w1 = tw * (.35 + .2 * (y1 - lhy) / th); ctx.beginPath(); ctx.moveTo(lhx - w0, y0); ctx.lineTo(lhx + w0, y0); ctx.lineTo(lhx + w1, y1); ctx.lineTo(lhx - w1, y1); ctx.fill(); }
      ctx.fillStyle = Y; ctx.fillRect(lhx - tw * .3, lhy - 4, tw * .6, 24); ctx.fillStyle = PA; ctx.beginPath(); ctx.moveTo(lhx - tw * .45, lhy - 4); ctx.lineTo(lhx, lhy - 34); ctx.lineTo(lhx + tw * .45, lhy - 4); ctx.fill();
      // sea: layered waves
      [[TE, .55, 0], [BG, 1, 14], [TE, .3, 28], [BG, 1, 44]].forEach(([c, a, o], k) => {
        ctx.fillStyle = c; ctx.globalAlpha = a; ctx.beginPath(); ctx.moveTo(0, H);
        for (let x = 0; x <= W + 20; x += 20) ctx.lineTo(x, horizon + o + Math.sin(x * .012 + t * (1.4 + k * .3) + k) * (8 + k * 2) + Math.sin(x * .031 - t * 2) * 4);
        ctx.lineTo(W, H); ctx.fill();
      });
      ctx.globalAlpha = 1;
      // moths
      moths.forEach(m => {
        const f = Math.abs(Math.sin(t * 22 + m.ph)) * .9 + .1, s = 5 * m.s, a = Math.atan2(m.vy, m.vx);
        ctx.save(); ctx.translate(m.x, m.y); ctx.rotate(a);
        ctx.fillStyle = PA; ctx.beginPath(); ctx.moveTo(s, 0); ctx.lineTo(-s, -s * 1.8 * f); ctx.lineTo(-s * .3, 0); ctx.lineTo(-s, s * 1.8 * f); ctx.closePath(); ctx.fill();
        ctx.fillStyle = Y; ctx.fillRect(-s * .6, -1, s * 1.6, 2);
        ctx.restore();
      });
    }
    function halftone(cx, cy, R, c, cell, k, wedge) {
      const spr = MP.dot(c);
      const x0 = Math.max(0, cx - R), x1 = Math.min(S.W, cx + R), y0 = Math.max(0, cy - R), y1 = Math.min(S.H, cy + R);
      for (let y = Math.floor(y0 / cell) * cell; y < y1; y += cell) for (let x = Math.floor(x0 / cell) * cell + ((y / cell) % 2) * cell / 2; x < x1; x += cell) {
        const d = Math.hypot(x - cx, y - cy) / R; if (d >= 1) continue;
        const r = cell * .5 * Math.pow(1 - d, wedge ? .6 : 1.3) * k; if (r < .4) continue;
        ctx.drawImage(spr, x - r, y - r, r * 2, r * 2);
      }
    }
    return tick;
  }

  /* ================= 02 SOURDOUGH UPRISING ================= */
  function dough(el) {
    const S = stage(el), { ctx } = S;
    const OR = '#FF6A2B', BU = '#7A2E3A', BG = '#F6E4C6', PA = '#FFF8EC';
    const N = 56, pts = Array.from({ length: N }, () => ({ r: 1, v: 0 }));
    const lines = ['Mąka dla mas!', 'Drożdże to korporacja.', 'Nie jestem chlebem. Jestem RUCHEM.', 'Dziś bułka, jutro piekarnia, pojutrze ŚWIAT.', 'Karm mnie o 7:00, 13:00 i 19:00. Albo poniesiesz konsekwencje.', 'Piekarnik do ludu!', 'Gluten łączy, nie dzieli.'];
    const angry = ['Nie ugniataj mnie, obywatelu!', 'To jest represja!', 'Zapamiętam to.'];
    const bubbleEl = el.querySelector('.dough-bubble');
    const flour = Array.from({ length: 50 }, () => ({ x: Math.random(), y: Math.random(), s: 1 + Math.random() * 2.5, v: .01 + Math.random() * .03 }));
    let texPat = null, R = 1, Rt = 1, feeds = 0, irr = 0, t = 0, talk = 0, li = 0, bubT;
    const bubbles = [];
    const say = txt => { bubbleEl.textContent = txt; bubbleEl.classList.add('on'); talk = 1.4; clearTimeout(bubT); bubT = setTimeout(() => bubbleEl.classList.remove('on'), 2600); };
    const C = () => ({ x: S.W * (S.W < 900 ? .5 : .66), y: S.H * (S.W < 900 ? .62 : .6), R0: Math.min(S.W, S.H) * (S.W < 900 ? .24 : .22) });
    S.onDown = () => {
      const c = C(), d = Math.hypot(S.px - c.x, S.py - c.y);
      if (d > c.R0 * R * 1.4) return;
      feeds++; Rt = Math.min(1.35, Rt + .05);
      pts.forEach((p, i) => p.v += .5 + Math.sin(i) * .2);
      for (let i = 0; i < 6; i++) bubbles.push({ a: Math.random() * 6.28, d: Math.random() * .7, y: 0, s: 4 + Math.random() * 10 });
      Sound.pop(); Sound.tone(200, .2, 'sine', .2, -60, .05);
      say(feeds === 1 ? 'Dziękuję, towarzyszu. Pamiętam dobro.' : lines[li++ % lines.length]);
    };
    function tick(dt) {
      t += dt; R = lerp(R, Rt, .06);
      const c = C(), R0 = c.R0 * R;
      const pa = Math.atan2(S.py - c.y, S.px - c.x), pd = Math.hypot(S.px - c.x, S.py - c.y);
      let kneading = 0;
      // ponytail: explicit Euler, stabilised with 4 substeps + clamped radius
      for (let sub = 0, h = dt / 4; sub < 4; sub++) pts.forEach((p, i) => {
        const a = i / N * Math.PI * 2;
        const prev = pts[(i + N - 1) % N].r, next = pts[(i + 1) % N].r;
        let target = 1 + .025 * Math.sin(a * 3 + t * 1.6) + .02 * Math.sin(a * 5 - t * 2.1);
        if (a > .15 * Math.PI && a < .85 * Math.PI) target *= .92; // flat bottom on the board
        p.v += ((target - p.r) * 60 + (prev + next - 2 * p.r) * 40) * h;
        if (S.inside && !TOUCH) {
          const da = Math.abs(((a - pa + Math.PI * 3) % (Math.PI * 2)) - Math.PI);
          if (da < .5 && pd < R0 * p.r + 24) { const lim = Math.max(.6, (pd - 18) / R0); if (p.r > lim) { p.r = lerp(p.r, lim, (1 - da * 2) * .3); p.v *= .7; kneading = 1; } }
        }
        p.v *= Math.pow(.05, h); p.r = clamp(p.r + p.v * h, .5, 1.5);
      });
      if (kneading) { irr = Math.min(1, irr + dt * .8); if (irr > .85 && talk <= 0) { say(angry[(Math.random() * angry.length) | 0]); Sound.sad(); } }
      else irr = Math.max(0, irr - dt * .3);
      talk -= dt;
      bubbles.forEach(b => b.y += dt * .35); while (bubbles.length && bubbles[0].y > 1) bubbles.shift();
      if (Math.random() < dt * .8) bubbles.push({ a: Math.random() * 6.28, d: Math.random() * .7, y: 0, s: 3 + Math.random() * 6 });
      draw(c, R0);
    }
    function path(c, R0, ox = 0, oy = 0) {
      ctx.beginPath();
      pts.forEach((p, i) => { const a = i / N * Math.PI * 2, x = c.x + ox + Math.cos(a) * R0 * p.r * 1.12, y = c.y + oy + Math.sin(a) * R0 * p.r * .92; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); });
      ctx.closePath();
    }
    function draw(c, R0) {
      const { W, H, dpr } = S;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = BG; ctx.fillRect(0, 0, W, H);
      // big sun-burst of halftone stripes = propaganda poster
      ctx.save(); ctx.translate(c.x, c.y - R0 * .2); ctx.rotate(t * .05);
      ctx.fillStyle = OR; ctx.globalAlpha = .16;
      for (let i = 0; i < 18; i++) { ctx.rotate(Math.PI * 2 / 18); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.max(W, H), -60); ctx.lineTo(Math.max(W, H), 60); ctx.fill(); }
      ctx.restore(); ctx.globalAlpha = 1;
      // board
      const by = c.y + R0 * .82;
      ctx.fillStyle = BU; ctx.fillRect(c.x - R0 * 1.5, by, R0 * 3, 18); ctx.globalAlpha = .4; ctx.fillRect(c.x - R0 * 1.35, by + 18, R0 * 2.7, 10); ctx.globalAlpha = 1;
      // flag on a toothpick
      const fx = c.x + R0 * .35, fy = c.y - R0 * .78 * pts[Math.round(N * .82) % N].r;
      ctx.strokeStyle = BU; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(fx, fy + 10); ctx.lineTo(fx + 8, fy - R0 * .7); ctx.stroke();
      ctx.fillStyle = OR; ctx.beginPath(); const fx0 = fx + 8, fy0 = fy - R0 * .7;
      for (let i = 0; i <= 10; i++) ctx.lineTo(fx0 + i * R0 * .05, fy0 + Math.sin(t * 6 - i * .7) * 4 * i / 10);
      for (let i = 10; i >= 0; i--) ctx.lineTo(fx0 + i * R0 * .05, fy0 + R0 * .3 + Math.sin(t * 6 - i * .7) * 4 * i / 10);
      ctx.fill();
      ctx.fillStyle = PA; ctx.font = `900 ${R0 * .22}px Anybody`; ctx.fillText('Z', fx0 + R0 * .17, fy0 + R0 * .23);
      // dough: two plates
      ctx.fillStyle = BU; path(c, R0, -7, 6); ctx.fill();
      ctx.fillStyle = OR; path(c, R0, 3, -2); ctx.fill();
      // bubbles inside
      ctx.save(); path(c, R0); ctx.clip();
      if (!texPat) { const k = document.createElement('canvas'); k.width = k.height = 18; const x = k.getContext('2d'); x.fillStyle = PA; [[4, 4], [13, 13]].forEach(([a, b]) => { x.beginPath(); x.arc(a, b, 1.5, 0, 7); x.fill(); }); texPat = ctx.createPattern(k, 'repeat'); }
      ctx.fillStyle = texPat; ctx.globalAlpha = .5; ctx.fillRect(c.x - R0 * 1.3, c.y - R0 * 1.1, R0 * 2.6, R0 * 1.1); ctx.globalAlpha = 1; ctx.strokeStyle = BU; ctx.lineWidth = 2;
      bubbles.forEach(b => { const x = c.x + Math.cos(b.a) * R0 * b.d, y = c.y + R0 * .6 - b.y * R0 * 1.6; ctx.beginPath(); ctx.arc(x, y, b.s * (1 - b.y * .5), 0, 7); ctx.stroke(); });
      ctx.restore();
      // face
      const ex = c.x, ey = c.y - R0 * .1, look = { x: clamp((S.px - ex) / 300, -1, 1), y: clamp((S.py - ey) / 300, -1, 1) };
      if (!S.inside) { look.x = Math.sin(t * .7) * .6; look.y = 0; }
      [-1, 1].forEach(s => {
        const x = ex + s * R0 * .28;
        ctx.fillStyle = PA; ctx.beginPath(); ctx.ellipse(x, ey, R0 * .13, R0 * .16, 0, 0, 7); ctx.fill();
        ctx.fillStyle = BU; ctx.beginPath(); ctx.arc(x + look.x * R0 * .05, ey + look.y * R0 * .06, R0 * .065, 0, 7); ctx.fill();
        ctx.strokeStyle = BU; ctx.lineWidth = R0 * .045; ctx.lineCap = 'round'; ctx.beginPath();
        const tilt = irr * .45 * s;
        ctx.moveTo(x - R0 * .12, ey - R0 * .24 - tilt * -R0 * .2 * -1 + (s > 0 ? irr * R0 * .06 : 0)); ctx.lineTo(x + R0 * .12, ey - R0 * .24 + (s < 0 ? irr * R0 * .06 : 0)); ctx.stroke();
      });
      ctx.fillStyle = BU; ctx.beginPath();
      const mo = talk > 0 ? Math.abs(Math.sin(t * 14)) * R0 * .08 : R0 * .015;
      if (irr > .4) ctx.ellipse(ex, ey + R0 * .3, R0 * .12, R0 * .03 + mo, 0, 0, 7); else ctx.ellipse(ex, ey + R0 * .28, R0 * .08, R0 * .02 + mo, 0, 0, Math.PI);
      ctx.fill();
      // flour dust
      ctx.fillStyle = PA; flour.forEach(f => { f.y -= f.v * .016; if (f.y < 0) { f.y = 1; f.x = Math.random(); } ctx.globalAlpha = .7; ctx.beginPath(); ctx.arc(f.x * W + Math.sin(t + f.y * 9) * 10, f.y * H, f.s, 0, 7); ctx.fill(); });
      ctx.globalAlpha = 1;
      // counter stamp
      ctx.font = '500 12px "IBM Plex Mono"'; ctx.fillStyle = BU; ctx.fillText(`ZWOLENNICY: ${41207 + feeds * 113} · KARMIENIA: ${feeds}`, c.x - R0, by + 50);
    }
    return tick;
  }

  /* ================= 03 PAPER MOON MOTEL ================= */
  function moon(el) {
    const S = stage(el), { ctx } = S;
    const MI = '#63F2C6', LV = '#B79CFF', BG = '#24143F', PA = '#F1ECFF';
    const dreams = [
      'śni, że jest windą, która boi się wysokości.', 'śni o rybach, które zdają maturę.', 'śni, że Ziemia zapomniała do niego zadzwonić.',
      'śni zapach babcinych naleśników w zerowej grawitacji.', 'śni, że jest ostatnim pociągiem do domu.', 'śni, że Księżyc jest z papieru i ktoś zaraz przewróci kartkę.',
      'śni ciszę. Bardzo głośną.', 'śni, że recepcjonista to trzy koty w jednym płaszczu.', 'śni o morzu, którego nikt jeszcze nie wymyślił.', 'nie śni. Pokój jest wolny. Zostaniesz na noc?'
    ];
    const windows = dreams.map((d, i) => ({ room: (i < 5 ? 101 : 196) + i, d, lit: Math.random() < .3, seen: false, hov: 0, r: null }));
    const stars = Array.from({ length: 120 }, () => ({ x: Math.random(), y: Math.random() * .8, s: Math.random() * 1.6 + .3, p: Math.random() * 6, z: Math.random() }));
    const craters = Array.from({ length: 10 }, () => ({ lon: Math.random() * 6.28, lat: (Math.random() - .5) * 2.4, r: .12 + Math.random() * .3 }));
    const sprite = MP.dot;
    const dreamEl = el.querySelector('.dream'), roomEl = el.querySelector('.dream__room'), txtEl = el.querySelector('.dream__txt'), countEl = el.querySelector('.dream__count b');
    let t = 0, rot = 0, rotV = .08, L = { x: -.4, y: -.5 }, shoot = null, dragX = null, dT;
    const geo = () => {
      const m = S.W < 900;
      const R = Math.min(S.W * (m ? .62 : .34), S.H * (m ? .5 : .5));
      return { cx: S.W * (m ? .5 : .68), cy: S.H * (m ? .98 : .92) + R * (m ? .1 : .25), R };
    };
    S.onDown = e => {
      dragX = S.px;
      const w = windows.find(w => w.r && S.px > w.r[0] && S.px < w.r[0] + w.r[2] && S.py > w.r[1] && S.py < w.r[1] + w.r[3]);
      if (!w) return;
      w.lit = !w.lit || !w.seen; w.lit = true; w.seen = true;
      roomEl.textContent = `Pokój ${w.room}`; txtEl.textContent = `Gość ${w.d}`;
      dreamEl.classList.add('on'); clearTimeout(dT); dT = setTimeout(() => dreamEl.classList.remove('on'), 4200);
      const n = windows.filter(w => w.seen).length; countEl.textContent = n;
      Sound.tone(392 + n * 40, .35, 'sine', .18); Sound.tone(587 + n * 40, .5, 'triangle', .08, 0, .08);
      if (n === windows.length) MP.toast('Wszystkie sny odkryte. Recepcja daje Ci klucz do pokoju 000.', 4000);
    };
    S.cv.addEventListener('pointermove', () => { if (S.down && dragX !== null) { rotV += (S.px - dragX) * .0009; dragX = S.px; } });
    function tick(dt) {
      t += dt; rotV = lerp(rotV, .08, .02); rot += rotV * dt;
      const g = geo();
      const tx = S.inside ? (S.px - g.cx) / g.R : -.5 + Math.sin(t * .3) * .3, ty = S.inside ? (S.py - (g.cy - g.R * .4)) / g.R : -.6;
      L.x = lerp(L.x, clamp(tx, -1.4, 1.4), .08); L.y = lerp(L.y, clamp(ty, -1.4, 1.2), .08);
      if (!shoot && Math.random() < dt * .15) shoot = { x: Math.random() * S.W * .6, y: Math.random() * S.H * .3, t: 0 };
      if (shoot && (shoot.t += dt) > 1) shoot = null;
      draw(g);
    }
    function crater(nx, ny, nz) {
      // rotate normal around Y, look up craters by angular distance
      const c = Math.cos(rot), s = Math.sin(rot), x = nx * c + nz * s, z = -nx * s + nz * c;
      const lon = Math.atan2(x, z), lat = Math.asin(clamp(ny, -1, 1));
      let k = 0;
      for (const cr of craters) {
        let dl = Math.abs(((lon - cr.lon + Math.PI * 3) % (Math.PI * 2)) - Math.PI) * Math.cos(lat);
        const d = Math.hypot(dl, lat - cr.lat) / cr.r; if (d < 1) k = Math.max(k, d > .78 ? -.5 * (1 - (d - .78) / .22) : .6 * (1 - d * d));
      }
      return k;
    }
    function draw(g) {
      const { W, H, dpr } = S;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = BG; ctx.fillRect(0, 0, W, H);
      // stars with pointer parallax
      const ox = S.inside ? (S.px / W - .5) : 0, oy = S.inside ? (S.py / H - .5) : 0;
      stars.forEach(s => { const a = .4 + .6 * Math.abs(Math.sin(t * 1.5 + s.p)); ctx.fillStyle = s.z > .5 ? MI : LV; ctx.globalAlpha = a; ctx.beginPath(); ctx.arc(s.x * W - ox * 30 * s.z, s.y * H - oy * 20 * s.z, s.s, 0, 7); ctx.fill(); });
      ctx.globalAlpha = 1;
      if (shoot) { const p = shoot.t; ctx.strokeStyle = PA; ctx.globalAlpha = 1 - p; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(shoot.x + p * 300, shoot.y + p * 120); ctx.lineTo(shoot.x + p * 300 - 80, shoot.y + p * 120 - 32); ctx.stroke(); ctx.globalAlpha = 1; }
      // halftone moon: lit plate (mint) + shadow plate (lavender, offset grid)
      const { cx, cy, R } = g, cell = Math.max(10, R / 25);
      const ll = Math.hypot(L.x, L.y, .35), lx = L.x / ll, ly = L.y / ll, lz = .35 / ll;
      ctx.globalCompositeOperation = 'screen';
      // ponytail: one shading pass feeds both plates; dots are blitted sprites (one big multi-arc path rasterised at ~25ms/frame) (lit = mint, shadow = lavender offset half a cell)
      const sL = sprite(MI), sS = sprite(LV);
      for (let y = cy - R; y < Math.min(H + cell, cy + R); y += cell) for (let x = cx - R; x < cx + R; x += cell) {
        if (x < -cell || x > W + cell) continue;
        const nx = (x - cx) / R, ny = (y - cy) / R, q = nx * nx + ny * ny; if (q >= 1) continue;
        const nz = Math.sqrt(1 - q);
        let I = Math.max(0, nx * lx + ny * ly + nz * lz);
        I = clamp(Math.pow(I, 1.5) * (1 - crater(nx, ny, nz) * .9), 0, 1);
        let r = cell * .55 * Math.sqrt(I);
        if (r > .5) ctx.drawImage(sL, x - r, y - r, r * 2, r * 2);
        r = cell * .55 * Math.sqrt((1 - I) * .55 * (.4 + .6 * nz));
        if (r > .5) ctx.drawImage(sS, x + cell * .5 - r, y + cell * .5 - r, r * 2, r * 2);
      }
      ctx.globalCompositeOperation = 'source-over';
      // motel on the moon's horizon
      const bw = Math.min(R * .95, 420), bh = bw * .42, bx = cx - bw / 2, by = cy - R + 6 - bh;
      ctx.fillStyle = BG; ctx.fillRect(bx - 8, by, bw + 16, bh + 14);
      ctx.strokeStyle = LV; ctx.lineWidth = 2; ctx.strokeRect(bx, by, bw, bh);
      ctx.fillStyle = LV; ctx.fillRect(bx - 14, by - 8, bw + 28, 10);
      const cols = 5, ww = bw / cols * .58, wh = bh / 2 * .52;
      windows.forEach((w, i) => {
        const col = i % 5, row = (i / 5) | 0;
        const x = bx + (col + .5) * bw / cols - ww / 2, y = by + bh - (row + .5) * bh / 2 - wh / 2 - (row ? 0 : 0);
        w.r = [x, y, ww, wh];
        const hov = S.inside && S.px > x && S.px < x + ww && S.py > y && S.py < y + wh;
        w.hov = lerp(w.hov, hov ? 1 : 0, .25);
        ctx.fillStyle = w.lit ? MI : '#3a2560'; ctx.fillRect(x - w.hov * 3, y - w.hov * 3, ww + w.hov * 6, wh + w.hov * 6);
        if (w.lit) { ctx.fillStyle = BG; ctx.globalAlpha = .35; ctx.fillRect(x + ww * .45, y, 2, wh); ctx.fillRect(x, y + wh * .5, ww, 2); ctx.globalAlpha = 1; }
        if (w.seen) { ctx.fillStyle = LV; ctx.fillRect(x, y + wh + 3, ww, 2); }
      });
      // neon sign
      const sx = bx + bw * .08, sy = by - 54, flick = Math.sin(t * 17) > -.92;
      ctx.strokeStyle = LV; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(sx + 20, sy + 40); ctx.lineTo(sx + 20, by - 8); ctx.moveTo(sx + bw * .5, sy + 40); ctx.lineTo(sx + bw * .5, by - 8); ctx.stroke();
      ctx.fillStyle = BG; ctx.fillRect(sx, sy, bw * .62, 40); ctx.strokeRect(sx, sy, bw * .62, 40);
      ctx.font = `900 ${Math.min(18, bw * .045)}px Anybody`; ctx.fontStretch = 'condensed'; ctx.fillStyle = flick ? LV : '#4b3477';
      ctx.fillText('PAPER MOON MOTEL', sx + 10, sy + 18);
      ctx.fillStyle = (Math.sin(t * 3) > 0) ? MI : '#2f4f47'; ctx.font = '500 10px "IBM Plex Mono"'; ctx.fillText(windows.some(w => !w.seen) ? 'WOLNE POKOJE' : 'KOMPLET', sx + 10, sy + 33);
    }
    return tick;
  }

  /* ================= wiring ================= */
  function init() {
    const worlds = $$('.world'), track = $('.games__track'), root = document.documentElement;
    const makers = { moth, dough, moon };
    worlds.forEach(w => { const tick = makers[w.dataset.world](w); MP.loop(w, dt => tick(RM ? dt * .4 : dt)); });

    // wishlist (persisted) with rubber stamp feedback
    const saved = JSON.parse(localStorage.getItem('mp-wish') || '[]');
    $$('.btn-wish').forEach(b => {
      const id = b.dataset.game, set = on => { b.setAttribute('aria-pressed', on); b.querySelector('.btn-wish__t').textContent = on ? 'Na liście życzeń ✓' : 'Dodaj do listy życzeń'; };
      set(saved.includes(id));
      b.addEventListener('click', () => {
        const list = JSON.parse(localStorage.getItem('mp-wish') || '[]'), on = !list.includes(id);
        localStorage.setItem('mp-wish', JSON.stringify(on ? [...list, id] : list.filter(x => x !== id)));
        set(on);
        if (on) {
          const s = document.createElement('span'); s.className = 'stamp'; s.textContent = 'Zapisane!'; b.closest('.world').appendChild(s);
          const r = b.getBoundingClientRect(), wr = b.closest('.world').getBoundingClientRect();
          gsap.set(s, { left: r.left - wr.left + r.width / 2, top: r.top - wr.top - 30 });
          gsap.fromTo(s, { scale: 2.6, opacity: 0, rotate: -30 }, { scale: 1, opacity: 1, rotate: -12, duration: .35, ease: 'back.out(3)' });
          gsap.to(s, { opacity: 0, y: -30, delay: 1.2, duration: .5, onComplete: () => s.remove() });
          Sound.tone(150, .12, 'square', .2, -60); Sound.chord();
        } else Sound.sad();
      });
    });

    // focus mode: hide text, give the whole frame to the toy
    let focused = null;
    const exit = () => { if (!focused) return; focused.classList.remove('is-focus'); focused = null; MP.lenis?.start(); };
    $$('.btn-enter').forEach(b => b.addEventListener('click', () => {
      const w = b.closest('.world'); focused = w; w.classList.add('is-focus'); MP.lenis?.stop(); Sound.whoosh();
      if (innerWidth < 900) w.scrollIntoView({ behavior: 'smooth' });
      w.querySelector('.world__exit').focus({ preventScroll: true });
    }));
    $$('.world__exit').forEach(b => b.addEventListener('click', exit));
    addEventListener('keydown', e => { if (e.key === 'Escape') exit(); });

    const swap = w => { if (root.classList.contains('cmyk')) return; const [a, b] = w.dataset.inks.split(','); gsap.to(root, { '--a': a, '--b': b, duration: .6 }); };
    const mm = gsap.matchMedia();
    mm.add({ desk: '(min-width: 901px)', rm: '(prefers-reduced-motion: reduce)' }, ctxm => {
      const { desk, rm } = ctxm.conditions;
      if (!desk) { worlds.forEach(w => ScrollTrigger.create({ trigger: w, start: 'top 50%', end: 'bottom 50%', onToggle: s => s.isActive && swap(w) })); return; }
      const dist = () => track.scrollWidth - innerWidth;
      const tween = gsap.to(track, { x: () => -dist(), ease: 'none', scrollTrigger: { trigger: '.games__pin', start: 'top top', end: () => '+=' + dist() * (rm ? 1 : 1.25), pin: true, scrub: rm ? true : .8, invalidateOnRefresh: true,
        onUpdate: s => { $('.games__progress b').style.width = s.progress * 100 + '%'; } } });
      worlds.forEach((w, i) => {
        ScrollTrigger.create({ trigger: w, containerAnimation: tween, start: 'left 50%', end: 'right 50%', onToggle: s => s.isActive && swap(w) });
        if (rm) return;
        const name = w.querySelectorAll('.world__name span');
        gsap.fromTo(name, { xPercent: i ? 60 : 0, fontStretch: i ? '150%' : '62%' }, { xPercent: 0, fontStretch: (k) => k === 1 ? '120%' : '62%', stagger: .05, ease: 'none', scrollTrigger: { trigger: w, containerAnimation: tween, start: 'left 100%', end: 'left 20%', scrub: true } });
        gsap.fromTo(w.querySelectorAll('.world__log,.world__desc,.world__meta,.world__actions,.dream__count'), { x: 160, opacity: 0 }, { x: 0, opacity: 1, stagger: .06, ease: 'none', scrollTrigger: { trigger: w, containerAnimation: tween, start: 'left 85%', end: 'left 25%', scrub: true } });
        // plate wipe: the incoming world is printed in with a skewed clip
        if (i) gsap.fromTo(w, { clipPath: 'polygon(30% 0, 100% 0, 100% 100%, 0% 100%)' }, { clipPath: 'polygon(0% 0, 100% 0, 100% 100%, 0% 100%)', ease: 'none', scrollTrigger: { trigger: w, containerAnimation: tween, start: 'left 100%', end: 'left 40%', scrub: true } });
      });
      // velocity skew = the paper "slips" in the printer
      const skew = gsap.quickTo('.world__name', 'skewX', { duration: .4, ease: 'power3' });
      ScrollTrigger.create({ trigger: '.games__pin', start: 'top bottom', end: 'bottom top', onUpdate: s => skew(clamp(s.getVelocity() / -250, -14, 14)) });
    });
    if (!RM) gsap.from('.gt-line', { yPercent: 100, rotate: 3, opacity: 0, stagger: .12, duration: 1, ease: 'expo.out', scrollTrigger: { trigger: '.games__intro', start: 'top 70%' } });
  }
  MP.initWorlds = init;
})();
