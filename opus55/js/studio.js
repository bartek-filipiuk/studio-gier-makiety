/* STUDIO: manifest printed word by word, rules fill with ink, ink drips into paper, Blot rides the history line */
(() => {
  const { $, $$, RM, clamp } = MP;

  function splitWords(el) {
    const parts = el.innerHTML.split(/(\s+)/);
    el.innerHTML = parts.map(p => /^\s+$/.test(p) ? ' ' : `<span class="w">${p}</span>`).join('');
    return $$('.w', el);
  }

  function drips() {
    const svg = $('.drips'), a = $('.drips__a'), b = $('.drips__b');
    const build = (k, seed) => {
      let d = 'M0 0 H1440 V20 ';
      const n = 14;
      for (let i = n; i >= 0; i--) {
        const x = i / n * 1440, w = 1440 / n;
        const len = 20 + (Math.sin(i * 12.9898 + seed) * 43758.5453 % 1 + 1) % 1 * 170 * k;
        d += `L${x + w * .5} 20 C${x + w * .5} ${20 + len * .6} ${x + w * .25} ${20 + len} ${x + w * .2} ${20 + len} ` +
             `C${x + w * .12} ${20 + len} ${x + w * .08} ${20 + len * .6} ${x + w * .1} 20 `;
      }
      return d + 'L0 20 Z';
    };
    const st = { k: 0.15 };
    const draw = () => { a.setAttribute('d', build(st.k, 1)); b.setAttribute('d', build(st.k * 1.15, 7)); };
    draw();
    if (RM) { st.k = 1; draw(); return; }
    gsap.to(st, { k: 1, ease: 'none', onUpdate: draw, scrollTrigger: { trigger: svg, start: 'top bottom', end: 'bottom 30%', scrub: true } });
  }

  function history() {
    const track = $('.history__track'), svg = $('.history__svg'), pa = $('.hp-a'), pb = $('.hp-b'), blot = $('.history__blot');
    const ms = $$('.milestone');
    let len = 1, pts = [];
    const build = () => {
      const r = track.getBoundingClientRect(), W = r.width, mobile = W < 700;
      pts = ms.map(m => {
        const y = m.offsetTop + 40;
        return [mobile ? 18 : (m.offsetLeft > W * .3 ? W * .4 : W * .6), y];
      });
      let d = `M${mobile ? 18 : W * .5} 0`;
      let prev = [mobile ? 18 : W * .5, 0];
      pts.forEach(([x, y], i) => {
        const sway = mobile ? 0 : (i % 2 ? -1 : 1) * W * .18;
        d += ` C${prev[0] + sway} ${prev[1] + (y - prev[1]) * .5} ${x - sway} ${prev[1] + (y - prev[1]) * .5} ${x} ${y}`;
        prev = [x, y];
      });
      d += ` C${prev[0]} ${prev[1] + 120} ${mobile ? 18 : W * .5} ${r.height - 60} ${mobile ? 18 : W * .5} ${r.height}`;
      pa.setAttribute('d', d); pb.setAttribute('d', d);
      len = pa.getTotalLength();
      [pa, pb].forEach(p => { p.style.strokeDasharray = len; p.style.strokeDashoffset = len; });
    };
    build();
    addEventListener('resize', () => { build(); ScrollTrigger.refresh(); });
    const set = p => {
      const off = len * (1 - p);
      pa.style.strokeDashoffset = off; pb.style.strokeDashoffset = off;
      const pt = pa.getPointAtLength(len * p), pt2 = pa.getPointAtLength(Math.min(len, len * p + 2));
      const ang = Math.atan2(pt2.y - pt.y, pt2.x - pt.x) * 57.3;
      blot.setAttribute('transform', `translate(${pt.x},${pt.y}) rotate(${clamp(ang - 90, -35, 35)})`);
      ms.forEach((m, i) => {
        const on = pt.y > m.offsetTop - 20;
        if (on !== m._on) {
          m._on = on;
          gsap.to(m, { opacity: on ? 1 : .25, duration: .4 });
          if (on && !RM) {
            gsap.fromTo(m.querySelector('.milestone__y'), { scale: 1.4, rotate: -8, textShadow: '.2em .15em 0 var(--a)' }, { scale: 1, rotate: 0, textShadow: '.05em .05em 0 var(--a)', duration: .7, ease: 'back.out(2.2)' });
            MP.Sound.pop();
          }
        }
      });
    };
    if (RM) { set(1); return; }
    gsap.set(ms, { opacity: .25 });
    ScrollTrigger.create({ trigger: track, start: 'top 60%', end: 'bottom 70%', scrub: .6, onUpdate: s => set(s.progress), onRefresh: s => set(s.progress) });
  }

  function init() {
    const words = splitWords($('.manifest__text'));
    if (!RM) {
      const tl = gsap.timeline({ scrollTrigger: { trigger: '.manifest', start: 'top top', end: '+=140%', pin: true, scrub: .5 } });
      words.forEach((w, i) => {
        tl.to(w, { color: '#F3EEE3', webkitTextStrokeColor: 'rgba(243,238,227,0)', textShadow: '.08em .05em 0 var(--a), -.05em -.03em 0 var(--y)', duration: .3, ease: 'none' }, i * .12)
          .to(w, { textShadow: '.03em .02em 0 var(--a), -.0em -.0em 0 var(--y)', duration: .4 }, i * .12 + .3);
      });
      // highlight the key word "Gramy"
      const key = words.find(w => w.textContent.startsWith('Gramy'));
      if (key) tl.to(key, { color: '#FFD23F', fontStretch: '140%', duration: .5 }, '>-0.2');

      $$('.rule').forEach(r => {
        gsap.to(r.querySelector('.rule__n'), { backgroundSize: '100% 100%', ease: 'none', scrollTrigger: { trigger: r, start: 'top 85%', end: 'top 35%', scrub: true } });
        gsap.from(r.querySelector('.rule__h'), { fontStretch: '50%', xPercent: -6, opacity: 0, ease: 'power2.out', scrollTrigger: { trigger: r, start: 'top 85%', end: 'top 50%', scrub: true } });
        gsap.from(r.querySelector('p'), { y: 30, opacity: 0, filter: 'blur(4px)', scrollTrigger: { trigger: r, start: 'top 75%', end: 'top 50%', scrub: true } });
      });
      gsap.from('.history .big', { fontStretch: '50%', letterSpacing: '-.06em', scrollTrigger: { trigger: '.history', start: 'top 80%', end: 'top 20%', scrub: true } });
    }
    drips();
    history();
  }
  MP.initStudio = init;
})();
