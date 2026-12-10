/* Kept vs Broken: a scroll battle for promise A4.
   GSAP + ScrollTrigger drive the page and the score; Three.js draws the two champions.
   Each round that you scroll into is a hit: the winning coin lunges at the other one. */
(() => {
  'use strict';
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let ready = false; // true once the 3D arena exists
  gsap.registerPlugin(ScrollTrigger);

  /* ---------------------------------------------------------------- */
  /* Torn paper edge under the hero                                   */
  /* ---------------------------------------------------------------- */
  (() => {
    let d = 'M0,120 L0,70', y = 70;
    for (let x = 0; x <= 1440; x += 9) {
      y += (Math.random() - 0.5) * 10 + (70 - y) * 0.12 + (Math.random() < 0.06 ? -18 : 0);
      y = Math.max(28, Math.min(104, y));
      d += ` L${x},${y.toFixed(1)}`;
    }
    d += ' L1440,120 Z';
    document.querySelector('.torn path').setAttribute('d', d);
  })();

  /* ---------------------------------------------------------------- */
  /* Rounds, score, HUD, index                                        */
  /* ---------------------------------------------------------------- */
  const rounds = [...document.querySelectorAll('.round[data-win]')];
  const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'];
  const hud = document.querySelector('.hud');
  const kScore = hud.querySelector('.kscore'), bScore = hud.querySelector('.bscore');
  const kBar = hud.querySelector('.kbar'), bBar = hud.querySelector('.bbar');
  const roundLbl = hud.querySelector('.rnd');
  const index = document.querySelector('.index');
  const indexLinks = [...index.querySelectorAll('a')];
  const indexTargets = indexLinks.map(a => document.querySelector(a.getAttribute('href')));

  // final tally list, built from the rounds so it never disagrees with them
  const tally = document.querySelector('.tally');
  rounds.forEach((r, i) => {
    const li = document.createElement('li');
    const win = r.dataset.win;
    li.innerHTML = `<small>${ROMAN[i]}</small><span>${r.querySelector('h2').textContent}</span><b class="${win}">${win === 'k' ? 'Kept' : 'Broken'}</b>`;
    tally.appendChild(li);
  });

  let current = -1;
  function setRound(n) {            // n = number of rounds already fought (0..7)
    if (n === current) return;
    const prev = current;
    current = n;
    let k = 0, b = 0;
    for (let i = 0; i < n; i++) rounds[i].dataset.win === 'k' ? k++ : b++;
    if (kScore.textContent !== String(k)) { kScore.textContent = k; pop(kScore); }
    if (bScore.textContent !== String(b)) { bScore.textContent = b; pop(bScore); }
    kBar.style.width = (k / rounds.length * 100) + '%';
    bBar.style.width = (b / rounds.length * 100) + '%';
    roundLbl.textContent = n === 0 ? 'Round 0 / 7' : `Round ${ROMAN[n - 1]} / VII`;
    if (n > prev && n > 0 && prev !== -1) hit(rounds[n - 1].dataset.win);
  }
  function pop(el) { el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop'); }

  function onScroll() {
    const line = innerHeight * 0.6;
    let n = 0;
    rounds.forEach(r => { if (r.getBoundingClientRect().top < line) n++; });
    setRound(n);
    let a = -1;
    indexTargets.forEach((t, i) => { if (t.getBoundingClientRect().top < line) a = i; });
    indexLinks.forEach((l, i) => l.setAttribute('aria-current', i === a ? 'true' : 'false'));
  }
  ScrollTrigger.create({ start: 0, end: 'max', onUpdate: onScroll, onRefresh: onScroll });

  // gentle snap: only when you stop close to the start of a section
  if (!reduce) {
    ScrollTrigger.create({
      start: 0, end: 'max',
      snap: {
        snapTo: v => {
          const max = ScrollTrigger.maxScroll(window);
          if (!max) return v;
          const y = v * max, range = innerHeight * 0.22;
          let best = v, dist = range;
          document.querySelectorAll('main > header, main > section').forEach(s => {
            const top = Math.min(s.offsetTop, max);
            const d = Math.abs(top - y);
            if (d < dist) { dist = d; best = top / max; }
          });
          return best;
        },
        duration: { min: 0.25, max: 0.6 }, delay: 0.12, ease: 'power2.inOut', inertia: false,
      },
    });
  }

  // HUD + index appear once the hero is gone
  ScrollTrigger.create({
    trigger: '.hero', start: 'bottom 55%',
    onEnter: () => { hud.classList.add('show'); index.classList.add('show'); },
    onLeaveBack: () => { hud.classList.remove('show'); index.classList.remove('show'); },
  });

  if (!reduce) {
    // blocks rise in
    const blocks = gsap.utils.toArray('.eyebrow, h2, .lead, .plate, .meta, blockquote, .scoreline, .who, .tally, .sources ol');
    gsap.set(blocks, { opacity: 0, y: 40 });
    ScrollTrigger.batch(blocks, {
      start: 'top 88%',
      onEnter: b => gsap.to(b, { opacity: 1, y: 0, stagger: 0.07, duration: 0.9, ease: 'power3.out', overwrite: true }),
      onLeaveBack: b => gsap.to(b, { opacity: 0, y: 40, duration: 0.35, overwrite: true }),
    });
    // the plate's stat zooms with scroll, the verdict pill is stamped on
    gsap.utils.toArray('.plate').forEach(p => {
      gsap.fromTo(p.querySelector('.stat'), { scale: 1.25 }, {
        scale: 1, ease: 'none',
        scrollTrigger: { trigger: p, start: 'top bottom', end: 'center center', scrub: true },
      });
      gsap.fromTo(p.querySelector('.verdict'), { scale: 2.6, rotation: -14, opacity: 0 }, {
        scale: 1, rotation: -4, opacity: 1, duration: 0.5, ease: 'back.out(2.4)',
        scrollTrigger: { trigger: p, start: 'top 62%', toggleActions: 'play none none reverse' },
      });
    });
    // hero title box drifts up
    gsap.to('.hero .box, .hero .vs', {
      yPercent: -30, opacity: 0, ease: 'none',
      scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true },
    });
    // final score slams in
    gsap.from('.scoreline span', {
      scale: 3, opacity: 0, stagger: 0.25, duration: 0.6, ease: 'back.out(2)',
      scrollTrigger: { trigger: '.scoreline', start: 'top 75%', toggleActions: 'play none none reverse' },
    });
  }

  /* ---------------------------------------------------------------- */
  /* Three.js arena                                                   */
  /* ---------------------------------------------------------------- */
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas: document.getElementById('gl'), antialias: true, alpha: true });
  } catch (e) {
    return; // no WebGL: the page and the score still work
  }
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 100);
  camera.position.set(0, 0, 10);

  (() => { // studio reflections
    const env = new THREE.Scene();
    env.add(new THREE.Mesh(new THREE.BoxGeometry(20, 20, 20), new THREE.MeshBasicMaterial({ color: 0x2a2a26, side: THREE.BackSide })));
    const box = (c, x, y, z, w, h) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide }));
      m.position.set(x, y, z); m.lookAt(0, 0, 0); env.add(m);
    };
    box(0xffffff, 0, 6, 4, 8, 3); box(0xfff0c0, -7, 1, 3, 3, 6); box(0xffd0e0, 7, -1, 2, 3, 6);
    const pm = new THREE.PMREMGenerator(renderer);
    scene.environment = pm.fromScene(env, 0.04).texture;
    pm.dispose();
  })();
  scene.add(new THREE.AmbientLight(0xffffff, 0.4));
  const key = new THREE.DirectionalLight(0xffffff, 1.5);
  key.position.set(3, 5, 6); scene.add(key);

  function tex(w, h, draw) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    draw(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    return t;
  }
  const SERIF = '"Iowan Old Style","Palatino Linotype",Palatino,Georgia,serif';
  function face(word, mark, c0, c1, ink) {
    return tex(512, 512, (g, w) => {
      const r = w / 2;
      const grd = g.createRadialGradient(r * 0.7, r * 0.6, 10, r, r, r);
      grd.addColorStop(0, c0); grd.addColorStop(1, c1);
      g.fillStyle = grd; g.fillRect(0, 0, w, w);
      g.strokeStyle = 'rgba(0,0,0,.3)'; g.lineWidth = 8;
      g.beginPath(); g.arc(r, r, r - 30, 0, Math.PI * 2); g.stroke();
      g.lineWidth = 2; g.beginPath(); g.arc(r, r, r - 46, 0, Math.PI * 2); g.stroke();
      g.fillStyle = ink; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.font = `200px ${SERIF}`; g.fillText(mark, r, r - 34);
      g.font = `600 64px ${SERIF}`; g.fillText(word, r, r + 120);
    });
  }
  function makeCoin(t, rimColor) {
    const g = new THREE.Group();
    const R = 1.2, T = 0.18;
    const rimMat = new THREE.MeshStandardMaterial({ color: rimColor, metalness: 0.85, roughness: 0.28 });
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(R, R, T, 96, 1, true), rimMat);
    rim.rotation.x = Math.PI / 2; g.add(rim);
    for (const z of [T / 2, -T / 2]) {
      const e = new THREE.Mesh(new THREE.TorusGeometry(R, 0.04, 12, 96), rimMat);
      e.position.z = z; g.add(e);
    }
    const fm = new THREE.MeshStandardMaterial({ map: t, metalness: 0.4, roughness: 0.4 });
    const f = new THREE.Mesh(new THREE.CircleGeometry(R, 96), fm); f.position.z = T / 2 + 0.001; g.add(f);
    const b = new THREE.Mesh(new THREE.CircleGeometry(R, 96), fm); b.position.z = -T / 2 - 0.001; b.rotation.y = Math.PI; g.add(b);
    return g;
  }
  const kept = makeCoin(face('KEPT', '✓', '#ffe680', '#c18f00', 'rgba(25,18,0,.88)'), 0xd9a520);
  const broken = makeCoin(face('BROKEN', '✕', '#ff8fb2', '#b3154a', 'rgba(255,255,255,.92)'), 0xc21d55);
  scene.add(kept, broken);

  // round particle sprite
  const dot = tex(64, 64, (g) => {
    const grd = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    grd.addColorStop(0, 'rgba(255,255,255,1)'); grd.addColorStop(0.4, 'rgba(255,255,255,.8)'); grd.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grd; g.fillRect(0, 0, 64, 64);
  });

  // glitter cloud between the champions (hero only)
  function cloud(n, size, spread) {
    const pos = new Float32Array(n * 3), col = new Float32Array(n * 3);
    const palette = [new THREE.Color(0xffffff), new THREE.Color(0xffd84a), new THREE.Color(0xff5a8e), new THREE.Color(0xbfe6ff)];
    for (let i = 0; i < n; i++) {
      const g = () => (Math.random() + Math.random() + Math.random() - 1.5) / 1.5;
      pos[i * 3] = g() * spread; pos[i * 3 + 1] = g() * spread * 0.8; pos[i * 3 + 2] = g() * spread * 0.6;
      const c = palette[Math.random() < 0.6 ? 0 : 1 + (Math.random() * 3 | 0)];
      col.set([c.r, c.g, c.b], i * 3);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const mat = new THREE.PointsMaterial({ size, map: dot, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
    const p = new THREE.Points(geo, mat);
    scene.add(p);
    return p;
  }
  const nebula = cloud(2600, 0.06, 1.7), sparks = cloud(90, 0.22, 1.9);

  // impact burst
  const NB = 280;
  const bPos = new Float32Array(NB * 3), bVel = new Float32Array(NB * 3);
  const bGeo = new THREE.BufferGeometry();
  bGeo.setAttribute('position', new THREE.BufferAttribute(bPos, 3));
  const bMat = new THREE.PointsMaterial({ size: 0.12, map: dot, transparent: true, depthWrite: false, opacity: 0 });
  const burstPts = new THREE.Points(bGeo, bMat);
  burstPts.frustumCulled = false;
  scene.add(burstPts);
  let life = 0;
  function burst(at, color) {
    for (let i = 0; i < NB; i++) {
      bPos.set([at.x, at.y, at.z], i * 3);
      const a = Math.random() * Math.PI * 2, e = Math.random() * Math.PI - Math.PI / 2, s = 2 + Math.random() * 6;
      bVel.set([Math.cos(a) * Math.cos(e) * s, Math.sin(e) * s + 1.5, Math.sin(a) * Math.cos(e) * s], i * 3);
    }
    bMat.color.set(color);
    life = 1;
  }

  /* --- arena keyframes ------------------------------------------- */
  const sections = [...document.querySelectorAll('main > header, main > section')];
  let keys = [], centers = [];
  const P = ['ax', 'ay', 'sep', 'sc', 'ry', 'neb', 'win'];
  function buildKeys() {
    const m = innerWidth < 900;
    const hero = m ? { ax: 0, ay: -2.3, sep: 1.15, sc: 0.62, ry: 0.6, neb: 1, win: 0 }
                   : { ax: 0, ay: 0.25, sep: 2.8, sc: 1.3, ry: 0.6, neb: 1, win: 0 };
    const ring = m ? { ax: 0, ay: -2.5, sep: 1.0, sc: 0.55, ry: 0.35, neb: 0, win: 0 }
                   : { ax: 3.35, ay: 0, sep: 1.3, sc: 0.78, ry: 0.35, neb: 0, win: 0 };
    keys = sections.map(s => {
      const k = s.dataset.k;
      if (k === 'hero') return hero;
      if (k === 'final' || k === 'bonus') return { ...ring, win: 1 };
      if (k === 'src') return { ...ring, win: 1, sc: ring.sc * 0.7 };
      return ring;
    });
    centers = sections.map(s => s.offsetTop + s.offsetHeight / 2);
  }
  const smooth = x => x * x * (3 - 2 * x);
  function target() {
    const c = scrollY + innerHeight / 2, n = sections.length;
    let i = 0;
    while (i < n - 1 && centers[i + 1] <= c) i++;
    let f = 0;
    if (i < n - 1 && c > centers[i]) f = (c - centers[i]) / (centers[i + 1] - centers[i]);
    f = smooth(Math.min(1, Math.max(0, (f - 0.2) / 0.6)));
    const a = keys[i], b = keys[Math.min(i + 1, n - 1)], o = {};
    for (const p of P) o[p] = a[p] + (b[p] - a[p]) * f;
    return o;
  }

  function layout() {
    renderer.setSize(innerWidth, innerHeight, false);
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
    buildKeys();
  }
  addEventListener('resize', layout);
  ScrollTrigger.addEventListener('refresh', buildKeys);
  layout();

  /* --- the hit ----------------------------------------------------- */
  const fx = { lk: 0, lb: 0, sk: 0, sb: 0 };
  const S = target();
  const KCOL = 0xe0a800, BCOL = 0xe2336b;
  function hit(side) {
    if (reduce || !ready) return;
    const L = side === 'k' ? 'lk' : 'lb', H = side === 'k' ? 'sb' : 'sk';
    gsap.killTweensOf(fx);
    gsap.timeline()
      .to(fx, { [L]: 1, duration: 0.26, ease: 'power3.in' })
      .add(() => {
        const def = side === 'k' ? broken : kept;
        const dir = side === 'k' ? -1 : 1;
        burst(new THREE.Vector3(def.position.x + dir * 0.9 * S.sc, def.position.y, 0.3), side === 'k' ? KCOL : BCOL);
        fx[H] = 1;
      })
      .to(fx, { [L]: 0, duration: 0.8, ease: 'elastic.out(1,0.45)' })
      .to(fx, { [H]: 0, duration: 1.1, ease: 'power2.out' }, '<');
  }

  const mouse = { x: 0, y: 0 };
  addEventListener('pointermove', e => { mouse.x = e.clientX / innerWidth * 2 - 1; mouse.y = e.clientY / innerHeight * 2 - 1; });

  ready = true;
  let t = 0;
  gsap.ticker.add((time, dtMs) => {
    const dt = Math.min(dtMs, 50) / 1000;
    t += dt;
    const T = target();
    const k = reduce ? 1 : 1 - Math.pow(0.003, dt);
    for (const p of P) S[p] += (T[p] - S[p]) * k;
    const idle = reduce ? 0 : 1;

    // champions
    const lunge = S.sep * 0.72;
    const kx = S.ax - S.sep + fx.lk * lunge - fx.sk * 0.45;
    const bx = S.ax + S.sep - fx.lb * lunge + fx.sb * 0.45;
    const w = S.win;
    kept.position.set(kx - w * 0.3, S.ay + Math.sin(t * 1.2) * 0.1 * idle - w * w * 2.4, 0);
    kept.rotation.set(w * 1.2 + Math.sin(t * 0.8) * 0.08 * idle, S.ry + Math.sin(t * 0.6) * 0.2 * idle, Math.sin(t * 46) * fx.sk * 0.35 - w * 0.5);
    kept.scale.setScalar(S.sc * (1 - w * 0.3));
    broken.position.set(bx - w * S.sep * 0.9, S.ay + Math.sin(t * 1.2 + 1.7) * 0.1 * idle + w * 0.2, 0);
    broken.rotation.set(Math.sin(t * 0.8 + 1) * 0.08 * idle, -S.ry * (1 - w) + Math.sin(t * 0.6 + 1) * 0.2 * idle + w * Math.sin(t * 0.9) * 0.3 * idle, Math.sin(t * 46) * fx.sb * 0.35);
    broken.scale.setScalar(S.sc * (1 + w * 0.45));

    // glitter cloud
    for (const c of [nebula, sparks]) {
      c.visible = S.neb > 0.01;
      c.position.set(S.ax, S.ay, -0.5);
      c.rotation.y = t * 0.08 * idle;
      c.material.opacity = S.neb * (c === sparks ? 0.6 + Math.sin(t * 3) * 0.4 : 0.85);
    }

    // burst
    if (life > 0) {
      life = Math.max(0, life - dt * 0.9);
      for (let i = 0; i < NB; i++) {
        const j = i * 3;
        bVel[j] *= 0.95; bVel[j + 1] = bVel[j + 1] * 0.95 - 6 * dt; bVel[j + 2] *= 0.95;
        bPos[j] += bVel[j] * dt; bPos[j + 1] += bVel[j + 1] * dt; bPos[j + 2] += bVel[j + 2] * dt;
      }
      bGeo.attributes.position.needsUpdate = true;
    }
    bMat.opacity = life;
    burstPts.visible = life > 0;

    camera.position.x += (mouse.x * 0.45 - camera.position.x) * 0.04;
    camera.position.y += (-mouse.y * 0.3 - camera.position.y) * 0.04;
    camera.lookAt(0, 0, 0);
    renderer.render(scene, camera);
  });
})();
