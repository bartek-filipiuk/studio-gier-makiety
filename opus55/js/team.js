/* TEAM: character select screen. Portraits are two-plate SVG illustrations. */
(() => {
  const { $, $$, RM, clamp, Sound } = MP;
  const torso = 'M24 230C28 176 58 156 100 156s72 20 76 74Z';
  const P = {
    ola: {
      b: `<circle cx="100" cy="34" r="24"/><path d="M52 104C46 56 70 40 100 40s56 16 48 64c-4-22-14-34-28-38-10 10-34 14-50 10-8 6-16 16-18 28Z"/><path d="M50 100c-6 34 2 52 14 58l6-40ZM150 100c6 34-2 52-14 58l-6-40Z"/><path d="${torso}"/>`,
      a: `<ellipse cx="100" cy="98" rx="44" ry="52" opacity=".38"/><rect x="112" y="6" width="9" height="62" rx="2" transform="rotate(32 116 37)"/><path d="M60 196l40-22 40 22v34H60Z" opacity=".6"/><circle cx="56" cy="122" r="5"/><circle cx="144" cy="122" r="5"/>`,
      top: `<g class="eyes"><circle cx="82" cy="100" r="15" fill="none" stroke="#1A1726" stroke-width="3.5"/><circle cx="118" cy="100" r="15" fill="none" stroke="#1A1726" stroke-width="3.5"/><path d="M97 100h6" stroke="#1A1726" stroke-width="3.5"/><circle cx="84" cy="102" r="4.5" fill="#1A1726"/><circle cx="120" cy="102" r="4.5" fill="#1A1726"/></g><path d="M88 128q12 10 24 0" fill="none" stroke="#1A1726" stroke-width="3.5" stroke-linecap="round"/>`
    },
    kuba: {
      b: `<path d="M50 84c0-40 24-58 50-58s50 18 50 58Z"/><rect x="46" y="76" width="108" height="16" rx="6"/><path d="M58 118c4 38 22 52 42 52s38-14 42-52c-10 14-26 18-42 18s-32-4-42-18Z"/><path d="${torso}"/>`,
      a: `<rect x="56" y="70" width="88" height="88" rx="34" opacity=".38"/><circle cx="100" cy="22" r="9"/><path d="M84 160v40M116 160v40" stroke="currentColor" stroke-width="5"/><path d="M60 200h80v30H60Z" opacity=".5"/>`,
      top: `<g class="eyes"><rect x="66" y="98" width="28" height="20" fill="none" stroke="#1A1726" stroke-width="4"/><rect x="106" y="98" width="28" height="20" fill="none" stroke="#1A1726" stroke-width="4"/><path d="M94 106h12" stroke="#1A1726" stroke-width="4"/><rect x="77" y="104" width="7" height="7" fill="#1A1726"/><rect x="117" y="104" width="7" height="7" fill="#1A1726"/><path class="glint" d="M70 101l8 0" stroke="#F3EEE3" stroke-width="3"/></g><path d="M90 136h20" stroke="#1A1726" stroke-width="4" stroke-linecap="round"/>`
    },
    zuza: {
      b: `<path d="M42 96a58 58 0 0 1 116 0" fill="none" stroke="currentColor" stroke-width="10"/><rect x="32" y="88" width="24" height="42" rx="10"/><rect x="144" y="88" width="24" height="42" rx="10"/><path d="${torso}"/>`,
      a: `${[[60, 52, 20], [82, 36, 20], [106, 32, 21], [130, 40, 20], [146, 60, 17], [52, 74, 16], [148, 82, 15], [72, 56, 16], [118, 52, 18], [96, 48, 18]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join('')}<ellipse cx="100" cy="104" rx="42" ry="48" opacity=".38"/><path d="M70 196l30 16 30-16v34H70Z" opacity=".55"/>`,
      top: `<g class="eyes"><ellipse cx="84" cy="104" rx="6" ry="8" fill="#1A1726"/><ellipse cx="116" cy="104" rx="6" ry="8" fill="#1A1726"/></g><g fill="#1A1726" opacity=".55"><circle cx="74" cy="120" r="1.8"/><circle cx="80" cy="124" r="1.8"/><circle cx="126" cy="120" r="1.8"/><circle cx="120" cy="124" r="1.8"/></g><path d="M90 132q10 8 20-2" fill="none" stroke="#1A1726" stroke-width="3.5" stroke-linecap="round"/>`
    },
    tymon: {
      b: `<path d="M56 86c-6-40 20-70 50-70 22 0 40 14 42 34-12-8-26-8-36-2 14 4 30 16 34 38-30-14-60-14-90 0Z"/><path d="M76 132c8-8 18-8 24-2 6-6 16-6 24 2-8 4-16 6-24 2-8 4-16 2-24-2Z"/><path d="${torso}"/>`,
      a: `<ellipse cx="100" cy="104" rx="42" ry="50" opacity=".38"/><path d="M58 64c10-24 70-30 92-8 6 8-2 14-12 12-24-6-52-6-74 4-8 2-10-2-6-8Z"/><circle cx="58" cy="118" r="4"/><path d="M64 200h72v30H64Z" opacity=".55"/><g class="notes"><path d="M164 60v-26l14-4v24"/><circle cx="160" cy="62" r="5"/><circle cx="174" cy="56" r="5"/></g>`,
      top: `<g class="eyes"><path d="M78 104q6-6 12 0M110 104q6-6 12 0" fill="none" stroke="#1A1726" stroke-width="4" stroke-linecap="round"/></g><path d="M92 146q8 4 16 0" fill="none" stroke="#1A1726" stroke-width="3.5" stroke-linecap="round"/>`
    },
    blot: {
      b: `<g transform="translate(14 18) scale(1.72)"><use href="#blot-shape" width="100" height="100"/></g>`,
      a: `<g transform="translate(22 26) scale(1.72)"><use href="#blot-shape" width="100" height="100"/></g><path d="M66 40l10-22 14 16 10-22 10 22 14-16 10 22Z"/>`,
      top: `<g class="eyes"><ellipse cx="82" cy="104" rx="15" ry="19" fill="#F3EEE3"/><ellipse cx="122" cy="104" rx="15" ry="19" fill="#F3EEE3"/><circle cx="85" cy="108" r="8" fill="#140F33"/><circle cx="125" cy="108" r="8" fill="#140F33"/></g><path d="M90 138q12 10 24 0" fill="none" stroke="#140F33" stroke-width="4" stroke-linecap="round"/>`
    }
  };
  const TEAM = [
    { id: 'ola', name: 'Ola Wróbel', alias: '„Kreska” · Art Director', cls: 'Klasa: Ilustratorka‑czarodziejka', stats: { KOD: 3, ART: 10, AI: 6, AUDIO: 4, CHAOS: 7 }, sk: 'Ręka na pulsie: ze stu generacji AI robi jedną ilustrację, która ma duszę.', wk: 'Kerning. Widzi go wszędzie, nawet na paragonach.', q: 'To nie jest błąd, to faktura.', f: 520 },
    { id: 'kuba', name: 'Kuba Mazur', alias: '„Null” · Lead Programmer', cls: 'Klasa: Zaklinacz silników', stats: { KOD: 10, ART: 2, AI: 7, AUDIO: 3, CHAOS: 2 }, sk: 'Stałe 60 FPS. Nawet na tosterze, nawet w czwartek.', wk: 'Zdanie „to szybka poprawka”.', q: 'U mnie działa.', f: 300 },
    { id: 'zuza', name: 'Zuza Kos', alias: '„Seed” · AI & Procedural', cls: 'Klasa: Ogrodniczka losowości', stats: { KOD: 8, ART: 5, AI: 10, AUDIO: 4, CHAOS: 9 }, sk: 'Ziarno losowości: generuje 10 000 poziomów i od razu wie, który jest ten.', wk: 'Nie potrafi wybrać jednego ziarna na obiad.', q: 'Model się nie myli. Model proponuje.', f: 660 },
    { id: 'tymon', name: 'Tymon Lis', alias: '„Bard” · Design, dźwięk, narracja', cls: 'Klasa: Bard z laptopem', stats: { KOD: 4, ART: 5, AI: 5, AUDIO: 10, CHAOS: 8 }, sk: 'Ballada balansu: naprawia grę jednym dźwiękiem „plum” w dobrym miejscu.', wk: 'Każdą rozmowę zamienia w pomysł na mechanikę.', q: 'A co, jeśli to wszystko jest muzyką?', f: 420 },
    { id: 'blot', name: 'Blot', alias: '„???” · Maskotka, kierownik ds. kleksów', cls: 'Klasa: Kleks legendarny', stats: { KOD: 0, ART: 10, AI: 10, AUDIO: 1, CHAOS: 10 }, sk: 'Zachlapanie: każdy szablon zamienia w coś, czego nikt nie planował.', wk: 'Pralki. Nie pytaj.', q: 'Plask.', f: 200, secret: true }
  ];
  const svg = (id, cls = '') => {
    const p = P[id];
    return `<svg viewBox="0 0 200 230" class="${cls}"><g class="pt"><g class="pl" fill="var(--b)" style="color:var(--b)" transform="translate(-4 -3)">${p.b}</g><g class="pl" fill="var(--a)" style="color:var(--a)" transform="translate(3 2)">${p.a}</g>${p.top}</g></svg>`;
  };

  let cur = -1, unlocked = localStorage.getItem('mp-blot') === '1';
  const roster = $('.roster'), stage = $('.select__portrait');

  function renderRoster() {
    roster.innerHTML = TEAM.map((m, i) => {
      const lock = m.secret && !unlocked;
      return `<button class="slot${lock ? ' locked' : ''}" role="option" aria-selected="false" data-i="${i}" data-cursor="${lock ? 'Zablokowane' : 'Wybierz'}" aria-label="${lock ? 'Zablokowana postać' : m.name}">${lock ? '<span class="q">?</span>' : svg(m.id)}<span class="slot__n mono">${lock ? '???' : m.name.split(' ')[0]}</span></button>`;
    }).join('');
    $$('.slot', roster).forEach(s => s.addEventListener('click', () => pick(+s.dataset.i, true)));
    if (cur >= 0) $$('.slot')[cur].setAttribute('aria-selected', 'true');
  }

  function pick(i, user) {
    const m = TEAM[i];
    if (m.secret && !unlocked) {
      gsap.fromTo($$('.slot')[i], { x: -8 }, { x: 0, duration: .5, ease: 'elastic.out(1,.3)' });
      Sound.sad(); MP.toast('Zablokowane. Ukończ minigrę na samej górze albo znajdź inny sekret.');
      return;
    }
    if (i === cur) { if (user) confirm(); return; }
    cur = i;
    $$('.slot').forEach((s, k) => s.setAttribute('aria-selected', k === i));
    // portrait swap
    const old = stage.firstElementChild;
    if (old && !RM) gsap.to(old, { yPercent: 40, opacity: 0, rotate: -6, duration: .3, ease: 'power2.in', onComplete: () => old.remove() }); else old?.remove();
    stage.insertAdjacentHTML('beforeend', svg(m.id));
    const nw = stage.lastElementChild;
    if (!RM) {
      gsap.fromTo(nw, { yPercent: -30, opacity: 0, scaleY: 1.2 }, { yPercent: 0, opacity: 1, scaleY: 1, duration: .7, delay: .15, ease: 'elastic.out(1,.5)' });
      const pls = nw.querySelectorAll('.pl');
      gsap.fromTo(pls[0], { x: -30, y: -12 }, { x: 0, y: 0, duration: .6, delay: .2, ease: 'back.out(2)' });
      gsap.fromTo(pls[1], { x: 30, y: 14 }, { x: 0, y: 0, duration: .6, delay: .2, ease: 'back.out(2)' });
    }
    // info
    $('.select__cls').textContent = m.cls;
    printName($('.select__name'), m.name);
    $('.select__alias').textContent = m.alias;
    $('.select__sk').textContent = m.sk; $('.select__wk').textContent = m.wk; $('.select__quote').textContent = m.q;
    $('.select__stats').innerHTML = Object.entries(m.stats).map(([k, v]) => `<li><span>${k}</span><span class="seg">${'<i></i>'.repeat(10)}</span><b>${m.secret ? '??' : v}</b></li>`).join('');
    $$('.select__stats li').forEach((li, r) => {
      const v = Object.values(m.stats)[r], segs = li.querySelectorAll('i');
      segs.forEach((s, k) => { if (k < v) setTimeout(() => { s.classList.add('on'); if (k === v - 1 && r % 2 === 0) Sound.blip(m.f + k * 40); }, RM ? 0 : 120 + r * 60 + k * 28); });
    });
    if (user) { Sound.tone(m.f, .12, 'square', .12, m.f * .5); burst(); }
  }
  function printName(el, txt) {
    if (RM) { el.textContent = txt; return; }
    const glyphs = 'ABCDEFGHIJKLMNOPRSTUWZŁŚŻ#%&';
    let f = 0; const total = 14;
    const tick = () => {
      f++; el.textContent = [...txt].map((c, i) => c === ' ' || i < (f / total) * txt.length ? c : glyphs[(Math.random() * glyphs.length) | 0]).join('');
      if (f < total) requestAnimationFrame(tick); else el.textContent = txt;
    };
    tick();
    gsap.fromTo(el, { textShadow: '.18em .12em 0 var(--a)' }, { textShadow: '.045em .045em 0 var(--a)', duration: .8, ease: 'elastic.out(1,.4)' });
  }
  function burst() {
    if (RM) return;
    const host = $('.select__stage');
    for (let i = 0; i < 18; i++) {
      const d = document.createElement('i'); d.className = 'burst'; d.style.background = i % 2 ? 'var(--a)' : 'var(--b)';
      d.style.left = '50%'; d.style.top = '55%'; host.appendChild(d);
      const a = Math.random() * 6.28, r = 120 + Math.random() * 180;
      gsap.to(d, { x: Math.cos(a) * r, y: Math.sin(a) * r, scale: Math.random() * 2 + .5, opacity: 0, duration: .9, ease: 'expo.out', onComplete: () => d.remove() });
    }
  }
  function confirm() {
    const p = stage.lastElementChild; if (!p) return;
    Sound.chord(); burst();
    if (!RM) gsap.fromTo(p, { y: 0, rotate: 0 }, { keyframes: [{ y: -60, rotate: -8, duration: .25, ease: 'power2.out' }, { y: 0, rotate: 0, duration: .5, ease: 'bounce.out' }] });
    const s = document.createElement('span'); s.className = 'stamp'; s.textContent = 'Gotowy!';
    s.style.setProperty('--wa', 'var(--a)'); $('.select__stage').appendChild(s);
    gsap.fromTo(s, { scale: 3, opacity: 0 }, { scale: 1, opacity: 1, rotate: -12, duration: .3, ease: 'back.out(3)' });
    gsap.to(s, { opacity: 0, delay: 1, duration: .4, onComplete: () => s.remove() });
  }

  MP.unlockBlot = reason => {
    if (unlocked) return;
    unlocked = true; localStorage.setItem('mp-blot', '1');
    renderRoster();
    const slot = $$('.slot')[4];
    if (slot) gsap.fromTo(slot, { rotate: 0, scale: 1 }, { keyframes: [{ scale: 1.25, rotate: -8, duration: .2 }, { scale: 1, rotate: 0, duration: .6, ease: 'elastic.out(1,.3)' }] });
  };

  function init() {
    renderRoster(); pick(0, false);
    let inView = false;
    ScrollTrigger.create({ trigger: '#zespol', start: 'top 60%', end: 'bottom 40%', onToggle: s => inView = s.isActive });
    addEventListener('keydown', e => {
      if (!inView || e.target.matches?.('input,textarea')) return;
      const n = TEAM.length - (unlocked ? 0 : 1);
      if (e.key === 'ArrowRight') { pick((cur + 1) % n, true); e.preventDefault(); }
      if (e.key === 'ArrowLeft') { pick((cur - 1 + n) % n, true); e.preventDefault(); }
      if (e.key === 'Enter' && !e.target.closest?.('button,a')) confirm();
    });
    if (!RM) {
      gsap.from('.team__title', { fontStretch: '150%', letterSpacing: '.05em', scrollTrigger: { trigger: '#zespol', start: 'top 80%', end: 'top 20%', scrub: true } });
      gsap.from('.slot', { y: 80, rotate: (i) => (i % 2 ? 8 : -8), opacity: 0, stagger: .07, duration: .8, ease: 'back.out(1.8)', scrollTrigger: { trigger: '.roster', start: 'top 90%' } });
    }
  }
  MP.initTeam = init;
})();
