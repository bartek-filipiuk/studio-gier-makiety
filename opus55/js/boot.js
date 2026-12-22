/* Boot order matters: pinned sections must register top to bottom. */
(() => {
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  if (!location.hash) window.scrollTo(0, 0);
  document.body.classList.add('is-loading');
  const B = MP.boot;
  B.makeGrain(); B.initScroll(); B.initCursor(); B.initMenu(); B.initSound(); B.initSecrets();
  const fonts = Promise.race([
    Promise.all([document.fonts.load('900 100px Anybody'), document.fonts.load('500 12px "IBM Plex Mono"'), document.fonts.ready]),
    new Promise(r => setTimeout(r, 2500))
  ]);
  fonts.then(() => B.runLoader(() => {
    if (!location.hash) { window.scrollTo(0, 0); MP.lenis?.scrollTo(0, { immediate: true, force: true }); }
    const steps = [MP.initHero, MP.initStudio, MP.initWorlds, MP.initLab, MP.initTeam, MP.initContact];
    steps.forEach(fn => { try { fn(); } catch (e) { console.error(e); } });
    B.initChrome();
    ScrollTrigger.refresh();
    if (location.hash) setTimeout(() => MP.scrollTo(location.hash, { immediate: true }), 50);
  }));
})();
