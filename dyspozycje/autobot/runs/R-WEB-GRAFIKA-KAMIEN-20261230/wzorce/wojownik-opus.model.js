// Wojownik epoki kamienia — nowoczesny avatar w stylu Roblox (three.js 0.160)
// Przód = +Z, lewa strona postaci = +X, stopy na y = 0.
const TEAM = '#B3261E';

export default function build(THREE) {
  const root = new THREE.Group();
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const C = {
    skin: '#e3a577', hair: '#4f2b15', hairTip: '#86502a', hide: '#ab7443', hideDk: '#5f381c', strap: '#4b2c18',
    fur: '#7d6248', furTip: '#e2cda6', bone: '#f0e4c8', wood: '#a8713c', woodDk: '#7a4b25', stone: '#8d949b', linen: '#cfb58a', boot: '#6d4224',
  };
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const rr = (a, b) => a + (b - a) * rnd();

  // ───────── tekstury (canvas) ─────────
  const canvasTex = (w, h, draw, srgb = true) => {
    const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
    if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t;
  };
  const blotch = (n, rMin, rMax, lo, hi, al) => (g, w, h) => {
    g.fillStyle = '#ececec'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < n; i++) {
      const v = Math.round(rr(lo, hi)), x = rnd() * w, y = rnd() * h, r = rr(rMin, rMax);
      for (const dx of [-w, 0, w]) for (const dy of [-h, 0, h]) {
        if (x + dx + r < 0 || x + dx - r > w || y + dy + r < 0 || y + dy - r > h) continue;
        const q = g.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, r);
        q.addColorStop(0, `rgba(${v},${v},${v},${al})`); q.addColorStop(1, `rgba(${v},${v},${v},0)`);
        g.fillStyle = q; g.fillRect(x + dx - r, y + dy - r, 2 * r, 2 * r);
      }
    }
  };
  const leatherT = canvasTex(256, 256, blotch(130, 14, 50, 185, 255, .5));
  const stoneT = canvasTex(256, 256, (g, w, h) => { blotch(90, 12, 46, 175, 255, .6)(g, w, h); for (let i = 0; i < 260; i++) { g.fillStyle = rnd() < .5 ? 'rgba(90,95,100,.4)' : 'rgba(255,255,255,.55)'; g.beginPath(); g.arc(rnd() * w, rnd() * h, rr(.6, 2), 0, 7); g.fill(); } });
  const woodT = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#f0f0f0'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 46; i++) { const x = rnd() * w, a = rr(2, 7); g.strokeStyle = `rgba(95,75,60,${rr(.12, .42)})`; g.lineWidth = rr(1, 3.5); g.beginPath(); for (let y = 0; y <= h; y += 8) g.lineTo(x + a * Math.sin(y / h * 6.283 + i), y); g.stroke(); }
  });
  const clothT = canvasTex(128, 128, (g, w, h) => {
    g.fillStyle = '#f4f4f4'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < w; i += 4) { g.fillStyle = `rgba(110,100,95,${rr(.08, .22)})`; g.fillRect(i, 0, 1.6, h); g.fillStyle = `rgba(110,100,95,${rr(.08, .22)})`; g.fillRect(0, i, w, 1.6); }
  });
  const M = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: .72, metalness: 0, ...o });
  const m = {
    skin: M(C.skin, { roughness: .6 }),
    hide: M(C.hide, { map: leatherT, bumpMap: leatherT, bumpScale: 1.2 }),
    hideDk: M(C.hideDk, { map: leatherT }), strap: M(C.strap, { roughness: .6 }),
    boot: M(C.boot, { map: leatherT }), linen: M(C.linen, { map: clothT, roughness: .9 }),
    team: M(TEAM, { map: clothT, roughness: .8 }), teamPlain: M(TEAM, { roughness: .65 }),
    bone: M(C.bone, { roughness: .42 }), wood: M(C.wood, { map: woodT }), woodDk: M(C.woodDk, { map: woodT }),
    stone: M(C.stone, { map: stoneT, bumpMap: stoneT, bumpScale: 1.5, roughness: .85 }),
    vc: M('#ffffff', { vertexColors: true, roughness: .55 }), fur: M('#ffffff', { vertexColors: true, roughness: .95 }),
    furBase: M(C.fur, { roughness: 1 }), hair: M(C.hair, { roughness: .6 }),
  };

  // ───────── geometria ─────────
  const smooth = (geo) => { // wspólne normalne dla wierzchołków o tej samej pozycji
    const p = geo.attributes.position, ix = geo.index.array;
    let vol = 0; const a = V(), b = V(), c = V(), n = V();
    for (let i = 0; i < ix.length; i += 3) { a.fromBufferAttribute(p, ix[i]); b.fromBufferAttribute(p, ix[i + 1]); c.fromBufferAttribute(p, ix[i + 2]); vol += a.dot(n.crossVectors(b, c)); }
    if (vol < 0) for (let i = 0; i < ix.length; i += 3) { const t = ix[i + 1]; ix[i + 1] = ix[i + 2]; ix[i + 2] = t; }
    const map = new Map(), id = new Int32Array(p.count); const acc = [];
    for (let i = 0; i < p.count; i++) {
      const k = Math.round(p.getX(i) * 2e4) + '_' + Math.round(p.getY(i) * 2e4) + '_' + Math.round(p.getZ(i) * 2e4);
      if (!map.has(k)) { map.set(k, acc.length); acc.push(V()); } id[i] = map.get(k);
    }
    for (let i = 0; i < ix.length; i += 3) {
      a.fromBufferAttribute(p, ix[i]); b.fromBufferAttribute(p, ix[i + 1]).sub(a); c.fromBufferAttribute(p, ix[i + 2]).sub(a); n.crossVectors(b, c);
      for (let j = 0; j < 3; j++) acc[id[ix[i + j]]].add(n);
    }
    const N = new Float32Array(p.count * 3);
    acc.forEach(q => q.normalize());
    for (let i = 0; i < p.count; i++) acc[id[i]].toArray(N, i * 3);
    geo.setAttribute('normal', new THREE.BufferAttribute(N, 3)); return geo;
  };
  const make = (P, U, I, col) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
    if (col) g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(I); return smooth(g);
  };
  // zaokrąglony box; k = segmenty narożnika, mm = segmenty płaskie, def = deformacja wierzchołka
  const rbox = (w, h, d, r, { k = 2, mm = [1, 1, 1], def } = {}) => {
    const nn = mm.map(q => 2 * k + q), sz = [w, h, d], g = new THREE.BoxGeometry(w, h, d, ...nn), p = g.attributes.position;
    const dir = [0, 0, 0], inn = [0, 0, 0], v = V();
    for (let i = 0; i < p.count; i++) {
      for (let a = 0; a < 3; a++) {
        const H = sz[a] / 2, j = Math.round((p.getComponent(i, a) / sz[a] + .5) * nn[a]), q = mm[a];
        if (j <= k) { dir[a] = -Math.tan(Math.PI / 4 * (1 - j / k)); inn[a] = -(H - r); }
        else if (j >= k + q) { dir[a] = Math.tan(Math.PI / 4 * (j - k - q) / k); inn[a] = H - r; }
        else { dir[a] = 0; inn[a] = (H - r) * (2 * (j - k) / q - 1); }
      }
      const l = Math.hypot(...dir); v.set(inn[0] + r * dir[0] / l, inn[1] + r * dir[1] / l, inn[2] + r * dir[2] / l);
      if (def) def(v); p.setXYZ(i, v.x, v.y, v.z);
    }
    return smooth(g);
  };
  // wstęga/kosmyk/rzemień: przekrój eliptyczny wzdłuż krzywej, spłaszczony względem "na zewnątrz"
  const ribbon = (pts, o) => {
    const { w, t = w, closed = false, seg = 8, rad = 6, c = V(0, 0, 0), nrm, taper = null, c0 = '#fff', c1 = c0, pw = 1 } = o;
    const cur = new THREE.CatmullRomCurve3(pts, closed), P = [], U = [], I = [], K = [], A = new THREE.Color(c0), B = new THREE.Color(c1), q = new THREE.Color();
    for (let i = 0; i <= seg; i++) {
      const u = i / seg, p = cur.getPoint(u), T = cur.getTangent(u), N = nrm ? nrm.clone() : p.clone().sub(c);
      N.addScaledVector(T, -N.dot(T)).normalize(); const S = V().crossVectors(T, N), f = taper ? Math.max(taper(u), .02) : 1;
      q.copy(A).lerp(B, Math.pow(u, 1.3));
      for (let j = 0; j <= rad; j++) {
        const a = j / rad * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a), e = v => Math.sign(v) * Math.pow(Math.abs(v), pw);
        const x = p.clone().addScaledVector(S, e(ca) * w * f).addScaledVector(N, e(sa) * t * (taper ? Math.sqrt(f) * .4 + f * .6 : 1));
        P.push(x.x, x.y, x.z); U.push(j / rad, u * 3); K.push(q.r, q.g, q.b);
        if (i < seg && j < rad) { const s = i * (rad + 1) + j, z = s + rad + 1; I.push(s, z, s + 1, s + 1, z, z + 1); }
      }
    }
    if (!closed) for (const i of [0, seg]) {
      const p = cur.getPoint(i / seg), z = P.length / 3; P.push(p.x, p.y, p.z); U.push(0, 0); q.copy(i ? B : A); K.push(q.r, q.g, q.b);
      for (let j = 0; j < rad; j++) { const s = i * (rad + 1) + j; i ? I.push(z, s + 1, s) : I.push(z, s, s + 1); }
    }
    return make(P, U, I, K);
  };
  const sup = (a, b, n, th) => Math.pow(Math.pow(Math.abs(Math.sin(th)) / a, n) + Math.pow(Math.abs(Math.cos(th)) / b, n), -1 / n);
  // ubranie: powłoka z grubością; size(v,th) -> [a, b, dodatek]
  const shell = (size, bot, top, { t = .02, N = 40, R = 3, n = 4.5, uv = [4, 1] } = {}) => {
    const P = [], U = [], I = [], rows = 2 * R + 2;
    for (let i = 0; i <= rows; i++) {
      const ii = i % rows, out = ii <= R, v = out ? ii / R : (rows - 1 - ii) / R;
      for (let j = 0; j <= N; j++) {
        const th = (j % N) / N * Math.PI * 2, [a, b, e = 0] = size(v, th), rd = sup(a, b, n, th) + e - (out ? 0 : t);
        const y0 = typeof bot === 'function' ? bot(th) : bot, y1 = typeof top === 'function' ? top(th) : top;
        P.push(Math.sin(th) * rd, y0 + (y1 - y0) * v, Math.cos(th) * rd); U.push(j / N * uv[0], v * uv[1]);
        if (i < rows && j < N) { const s = i * (N + 1) + j, z = s + N + 1; I.push(s, s + 1, z, s + 1, z + 1, z); }
      }
    }
    return make(P, U, I);
  };
  const add = (par, geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); par.add(o); return o; };
  const grp = (par, x = 0, y = 0, z = 0, ry = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; par.add(g); return g; };
  // układ lokalny: +y od A do B, z wg podpowiedzi
  const frame = (par, A, B, hint) => {
    const g = grp(par, A.x, A.y, A.z), y = B.clone().sub(A).normalize(), z = hint.clone().addScaledVector(y, -hint.dot(y)).normalize();
    g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(V().crossVectors(y, z), y, z)); return g;
  };
  const leaf = u => (u < .35 ? .62 + .38 * Math.sin(u / .35 * Math.PI / 2) : Math.pow(Math.cos((u - .35) / .65 * Math.PI / 2), .85));
  const lock = (par, pts, w, t, o = {}) => add(par, ribbon(pts, { w, t, seg: 7, rad: 6, taper: leaf, c0: C.hair, c1: C.hairTip, ...o }), o.mat || m.vc);
  const tuft = (par, p, dir, out, len, w) => {
    const e = p.clone().addScaledVector(dir, len), mid = p.clone().addScaledVector(dir, len * .5).addScaledVector(out, len * .22);
    return add(par, ribbon([p, mid, e], { w, t: w * .6, seg: 3, rad: 4, taper: leaf, nrm: out, c0: C.fur, c1: C.furTip }), m.fur);
  };
  const stitchG = new THREE.CylinderGeometry(.0065, .0065, .036, 3, 1, true);
  const stitch = (par, x, y, z, rz = 0, ry = 0, mat = m.bone) => { const s = add(par, stitchG, mat, x, y, z); s.rotation.set(0, ry, rz, 'YXZ'); return s; };
  const studG = new THREE.SphereGeometry(1, 7, 3, 0, Math.PI * 2, 0, Math.PI / 2);
  const stud = (par, x, y, z, r, mat = m.bone) => { const s = add(par, studG, mat, x, y, z, Math.PI / 2); s.scale.set(r, r * .75, r); return s; };

  // ═════════ NOGI ═════════
  const hipY = .72;
  const leg = (sx, kneeZ, ankZ, yaw) => {
    const H = V(sx * .15, hipY, 0), K = V(sx * .165, .42, kneeZ), A = V(sx * .175, .13, ankZ), F = V(0, 0, 1);
    const up = frame(root, H, K, F), uL = H.distanceTo(K);
    add(up, rbox(.255, uL + .16, .26, .095, { k: 2 }), m.skin, 0, uL / 2 - .01, 0);
    const lo = frame(root, K, A, F), L = K.distanceTo(A);
    add(lo, rbox(.24, L + .15, .245, .08, { k: 1 }), m.skin, 0, L / 2, 0);
    // owijki na łydkach — ukośne, nachodzące pasy
    for (let i = 0; i < 4; i++) {
      const s = sx;
      add(lo, shell((v, th) => [.133, .136, .008 * Math.sin(v * Math.PI)], -.027, .027, { t: .022, N: 20, R: 1 }), i % 2 ? m.linen : m.hide, 0, .04 + i * .046, 0, .06, 0, .15 * s);
    }
    const kn = add(lo, rbox(.045, .035, .03, .012, { k: 1 }), m.linen, -sx * .07, .05, .142, 0, 0, .5); kn.name = 'węzeł';
    for (const q of [-1, 1]) add(lo, ribbon([V(-sx * .07, .05, .145), V(-sx * .07 + q * .02, .08, .155), V(-sx * .07 + q * .032, .12, .148)], { w: .011, t: .005, seg: 4, rad: 5, nrm: F }), m.linen);
    // but: stopa, podeszwa, cholewka, futro
    const b = grp(root, A.x, 0, A.z, yaw);
    add(b, rbox(.285, .165, .40, .078, { k: 2, mm: [1, 1, 3], def: v => { if (v.z > 0 && v.y > 0) v.y *= 1 - v.z * 1.3; v.x *= 1 + .1 * Math.max(0, v.z) / .2; } }), m.boot, 0, .098, .065);
    add(b, shell(v => [.15, .213, .004 * v], 0, .045, { t: .07, N: 24, R: 1, n: 3.4 }), m.strap, 0, 0, .065);
    add(b, shell(v => [.142 - .004 * v, .146], .07, .225, { t: .03, N: 20, R: 1 }), m.boot);
    for (let i = 0; i < 3; i++) add(b, ribbon([V(-.065, .115 + i * .008, .19 - i * .035), V(0, .152 + i * .012, .192 - i * .035), V(.065, .115 + i * .008, .19 - i * .035)], { w: .012, t: .007, seg: 5, rad: 5, nrm: V(0, 1, .5) }), m.linen);
    add(b, shell((v, th) => [.158, .162, .018 * Math.sin(v * Math.PI)], .185, .262, { t: .045, N: 18, R: 1 }), m.furBase);
    for (let r = 0; r < 2; r++) for (let i = 0; i < 14; i++) {
      const th = (i + r * .5) / 14 * Math.PI * 2 + rr(-.06, .06), o = V(Math.sin(th), 0, Math.cos(th)), rad = sup(.158, .162, 4, th);
      tuft(b, o.clone().multiplyScalar(rad - .004).setY(.262 - r * .038), V(o.x * .35, -1, o.z * .35).normalize(), V(o.x, .25, o.z).normalize(), rr(.07, .088), .034);
    }
  };
  leg(1, .15, .165, .22);
  leg(-1, -.05, -.17, -.38);

  // ═════════ BIODRA: spódnica tuniki, przepaska, pas ═════════
  const hips = grp(root, 0, 0, 0, .06);
  add(hips, rbox(.53, .2, .31, .09, { k: 1 }), m.hideDk, 0, .755, 0);
  const rag = th => { const q = th / (Math.PI * 2) * 17, f = q - Math.floor(q), i = Math.floor(q); return .545 + .055 * Math.abs(f - .5) * 2 + .022 * Math.sin(i * 2.4) + .014 * Math.sin(i * 5.1); };
  add(hips, shell((v, th) => { const s = 1 - v; return [.292 + .055 * s, .188 + .082 * s, .013 * s * Math.sin(th * 13 + .7)]; }, rag, .83, { t: .02, N: 68, R: 2 }), m.hide);
  const cloth = (s) => { // przepaska biodrowa w barwie drużyny
    const h = s > 0 ? .39 : .42;
    const g = add(hips, rbox(.27, h, .026, .012, { k: 1, mm: [6, 4, 1], def: v => {
      const t = .5 - v.y / h, x = v.x; v.x *= 1 + .16 * t; v.z += .105 * Math.pow(t, .8) + .011 * t * Math.sin(x * 58) - .25 * x * x;
      if (t > .5) v.y -= (t - .5) * 2 * (.05 - Math.abs(x) * .42 + .014 * Math.sin(x * 95));
    } }), m.team, 0, .815 - h / 2, s * .212, 0, s > 0 ? 0 : Math.PI);
    for (let i = -3; i <= 3; i++) { const x = i * .036; add(g, stitchG, m.bone, x * 1.12, -h * .3 - .025 + Math.abs(x) * .3, .113 + .009 * Math.sin(x * 58) - .25 * x * x, 0, 0, i % 2 ? .6 : -.6); }
  };
  cloth(1); cloth(-1);
  add(hips, shell(v => [.312, .212, .006 * Math.sin(v * Math.PI)], .772, .852, { t: .03, N: 32, R: 1 }), m.strap);
  for (const y of [.785, .839]) add(hips, shell(v => [.317, .217], y - .005, y + .005, { t: .01, N: 26, R: 1 }), m.linen);
  // kościana klamra
  add(hips, rbox(.125, .105, .034, .016, { k: 1 }), m.bone, 0, .812, .226);
  add(hips, rbox(.07, .052, .02, .009, { k: 1 }), m.strap, 0, .812, .238);
  add(hips, rbox(.018, .085, .02, .008, { k: 1 }), m.bone, 0, .812, .247);
  // mieszek (prawa strona postaci)
  const pouch = grp(hips, -.195, .725, .262, -.12);
  add(pouch, rbox(.125, .135, .085, .04, { k: 2, def: v => { v.x *= 1 - v.y * 1.4; } }), m.hideDk);
  add(pouch, rbox(.128, .07, .094, .028, { k: 1, def: v => { if (v.y < 0) v.y -= .025 * (1 - Math.abs(v.x) / .064); } }), m.hide, 0, .045, .003);
  add(pouch, rbox(.028, .04, .02, .009, { k: 1 }), m.bone, 0, .008, .054);
  add(pouch, rbox(.05, .1, .018, .008, { k: 1 }), m.strap, 0, .09, -.02);
  // nóż w pochwie (lewa strona, z przodu)
  const kn = grp(hips, .205, .79, .25); kn.rotation.set(-.12, .15, .2);
  add(kn, rbox(.066, .2, .034, .015, { k: 2, mm: [1, 3, 1], def: v => { if (v.y < 0) v.x *= 1 + v.y * 5; } }), m.hideDk, 0, -.105, 0);
  add(kn, rbox(.076, .03, .044, .013, { k: 1 }), m.linen, 0, -.018, 0);
  add(kn, rbox(.04, .115, .036, .016, { k: 1, def: v => { v.x *= 1 + v.y * v.y * 90; } }), m.bone, 0, .06, 0);
  add(kn, rbox(.044, .022, .041, .01, { k: 1 }), m.strap, 0, .035, 0); add(kn, rbox(.044, .022, .041, .01, { k: 1 }), m.strap, 0, .075, 0);
  for (let i = 0; i < 3; i++) stitch(kn, 0, -.06 - i * .035, .017, 1.2);

  // ═════════ TUŁÓW (lekki skręt) ═════════
  const up = grp(root, 0, 0, 0, .2);
  const A = y => .272 + .036 * Math.min(1, Math.max(0, (y - .8) / .35)), B = y => .16 + .018 * Math.min(1, Math.max(0, (y - .8) / .35));
  add(up, rbox(.616, .56, .356, .1, { k: 2, mm: [1, 3, 1], def: v => { const y = v.y + 1.05; v.x *= A(y) / .308; v.z *= B(y) / .178; if (v.z > .1 && v.y > .02) v.z += .012 * Math.sin(Math.min(1, Math.abs(v.x) / .28) * Math.PI); } }), m.skin, 0, 1.05, 0);
  add(up, new THREE.CylinderGeometry(.115, .13, .12, 16), m.skin, 0, 1.35, 0);
  const tunTop = th => { const x = Math.sin(th) * sup(.33, .2, 5, th) / .33; return 1.135 + .125 * x + .006 * Math.sin(th * 9); };
  const tun = (th, y, o = 0) => { const r = sup(A(y) + .024 + o, B(y) + .026 + o, 5, th); return V(Math.sin(th) * r, y, Math.cos(th) * r); };
  add(up, shell((v, th) => { const y = .8 + (tunTop(th) - .8) * v; const fold = .008 * Math.sin(th * 5 + v * 5) * Math.sin(v * Math.PI) + .006 * Math.sin(th * 11 - v * 3) * (1 - v); return [A(y) + .026, B(y) + .028, fold]; }, .8, tunTop, { t: .022, N: 44, R: 4, n: 5 }), m.hide);
  // zawinięta krawędź dekoltu + ścieg
  const edge = []; for (let i = 0; i < 36; i++) { const th = i / 36 * Math.PI * 2; edge.push(tun(th, tunTop(th), .004)); }
  add(up, ribbon(edge, { w: .02, t: .013, closed: true, seg: 40, rad: 5, c: V(0, 1.1, 0) }), m.hideDk);
  for (let i = 0; i < 40; i++) { const th = i / 40 * Math.PI * 2, y = tunTop(th) - .038, p = tun(th, y, .008); const s = stitch(up, p.x, y, p.z, .35, Math.atan2(p.x / .11, p.z / .04)); s.scale.setScalar(.9); }
  // ramię tuniki na lewym barku
  add(up, ribbon([V(.19, 1.2, .205), V(.195, 1.3, .165), V(.2, 1.342, 0), V(.195, 1.3, -.165), V(.19, 1.2, -.205)], { w: .1, t: .016, seg: 14, rad: 8, c: V(.19, 1.12, 0), pw: .6 }), m.hide);
  // PLECY: szew środkowy, łata, rzemień tarczy
  add(up, ribbon([V(0, .86, -.196), V(.004, .98, -.21), V(0, 1.11, -.214)], { w: .009, t: .007, seg: 6, rad: 5, nrm: V(0, 0, -1) }), m.strap);
  for (let i = 0; i < 6; i++) { const y = .88 + i * .042; for (const s of [-1, 1]) stitch(up, 0, y, -.206 - .008 * Math.min(1, i / 3), s * .85); }
  const patch = grp(up, .15, .965, -.215); patch.rotation.set(.05, Math.PI, -.12);
  add(patch, rbox(.15, .14, .02, .009, { k: 1, mm: [3, 3, 1], def: v => { v.x *= 1 + .06 * Math.sin(v.y * 40); v.y *= 1 + .06 * Math.sin(v.x * 37); } }), m.linen);
  for (let i = 0; i < 4; i++) for (const s of [-1, 1]) { stitch(patch, -.052 + i * .035, s * .066, .009, .15, 0, m.strap); stitch(patch, s * .071, -.05 + i * .034, .009, 1.45, 0, m.strap); }
  add(up, ribbon([V(.235, 1.0, .222), V(.235, 1.2, .222), V(.23, 1.32, .15), V(.21, 1.365, 0), V(.17, 1.3, -.17), V(.08, 1.18, -.232), V(-.09, 1.0, -.232), V(-.24, .84, -.2)], { w: .026, t: .009, seg: 26, rad: 6, c: V(0, 1.02, 0), pw: .7 }), m.strap);
  add(up, ribbon([V(.235, 1.02, .222), V(.235, .92, .214), V(.232, .83, .2)], { w: .026, t: .009, seg: 5, rad: 6, nrm: V(0, 0, 1), pw: .7 }), m.strap);
  add(up, rbox(.07, .05, .02, .009, { k: 1 }), m.bone, -.09, 1.0, -.238, 0, Math.PI, .8);
  add(up, rbox(.066, .045, .018, .008, { k: 1 }), m.bone, .235, 1.0, .232);
  // naszyjnik z 5 kłów
  const nk = []; for (let i = 0; i <= 12; i++) { const a = (i / 12 - .5) * 2; nk.push(V(a * .2, 1.155 + .165 * Math.pow(Math.abs(a), 2.2), .222 - .1 * Math.pow(Math.abs(a), 4))); }
  add(up, ribbon(nk, { w: .009, seg: 22, rad: 5, nrm: V(0, 0, 1) }), m.strap);
  for (let i = -2; i <= 2; i++) {
    const x = i * .058, y = 1.155 + .165 * Math.pow(Math.abs(x / .2), 2.2), l = .105 - Math.abs(i) * .014;
    add(up, ribbon([V(x, y + .006, .228), V(x * 1.03, y - l * .5, .246), V(x * 1.0 - .008 * Math.sign(i || 1), y - l, .234)], { w: .02, t: .017, seg: 6, rad: 7, nrm: V(0, 0, 1), taper: u => Math.pow(1 - u, .6) }), m.bone);
    add(up, rbox(.034, .022, .034, .01, { k: 1 }), m.teamPlain, x, y, .23);
  }
  // futrzany naramiennik na lewym barku
  const pd = grp(up, .385, 1.262, 0); pd.rotation.z = -.28;
  add(pd, new THREE.SphereGeometry(1, 12, 5, 0, Math.PI * 2, 0, Math.PI * .56), m.furBase).scale.set(.165, .125, .185);
  for (let r = 0; r < 4; r++) {
    const ph = [1.5, 1.12, .72, .3][r], cnt = [17, 15, 11, 6][r];
    for (let i = 0; i < cnt; i++) {
      const th = (i + (r % 2) * .5) / cnt * Math.PI * 2 + rr(-.08, .08), o = V(Math.sin(ph) * Math.sin(th), Math.cos(ph), Math.sin(ph) * Math.cos(th));
      const p = V(o.x * .16, o.y * .122, o.z * .18), d = V(Math.cos(ph) * Math.sin(th) + o.x * .28, -Math.sin(ph) - .1, Math.cos(ph) * Math.cos(th) + o.z * .28).normalize();
      tuft(pd, p, d, o.clone().normalize(), rr(.095, .125), .044);
    }
  }

  // ═════════ RAMIONA ═════════
  const fist = (g, thumb) => { // lokalnie: y = oś trzonka, z = kierunek przedramienia
    for (let i = 0; i < 4; i++) add(g, rbox(.2, .057, .185 - (i === 3 ? .02 : 0), .026, { k: 1 }), m.skin, 0, .078 - i * .051, .012);
    add(g, rbox(.175, .19, .15, .05, { k: 1 }), m.skin, 0, 0, -.025);
    add(g, rbox(.055, .13, .06, .026, { k: 1 }), m.skin, thumb * .098, .035, .035, .75);
  };
  const arm = (S, E, H, hint) => {
    const u = frame(root, S, E, hint), uL = S.distanceTo(E);
    add(u, rbox(.225, uL + .19, .235, .09, { k: 2, mm: [1, 3, 1], def: v => { const q = 1 + .06 * Math.cos(v.y * 9); v.x *= q; v.z *= q; } }), m.skin, 0, uL / 2, 0);
    const f = frame(root, E, H, hint), L = E.distanceTo(H);
    add(f, rbox(.215, L + .1, .22, .07, { k: 1 }), m.skin, 0, L / 2 - .04, 0);
    // karwasz: skóra, obszycia, sznurowanie
    add(f, shell((v, th) => [.121 - .008 * v, .124 - .008 * v, .003 * Math.sin(th * 6)], .055, L - .085, { t: .025, N: 20, R: 1 }), m.hideDk);
    for (const y of [.06, L - .09]) add(f, shell(v => [.13, .133, .006 * Math.sin(v * Math.PI)], y - .016, y + .016, { t: .025, N: 20, R: 1 }), m.hide);
    const n = 3; for (let i = 0; i < n; i++) for (const s of [-1, 1]) for (const q of [-1, 1]) { const st = add(f, stitchG, m.linen, 0, .1 + i * .04, q * .128, 0, 0, s * .95); st.scale.set(1.2, 1.9, 1.2); }
    return f;
  };
  // prawa ręka uniesiona z młotem
  const SR = V(-.405, 1.215, .083), ER = SR.clone().addScaledVector(V(-.8, .16, .25).normalize(), .27), HR = ER.clone().addScaledVector(V(-.1, .74, .66).normalize(), .345);
  arm(SR, ER, HR, V(1, .2, .9));
  const hDir = V(-.26, .68, -.68).normalize();
  const ham = frame(root, HR, HR.clone().add(hDir), HR.clone().sub(ER)); fist(ham, 1);
  // trzonek
  const hx = .012;
  add(ham, ribbon([V(0, -.235, 0), V(hx * .3, -.1, 0), V(0, .15, 0), V(-hx, .4, 0), V(0, .665, 0)], { w: .031, seg: 14, rad: 10, nrm: V(0, 0, 1), taper: u => 1.12 - .16 * Math.sin(u * Math.PI) }), m.wood);
  add(ham, rbox(.085, .055, .085, .025, { k: 1 }), m.woodDk, 0, -.235, 0);
  const coil = (y0, y1, turns, r, w, mat) => { const p = []; const n = Math.round(turns * 7); for (let i = 0; i <= n; i++) { const a = i / 7 * Math.PI * 2; p.push(V(Math.sin(a) * r, y0 + (y1 - y0) * i / n, Math.cos(a) * r)); } add(ham, ribbon(p, { w, t: .008, seg: n, rad: 4, c: V(0, (y0 + y1) / 2, 0), pw: .8 }), mat); };
  coil(-.195, -.1, 3, .036, .015, m.strap); coil(.11, .23, 4, .036, .015, m.strap);
  add(ham, ribbon([V(.03, -.2, .02), V(.06, -.25, .03), V(.05, -.33, .04)], { w: .011, t: .005, seg: 5, rad: 5, nrm: V(0, 0, 1) }), m.strap);
  // głowica: dwa obuchy po obu stronach
  const hd = grp(ham, 0, .55, 0);
  { const ax = V(-.95, 0, .3), q = ham.quaternion.clone().invert(); ax.applyQuaternion(q); hd.rotation.y = Math.atan2(-ax.z, ax.x); }
  add(hd, rbox(.5, .235, .215, .05, { k: 2, mm: [8, 1, 1], def: v => {
    const a = Math.min(1, Math.abs(v.x) / .25), f = .82 + .23 * THREE.MathUtils.smoothstep(a, .3, .72) - .05 * THREE.MathUtils.smoothstep(a, .86, 1);
    v.y *= f; v.z *= f; v.y += .003 * Math.sin(v.x * 40 + v.z * 30); v.z += .003 * Math.sin(v.x * 33 + v.y * 34); v.x += .004 * Math.sin(v.y * 31 + v.z * 27);
  } }), m.stone);
  const lash = (sx, off) => { const p = []; for (let i = 0; i < 20; i++) { const a = i / 20 * Math.PI * 2, r = sup(.101, .094, 4, a); p.push(V(sx * .075 * Math.cos(a) + off, Math.cos(a) * r, Math.sin(a) * r)); } add(hd, ribbon(p, { w: .0125, t: .01, closed: true, seg: 22, rad: 4, c: V(off, 0, 0) }), m.linen); };
  lash(1, -.014); lash(1, .014); lash(-1, -.014); lash(-1, .014);
  for (const x of [-.088, .088]) { const p = []; for (let i = 0; i < 20; i++) { const a = i / 20 * Math.PI * 2, r = sup(.104, .097, 4, a); p.push(V(x, Math.cos(a) * r, Math.sin(a) * r)); } add(hd, ribbon(p, { w: .013, t: .01, closed: true, seg: 20, rad: 4, c: V(x, 0, 0) }), m.strap); }
  coil(.4, .455, 2.5, .038, .013, m.linen);

  // lewa ręka z tarczą
  const SL = V(.405, 1.2, -.083), EL = SL.clone().addScaledVector(V(.56, -.8, .1).normalize(), .26), HL = EL.clone().addScaledVector(V(.86, -.02, .5).normalize(), .35);
  arm(SL, EL, HL, V(-.4, .2, 1));
  const nS = V(.46, .1, .88).normalize();
  const fl = frame(root, HL, HL.clone().add(V(-.05, 1, -.08)), nS); fist(fl, -1);
  const sh = grp(root); sh.position.copy(HL).addScaledVector(nS, .155);
  { const x = V().crossVectors(V(0, 1, 0), nS).normalize(); sh.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, V().crossVectors(nS, x), nS)); sh.rotateZ(-.1); }
  const R = .325, edgesX = [-R, -.2, -.068, .066, .2, R];
  for (let i = 0; i < 5; i++) {
    const a = edgesX[i] + .003, b = edgesX[i + 1] - .003, s = new THREE.Shape(), q = 6, Y = x => Math.sqrt(Math.max(0, R * R - x * x));
    for (let j = 0; j <= q; j++) { const x = a + (b - a) * j / q; j ? s.lineTo(x, Y(x)) : s.moveTo(x, Y(x)); }
    for (let j = q; j >= 0; j--) { const x = a + (b - a) * j / q; s.lineTo(x, -Y(x)); }
    const g = new THREE.ExtrudeGeometry(s, { depth: .028, bevelEnabled: true, bevelSize: .004, bevelThickness: .006, bevelSegments: 1 });
    const uv = g.attributes.uv; for (let j = 0; j < uv.count; j++) uv.setXY(j, uv.getX(j) * 2.2 + i * .37, uv.getY(j) * 1.4 + i * .2);
    add(sh, g, M(['#b27a42', '#9c6635', '#bb854b', '#a36c39', '#b07840'][i], { map: woodT }), 0, 0, -.014 + (i % 2) * .003);
  }
  const rim = []; for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2; rim.push(V(Math.cos(a) * R, Math.sin(a) * R, 0)); }
  add(sh, ribbon(rim, { w: .036, t: .026, closed: true, seg: 36, rad: 6, pw: .75 }), m.hideDk);
  for (let i = 0; i < 12; i++) { const a = (i + .5) / 12 * Math.PI * 2; stud(sh, Math.cos(a) * R, Math.sin(a) * R, .032, .017); }
  const chev = (y, W, H, T) => { const s = new THREE.Shape(); s.moveTo(-W, y - H); s.lineTo(0, y); s.lineTo(W, y - H); s.lineTo(W, y - H - T); s.lineTo(0, y - T); s.lineTo(-W, y - H - T); s.closePath(); add(sh, new THREE.ExtrudeGeometry(s, { depth: .006, bevelEnabled: true, bevelSize: .003, bevelThickness: .003, bevelSegments: 1 }), m.teamPlain, 0, 0, .024); };
  chev(.262, .185, .11, .06); chev(-.112, .15, .072, .058);
  add(sh, new THREE.CylinderGeometry(.103, .112, .022, 24), m.hideDk, 0, 0, .033, Math.PI / 2);
  add(sh, new THREE.SphereGeometry(.084, 14, 5, 0, Math.PI * 2, 0, Math.PI / 2), m.stone, 0, 0, .04, Math.PI / 2);
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; stud(sh, Math.cos(a) * .095, Math.sin(a) * .095, .042, .009); }
  // tył tarczy: listwy, uchwyt
  for (const y of [-.17, .17]) add(sh, rbox(.5, .055, .026, .011, { k: 1 }), m.woodDk, 0, y, -.03);
  add(sh, ribbon([V(0, -.17, -.05), V(0, -.13, -.13), V(0, 0, -.155), V(0, .13, -.13), V(0, .17, -.05)], { w: .024, t: .02, seg: 12, rad: 7, nrm: V(0, 0, -1) }), m.strap);
  for (const y of [-.17, .17]) for (const x of [-.2, .2]) { const s = stud(sh, x, y, -.043, .014); s.rotation.x = -Math.PI / 2; }

  // ═════════ GŁOWA ═════════
  const head = grp(root, 0, 1.6, .01, .27); head.rotation.x = -.05; head.rotation.order = 'YXZ';
  const HW = .57, HH = .53, HD = .52;
  const faceT = canvasTex(1024, 1024, (g, w, h) => {
    const X = x => (x / HW + .5) * w, Y = y => (.5 - y / HH) * h, S = w / HW;
    g.fillStyle = C.skin; g.fillRect(0, 0, w, h);
    g.lineCap = g.lineJoin = 'round';
    for (const s of [-1, 1]) {
      let q = g.createRadialGradient(X(s * .165), Y(-.055), 0, X(s * .165), Y(-.055), .075 * S); // rumieniec
      q.addColorStop(0, 'rgba(205,85,50,.33)'); q.addColorStop(1, 'rgba(205,85,50,0)'); g.fillStyle = q; g.fillRect(X(s * .165) - 150, Y(-.055) - 150, 300, 300);
      const ex = X(s * .108), ey = Y(.008), rw = .047 * S, rh = .058 * S;
      g.save(); g.beginPath(); g.ellipse(ex, ey, rw, rh, 0, 0, 7); g.fillStyle = '#fffaf0'; g.fill(); g.clip();
      const ix = ex - s * .008 * S; q = g.createLinearGradient(0, ey - rh, 0, ey + rh); q.addColorStop(0, '#2c1408'); q.addColorStop(1, '#a8622a');
      g.fillStyle = q; g.beginPath(); g.ellipse(ix, ey + 4, .036 * S, .047 * S, 0, 0, 7); g.fill();
      g.fillStyle = '#140a06'; g.beginPath(); g.ellipse(ix, ey, .021 * S, .029 * S, 0, 0, 7); g.fill();
      g.fillStyle = 'rgba(60,25,10,.35)'; g.fillRect(ex - rw, ey - rh, 2 * rw, .018 * S);
      g.fillStyle = '#fff'; g.beginPath(); g.ellipse(ix + .013 * S, ey - .021 * S, .0125 * S, .0155 * S, 0, 0, 7); g.fill();
      g.beginPath(); g.arc(ix - .014 * S, ey + .023 * S, .0065 * S, 0, 7); g.fill(); g.restore();
      // górna powieka
      g.strokeStyle = '#2a130a'; g.lineWidth = .013 * S; g.beginPath(); g.moveTo(X(s * .057), Y(.028)); g.quadraticCurveTo(X(s * .1), Y(.088), X(s * .164), Y(.036)); g.stroke();
      // czerwone pręgi
      g.strokeStyle = TEAM; g.lineWidth = .021 * S;
      for (const d of [0, 1]) { g.beginPath(); g.moveTo(X(s * (.105 + d * .008)), Y(-.079 - d * .034)); g.quadraticCurveTo(X(s * .16), Y(-.077 - d * .034), X(s * .225), Y(-.05 - d * .034)); g.stroke(); }
    }
    // nos (delikatny cień)
    g.strokeStyle = 'rgba(140,70,35,.65)'; g.lineWidth = .011 * S; g.beginPath(); g.moveTo(X(-.022), Y(-.052)); g.quadraticCurveTo(X(0), Y(-.07), X(.022), Y(-.052)); g.stroke();
    // bojowy uśmiech z zębami
    const mouth = () => { g.beginPath(); g.moveTo(X(-.085), Y(-.135)); g.quadraticCurveTo(X(0), Y(-.15), X(.095), Y(-.122)); g.quadraticCurveTo(X(.07), Y(-.198), X(0), Y(-.2)); g.quadraticCurveTo(X(-.068), Y(-.196), X(-.085), Y(-.135)); g.closePath(); };
    mouth(); g.fillStyle = '#ffffff'; g.fill(); g.save(); g.clip();
    g.strokeStyle = 'rgba(90,50,35,.55)'; g.lineWidth = 4; for (let x = -.075; x < .1; x += .03) { g.beginPath(); g.moveTo(X(x), Y(-.1)); g.lineTo(X(x), Y(-.21)); g.stroke(); }
    g.lineWidth = 6; g.beginPath(); g.moveTo(X(-.09), Y(-.166)); g.quadraticCurveTo(X(0), Y(-.18), X(.1), Y(-.16)); g.stroke(); g.restore();
    mouth(); g.strokeStyle = '#34150c'; g.lineWidth = .011 * S; g.stroke();
  });
  const hg = rbox(HW, HH, HD, .165, { k: 4, mm: [1, 1, 1] });
  { const p = hg.attributes.position, uv = hg.attributes.uv, per = p.count, n = 10 * 10; // ściana +Z = 5. grupa BoxGeometry
    for (let i = 0; i < per; i++) { const f = i >= 4 * n && i < 5 * n; uv.setXY(i, f ? p.getX(i) / HW + .5 : .004, f ? p.getY(i) / HH + .5 : .004); } }
  add(head, hg, M('#ffffff', { map: faceT, roughness: .6 }));
  for (const s of [-1, 1]) add(head, rbox(.05, .11, .085, .024, { k: 1 }), m.skin, s * .292, -.01, .0);
  // brwi 3D
  for (const s of [-1, 1]) lock(head, [V(s * .04, .073, .262), V(s * .1, .094, .266), V(s * .182, .098, .25)], .021, .013, { nrm: V(0, 0, 1), c1: C.hair, taper: u => .75 + .35 * Math.sin(u * 2.4) - .7 * u * u });
  // opaska: pochylona ku tyłowi, węzeł i końce
  const hb = grp(head, 0, .128, 0); hb.rotation.x = -.09;
  add(hb, shell((v, th) => [.303, .283, .007 * Math.sin(v * Math.PI)], -.038, .038, { t: .03, N: 36, R: 2, n: 3.6 }), m.team);
  for (const y of [-.026, .026]) add(hb, shell(v => [.307, .287, .003], y - .004, y + .004, { t: .01, N: 28, R: 1, n: 3.6 }), m.linen);
  add(hb, rbox(.085, .075, .05, .023, { k: 1 }), m.team, 0, 0, -.3);
  for (const s of [-1, 1]) {
    add(hb, ribbon([V(s * .015, 0, -.31), V(s * .08, -.08, -.36), V(s * .085, -.2, -.35), V(s * .14, -.33, -.385)], { w: .036, t: .008, seg: 10, rad: 6, nrm: V(s * .15, .1, -1), pw: .7, taper: u => .6 + .5 * u }), m.team);
    add(hb, ribbon([V(s * .02, 0, -.31), V(s * .085, .035, -.345), V(s * .09, -.02, -.35), V(s * .02, -.005, -.325)], { w: .022, t: .012, seg: 8, rad: 5, nrm: V(0, 0, -1) }), m.team);
  }
  // włosy: czepiec + duże kosmyki zebrane w kitę
  add(head, rbox(.574, .25, .49, .124, { k: 2 }), m.hair, 0, .175, -.012);
  add(head, rbox(.576, .42, .34, .16, { k: 2 }), m.hair, 0, .03, -.098);
  const tie = V(0, .215, -.315), ctr = V(0, .02, -.02);
  for (let l = 0; l < 2; l++) for (let i = 0; i < (l ? 6 : 7); i++) {
    const f = l ? (i - 2.5) / 2.7 : (i - 3) / 3, h = l ? .035 : 0, j = rr(-.015, .015);
    lock(head, [V(f * .235 + j, .185 + h, .245 - .03 * f * f), V(f * .27, .29 + h - .035 * f * f, .13), V(f * .255, .32 + h - .05 * f * f, -.06), V(f * .13, .285 + h, -.23), tie.clone().add(V(f * .03, 0, 0))], .058, .042, { c: ctr, seg: 8, rad: 6, taper: u => .55 + .5 * Math.sin(Math.min(1, u * 1.25 + .12) * Math.PI * .8) - .25 * u });
  }
  for (const s of [-1, 1]) for (let i = 0; i < 2; i++) // boki nad opaską, zebrane ku kicie
    lock(head, [V(s * .262, .235 - i * .055, .2), V(s * .3, .265 - i * .065, .03), V(s * .262, .25 - i * .07, -.16), tie.clone().add(V(s * .03, -.01 - i * .03, .01))], .07, .034, { c: ctr, taper: u => .6 + .45 * Math.sin(u * Math.PI) - .2 * u });
  for (let i = 0; i < 11; i++) { // potylica: kosmyki opadające spod opaski
    const a = Math.PI + (i - 5) / 5 * 1.72, o = V(Math.sin(a), 0, Math.cos(a)), rd = sup(.285, .262, 3.6, a), L = .33 + .03 * Math.sin(i * 2.3) - (i % 10 ? 0 : .1);
    const q = (r, y, d = 0) => V(Math.sin(a + d) * r, y, Math.cos(a + d) * r);
    lock(head, [q(rd - .02, .12), q(rd + .012, .02), q(rd + .022, .12 - L * .65, .03), q(rd + .03, .12 - L, .08)], .088, .03, { nrm: o, taper: u => (u < .55 ? .85 + .15 * Math.sin(u * 2.8) : Math.pow(Math.cos((u - .55) / .45 * Math.PI / 2), .7)) });
  }
  // grzywka nad opaską
  for (const [x, dx, L] of [[-.2, -.07, .15], [-.12, -.06, .12], [-.04, -.05, .095], [.05, .05, .1], [.13, .07, .125], [.21, .07, .16]])
    lock(head, [V(x * .8, .285, .13), V(x + dx * .3, .275, .255), V(x + dx * .75, .245 - L * .45, .305), V(x + dx * 1.2, .245 - L, .297)], .05, .028, { c: ctr });
  // kita
  add(head, new THREE.TorusGeometry(.055, .02, 7, 16), m.strap, 0, .222, -.335, -.35);
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * Math.PI * 2, x = Math.sin(a), z = Math.cos(a);
    lock(head, [V(x * .02, .215, -.31), V(x * .065, .285 + z * .035, -.42 - z * .02), V(x * .115, .16 + z * .03, -.52 + z * .045), V(x * .1 + .02, -.02 - .03 * Math.abs(x), -.5 + z * .05)], .058, .04, { c: V(0, .13, -.43), seg: 8 });
  }
  // baczki, broda, wąsy
  add(head, rbox(.5, .1, .29, .045, { k: 1 }), m.hair, 0, -.262, .095);
  const bt = u => (u < .4 ? .35 + .65 * Math.sin(u / .4 * Math.PI / 2) : Math.pow(Math.cos((u - .4) / .6 * Math.PI / 2), 1.05));
  for (let l = 0; l < 2; l++) { const n = l ? 8 : 11; for (let i = 0; i < n; i++) {
    const f = (i / (n - 1) - .5) * 2, k = Math.abs(f), sg = Math.sign(f), a = f * (l ? 1.35 : 1.62), rd = sup(.285, .262, 3.6, a);
    const q = (r, y, d) => V(Math.sin(a - sg * d) * r, y, Math.cos(a - sg * d) * r);
    const y0 = (l ? -.222 : -.232) + (l ? .13 : .27) * Math.pow(k, 2.4), len = (l ? .15 : .19) + .024 * Math.sin(i * 2.7);
    lock(head, [q(rd - .035, y0 + .005, 0), q(rd + .014 + l * .012, y0 - len * .4, .03), q(rd + .004 + l * .012, y0 - len * .75, .07), q(rd - .03, y0 - len, .13 * Math.min(1, k * 3))], .064, .026, { nrm: V(Math.sin(a), .1, Math.cos(a)), seg: 6, taper: bt });
  } }
  for (const s of [-1, 1]) lock(head, [V(s * .006, -.098, .268), V(s * .06, -.103, .28), V(s * .115, -.135, .268), V(s * .15, -.19, .25)], .022, .018, { nrm: V(0, 0, 1), seg: 7 });

  root.name = 'wojownik-roblox-opus';
  return root;
}
