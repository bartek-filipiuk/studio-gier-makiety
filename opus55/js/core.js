/* MISPRINT core: utils, sound, cursor, smooth scroll, menu, chrome, secrets */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const TOUCH = matchMedia('(pointer: coarse)').matches;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const DPR = () => Math.min(window.devicePixelRatio || 1, 1.75);
  const INK = { paper: '#F3EEE3', ink: '#1A1726', night: '#140F33', a: '#FF3D9A', b: '#2A45E8', y: '#FFD23F' };

  /* ---------- sound: synthesized, opt-in ---------- */
  const Sound = {
    on: false, ctx: null, master: null,
    ensure() {
      if (this.ctx) return true;
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      this.ctx = new AC();
      this.master = this.ctx.createGain(); this.master.gain.value = 0.32;
      this.master.connect(this.ctx.destination);
      return true;
    },
    tone(f = 440, d = .12, type = 'square', vol = .15, slide = 0, delay = 0) {
      if (!this.on || !this.ensure()) return;
      const t = this.ctx.currentTime + delay, o = this.ctx.createOscillator(), g = this.ctx.createGain();
      o.type = type; o.frequency.setValueAtTime(f, t);
      if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, f + slide), t + d);
      g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + d);
      o.connect(g); g.connect(this.master); o.start(t); o.stop(t + d + .02);
    },
    noise(d = .2, freq = 900, vol = .3) {
      if (!this.on || !this.ensure()) return;
      const c = this.ctx, len = Math.floor(c.sampleRate * d), buf = c.createBuffer(1, len, c.sampleRate), ch = buf.getChannelData(0);
      for (let i = 0; i < len; i++) ch[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2);
      const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
      f.type = 'lowpass'; f.frequency.value = freq; g.gain.value = vol;
      s.buffer = buf; s.connect(f); f.connect(g); g.connect(this.master); s.start();
    },
    splat() { this.noise(.22, 700, .45); this.tone(180, .16, 'sine', .35, -120); },
    pop() { this.tone(520, .09, 'triangle', .2, 500); },
    blip(f = 880) { this.tone(f, .05, 'square', .06); },
    whoosh() { this.noise(.4, 2400, .12); },
    chord() { [523, 659, 784, 1046, 1318].forEach((f, i) => this.tone(f, .6, 'triangle', .12, 0, i * .07)); },
    sad() { this.tone(330, .25, 'sawtooth', .07, -150); },
  };

  /* ---------- toast ---------- */
  let toastT;
  const toast = (msg, ms = 3200) => {
    const el = $('.toast'); el.textContent = msg; el.classList.add('on');
    clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('on'), ms);
  };

  /* ---------- paper grain (generated once) ---------- */
  function makeGrain() {
    const c = document.createElement('canvas'); c.width = c.height = 180;
    const x = c.getContext('2d'), d = x.createImageData(180, 180);
    for (let i = 0; i < d.data.length; i += 4) {
      const v = 128 + (Math.random() - .5) * 255 * (Math.random() < .08 ? 1.6 : .7);
      d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255;
    }
    x.putImageData(d, 0, 0);
    $('.grain').style.backgroundImage = `url(${c.toDataURL()})`;
    if (!RM) gsap.to('.grain', { x: 'random(-60,60)', y: 'random(-60,60)', duration: .12, ease: 'steps(1)', repeat: -1, repeatRefresh: true });
  }

  /* ---------- custom cursor: two plates with different lag ---------- */
  const pointer = { x: innerWidth / 2, y: innerHeight / 2, nx: 0, ny: 0, down: false };
  addEventListener('pointermove', e => {
    pointer.x = e.clientX; pointer.y = e.clientY;
    pointer.nx = e.clientX / innerWidth * 2 - 1; pointer.ny = e.clientY / innerHeight * 2 - 1;
  }, { passive: true });
  function initCursor() {
    if (TOUCH) return;
    document.documentElement.classList.add('has-cursor');
    const el = $('.cursor'), A = $('.cursor__a'), B = $('.cursor__b'), L = $('.cursor__label');
    const pa = { x: pointer.x, y: pointer.y }, pb = { x: pointer.x, y: pointer.y };
    gsap.ticker.add(() => {
      pa.x = lerp(pa.x, pointer.x, .55); pa.y = lerp(pa.y, pointer.y, .55);
      pb.x = lerp(pb.x, pointer.x, .2); pb.y = lerp(pb.y, pointer.y, .2);
      A.style.transform = `translate(${pa.x}px,${pa.y}px)`;
      B.style.transform = `translate(${pb.x}px,${pb.y}px)`;
      L.style.transform = `translate(${pa.x}px,${pa.y}px)`;
    });
    const sel = 'a,button,input,textarea,label,[data-cursor],.slot,.hero__canvas,.world__cv,.lab__cv,.sleeper';
    document.addEventListener('pointerover', e => {
      const t = e.target.closest(sel);
      el.classList.toggle('is-hover', !!t && !t.matches('canvas'));
      L.textContent = t ? (t.dataset.cursor || '') : '';
    });
    addEventListener('pointerdown', () => el.classList.add('is-down'));
    addEventListener('pointerup', () => el.classList.remove('is-down'));
  }
  const setCursorLabel = txt => { const L = $('.cursor__label'), el = $('.cursor'); L.textContent = txt || ''; el.classList.toggle('is-hover', !!txt); };

  /* ---------- splat overlay (sneeze secret + global feedback) ---------- */
  const SPL = { cv: null, ctx: null, list: [], raf: 0 };
  function blobPath(ctx, x, y, r, seed, spikes = 9) {
    ctx.beginPath();
    for (let i = 0; i <= 40; i++) {
      const a = i / 40 * Math.PI * 2;
      const k = 1 + .25 * Math.sin(a * spikes + seed) + .12 * Math.sin(a * 3 + seed * 2.3);
      const px = x + Math.cos(a) * r * k, py = y + Math.sin(a) * r * k;
      i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
    }
    ctx.closePath();
  }
  function splatScreen(n = 14, x, y) {
    if (!SPL.cv) {
      SPL.cv = $('.splat-layer'); SPL.ctx = SPL.cv.getContext('2d');
    }
    const d = DPR(); SPL.cv.width = innerWidth * d; SPL.cv.height = innerHeight * d; SPL.ctx.setTransform(d, 0, 0, d, 0, 0);
    const css = getComputedStyle(document.documentElement);
    const cols = [css.getPropertyValue('--a').trim(), css.getPropertyValue('--b').trim()];
    for (let i = 0; i < n; i++) {
      SPL.list.push({
        x: x ?? Math.random() * innerWidth, y: y ?? Math.random() * innerHeight,
        tx: Math.random() * innerWidth, ty: Math.random() * innerHeight,
        r: 20 + Math.random() * 70, seed: Math.random() * 10, c: cols[i % 2], life: 1, t: 0,
        drips: Array.from({ length: 3 }, () => ({ a: Math.random() * Math.PI, l: 0, max: 30 + Math.random() * 120 }))
      });
    }
    if (!SPL.raf) SPL.raf = requestAnimationFrame(tickSplat);
  }
  function tickSplat() {
    const { ctx, list } = SPL;
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    ctx.globalCompositeOperation = 'multiply';
    for (const s of list) {
      s.t += 1 / 60;
      const fly = Math.min(1, s.t / .25), e = 1 - Math.pow(1 - fly, 3);
      const x = lerp(s.x, s.tx, e), y = lerp(s.y, s.ty, e);
      if (s.t > 2.2) s.life -= .02;
      ctx.globalAlpha = Math.max(0, s.life) * .92; ctx.fillStyle = s.c;
      blobPath(ctx, x, y, s.r * (fly < 1 ? .3 + e * .7 : 1), s.seed); ctx.fill();
      if (fly >= 1) for (const dr of s.drips) {
        dr.l = Math.min(dr.max, dr.l + 1.2);
        const dx = x + Math.cos(dr.a) * s.r * .6;
        ctx.fillRect(dx - 3, y, 6, s.r * .4 + dr.l); ctx.beginPath(); ctx.arc(dx, y + s.r * .4 + dr.l, 6, 0, 7); ctx.fill();
      }
    }
    SPL.list = list.filter(s => s.life > 0);
    if (SPL.list.length) SPL.raf = requestAnimationFrame(tickSplat);
    else { ctx.clearRect(0, 0, innerWidth, innerHeight); SPL.raf = 0; }
  }

  /* ---------- smooth scroll ---------- */
  let lenis = null;
  function initScroll() {
    gsap.registerPlugin(ScrollTrigger);
    if (!RM && window.Lenis) {
      lenis = new Lenis({ lerp: .1, smoothWheel: true, syncTouch: false });
      lenis.on('scroll', ScrollTrigger.update);
      gsap.ticker.add(t => lenis.raf(t * 1000));
      gsap.ticker.lagSmoothing(0);
    }
  }
  const scrollTo = (target, opts = {}) => {
    if (lenis) lenis.scrollTo(target, { duration: 1.6, ...opts });
    else (typeof target === 'number' ? scrollTo_(target) : $(target)?.scrollIntoView({ behavior: RM ? 'auto' : 'smooth' }));
  };
  const scrollTo_ = y => window.scrollTo({ top: y, behavior: RM ? 'auto' : 'smooth' });

  /* ---------- menu ---------- */
  function initMenu() {
    const btn = $('.burger'), menu = $('#menu'), sheet = $('.menu__sheet'), items = $$('.menu__list em');
    let open = false, tl;
    const set = v => {
      open = v; btn.setAttribute('aria-expanded', v);
      Sound.tone(v ? 300 : 500, .12, 'triangle', .12, v ? 300 : -200);
      tl?.kill();
      if (v) {
        menu.hidden = false; lenis?.stop();
        tl = gsap.timeline()
          .fromTo(sheet, { clipPath: 'inset(0 0 100% 0)' }, { clipPath: 'inset(0 0 0% 0)', duration: .7, ease: 'expo.inOut' })
          .fromTo(items, { yPercent: 110, rotate: 6, fontStretch: '50%' }, { yPercent: 0, rotate: 0, fontStretch: '70%', duration: .8, stagger: .05, ease: 'back.out(1.6)' }, '-=.35');
        items[0].closest('a').focus({ preventScroll: true });
      } else {
        tl = gsap.timeline({ onComplete: () => { menu.hidden = true; lenis?.start(); } })
          .to(sheet, { clipPath: 'inset(100% 0 0% 0)', duration: .55, ease: 'expo.inOut' });
      }
    };
    btn.addEventListener('click', () => set(!open));
    $$('.menu__list a').forEach(a => a.addEventListener('click', e => {
      e.preventDefault(); set(false); setTimeout(() => scrollTo(a.getAttribute('href')), 250);
    }));
    addEventListener('keydown', e => { if (e.key === 'Escape' && open) set(false); });
  }

  /* ---------- sheet indicator + ink drum swaps ---------- */
  function initChrome() {
    const n = $('.sheet__n'), t = $('.sheet__t'), root = document.documentElement;
    $$('main section[data-sheet]').forEach(sec => {
      ScrollTrigger.create({
        trigger: sec, start: 'top 55%', end: 'bottom 55%',
        onToggle: s => {
          if (!s.isActive) return;
          if (n.textContent !== sec.dataset.sheet) {
            gsap.fromTo(n, { yPercent: -80, opacity: 0 }, { yPercent: 0, opacity: 1, duration: .4, ease: 'back.out(3)' });
            Sound.blip(1200);
          }
          n.textContent = sec.dataset.sheet; t.textContent = sec.dataset.title;
          const [a, b] = (sec.dataset.inks || '').split(',');
          if (a && !root.classList.contains('cmyk')) gsap.to(root, { '--a': a, '--b': b, duration: .8, ease: 'power2.out' });
        }
      });
    });
    ScrollTrigger.create({
      trigger: '#studio .manifest', start: 'top 50%', endTrigger: '#studio .rules', end: 'bottom 30%',
      onToggle: s => root.classList.toggle('on-dark', s.isActive)
    });
    $('.logo').addEventListener('click', e => { e.preventDefault(); scrollTo(0, { duration: 2.2 }); });
  }

  /* ---------- sound toggle ---------- */
  function initSound() {
    const b = $('.sound'), l = $('.sound__label');
    b.addEventListener('click', () => {
      Sound.on = !Sound.on; Sound.ensure(); Sound.ctx?.resume();
      b.setAttribute('aria-pressed', Sound.on); l.textContent = Sound.on ? 'Dźwięk: wł.' : 'Dźwięk: wył.';
      if (Sound.on) Sound.chord();
    });
    document.addEventListener('pointerdown', e => {
      if (e.target.closest('button,a,.chip,.slot,label')) Sound.blip(660 + Math.random() * 300);
    });
  }

  /* ---------- secrets ---------- */
  function initSecrets() {
    const konami = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'];
    let ki = 0, typed = '';
    addEventListener('keydown', e => {
      if (e.target.matches?.('input,textarea')) return;
      const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      ki = k === konami[ki] ? ki + 1 : (k === konami[0] ? 1 : 0);
      if (ki === konami.length) { ki = 0; toggleCMYK(); }
      typed = (typed + (e.key.length === 1 ? e.key.toLowerCase() : '')).slice(-4);
      if (typed === 'blot') { typed = ''; sneeze(); }
    });
    let clicks = 0, ct;
    $('.logo').addEventListener('click', () => {
      clicks++; clearTimeout(ct); ct = setTimeout(() => clicks = 0, 1200);
      if (clicks >= 5) { clicks = 0; sneeze(); }
    });
    $('.secret-mark').addEventListener('click', () => {
      toggleCMYK();
    });
    console.log('%cMISPRINT', 'font:900 48px sans-serif;color:#2A45E8;text-shadow:4px 4px 0 #FF3D9A');
    console.log('%cCzytasz konsolę? Szukamy kogoś takiego. hej@misprint.studio — temat: „Znalazłem/am konsolę”.\nSekrety: konami, wpisz „blot”, 5× logo.', 'font:13px monospace;color:#1A1726');
  }
  function sneeze() {
    Sound.noise(.5, 3000, .3); Sound.splat();
    splatScreen(16);
    toast('A‑PSIK! Blot kichnął farbą. Spokojnie, zejdzie samo.');
    MP.emit('sneeze');
  }
  function toggleCMYK() {
    const r = document.documentElement, on = r.classList.toggle('cmyk');
    if (on) r.style.removeProperty('--a'), r.style.removeProperty('--b');
    Sound.chord(); splatScreen(8);
    toast(on ? 'Tryb OFFSET odblokowany. Cztery bębny! Blot jest pod wrażeniem.' : 'Wracamy do risografii. Dwa bębny, jak Pan Bóg przykazał.');
    MP.unlockBlot?.('Tryb OFFSET');
    MP.emit('cmyk', on);
  }

  /* ---------- loader ---------- */
  function runLoader(ready) {
    const pct = $('.loader__pct'), plates = $$('.loader__plate');
    const st = { p: 0 };
    if (RM) { $('.loader').remove(); document.body.classList.remove('is-loading'); return ready(); }
    gsap.set(plates[0], { x: -26, y: 18, rotate: -8 }); gsap.set(plates[1], { x: 24, y: -14, rotate: 6 }); gsap.set(plates[2], { x: -8, y: -24 });
    const tl = gsap.timeline();
    tl.to(st, { p: 100, duration: 1.1, ease: 'power2.inOut', onUpdate: () => pct.textContent = String(Math.round(st.p)).padStart(2, '0') }, 0)
      .to(plates, { x: 0, y: 0, rotate: 0, duration: 1.1, ease: 'elastic.out(1,.5)', stagger: .08 }, .1)
      .to(plates[0], { opacity: 0, duration: .2 }, 1.1)
      .add(() => ready(), 1.15)
      .to('.loader', { clipPath: 'circle(0% at 50% 50%)', duration: .8, ease: 'expo.inOut' }, 1.2)
      .add(() => { $('.loader').remove(); document.body.classList.remove('is-loading'); });
    gsap.set('.loader', { clipPath: 'circle(150% at 50% 50%)' });
  }

  /* round dot sprite per colour: drawImage batches far better on the GPU than thousands of arcs */
  const dotCache = {};
  const dot = c => dotCache[c] || (dotCache[c] = (() => { const k = document.createElement('canvas'); k.width = k.height = 48; const x = k.getContext('2d'); x.fillStyle = c; x.beginPath(); x.arc(24, 24, 23, 0, 7); x.fill(); return k; })());

  /* ---------- tiny event bus ---------- */
  const bus = {};
  const MP = window.MP = {
    dot, $, $$, RM, TOUCH, clamp, lerp, DPR, INK, Sound, toast, pointer, splatScreen, blobPath, setCursorLabel,
    get lenis() { return lenis; }, scrollTo,
    on: (n, f) => (bus[n] = bus[n] || []).push(f),
    emit: (n, d) => (bus[n] || []).forEach(f => f(d)),
    /* visibility-gated rAF loop: expensive canvases sleep offscreen */
    loop(el, fn) {
      let vis = false, raf = 0, last = performance.now();
      const tick = now => { const dt = Math.min(.05, (now - last) / 1000); last = now; fn(dt, now / 1000); raf = vis ? requestAnimationFrame(tick) : 0; };
      new IntersectionObserver(([e]) => {
        vis = e.isIntersecting;
        if (vis && !raf) { last = performance.now(); raf = requestAnimationFrame(tick); }
      }, { rootMargin: '0px' }).observe(el);
    },
    boot: { makeGrain, initCursor, initScroll, initMenu, initChrome, initSound, initSecrets, runLoader }
  };
})();
