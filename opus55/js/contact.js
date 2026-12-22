/* CONTACT + FINALE: swelling letters, hold-to-print form, sleeping Blot, rewind to the eye */
(() => {
  const { $, $$, RM, TOUCH, clamp, lerp, Sound } = MP;
  const MAIL = 'hej@misprint.studio';

  function swellTitle() {
    const lines = $$('.ct-line');
    lines.forEach(l => { l.innerHTML = [...l.textContent].map(c => c === ' ' ? ' ' : `<span class="ch">${c}</span>`).join(''); });
    const chars = $$('.ct-line .ch');
    if (RM) return;
    const title = $('.contact__title');
    let raf = 0, active = false;
    const upd = () => {
      raf = 0;
      const p = MP.pointer;
      chars.forEach(ch => {
        const r = ch.getBoundingClientRect(), d = Math.hypot(p.x - (r.left + r.width / 2), p.y - (r.top + r.height / 2));
        const k = active ? clamp(1 - d / 420, 0, 1) : 0;
        ch.style.fontVariationSettings = `"wdth" ${80 + k * 70}, "wght" ${900 - k * 200}`;
        ch.style.transform = `translateY(${-k * 8}%)`;
      });
    };
    title.addEventListener('pointermove', () => { active = true; if (!raf) raf = requestAnimationFrame(upd); });
    title.addEventListener('pointerleave', () => { active = false; if (!raf) raf = requestAnimationFrame(upd); });
    gsap.from(chars, { yPercent: 110, rotate: () => gsap.utils.random(-20, 20), opacity: 0, stagger: .025, duration: .9, ease: 'back.out(1.7)', scrollTrigger: { trigger: title, start: 'top 80%' } });
  }

  function form() {
    const f = $('.sheetform'), btn = $('.hold'), fill = $('.hold__fill'), err = $('.sheetform__err'), rc = $('.receipt');
    const no = String(Math.floor(Math.random() * 9000) + 1000); $('.order-no').textContent = no;
    let holdTl = null;
    const valid = () => {
      let ok = true, msg = '';
      $$('.field', f).forEach(fl => fl.classList.remove('bad'));
      const name = f.name.value.trim(), mail = f.email.value.trim(), body = f.msg.value.trim();
      if (!name) { ok = false; msg = 'Podaj imię, żebyśmy wiedzieli, do kogo pisać.'; f.name.closest('.field').classList.add('bad'); }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(mail)) { ok = false; msg = msg || 'Ten e‑mail wygląda na błąd druku. Sprawdź go.'; f.email.closest('.field').classList.add('bad'); }
      if (body.length < 5) { ok = false; msg = msg || 'Napisz choć jedno zdanie, prosimy.'; f.msg.closest('.field').classList.add('bad'); }
      err.textContent = msg; if (!ok) Sound.sad();
      return ok;
    };
    const start = e => {
      if (e.type === 'keydown' && e.key !== 'Enter' && e.key !== ' ') return;
      e.preventDefault();
      if (holdTl || !valid()) return;
      btn.classList.add('is-holding'); $('.hold__t').textContent = 'Trzymaj… drukuję';
      Sound.tone(120, .9, 'sawtooth', .05, 500);
      holdTl = gsap.fromTo(fill, { scaleX: 0 }, { scaleX: 1, duration: RM ? .1 : .9, ease: 'none', onComplete: print });
    };
    const cancel = () => {
      if (!holdTl || holdTl.progress() === 1) return;
      holdTl.kill(); holdTl = null; btn.classList.remove('is-holding'); $('.hold__t').textContent = 'Przytrzymaj, żeby wydrukować';
      gsap.to(fill, { scaleX: 0, duration: .3 });
    };
    btn.addEventListener('pointerdown', start);
    btn.addEventListener('keydown', start);
    ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => btn.addEventListener(ev, cancel));
    btn.addEventListener('keyup', cancel);
    f.addEventListener('submit', e => e.preventDefault());

    function print() {
      const data = { name: f.name.value.trim(), mail: f.email.value.trim(), msg: f.msg.value.trim(), topic: f.topic.value };
      Sound.noise(.8, 1800, .15); Sound.chord();
      const tl = gsap.timeline();
      tl.to(f, { y: -40, scaleY: .02, opacity: 0, transformOrigin: '50% 0', duration: RM ? .01 : .7, ease: 'power3.in' })
        .add(() => {
          f.hidden = true; rc.hidden = false;
          rc.replaceChildren();
          const h = document.createElement('h4'); h.textContent = 'Wydrukowano!'; rc.appendChild(h);
          [[`Zlecenie nr ${no}`], [`Od: ${data.name} <${data.mail}>`], [`Temat: ${data.topic}`], [`„${data.msg.slice(0, 160)}${data.msg.length > 160 ? '…' : ''}”`], ['Otwieram Twój program pocztowy. Jeśli nic się nie stało, napisz bezpośrednio na ' + MAIL + '.']]
            .forEach(([t]) => { const p = document.createElement('p'); p.textContent = t; rc.appendChild(p); });
          const again = document.createElement('button'); again.className = 'btn-ink mono'; again.type = 'button'; again.textContent = 'Nowe zlecenie'; again.style.marginTop = '10px';
          again.addEventListener('click', () => { rc.hidden = true; f.hidden = false; f.reset(); gsap.set(fill, { scaleX: 0 }); btn.classList.remove('is-holding'); $('.hold__t').textContent = 'Przytrzymaj, żeby wydrukować'; gsap.fromTo(f, { y: -40, scaleY: .02, opacity: 0 }, { y: 0, scaleY: 1, opacity: 1, duration: .7, ease: 'expo.out' }); holdTl = null; });
          rc.appendChild(again);
        })
        .fromTo(rc, { clipPath: 'inset(0 0 100% 0)', y: -30 }, { clipPath: 'inset(0 0 0% 0)', y: 0, duration: RM ? .01 : 1.1, ease: 'steps(12)' })
        .add(() => {
          const subject = encodeURIComponent(`[${data.topic}] Wiadomość od ${data.name}`);
          const body = encodeURIComponent(`${data.msg}\n\n— ${data.name} (${data.mail})`);
          window.location.href = `mailto:${MAIL}?subject=${subject}&body=${body}`;
        });
    }
  }

  function copy() {
    const b = $('.copymail');
    b.addEventListener('click', async () => {
      try { await navigator.clipboard.writeText(MAIL); MP.toast('Skopiowane do schowka. Czekamy na maila!'); }
      catch { MP.toast('Nie udało się skopiować. Adres: ' + MAIL); }
      Sound.pop();
      if (!RM) gsap.fromTo(b, { rotate: -3, scale: 1.08 }, { rotate: 0, scale: 1, duration: .6, ease: 'elastic.out(1,.4)' });
    });
  }

  function finale() {
    const word = $('.finale__word'), sl = $('.sleeper');
    // misregistration collapses into perfect register as you reach the end
    if (!RM) gsap.fromTo(word, { '--fmx': '.22em', '--fmy': '-.12em' }, { '--fmx': '0em', '--fmy': '0em', ease: 'power2.out', scrollTrigger: { trigger: word, start: 'top bottom', end: 'center 60%', scrub: true } });
    const wake = () => {
      if (sl.classList.contains('awake')) return;
      sl.classList.add('awake');
      sl.querySelector('.sl-eye').setAttribute('d', 'M30 46a8 9 0 1 0 16 0a8 9 0 1 0-16 0M56 46a8 9 0 1 0 16 0a8 9 0 1 0-16 0');
      sl.querySelector('.sl-eye').style.fill = '#F3EEE3';
      Sound.tone(700, .15, 'triangle', .15, 300);
      if (!RM) gsap.fromTo(sl, { y: 0 }, { keyframes: [{ y: -30, duration: .2 }, { y: 0, duration: .5, ease: 'bounce.out' }] });
      setTimeout(() => { sl.classList.remove('awake'); sl.querySelector('.sl-eye').setAttribute('d', 'M30 48q8 6 16 0M56 48q8 6 16 0'); sl.querySelector('.sl-eye').style.fill = 'none'; }, 3000);
    };
    sl.addEventListener('pointerenter', wake); sl.addEventListener('click', wake);
    $('.rewind').addEventListener('click', () => {
      wake(); Sound.whoosh(); Sound.tone(900, 1.6, 'sine', .06, -700);
      MP.scrollTo(0, { duration: 3.2, easing: t => 1 - Math.pow(1 - t, 4) });
    });
  }

  function init() { swellTitle(); form(); copy(); finale(); }
  MP.initContact = init;
})();
