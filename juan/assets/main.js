/* Juan · Brexit: Promises and Machines
   GSAP + ScrollTrigger for the page, Three.js for the 3D stage.
   The 3D stage reads one "scene state" that is interpolated from keyframes,
   one keyframe per <section data-k="...">. */
(() => {
  'use strict';
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  gsap.registerPlugin(ScrollTrigger);

  const sections = [...document.querySelectorAll('main > section')];
  const total = sections.length;

  /* ---------------------------------------------------------------- */
  /* 1. Scene keyframes, one per section                              */
  /* ---------------------------------------------------------------- */
  // cx/cs: coin x and scale · flip: 0 shows "5%", 1 shows "0%"
  // c2: Northern Ireland coin · net: Leave.EU/Eldon nodes · link: shared directors
  // ma/mb: 2015 and 2017 email streams · fine: everything falls · hue: 0 yellow, 1 cyan
  const BASE = { cx: 2.4, cs: 1, flip: 0, c2: 0, net: 0, link: 0, ma: 0, mb: 0, fine: 0, hue: 0 };
  const B = { cs: 0, flip: 1, hue: 1 };
  const K = {
    hero: {},
    a0: { cs: 1.25 },
    a1: { cs: 1.1 },
    a2: { cs: 1 },
    a3: { flip: 1 },
    a4: { flip: 1, cx: 1.3, c2: 1 },
    a5: { flip: 1, cx: 1.3, c2: 1 },
    b0: { ...B, net: 0.4 },
    b1: { ...B, net: 1 },
    b2: { ...B, net: 1, link: 1 },
    b3: { ...B, net: 1, link: 1, ma: 1 },
    b4: { ...B, net: 1, link: 1, ma: 1, mb: 1 },
    b5: { ...B, net: 1, link: 1, ma: 1, mb: 1 },
    b6: { ...B, net: 1, link: 1, ma: 1, mb: 1, fine: 1 },
    src: { ...B, net: 0, link: 0, fine: 1 },
  };
  const keys = sections.map(s => ({ ...BASE, ...(K[s.dataset.k] || {}) }));
  const props = Object.keys(BASE);

  let centers = [];
  function measure() {
    centers = sections.map(s => s.offsetTop + s.offsetHeight / 2);
  }
  const smooth = x => x * x * (3 - 2 * x);
  function targetState() {
    const c = window.scrollY + innerHeight / 2;
    let i = 0;
    while (i < total - 1 && centers[i + 1] <= c) i++;
    let f = 0;
    if (i < total - 1 && c > centers[i]) f = (c - centers[i]) / (centers[i + 1] - centers[i]);
    // hold each keyframe while its section is centred, move in the middle part
    f = smooth(Math.min(1, Math.max(0, (f - 0.25) / 0.5)));
    const a = keys[i], b = keys[Math.min(i + 1, total - 1)], out = {};
    for (const p of props) out[p] = a[p] + (b[p] - a[p]) * f;
    return out;
  }

  /* ---------------------------------------------------------------- */
  /* 2. Page animations (GSAP + ScrollTrigger)                        */
  /* ---------------------------------------------------------------- */
  // progress bar
  gsap.to('.bar', { scaleX: 1, ease: 'none', scrollTrigger: { start: 0, end: 'max', scrub: true } });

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
          document.querySelectorAll('main > section').forEach(s => {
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

  // part + counter in the corner
  const metaPart = document.querySelector('.meta-part');
  const metaN = document.querySelector('.meta-n');
  const pad = n => String(n).padStart(2, '0');
  sections.forEach((s, i) => {
    ScrollTrigger.create({
      trigger: s, start: 'top center', end: 'bottom center',
      onToggle: self => {
        if (!self.isActive) return;
        document.body.dataset.part = s.dataset.part;
        metaPart.textContent = s.dataset.part === 'a' ? 'Promise A4' : 'Machine B4';
        metaN.textContent = `${pad(i + 1)} / ${pad(total)}`;
      },
    });
  });

  if (!reduce) {
    // 3D-ish reveal of every block
    gsap.set('.rv', { opacity: 0, y: 44, rotationX: -32, transformPerspective: 900, transformOrigin: '50% 100%' });
    ScrollTrigger.batch('.rv', {
      start: 'top 90%',
      onEnter: b => gsap.to(b, { opacity: 1, y: 0, rotationX: 0, stagger: 0.08, duration: 0.9, ease: 'power3.out', overwrite: true }),
      onLeaveBack: b => gsap.to(b, { opacity: 0, y: 44, rotationX: -32, duration: 0.4, overwrite: true }),
    });

    // hero lifts away as you scroll
    gsap.to('.hero-inner', {
      yPercent: -25, opacity: 0, ease: 'none',
      scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true },
    });

    // numbers count up with the scroll
    document.querySelectorAll('.num').forEach(el => {
      const to = +el.dataset.to, pre = el.dataset.prefix || '', suf = el.dataset.suffix || '';
      const o = { v: 0 };
      gsap.to(o, {
        v: to, ease: 'power1.out',
        scrollTrigger: { trigger: el, start: 'top 92%', end: 'top 55%', scrub: 0.6 },
        onUpdate: () => { el.textContent = pre + Math.round(o.v).toLocaleString('en-GB') + suf; },
      });
      el.textContent = pre + '0' + suf;
    });

    // six-month timeline fills in
    gsap.fromTo('.track .fill', { scaleX: 0 }, {
      scaleX: 1, ease: 'none',
      scrollTrigger: { trigger: '.track', start: 'top 85%', end: 'top 58%', scrub: true },
    });

    // the FINED stamp slams down
    gsap.fromTo('.stamp', { scale: 3, opacity: 0, rotation: -7 }, {
      scale: 1, opacity: 1, rotation: -7, duration: 0.55, ease: 'back.out(2.2)',
      scrollTrigger: { trigger: '.stamp', start: 'top 75%', toggleActions: 'play none none reverse' },
    });
  }

  /* ---------------------------------------------------------------- */
  /* 3. Three.js stage                                                */
  /* ---------------------------------------------------------------- */
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas: document.getElementById('gl'), antialias: true, alpha: true });
  } catch (e) {
    document.body.classList.add('no3d');
    measure();
    ScrollTrigger.addEventListener('refresh', measure);
    return; // the page still works without 3D
  }
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0x08080a, 9, 22);
  const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 100);
  camera.position.set(0, 0, 9);

  const YELLOW = new THREE.Color(0xffd400), CYAN = new THREE.Color(0x29e3ff), RED = new THREE.Color(0xff3b3b);

  // small studio environment so metal looks like metal
  (() => {
    const env = new THREE.Scene();
    env.add(new THREE.Mesh(new THREE.BoxGeometry(20, 20, 20), new THREE.MeshBasicMaterial({ color: 0x15151a, side: THREE.BackSide })));
    const box = (c, x, y, z, w, h) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide }));
      m.position.set(x, y, z); m.lookAt(0, 0, 0); env.add(m);
    };
    box(0xffffff, 0, 6, 4, 8, 3);
    box(0xfff0b0, -7, 1, 3, 3, 6);
    box(0xb0f4ff, 7, -1, 2, 3, 6);
    const pm = new THREE.PMREMGenerator(renderer);
    scene.environment = pm.fromScene(env, 0.04).texture;
    pm.dispose();
  })();

  scene.add(new THREE.AmbientLight(0xffffff, 0.35));
  const key = new THREE.DirectionalLight(0xffffff, 1.6);
  key.position.set(3, 5, 6); scene.add(key);
  const glow = new THREE.PointLight(0xffd400, 18, 14, 1.6);
  glow.position.set(2.5, 0, 3); scene.add(glow);

  const stage = new THREE.Group();
  scene.add(stage);

  // canvas → texture helper
  function tex(w, h, draw) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    draw(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  }

  /* --- the coin(s): a VAT coin, 5% on one side, 0% on the other ---- */
  function coinFace(big, small, tint) {
    return tex(512, 512, (g, w) => {
      const r = w / 2;
      const grd = g.createRadialGradient(r * 0.7, r * 0.6, 10, r, r, r);
      grd.addColorStop(0, tint[0]); grd.addColorStop(1, tint[1]);
      g.fillStyle = grd; g.fillRect(0, 0, w, w);
      g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 10;
      g.beginPath(); g.arc(r, r, r - 34, 0, Math.PI * 2); g.stroke();
      g.fillStyle = 'rgba(20,14,0,.88)'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.font = '210px Impact, "Arial Black", sans-serif';
      g.fillText(big, r, r + 6);
      g.font = '38px Impact, "Arial Black", sans-serif';
      g.fillText(small, r, r + 150);
      g.fillText('VAT', r, r - 140);
    });
  }
  const GOLD = ['#ffe680', '#c99700'];
  const SILVER = ['#ffffff', '#9aa3ad'];
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xd9a520, metalness: 0.85, roughness: 0.28 });

  function makeCoin(frontTex, backTex) {
    const g = new THREE.Group();
    const R = 1.2, T = 0.16;
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(R, R, T, 96, 1, true), goldMat);
    rim.rotation.x = Math.PI / 2;
    g.add(rim);
    for (const z of [T / 2, -T / 2]) {
      const edge = new THREE.Mesh(new THREE.TorusGeometry(R, 0.035, 12, 96), goldMat);
      edge.position.z = z; g.add(edge);
    }
    const faceMat = t => new THREE.MeshStandardMaterial({ map: t, metalness: 0.45, roughness: 0.4 });
    const front = new THREE.Mesh(new THREE.CircleGeometry(R, 96), faceMat(frontTex));
    front.position.z = T / 2 + 0.001; g.add(front);
    const back = new THREE.Mesh(new THREE.CircleGeometry(R, 96), faceMat(backTex));
    back.position.z = -T / 2 - 0.001; back.rotation.y = Math.PI; g.add(back);
    return g;
  }
  const coin = makeCoin(coinFace('5%', 'ENERGY BILLS', GOLD), coinFace('0%', 'GREAT BRITAIN', GOLD));
  const coinNI = makeCoin(coinFace('5%', 'NORTHERN IRELAND', SILVER), coinFace('5%', 'NORTHERN IRELAND', SILVER));
  stage.add(coin, coinNI);

  /* --- the machine: two nodes and three shared directors ----------- */
  const L = new THREE.Vector3(0.9, 0.35, 0), R = new THREE.Vector3(4.1, 0.35, 0);
  const nodeMat = c => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.35, metalness: 0.3, roughness: 0.35, flatShading: true });
  const leave = new THREE.Mesh(new THREE.IcosahedronGeometry(0.62, 0), nodeMat(0x29e3ff));
  const eldon = new THREE.Mesh(new THREE.OctahedronGeometry(0.66, 0), nodeMat(0xff4fd8));
  leave.position.copy(L); eldon.position.copy(R);
  const wire = m => {
    const w = new THREE.LineSegments(new THREE.EdgesGeometry(m.geometry), new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.6 }));
    w.scale.setScalar(1.02); m.add(w);
  };
  wire(leave); wire(eldon);
  stage.add(leave, eldon);

  function label(text, color) {
    const t = tex(512, 96, (g, w, h) => {
      g.font = '64px Impact, "Arial Black", sans-serif';
      g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillStyle = color; g.fillText(text, w / 2, h / 2 + 4);
    });
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, depthTest: false }));
    s.renderOrder = 10;
    s.scale.set(2.2, 0.41, 1);
    return s;
  }
  const lLeave = label('LEAVE.EU', '#29e3ff'), lEldon = label('ELDON · GOSKIPPY', '#ff4fd8');
  lLeave.position.set(L.x, L.y - 1.2, 0); lEldon.position.set(R.x - 0.15, R.y - 1.2, 0);
  stage.add(lLeave, lEldon);

  const directors = [];
  const linePos = [];
  const dMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 0.5, roughness: 0.3 });
  [1.55, 0.35, -0.85].forEach(y => {
    const d = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), dMat);
    d.position.set((L.x + R.x) / 2, y, 0.4);
    directors.push(d); stage.add(d);
    linePos.push(L.x, L.y, 0, d.position.x, y, 0.4, d.position.x, y, 0.4, R.x, R.y, 0);
  });
  const lineGeo = new THREE.BufferGeometry();
  lineGeo.setAttribute('position', new THREE.Float32BufferAttribute(linePos, 3));
  const lineMat = new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0 });
  const links = new THREE.LineSegments(lineGeo, lineMat);
  stage.add(links);

  /* --- email streams: 240 vs 800 envelopes = 300,000 vs 1,000,000 -- */
  const envTex = tex(128, 86, (g, w, h) => {
    g.fillStyle = '#f4f1ea'; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(0,0,0,.45)'; g.lineWidth = 5;
    g.beginPath(); g.moveTo(3, 3); g.lineTo(w / 2, h * 0.58); g.lineTo(w - 3, 3); g.stroke();
    g.strokeRect(2, 2, w - 4, h - 4);
  });
  const envGeo = new THREE.BoxGeometry(0.3, 0.2, 0.012);
  function stream(n, color, from, to, arc) {
    const mat = new THREE.MeshStandardMaterial({ map: envTex, color, emissive: color, emissiveIntensity: 0.25, roughness: 0.6, transparent: true });
    const mesh = new THREE.InstancedMesh(envGeo, mat, n);
    mesh.frustumCulled = false;
    mesh.count = 0;
    const seeds = Array.from({ length: n }, () => ({
      ph: Math.random(), sp: 0.12 + Math.random() * 0.14, a: Math.random(),
      oy: Math.random() * 2 - 1, oz: Math.random() * 2 - 1, spin: Math.random() * 6 - 3, fall: 2.5 + Math.random() * 5,
    }));
    stage.add(mesh);
    return { mesh, mat, seeds, n, from, to, arc };
  }
  const streamA = stream(240, 0xbff6ff, L, R, 1.6);   // 2015: Leave.EU → Eldon customers
  const streamB = stream(800, 0xffe27a, R, L, -1.6);  // 2017: GoSkippy ads → Leave.EU subscribers
  const dummy = new THREE.Object3D();
  function updateStream(s, frac, t, fine) {
    const count = Math.floor(s.n * frac);
    s.mesh.count = count;
    s.mat.opacity = 1 - fine * 0.8;
    for (let i = 0; i < count; i++) {
      const d = s.seeds[i];
      const p = (d.ph + t * d.sp) % 1;
      const bell = Math.sin(p * Math.PI);
      dummy.position.set(
        s.from.x + (s.to.x - s.from.x) * p,
        s.from.y + bell * s.arc * (0.55 + d.a * 0.6) + d.oy * 0.25 - fine * fine * d.fall,
        d.oz * 1.3 * bell
      );
      dummy.rotation.set(fine * d.spin * 2, p * d.spin, d.oy * 0.4 + fine * d.spin);
      dummy.scale.setScalar(0.15 + bell * 0.85);
      dummy.updateMatrix();
      s.mesh.setMatrixAt(i, dummy.matrix);
    }
    s.mesh.instanceMatrix.needsUpdate = true;
  }

  /* --- background dust ------------------------------------------- */
  const dustGeo = new THREE.BufferGeometry();
  const dp = new Float32Array(1400 * 3);
  for (let i = 0; i < dp.length; i += 3) {
    dp[i] = (Math.random() - 0.5) * 26; dp[i + 1] = (Math.random() - 0.5) * 18; dp[i + 2] = -2 - Math.random() * 10;
  }
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dp, 3));
  const dustMat = new THREE.PointsMaterial({ color: 0xffd400, size: 0.045, transparent: true, opacity: 0.7, depthWrite: false });
  const dust = new THREE.Points(dustGeo, dustMat);
  scene.add(dust);

  /* --- layout ------------------------------------------------------ */
  function layout() {
    const w = innerWidth, h = innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    if (w < 820) {          // phone: stage centred, under the text
      const s = 0.58;
      stage.scale.setScalar(s);
      stage.position.set(-2.5 * s, -1.9, 0);
    } else {
      stage.scale.setScalar(1);
      stage.position.set(0, 0, 0);
    }
    measure();
  }
  addEventListener('resize', layout);
  ScrollTrigger.addEventListener('refresh', measure);
  layout();

  /* --- pointer parallax -------------------------------------------- */
  const mouse = { x: 0, y: 0 };
  addEventListener('pointermove', e => {
    mouse.x = e.clientX / innerWidth * 2 - 1;
    mouse.y = e.clientY / innerHeight * 2 - 1;
  });

  /* --- render loop (driven by the GSAP ticker) --------------------- */
  const S = targetState();
  let t = 0, mailT = 0;
  const col = new THREE.Color();
  gsap.ticker.add((time, dt) => {
    const sec = Math.min(dt, 50) / 1000;
    t += sec;
    const T = targetState();
    const k = reduce ? 1 : 1 - Math.pow(0.0025, sec); // frame-rate independent easing
    for (const p of props) S[p] += (T[p] - S[p]) * k;
    const idle = reduce ? 0 : 1;

    // coins
    coin.visible = S.cs > 0.01;
    coin.scale.setScalar(Math.max(S.cs, 0.0001));
    coin.position.set(S.cx, Math.sin(t * 1.1) * 0.12 * idle, 0);
    coin.rotation.set(Math.sin(t * 0.7) * 0.12 * idle, S.flip * Math.PI + Math.sin(t * 0.6) * 0.35 * idle, 0);
    const c2 = S.c2 * S.cs;
    coinNI.visible = c2 > 0.01;
    coinNI.scale.setScalar(Math.max(c2, 0.0001));
    coinNI.position.set(S.cx + 2.45, Math.sin(t * 1.1 + 1.5) * 0.12 * idle, 0);
    coinNI.rotation.set(Math.sin(t * 0.8) * 0.12 * idle, Math.sin(t * 0.6 + 1) * 0.35 * idle, 0);

    // network
    const net = S.net;
    leave.visible = eldon.visible = lLeave.visible = lEldon.visible = net > 0.01;
    leave.scale.setScalar(Math.max(net, 0.0001));
    eldon.scale.setScalar(Math.max(net, 0.0001));
    leave.rotation.set(t * 0.3 * idle, t * 0.45 * idle, 0);
    eldon.rotation.set(-t * 0.25 * idle, t * 0.5 * idle, 0);
    lLeave.material.opacity = lEldon.material.opacity = net * (1 - S.fine * 0.6);
    const fallNodes = S.fine * S.fine * 0.3;
    leave.position.y = L.y - fallNodes; eldon.position.y = R.y - fallNodes;
    for (const m of [leave.material, eldon.material]) m.emissiveIntensity = 0.35 + S.fine * 0.5;
    leave.material.emissive.copy(col.set(0x29e3ff).lerp(RED, S.fine));
    eldon.material.emissive.copy(col.set(0xff4fd8).lerp(RED, S.fine));
    directors.forEach((d, i) => {
      d.scale.setScalar(Math.max(S.link * 0.16 * (1 + Math.sin(t * 2 + i) * 0.12 * idle), 0.0001));
      d.visible = S.link > 0.01;
    });
    lineMat.opacity = S.link * 0.55 * (1 - S.fine * 0.6);
    links.visible = S.link > 0.01;

    // emails
    mailT += sec * (1 - S.fine) * idle;
    updateStream(streamA, S.ma, mailT, S.fine);
    updateStream(streamB, S.mb, mailT, S.fine);

    // colour of the world: yellow for the promise, cyan for the machine, red for the fine
    col.copy(YELLOW).lerp(CYAN, S.hue).lerp(RED, S.fine * 0.6);
    dustMat.color.copy(col);
    glow.color.copy(col);
    dust.rotation.y = t * 0.015 * idle;
    dust.position.y = (window.scrollY / innerHeight) * 0.35;

    // camera follows the pointer a little
    camera.position.x += (mouse.x * 0.5 - camera.position.x) * 0.04;
    camera.position.y += (-mouse.y * 0.35 - camera.position.y) * 0.04;
    camera.lookAt(0, 0, 0);

    renderer.render(scene, camera);
  });
})();
