/* CREATIVE LAB: prompt -> seed -> noise -> form -> wireframe -> riso print -> human touch.
   The creature is procedurally built from the prompt (keywords + seeded randomness) and
   rendered with a custom two-ink halftone shader, so the 3D model is literally "printed". */
(() => {
  const { $, $$, RM, TOUCH, clamp, lerp, DPR, Sound } = MP;
  const sec = $('#lab'), cv = $('.lab__cv');
  const INKA = '#00A95C', INKB = '#FF3D9A', PAPER = '#F3EEE3', DARK = '#1A1726';
  let renderer, scene, camera, root, creature, eyesGroup, wings = [];
  let points, wires = [], scrollS = 0, override = null, T = 0, rotY = .5, rotV = 0, drag = null;
  const st = { s: 0 };
  const common = {
    uPaper: { value: new THREE.Color(PAPER) }, uLight: { value: new THREE.Vector3(-.5, .75, .6) },
    uCell: { value: 5.5 }, uMis: { value: 1.5 }, uDpr: { value: 1 }, uReveal: { value: -3 }
  };

  /* ---------- seeded helpers ---------- */
  const hash = s => { let h = 2166136261; for (const c of s) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
  const rng = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

  function spec(prompt) {
    const p = prompt.toLowerCase(), seed = hash(p.trim() || 'blot'), r = rng(seed);
    const has = (...k) => k.some(w => p.includes(w));
    const ghost = has('duch', 'widm', 'zjaw');
    return {
      seed, r, ghost,
      sx: .85 + r() * .3, sy: .85 + r() * .4, sz: .8 + r() * .25,
      bump: .05 + r() * .1, f: 1.6 + r() * 1.8, ph: r() * 10,
      eyes: has('trzema', 'trzy', 'troje', '3') ? 3 : has('cyklop', 'jednym', 'jedno') ? 1 : has('pięcioma', 'wielo', 'oczami') ? 4 : (r() < .25 ? 1 : 2),
      cap: has('grzyb', 'muchom', 'borowik'), ears: has('kot', 'lis', 'zając', 'królik'), horns: has('smok', 'diab', 'byk', 'róg', 'rog', 'demon'),
      antenna: has('robot', 'antenk', 'kosmit', 'astronaut'), boxy: has('robot', 'maszyn', 'skrzyn'), fins: has('ryb', 'rekin', 'syren'),
      wings: has('latać', 'lata', 'skrzyd', 'ptak', 'smok', 'motyl'), crest: has('rycer', 'wojow', 'gladiat'), crown: has('król', 'książ', 'cesarz'),
      tail: has('kot', 'smok', 'lis', 'jaszcz', 'ryb'), book: has('bibliot', 'książk'), leaf: has('ogrod', 'roślin', 'las'),
      legs: ghost ? 0 : (r() < .5 ? 2 : 4), arms: !ghost && r() < .7
    };
  }
  const names1 = ['Glu', 'Pleś', 'Mor', 'Kle', 'Bur', 'Fik', 'Szu', 'Tro', 'Ble', 'Zgr', 'Pim', 'Ćwi', 'Mu', 'Grz'];
  const names2 = ['ek', 'uś', 'otek', 'ula', 'bik', 'ster', 'usz', 'ijk', 'oń', 'ątko'];

  /* ---------- shaders ---------- */
  const risoV = `varying vec3 vN; varying float vY;
    void main(){ vec4 wp = modelMatrix * vec4(position,1.0); vY = wp.y; vN = normalize(normalMatrix * normal); gl_Position = projectionMatrix * viewMatrix * wp; }`;
  const risoF = `uniform vec3 uPaper, uA, uB, uLight; uniform float uCell, uMis, uBase, uShadeB, uDpr, uReveal;
    varying vec3 vN; varying float vY;
    float dots(vec2 p, float ang, float cov){ float c=cos(ang), s=sin(ang); vec2 q = mat2(c,-s,s,c)*p/uCell; vec2 f=fract(q)-.5; float r=sqrt(clamp(cov,0.,1.))*.74; return 1.-smoothstep(r-.07,r+.07,length(f)); }
    void main(){
      if (vY > uReveal) discard;
      vec3 n = normalize(vN); float l = max(dot(n, normalize(uLight)), 0.); float rim = pow(1. - max(n.z, 0.), 3.);
      float covA = uBase + (1. - l) * .5;
      float covB = (smoothstep(.5, 1., 1. - l) * .6 + rim * .35) * uShadeB;
      vec2 p = gl_FragCoord.xy / uDpr;
      float a = dots(p + vec2(uMis, 0.), .26, covA), b = dots(p - vec2(0., uMis), 1.3, covB);
      vec3 col = uPaper * mix(vec3(1.), uA, a) * mix(vec3(1.), uB, b);
      if (uReveal - vY < .045) col = uB;
      gl_FragColor = vec4(col, 1.);
    }`;
  const outV = `uniform float uThick; uniform vec2 uOff; varying float vY;
    void main(){ vec4 wp = modelMatrix * vec4(position + normal * uThick, 1.); vY = wp.y; gl_Position = projectionMatrix * viewMatrix * wp; gl_Position.xy += uOff * gl_Position.w; }`;
  const outF = `uniform vec3 uC; uniform float uReveal; varying float vY; void main(){ if (vY > uReveal) discard; gl_FragColor = vec4(uC, 1.); }`;
  const ptV = `attribute vec3 aStart; attribute float aRnd; uniform float uForm, uSize, uDpr, uTime; varying float vR;
    void main(){ float k = smoothstep(aRnd*.45, aRnd*.45+.55, uForm); vec3 p = mix(aStart, position, k);
      p += (1.-k) * vec3(sin(uTime*1.3+aRnd*40.), cos(uTime*1.1+aRnd*30.), sin(uTime*.9+aRnd*20.)) * .12;
      vR = aRnd; vec4 mv = modelViewMatrix * vec4(p,1.); gl_PointSize = uSize * uDpr * (7. / -mv.z); gl_Position = projectionMatrix * mv; }`;
  const ptF = `uniform vec3 uA, uB; uniform float uAlpha; varying float vR;
    void main(){ vec2 c = gl_PointCoord - .5; if (length(c) > .5) discard; gl_FragColor = vec4(vR > .5 ? uA : uB, uAlpha); }`;

  const mats = [];
  function riso(a, base, shadeB = 1, b = INKB) {
    const m = new THREE.ShaderMaterial({ vertexShader: risoV, fragmentShader: risoF, uniforms: { ...common, uA: { value: new THREE.Color(a) }, uB: { value: new THREE.Color(b) }, uBase: { value: base }, uShadeB: { value: shadeB } } });
    mats.push(m); return m;
  }
  const outlineMat = () => new THREE.ShaderMaterial({ vertexShader: outV, fragmentShader: outF, side: THREE.BackSide, uniforms: { uThick: { value: .035 }, uOff: { value: new THREE.Vector2() }, uC: { value: new THREE.Color(INKB) }, uReveal: common.uReveal } });

  /* ---------- creature construction ---------- */
  function noise(x, y, z, ph) {
    return Math.sin(x * 1.7 + ph) * Math.sin(y * 2.1 + ph * 1.3) * Math.sin(z * 1.9 + ph * .7) * .6 +
           Math.sin(x * 3.3 - ph) * Math.sin(y * 2.9 + ph) * Math.sin(z * 3.7) * .4;
  }
  function surfFn(S) {
    return (d, out = new THREE.Vector3()) => {
      let x = d.x, y = d.y, z = d.z;
      if (S.boxy) { const k = Math.pow(x ** 4 + y ** 4 + z ** 4, -.25); x *= k * .82; y *= k * .82; z *= k * .82; }
      const n = 1 + S.bump * noise(d.x * S.f, d.y * S.f, d.z * S.f, S.ph) * (S.boxy ? .2 : 1);
      x *= S.sx * n; y *= S.sy * n; z *= S.sz * n;
      if (S.ghost && d.y < 0) { y *= 1.7; const w = Math.sin(Math.atan2(d.z, d.x) * 7) * .1 * (-d.y); y += w; x *= 1 + (-d.y) * .15; z *= 1 + (-d.y) * .15; }
      else if (y < -.72 * S.sy) y = -.72 * S.sy + (y + .72 * S.sy) * .25;
      return out.set(x, y, z);
    };
  }
  function bodyGeo(surf, ws, hs) {
    const g = new THREE.SphereGeometry(1, ws, hs), pos = g.attributes.position, nor = g.attributes.normal;
    const d = new THREE.Vector3(), t1 = new THREE.Vector3(), t2 = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), e = new THREE.Vector3(), p = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), alt = new THREE.Vector3(1, 0, 0);
    for (let i = 0; i < pos.count; i++) {
      d.fromBufferAttribute(pos, i).normalize();
      surf(d, p); pos.setXYZ(i, p.x, p.y, p.z);
      t1.crossVectors(d, Math.abs(d.y) > .99 ? alt : up).normalize(); t2.crossVectors(d, t1).normalize();
      const h = .01;
      surf(e.copy(d).addScaledVector(t1, h).normalize(), a); surf(e.copy(d).addScaledVector(t1, -h).normalize(), b);
      a.sub(b);
      surf(e.copy(d).addScaledVector(t2, h).normalize(), b); surf(e.copy(d).addScaledVector(t2, -h).normalize(), c);
      b.sub(c);
      c.crossVectors(a, b).normalize(); if (c.dot(p) < 0) c.negate();
      nor.setXYZ(i, c.x, c.y, c.z);
    }
    return g;
  }
  function build(prompt) {
    const S = spec(prompt), surf = surfFn(S), r = S.r;
    const g = new THREE.Group(); wings = []; wires = [];
    const bodyM = riso(INKA, .38, 1), accM = riso(INKB, .62, .9, DARK), whiteM = riso(INKA, 0, .5), darkM = riso(DARK, 1, 0);
    const bg = bodyGeo(surf, 120, 80);
    const body = new THREE.Mesh(bg, bodyM); g.add(body);
    const out = new THREE.Mesh(bg, outlineMat()); g.add(out); body.userData.outline = out;
    const add = (geo, mat, pos, rot, scale) => { const m = new THREE.Mesh(geo, mat); m.position.copy(pos); if (rot) m.rotation.set(...rot); if (scale) m.scale.set(...scale); g.add(m); return m; };
    const on = (x, y, z, k = 1) => surf(new THREE.Vector3(x, y, z).normalize()).multiplyScalar(k);
    // eyes
    eyesGroup = new THREE.Group(); g.add(eyesGroup);
    const E = S.eyes, er = (E > 2 ? .16 : .21) * (.9 + r() * .3);
    for (let i = 0; i < E; i++) {
      const ang = (i - (E - 1) / 2) * (E > 2 ? .42 : .5), el = .28 + (E === 3 && i === 1 ? .22 : 0) + (E === 4 ? (i % 2) * .15 : 0);
      const dir = new THREE.Vector3(Math.sin(ang) * Math.cos(el), Math.sin(el), Math.cos(ang) * Math.cos(el));
      const p = surf(dir.clone()).multiplyScalar(.96);
      const eye = new THREE.Mesh(new THREE.SphereGeometry(er, 32, 24), whiteM); eye.position.copy(p); eye.scale.set(1, 1.15, .7);
      const pu = new THREE.Mesh(new THREE.SphereGeometry(er * .48, 24, 16), darkM); pu.position.set(dir.x * .2 * er * 3, dir.y * er * .3, er * .78); eye.add(pu);
      eyesGroup.add(eye);
    }
    const top = surf(new THREE.Vector3(0, 1, 0));
    if (S.cap) {
      const cap = add(new THREE.SphereGeometry(1, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2), accM, top.clone().add(new THREE.Vector3(0, -.12, 0)), null, [S.sx * 1.45, .75, S.sz * 1.45]);
      for (let i = 0; i < 7; i++) { const a = r() * 6.28, el = .35 + r() * .8; add(new THREE.SphereGeometry(.12 + r() * .08, 16, 12), whiteM, new THREE.Vector3(Math.cos(a) * Math.cos(el) * S.sx * 1.45, top.y - .12 + Math.sin(el) * .75, Math.sin(a) * Math.cos(el) * S.sz * 1.45), null, [1, .5, 1]).lookAt(cap.position.clone().multiplyScalar(-2)); }
      const rim = add(new THREE.TorusGeometry(S.sx * 1.4, .07, 12, 48), accM, top.clone().add(new THREE.Vector3(0, -.12, 0)), [Math.PI / 2, 0, 0]);
    }
    if (S.ears) [-1, 1].forEach(s => add(new THREE.ConeGeometry(.22, .55, 24), accM, on(s * .5, .9, .05), [0, 0, -s * .45]));
    if (S.horns) [-1, 1].forEach(s => add(new THREE.ConeGeometry(.12, .7, 20), accM, on(s * .55, .85, -.1).add(new THREE.Vector3(s * .05, .15, 0)), [-.3, 0, -s * .6]));
    if (S.antenna) { add(new THREE.CylinderGeometry(.03, .03, .6, 8), darkM, top.clone().add(new THREE.Vector3(0, .3, 0))); add(new THREE.SphereGeometry(.12, 20, 16), accM, top.clone().add(new THREE.Vector3(0, .65, 0))); }
    if (S.crest) add(new THREE.BoxGeometry(.1, .45, 1.1), accM, top.clone().add(new THREE.Vector3(0, .12, -.1)), null);
    if (S.crown) for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28; add(new THREE.ConeGeometry(.1, .32, 12), accM, top.clone().add(new THREE.Vector3(Math.cos(a) * .32, .12, Math.sin(a) * .32))); }
    if (S.fins) [-1, 1].forEach(s => add(new THREE.ConeGeometry(.25, .7, 3), accM, on(s, -.1, 0), [0, 0, s * 1.9], [1, 1, .25]));
    if (S.leaf) { const l = add(new THREE.SphereGeometry(.3, 24, 16), accM, top.clone().add(new THREE.Vector3(.12, .28, 0)), [0, 0, -.6], [.5, 1, .15]); }
    if (S.book) add(new THREE.BoxGeometry(.6, .45, .12), accM, on(.9, -.25, .6).add(new THREE.Vector3(.15, 0, .15)), [0, -.5, .2]);
    if (S.wings) [-1, 1].forEach(s => { const w = add(new THREE.SphereGeometry(.6, 32, 16), accM, on(s * .6, .2, -.8), [0, s * .5, s * .4], [1, .55, .12]); w.userData.s = s; wings.push(w); });
    if (S.tail) { const n = 6; for (let i = 0; i < n; i++) { const k = i / n; add(new THREE.SphereGeometry(.16 * (1 - k * .6), 16, 12), i === n - 1 ? accM : bodyM, new THREE.Vector3(Math.sin(k * 2) * .3, -.5 + k * .9, -S.sz - k * .55)); } }
    for (let i = 0; i < S.legs; i++) {
      const a = S.legs === 2 ? (i ? .35 : -.35) : [-.45, .45, -.45, .45][i], zz = S.legs === 2 ? .15 : (i < 2 ? .4 : -.4);
      add(new THREE.CapsuleGeometry(.13, .28, 6, 14), darkM, new THREE.Vector3(a * S.sx * 1.4, -.72 * S.sy - .2, zz));
      add(new THREE.SphereGeometry(.17, 16, 12), accM, new THREE.Vector3(a * S.sx * 1.4, -.72 * S.sy - .42, zz + .06), null, [1, .55, 1.3]);
    }
    if (S.arms) [-1, 1].forEach(s => add(new THREE.CapsuleGeometry(.1, .35, 6, 12), bodyM, on(s, -.15, .15).add(new THREE.Vector3(s * .08, 0, 0)), [0, 0, s * .6]));

    // wireframes + point cloud from every mesh
    const ptsArr = [], body2 = bodyGeo(surf, 34, 22);
    const wmat = new THREE.LineBasicMaterial({ color: INKB, transparent: true, opacity: 0, depthWrite: false });
    const wb = new THREE.LineSegments(new THREE.WireframeGeometry(body2), wmat); g.add(wb); wires.push(wb);
    g.updateMatrixWorld(true);
    const v = new THREE.Vector3();
    g.traverse(o => {
      if (!o.isMesh || o.material.type !== 'ShaderMaterial' || o === out) return;
      const pa = o.geometry.attributes.position, stride = o === body ? 5 : 3;
      for (let i = 0; i < pa.count; i += stride) { v.fromBufferAttribute(pa, i).applyMatrix4(o.matrixWorld); ptsArr.push(v.x, v.y, v.z); }
      if (o !== body && !eyesGroup.children.includes(o) && o.parent === g) { const w = new THREE.LineSegments(new THREE.WireframeGeometry(o.geometry), wmat); w.position.copy(o.position); w.rotation.copy(o.rotation); w.scale.copy(o.scale); g.add(w); }
    });
    const cnt = ptsArr.length / 3, start = new Float32Array(cnt * 3), rnd = new Float32Array(cnt);
    for (let i = 0; i < cnt; i++) {
      const u = Math.random() * 6.28, w = Math.acos(2 * Math.random() - 1), rr = 1.3 + Math.random() * 1.3;
      start[i * 3] = Math.sin(w) * Math.cos(u) * rr * 1.25; start[i * 3 + 1] = Math.cos(w) * rr; start[i * 3 + 2] = Math.sin(w) * Math.sin(u) * rr;
      rnd[i] = Math.random();
    }
    const pg = new THREE.BufferGeometry();
    pg.setAttribute('position', new THREE.Float32BufferAttribute(ptsArr, 3));
    pg.setAttribute('aStart', new THREE.BufferAttribute(start, 3));
    pg.setAttribute('aRnd', new THREE.BufferAttribute(rnd, 1));
    points = new THREE.Points(pg, new THREE.ShaderMaterial({ vertexShader: ptV, fragmentShader: ptF, transparent: true, depthWrite: false,
      uniforms: { uForm: { value: 0 }, uSize: { value: 2.2 }, uDpr: common.uDpr, uTime: { value: 0 }, uAlpha: { value: 1 }, uA: { value: new THREE.Color(INKA) }, uB: { value: new THREE.Color(INKB) } } }));
    g.add(points);
    g.userData.spec = S;
    return g;
  }
  function dispose(o) { o?.traverse(c => { c.geometry?.dispose(); }); }

  function card(prompt, S) {
    const r = rng(S.seed + 7);
    const name = names1[(r() * names1.length) | 0] + names2[(r() * names2.length) | 0];
    $('.card__seed b').textContent = '#' + S.seed.toString(16).slice(0, 4).toUpperCase();
    $('.card__name').textContent = name;
    $('.card__cls').textContent = prompt.charAt(0).toUpperCase() + prompt.slice(1);
    const stats = [['Odwaga', r()], ['Dziwność', .4 + r() * .6], ['Puszystość', r()], ['Wierność promptowi', .7 + r() * .25]];
    $('.card__stats').innerHTML = stats.map(([k]) => `<li><span>${k}</span><i></i></li>`).join('');
    $$('.card__stats i').forEach((el, i) => gsap.fromTo(el, { scaleX: 0 }, { scaleX: stats[i][1], duration: .8, delay: .4 + i * .08, ease: 'steps(8)' }));
  }

  function generate(prompt, auto = true) {
    prompt = prompt.trim().slice(0, 80) || 'kleks z oczami';
    if (creature) { root.remove(creature); dispose(creature); }
    mats.length = 0;
    creature = build(prompt); root.add(creature);
    card(prompt, creature.userData.spec);
    if (auto) {
      Sound.whoosh(); Sound.tone(220, .6, 'sawtooth', .05, 600);
      override = { v: 0 };
      gsap.to(override, { v: 4, duration: RM ? .01 : 3.4, ease: 'power1.inOut', onComplete: () => gsap.to(override, { v: scrollS, duration: .6, onComplete: () => (override = null) }) });
    }
  }

  /* ---------- render ---------- */
  const sst = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const stageEls = $$('.stages li'), notes = $$('.note');
  let lastStage = -1;
  function frame(dt) {
    T += dt;
    const s = override ? override.v : scrollS; st.s = s;
    const W = cv.clientWidth, H = cv.clientHeight;
    // stage UI
    const si = clamp(Math.floor(s + .02), 0, 4);
    if (si !== lastStage) { stageEls.forEach((e, i) => e.classList.toggle('on', i === si)); lastStage = si; Sound.blip(500 + si * 120); }
    notes.forEach((n, i) => { const o = sst(3.3 + i * .25, 3.7 + i * .25, s); n.style.opacity = o; n.style.transform = `rotate(${i ? 4 : -6}deg) translateY(${(1 - o) * 14}px)`; });
    // creature stages
    if (points) {
      points.material.uniforms.uForm.value = sst(.1, 1.15, s);
      points.material.uniforms.uAlpha.value = 1 - sst(1.6, 2.4, s);
      points.material.uniforms.uTime.value = T;
      points.visible = s < 2.4;
    }
    const wo = sst(1.05, 1.6, s) * (1 - sst(2.7, 3.3, s)) * .85;
    wires[0] && (wires[0].material.opacity = wo);
    common.uReveal.value = lerp(-2.2, 2.6, sst(2.15, 3.25, s));
    common.uMis.value = 1.2 + sst(3.4, 4, s) * 3.2;
    if (eyesGroup) { const k = 1 + sst(3.2, 3.8, s) * .22; eyesGroup.scale.setScalar(k); }
    // motion
    if (!drag) { rotV = lerp(rotV, .25, .02); rotY += rotV * dt; }
    root.rotation.y = rotY; root.position.y = Math.sin(T * 1.6) * .05 + (W < 900 ? -.45 : 0);
    root.rotation.x = Math.sin(T * .8) * .04;
    wings.forEach(w => { w.rotation.y = w.userData.s * (.5 + Math.sin(T * 9) * .35); });
    const p = MP.pointer;
    common.uLight.value.set(-.5 + p.nx * .5, .75 - p.ny * .4, .6);
    creature?.traverse(o => { if (o.material?.uniforms?.uOff) o.material.uniforms.uOff.value.set(4 / W, -4 / H); });
    renderer.render(scene, camera);
  }
  function resize() {
    const W = cv.clientWidth, H = cv.clientHeight, d = DPR();
    renderer.setPixelRatio(d); renderer.setSize(W, H, false); common.uDpr.value = d;
    camera.aspect = W / H;
    camera.position.set(0, .2, W < 900 ? 13 : 9.6);
    camera.updateProjectionMatrix();
    root.position.x = W < 900 ? 0 : (W > 1300 ? 1.35 : 1);
  }

  function init() {
    try {
      renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, powerPreference: 'high-performance' });
    } catch (e) {
      $('.lab__lead').textContent = 'Twoja przeglądarka nie obsługuje WebGL, więc pokazujemy tylko opis procesu. Reszta strony działa normalnie.';
      return;
    }
    renderer.setClearColor(0, 0);
    scene = new THREE.Scene(); camera = new THREE.PerspectiveCamera(32, 1, .1, 50); camera.lookAt(0, 0, 0);
    root = new THREE.Group(); scene.add(root);
    resize(); addEventListener('resize', resize);
    generate($('#promptIn').value, false);

    // input
    const form = $('.prompt'), input = $('#promptIn');
    form.addEventListener('submit', e => { e.preventDefault(); generate(input.value); });
    $$('.chip').forEach(c => c.addEventListener('click', () => { input.value = c.textContent; generate(c.textContent); }));
    cv.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') return; drag = { x: e.clientX }; cv.setPointerCapture(e.pointerId); MP.setCursorLabel('Obracaj'); });
    cv.addEventListener('pointermove', e => { if (!drag) return; const dx = e.clientX - drag.x; drag.x = e.clientX; rotY += dx * .01; rotV = dx * .6; });
    cv.addEventListener('pointerup', () => { drag = null; MP.setCursorLabel(''); });
    if (TOUCH) cv.addEventListener('click', () => { rotV += 4; });

    MP.loop(sec, frame);
    if (RM) { scrollS = 4; return; }
    ScrollTrigger.create({ trigger: '.lab__pin', start: 'top top', end: '+=260%', pin: true, scrub: true, onUpdate: s => { scrollS = clamp(s.progress * 4.6, 0, 4); } });
    gsap.from('.lab__title', { fontStretch: '50%', scrollTrigger: { trigger: '#lab', start: 'top 80%', end: 'top 10%', scrub: true } });
  }
  MP.initLab = init;
})();
