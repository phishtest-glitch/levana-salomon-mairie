/* ═══════════════════════════════════════════════════════════════
   L'enveloppe de lin en 3D.
   Quatre rabats de tissu, courbés et éclairés en temps réel. Le fond
   du canvas est transparent : la vraie page est déjà dessous, et les
   ombres des rabats tombent dessus pendant l'ouverture.
   ═══════════════════════════════════════════════════════════════ */
const Enveloppe = (() => {
  'use strict';
  const boite = document.getElementById('enveloppe');
  const toile = document.getElementById('scene');
  let rendu, scene, camera, soleil, sol, rabats = [], sceau, W, H, cadre = 0, images, pret = false, parti = false;

  const charge = src => new Promise((ok, ko) => { const i = new Image(); i.onload = () => ok(i); i.onerror = ko; i.src = src; });
  const borne = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const doux = t => { t = borne(t); return t * t * t * (t * (t * 6 - 15) + 10); };

  /* demi-largeur d'un rabat à la distance s de sa charnière : bords droits, pointe arrondie */
  const profil = r => s => { const p = r.demi / r.vive; return p * Math.sqrt(Math.max(0, (r.vive - s) ** 2 - r.rond ** 2)); };

  function formes() {
    const w = W / 2 + 14, h = H / 2 + 14, m = Math.min(W, H), cy = H * .06, rond = m * .035;
    // o : milieu de la charnière, u : le long de la charnière, d : vers la pointe
    const f = (nom, o, u, d, demi, long, z) => ({ nom, o, u, d, demi, vive: long + rond, rond, long, z });
    return [
      f('bas',    [0, -h],  [1, 0], [0, 1],  w, h + cy + m * .03, 1),
      f('gauche', [-w, cy * .5], [0, 1], [1, 0],  h + cy * .5, w + m * .035, 3),
      f('droite', [w, cy * .5],  [0, 1], [-1, 0], h + cy * .5, w + m * .035, 5),
      f('haut',   [0, h],   [1, 0], [0, -1], w, h - cy + m * .10, 7)
    ];
  }

  /* le tissu de chaque rabat : broderie, liseré de lumière et surpiqûre */
  function tissu(r) {
    const e = Math.min(2, Math.max(1, 1500 / Math.max(W, H)), window.devicePixelRatio || 1) || 1;
    const c = document.createElement('canvas'); c.width = Math.round(W * e); c.height = Math.round(H * e);
    const x = c.getContext('2d'); x.scale(e, e);
    const i = images.face, k = Math.max(W / i.width, H / i.height);
    x.drawImage(i, (W - i.width * k) / 2, (H - i.height * k) / 2, i.width * k, i.height * k);
    const bord = retrait => {
      const p = profil(r), a = [], b = [];
      for (let n = 0; n <= 90; n++) {
        const s = (r.long - retrait * 1.4) * n / 90, l = Math.max(0, p(Math.min(r.long, s)) - retrait * Math.hypot(1, r.demi / r.vive));
        for (const [t, g] of [[a, 1], [b, -1]]) t.push([W / 2 + r.o[0] + r.u[0] * l * g + r.d[0] * s, H / 2 - (r.o[1] + r.u[1] * l * g + r.d[1] * s)]);
      }
      x.beginPath(); a.concat(b.reverse()).forEach((q, n) => n ? x.lineTo(...q) : x.moveTo(...q));
    };
    x.lineJoin = 'round';
    bord(0); x.strokeStyle = 'rgba(120,88,48,.28)'; x.lineWidth = 9; x.stroke();
    bord(0); x.strokeStyle = '#fbf3e4'; x.lineWidth = 4.5; x.stroke();
    const d = Math.max(11, Math.min(W, H) * .03);
    x.setLineDash([9, 6]); x.lineCap = 'round';
    x.save(); x.translate(1, 1.4); bord(d); x.strokeStyle = 'rgba(96,68,34,.45)'; x.lineWidth = 2.6; x.stroke(); x.restore();
    bord(d); x.strokeStyle = '#cfae7c'; x.lineWidth = 2; x.stroke();
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
  }
  function doublure() {
    const t = new THREE.CanvasTexture(images.doublure); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(W / 300, H / 300); return t;
  }

  const NL = 28, NS = 56;
  function maille(r, dos) {
    const p = profil(r), n = (NL + 1) * (NS + 1), g = new THREE.BufferGeometry(), uv = new Float32Array(n * 2), idx = [];
    r.pas = []; r.demis = [];
    for (let j = 0; j <= NS; j++) { const s = r.long * (1 - (1 - j / NS) ** 1.35); r.pas.push(s); r.demis.push(p(s)); }
    for (let j = 0, k = 0; j <= NS; j++) for (let i = 0; i <= NL; i++, k++) {
      const l = (i / NL * 2 - 1) * r.demis[j];
      uv[k * 2] = (r.o[0] + r.u[0] * l + r.d[0] * r.pas[j]) / W + .5; uv[k * 2 + 1] = (r.o[1] + r.u[1] * l + r.d[1] * r.pas[j]) / H + .5;
      if (i < NL && j < NS) { const a = k, b = k + 1, c = k + NL + 1, d = c + 1; idx.push(a, b, c, b, d, c); }
    }
    // la face doit regarder la caméra quand le rabat est fermé
    if (r.u[0] * r.d[1] - r.u[1] * r.d[0] < 0) for (let q = 0; q < idx.length; q += 3) [idx[q + 1], idx[q + 2]] = [idx[q + 2], idx[q + 1]];
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(idx); r.geo = g;
    const a = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ map: tissu(r), side: THREE.FrontSide }));
    const b = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ map: dos, side: THREE.BackSide }));
    a.material.shadowSide = THREE.DoubleSide;
    for (const m of [a, b]) { m.receiveShadow = true; m.frustumCulled = false; scene.add(m); }
    a.castShadow = true;
  }

  /* angle : ouverture à la charnière, courbe : le tissu s'enroule vers sa pointe */
  function plie(r, angle, courbe) {
    const P = r.geo.attributes.position.array, N = r.geo.attributes.normal.array;
    let x = 0, z = 0, av = 0; r.trace = [];
    for (let j = 0, k = 0; j <= NS; j++) {
      const s = r.pas[j], a = angle + courbe * (s / r.long), ds = s - av, am = angle + courbe * ((s + av) / 2 / r.long);
      x += Math.cos(am) * ds; z += Math.sin(am) * ds; av = s;
      const ca = Math.cos(a), sa = Math.sin(a); r.trace.push([s, x, z, a]);
      for (let i = 0; i <= NL; i++, k += 3) {
        const l = (i / NL * 2 - 1) * r.demis[j];
        P[k] = r.o[0] + r.u[0] * l + r.d[0] * x; P[k + 1] = r.o[1] + r.u[1] * l + r.d[1] * x; P[k + 2] = r.z + z;
        N[k] = -sa * r.d[0]; N[k + 1] = -sa * r.d[1]; N[k + 2] = ca;
      }
    }
    r.geo.attributes.position.needsUpdate = r.geo.attributes.normal.needsUpdate = true;
  }

  /* le sceau est cousu sur la pointe du rabat : il se courbe avec lui */
  function poseSceau(r, appui) {
    const g = sceau.geometry, plat = sceau.userData.plat, P = g.attributes.position.array, N = g.attributes.normal.array;
    const k = 1 - appui * .035, e = 6 - appui * 3, s0 = r.long - sceau.userData.recul, T = r.trace, bout = T[NS];
    for (let i = 0; i < P.length; i += 3) {
      const s = s0 + r.d[1] * plat[i + 1] * k; let x, z, a;
      if (s >= r.long) { a = bout[3]; x = bout[1] + Math.cos(a) * (s - r.long); z = bout[2] + Math.sin(a) * (s - r.long); }
      else { let j = 1; while (j < NS && T[j][0] < s) j++; const A = T[j - 1], B = T[j], q = borne((s - A[0]) / (B[0] - A[0] || 1)); x = A[1] + (B[1] - A[1]) * q; z = A[2] + (B[2] - A[2]) * q; a = A[3] + (B[3] - A[3]) * q; }
      const ny = -Math.sin(a) * r.d[1], nz = Math.cos(a);
      P[i] = plat[i] * k; P[i + 1] = r.o[1] + r.d[1] * x + ny * e; P[i + 2] = r.z + z + nz * e; N[i] = 0; N[i + 1] = ny; N[i + 2] = nz;
    }
    g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = true;
  }

  function pose(t) {
    // t en secondes ; -1 = fermé. [départ, durée, angle final]
    const jeu = { haut: [.12, 1.9, 2.95], gauche: [.72, 1.75, 2.9], droite: [.86, 1.75, 2.9], bas: [1.3, 1.6, 2.9] };
    for (const r of rabats) {
      const [d, l, fin] = jeu[r.nom], q = borne((t - d) / l), o = doux(q);
      plie(r, o * fin, Math.sin(Math.PI * borne(q * 1.5)) * .85 * (1 - q) - Math.sin(Math.PI * q) * .28 + (t < 0 ? .012 : 0));
    }
    poseSceau(rabats[3], t < 0 ? 0 : Math.sin(Math.PI * borne(t / .3)));
    camera.position.z = camera.userData.z * (1 - .05 * doux((t - .6) / 2.4));
    rendu.render(scene, camera);
  }

  function disque(R) {                       // anneaux concentriques, assez fins pour plier
    const A = 72, B = 14, p = [0, 0, 0], uv = [.5, .5], ix = [];
    for (let b = 1; b <= B; b++) for (let a = 0; a < A; a++) {
      const t = a / A * Math.PI * 2, c = Math.cos(t) * b / B, d = Math.sin(t) * b / B; p.push(c * R, d * R, 0); uv.push(.5 + c * .4925, .5 + d * .4925);
      const o = 1 + (b - 1) * A, n = (a + 1) % A;
      if (b === 1) ix.push(0, 1 + a, 1 + n); else ix.push(o - A + a, o + a, o + n, o - A + a, o + n, o - A + n);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(p), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(p.length), 3));
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(uv), 2)); g.setIndex(ix); return g;
  }

  function construit() {
    W = boite.clientWidth; H = boite.clientHeight;
    const pd = Math.min(2, window.devicePixelRatio || 1);
    rendu.setPixelRatio(pd); rendu.setSize(W, H, false);
    if (scene) scene.traverse(o => { if (o.isMesh) { o.geometry.dispose(); o.material.map && o.material.map.dispose(); o.material.dispose(); } });
    scene = new THREE.Scene();
    const fov = 32, z = H / 2 / Math.tan(fov * Math.PI / 360), g = Math.max(W, H);
    camera = new THREE.PerspectiveCamera(fov, W / H, z * .05, z * 3); camera.position.z = z; camera.userData.z = z;
    scene.add(new THREE.HemisphereLight(0xffffff, 0xf4eadb, 1.95));
    soleil = new THREE.DirectionalLight(0xfffaf1, 1.7); soleil.position.set(-g * .55, g * .75, g * 1.25);
    soleil.castShadow = true; soleil.shadow.mapSize.set(1024, 1024); soleil.shadow.radius = 5; soleil.shadow.bias = -.0012; soleil.shadow.normalBias = 1.2; soleil.shadow.intensity = .75;
    const c = soleil.shadow.camera, e = Math.hypot(W, H) * .62; c.left = -e; c.right = e; c.top = e; c.bottom = -e; c.near = g * .2; c.far = g * 3; scene.add(soleil);
    sol = new THREE.Mesh(new THREE.PlaneGeometry(W * 1.3, H * 1.3), new THREE.ShadowMaterial({ color: 0x7a5223, opacity: .36 })); sol.position.z = -6; sol.receiveShadow = true; scene.add(sol);
    const dos = doublure();
    rabats = formes(); rabats.forEach(r => maille(r, dos));
    const D = Math.min(W * .62, H * .34, 300);
    const ts = new THREE.CanvasTexture(images.sceau); ts.colorSpace = THREE.SRGBColorSpace; ts.anisotropy = 4;
    sceau = new THREE.Mesh(disque(D / 2 * .985), new THREE.MeshLambertMaterial({ map: ts, side: THREE.DoubleSide }));
    sceau.userData.plat = sceau.geometry.attributes.position.array.slice(); sceau.frustumCulled = false; sceau.castShadow = true; sceau.receiveShadow = true; sceau.userData.recul = Math.min(W, H) * .10; scene.add(sceau);
    pose(-1);
  }

  async function prepare() {
    try {
      const face = innerWidth >= innerHeight ? 'img/envl.jpg' : 'img/envp.jpg';
      const [a, b, c] = await Promise.all([charge(face), charge('img/doublure.jpg'), charge('img/medaillon.webp')]);
      if (parti) return;
      images = { face: a, doublure: b, sceau: c };
      rendu = new THREE.WebGLRenderer({ canvas: toile, alpha: true, antialias: true, powerPreference: 'high-performance' });
      rendu.outputColorSpace = THREE.SRGBColorSpace; rendu.toneMapping = THREE.NoToneMapping;
      rendu.shadowMap.enabled = true; rendu.shadowMap.type = THREE.PCFShadowMap;
      construit(); pret = true; boite.classList.add('prete');
      let att = 0; addEventListener('resize', () => { if (parti) return; clearTimeout(att); att = setTimeout(() => { if (!parti && (Math.abs(boite.clientWidth - W) > 1 || Math.abs(boite.clientHeight - H) > 1)) construit(); }, 120); });
    } catch (err) { pret = false; }           // sans WebGL : l'image de l'enveloppe reste, puis fond
  }

  function range(fini) {
    cancelAnimationFrame(cadre); boite.remove();
    if (rendu) { scene.traverse(o => { if (o.isMesh) { o.geometry.dispose(); o.material.map && o.material.map.dispose(); o.material.dispose(); } }); rendu.dispose(); rendu.forceContextLoss && rendu.forceContextLoss(); rendu = null; }
    fini && fini();
  }

  function ouvre(milieu, fini) {
    if (parti) return; parti = true; boite.classList.add('ouvre');
    const calme = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!pret || calme) { milieu(); boite.classList.add('fondu'); setTimeout(() => range(fini), calme ? 50 : 1000); return; }
    let t0 = 0, dit = false; const DUREE = 3.0;
    const suite = n => {
      t0 = t0 || n; const t = (n - t0) / 1000;
      if (!dit && t > 1.35) { dit = true; milieu(); }
      if (t >= DUREE) { if (!dit) milieu(); return range(fini); }
      pose(t); cadre = requestAnimationFrame(suite);
    };
    cadre = requestAnimationFrame(suite);
  }
  return { prepare, ouvre, _pose: t => pose(t) };
})();
