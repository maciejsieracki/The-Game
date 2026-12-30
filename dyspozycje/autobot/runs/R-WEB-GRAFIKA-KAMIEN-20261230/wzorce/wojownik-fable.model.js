// Wojownik epoki kamienia — avatar w stylu Roblox (three.js 0.160)
export default function build(THREE) {
  const TEAM = '#B3261E';
  const root = new THREE.Group();
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const M = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.82, metalness: 0, ...o });
  const UP = V(0, 1, 0);

  // ---------- materials ----------
  const mSkin = M('#EDB88C', { roughness: 0.7 }), mSkinD = M('#C98E62');
  const mHair = M('#5E3A20', { roughness: 0.75 }), mHair2 = M('#734828', { roughness: 0.75 }), mBeard = M('#6A4124', { roughness: 0.8 });
  const mTunic = M('#7A4827'), mLeatherD = M('#3F2617'), mLeatherL = M('#9A6436'), mHem = M('#D2A66C');
  const mWrap = M('#A39472'), mFur = M('#6A5847', { roughness: 1 }), mFurL = M('#9A8770', { roughness: 1 }), mFurD = M('#54463A', { roughness: 1 });
  const mTeam = M(TEAM, { roughness: 0.7 }), mBone = M('#EFE5CB', { roughness: 0.6 });
  const mWood = M('#9C6B3D'), mWood2 = M('#855730'), mWoodD = M('#6B4526');
  const mStone = M('#8E9196', { roughness: 0.95 }), mStone2 = M('#7A7D83', { roughness: 0.95 }), mUmbo = M('#9A9DA1', { roughness: 0.45, metalness: 0.35 });
  const mCord = M('#D2B283'), mStitch = M('#E3CFA4'), mSole = M('#3A2617');

  // ---------- geometry helpers ----------
  // rounded box: cube-sphere octants pushed apart -> smooth analytic normals
  function rbox(w, h, d, r, n = 5) {
    r = Math.min(r, w / 2, h / 2, d / 2);
    const g = new THREE.BoxGeometry(2, 2, 2, n, n, n), p = g.attributes.position, nm = g.attributes.normal;
    const inner = [w / 2 - r, h / 2 - r, d / 2 - r], v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) {
      const u = [p.getX(i), p.getY(i), p.getZ(i)], c = [0, 0, 0], s = [0, 0, 0];
      for (let a = 0; a < 3; a++) {
        s[a] = u[a] < 0 ? -1 : 1;
        const t = Math.max(0, (Math.abs(u[a]) - 1 / n) / (1 - 1 / n));
        c[a] = s[a] * Math.tan(t * Math.PI / 4);
      }
      v.set(c[0], c[1], c[2]).normalize();
      p.setXYZ(i, s[0] * inner[0] + v.x * r, s[1] * inner[1] + v.y * r, s[2] * inner[2] + v.z * r);
      nm.setXYZ(i, v.x, v.y, v.z);
    }
    return g;
  }
  function put(parent, mesh, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
    mesh.position.set(x, y, z); mesh.rotation.set(rx, ry, rz); parent.add(mesh); return mesh;
  }
  const RB = (w, h, d, r, mat, n = 5) => new THREE.Mesh(rbox(w, h, d, r, n), mat);
  const SB = (w, h, d, r, mat) => new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); // tiny details (stitches)
  // rounded-rectangle loop in XZ (with outward normals); order +X -> +Z -> -X -> -Z
  function rrLoop(w, d, r, cs = 5, es = 4) {
    const pts = [], ix = w / 2 - r, iz = d / 2 - r;
    const cn = [[ix, iz], [-ix, iz], [-ix, -iz], [ix, -iz]];
    for (let c = 0; c < 4; c++) {
      const a0 = c * Math.PI / 2, [cx, cz] = cn[c], [nx, nz] = cn[(c + 1) % 4];
      for (let i = 0; i <= cs; i++) {
        const a = a0 + i / cs * Math.PI / 2;
        pts.push({ x: cx + r * Math.cos(a), z: cz + r * Math.sin(a), nx: Math.cos(a), nz: Math.sin(a) });
      }
      const a1 = a0 + Math.PI / 2, ca = Math.cos(a1), sa = Math.sin(a1);
      for (let i = 1; i < es; i++) {
        const t = i / es;
        pts.push({ x: cx + (nx - cx) * t + r * ca, z: cz + (nz - cz) * t + r * sa, nx: ca, nz: sa });
      }
    }
    return pts;
  }
  // generic swept surface: vertex(i,j) = P + N*ra*cos + B*rb*sin, requires N x B = T
  function gridGeo(pos, n, m, closedI, closedJ = true) {
    const idx = [], li = closedI ? n : n - 1, lj = closedJ ? m : m - 1;
    for (let i = 0; i < li; i++) {
      const i1 = (i + 1) % n;
      for (let j = 0; j < lj; j++) {
        const j1 = (j + 1) % m, a = i * m + j, b = i * m + j1, c = i1 * m + j, d = i1 * m + j1;
        idx.push(a, b, c, b, d, c);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx); g.computeVertexNormals(); return g;
  }
  function sweep(P, N, B, ra, rb, m, closed) {
    const pos = [];
    for (let i = 0; i < P.length; i++) {
      const a = ra(i), b = rb(i);
      for (let j = 0; j < m; j++) {
        const f = j / m * Math.PI * 2, c = Math.cos(f) * a, s = Math.sin(f) * b;
        pos.push(P[i].x + N[i].x * c + B[i].x * s, P[i].y + N[i].y * c + B[i].y * s, P[i].z + N[i].z * c + B[i].z * s);
      }
    }
    return gridGeo(pos, P.length, m, closed);
  }
  function frames(P, outFn, closed) {
    const n = P.length, N = [], B = [];
    for (let i = 0; i < n; i++) {
      const a = P[closed ? (i + n - 1) % n : Math.max(0, i - 1)], b = P[closed ? (i + 1) % n : Math.min(n - 1, i + 1)];
      const T = b.clone().sub(a).normalize(), o = outFn(i, P[i]).clone();
      o.sub(T.clone().multiplyScalar(o.dot(T))).normalize();
      N.push(o); B.push(T.clone().cross(o));
    }
    return { N, B };
  }
  // band (belt, headband, cuffs) around a rounded-rect loop at height y
  function band(loop, y, a, b, mat, m = 8) {
    const P = loop.map(p => V(p.x, y, p.z)), N = loop.map(p => V(p.nx, 0, p.nz)), B = loop.map(() => UP);
    return new THREE.Mesh(sweep(P, N, B, () => a, () => b, m, true), mat);
  }
  // tube / hair lock along control points
  const lockProf = t => Math.pow(Math.sin(Math.PI * (0.18 + 0.82 * t)), 0.8);
  function lock(ctrl, wide, thin, center, mat, seg = 8, m = 7, prof = lockProf) {
    const P = new THREE.CatmullRomCurve3(ctrl).getPoints(seg);
    const { N, B } = frames(P, (i, p) => p.clone().sub(center), false);
    const f = i => Math.max(0.001, prof(i / seg));
    return new THREE.Mesh(sweep(P, N, B, i => thin * f(i), i => wide * f(i), m, false), mat);
  }
  function closedTube(ctrl, outFn, rad, mat, seg = 48, m = 6) {
    const P = new THREE.CatmullRomCurve3(ctrl, true).getPoints(seg); P.pop();
    const { N, B } = frames(P, outFn, true);
    return new THREE.Mesh(sweep(P, N, B, () => rad, () => rad, m, true), mat);
  }
  // local frame along a segment (Y = a->b)
  function basisGroup(pos, x, y, z) {
    const g = new THREE.Group(); g.position.copy(pos);
    g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z)); return g;
  }
  function segFrame(a, b, hint) {
    const y = b.clone().sub(a), len = y.length(); y.normalize();
    let h = (hint || V(1, 0, 0)).clone(); if (Math.abs(h.dot(y)) > 0.9) h = V(0, 0, 1);
    const x = h.sub(y.clone().multiplyScalar(h.dot(y))).normalize(), z = x.clone().cross(y);
    return { g: basisGroup(a, x, y, z), len };
  }
  function limb(parent, a, b, w, d, r, mat, ext = 0.05, hint) {
    const f = segFrame(a, b, hint); parent.add(f.g);
    put(f.g, RB(w, f.len + 2 * ext, d, r, mat, 5), 0, f.len / 2, 0); return f;
  }
  const ball = (parent, p, r, mat) => put(parent, new THREE.Mesh(new THREE.SphereGeometry(r, 8, 5), mat), p.x, p.y, p.z);
  // fur tuft (teardrop)
  const tuftGeo = new THREE.LatheGeometry([[0.001, 0], [0.95, 0.22], [1, 0.55], [0.62, 0.88], [0.001, 1]].map(p => new THREE.Vector2(p[0], p[1])), 4);
  function tuft(parent, pos, dir, len, rad, mat) {
    const m = new THREE.Mesh(tuftGeo, mat); m.position.copy(pos); m.scale.set(rad, len, rad * 0.8);
    m.quaternion.setFromUnitVectors(UP, dir.clone().normalize()); parent.add(m); return m;
  }
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const lerp = (a, b, t) => a + (b - a) * t, sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const rotY = (p, a) => V(p.x * Math.cos(a) + p.z * Math.sin(a), p.y, -p.x * Math.sin(a) + p.z * Math.cos(a));

  // =====================================================================
  // LEGS (left leg forward)
  // =====================================================================
  const legs = [
    { H: V(0.16, 0.84, 0), K: V(0.18, 0.49, 0.16), A: V(0.19, 0.12, 0.15), yaw: 0.08 },
    { H: V(-0.16, 0.84, 0), K: V(-0.19, 0.48, -0.09), A: V(-0.23, 0.12, -0.24), yaw: -0.38 },
  ];
  for (const L of legs) {
    limb(root, L.H, L.K, 0.26, 0.25, 0.08, mSkin, 0.06);
    ball(root, L.K, 0.135, mSkin);
    const sh = limb(root, L.K, L.A, 0.25, 0.24, 0.08, mSkin, 0.04);
    // calf wraps
    const wl = sh.len * 0.72;
    put(sh.g, RB(0.275, wl, 0.265, 0.09, mWrap, 5), 0, sh.len - wl / 2 + 0.02, 0);
    const wloop = rrLoop(0.275 + 0.012, 0.265 + 0.012, 0.096, 3, 1);
    [0.2, 0.3].forEach((t, i) => {
      for (const s of [-1, 1]) { const b = band(wloop, 0, 0.008, 0.012, mLeatherD, 5); put(sh.g, b, 0, sh.len * 0.4 + (i - 0.5) * 0.11, 0, s * 0.3, 0, 0); }
    });
    put(sh.g, band(wloop, 0, 0.01, 0.016, mLeatherD, 6), 0, sh.len - wl + 0.035, 0);
    // boot
    const bt = new THREE.Group(); bt.position.set(L.A.x, 0, L.A.z); bt.rotation.y = L.yaw; root.add(bt);
    put(bt, RB(0.295, 0.05, 0.455, 0.022, mSole, 3), 0, 0.025, 0.075);
    put(bt, RB(0.275, 0.165, 0.425, 0.078, mLeatherL, 5), 0, 0.105, 0.072);
    put(bt, RB(0.285, 0.2, 0.285, 0.085, mLeatherL, 3), 0, 0.19, 0);
    put(bt, SB(0.29, 0.03, 0.05, 0.012, mLeatherD), 0, 0.178, 0.135, -0.5);
    put(bt, SB(0.29, 0.028, 0.05, 0.012, mLeatherD), 0, 0.13, 0.2, -0.25);
    for (let i = 0; i < 5; i++) put(bt, SB(0.008, 0.008, 0.03, 0.003, mStitch, 3), -0.08 + i * 0.04, 0.186, 0.235 - Math.abs(i - 2) * 0.012, 0.3);
    put(bt, band(rrLoop(0.3, 0.3, 0.1, 4, 2), 0.3, 0.03, 0.04, mFurD, 6));
    for (let i = 0; i < 12; i++) {
      const a = i / 12 * Math.PI * 2 + 0.2, c = Math.cos(a), s = Math.sin(a);
      tuft(bt, V(c * 0.15, 0.335 + rnd() * 0.02, s * 0.15), V(c * 0.8, -0.6 - rnd() * 0.2, s * 0.8), 0.095 + rnd() * 0.02, 0.052, i % 2 ? mFurL : mFur);
    }
  }

  // =====================================================================
  // TORSO (slightly twisted)
  // =====================================================================
  const TW = -0.12, torso = new THREE.Group(); torso.rotation.y = TW; root.add(torso);
  const TWd = 0.62, TD = 0.32, TR = 0.09, TY = 1.10, TH = 0.56, ZF = TD / 2;
  put(torso, new THREE.Mesh(rbox(TWd, TH, TD, TR, 7), mSkin), 0, TY, 0);
  put(root, new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.125, 0.12, 12), mSkin), 0, 1.41, 0);

  // --- one-shoulder tunic: thick shell following the torso surface ---
  {
    const e = 0.024, loop = rrLoop(TWd, TD, TR, 5, 8), n = loop.length, yFlat = TY + TH / 2 - TR;
    const rho = y => y > yFlat ? Math.sqrt(Math.max(0, TR * TR - (y - yFlat) * (y - yFlat))) : TR;
    const pos = [], topPts = [], topN = [];
    const hs = []; for (let k = 0; k < 40; k++) hs.push(rnd());
    const vs = [0.8, 0.6, 0.4, 0.22, 0.14, 0.08, 0.03, 0];
    let m = 0;
    loop.forEach((p, i) => {
      const bx = p.x - p.nx * TR, bz = p.z - p.nz * TR;
      const top = 1.10 + 0.285 * sstep(-0.30, 0.18, p.x);
      const tooth = Math.abs(((i / 3.5) % 1) - 0.5) * 2, bottom = 0.625 + 0.085 * tooth * (0.55 + 0.45 * hs[Math.floor(i / 3.5) % 40]);
      const fold = Math.sin(i * 1.7) + 0.5 * Math.sin(i * 0.61 + 1);
      const rows = [[bottom, e + 0.062 + fold * 0.016], [0.75, e + 0.036 + fold * 0.010], [0.83, e + 0.012 + fold * 0.004], [0.89, e - 0.004]];
      for (const v of vs) rows.push([top + (0.89 - top) * v, e]);
      rows.push([top, e - 0.02], [0.89, e - 0.022], [bottom + 0.01, e + 0.03]);
      m = rows.length;
      rows.forEach(([y, off], j) => {
        const o = rho(y) + off; pos.push(bx + p.nx * o, y, bz + p.nz * o + (y < 0.85 ? 0.012 : 0));
        if (j === 11) { topPts.push(V(bx + p.nx * (o + 0.002), y - 0.004, bz + p.nz * (o + 0.002))); topN.push(V(p.nx, 0.35, p.nz)); }
      });
    });
    torso.add(new THREE.Mesh(gridGeo(pos, n, m, true, true), mTunic));
    // rolled hem along the neckline
    const fr = frames(topPts, i => topN[i], true);
    torso.add(new THREE.Mesh(sweep(topPts, fr.N, fr.B, () => 0.014, () => 0.014, 4, true), mHem));
    // shoulder part over the left shoulder
    put(torso, RB(0.15, 0.05, TD + 0.05, 0.024, mTunic, 3), 0.255, TY + TH / 2 + 0.006, 0);
  }
  // --- belt, buckle, pouch, knife ---
  const beltLoop = rrLoop(TWd + 0.072, TD + 0.072, TR + 0.036, 5, 4), ZB = ZF + 0.036 + 0.014;
  torso.add(band(beltLoop, 0.87, 0.015, 0.042, mLeatherD, 6));
  put(torso, RB(0.125, 0.105, 0.03, 0.014, mBone, 3), 0, 0.87, ZB + 0.004);
  put(torso, SB(0.062, 0.048, 0.034, 0.01, mLeatherD), 0, 0.87, ZB + 0.006);
  put(torso, new THREE.Mesh(new THREE.CapsuleGeometry(0.009, 0.1, 3, 6), mBone), 0.004, 0.87, ZB + 0.024, 0, 0, Math.PI / 2 + 0.25);
  { // pouch (front-left)
    const g = new THREE.Group(); g.position.set(0.195, 0.8, ZB + 0.026); g.rotation.z = -0.06; torso.add(g);
    put(g, RB(0.135, 0.135, 0.08, 0.032, mHem, 5), 0, -0.022, 0);
    put(g, RB(0.142, 0.07, 0.086, 0.026, mTunic, 3), 0, 0.02, 0.003);
    put(g, new THREE.Mesh(new THREE.SphereGeometry(0.014, 8, 6), mBone), 0, -0.012, 0.046);
    put(g, SB(0.045, 0.1, 0.02, 0.008, mLeatherD), 0, 0.07, -0.016);
    for (let i = 0; i < 5; i++) put(g, SB(0.014, 0.005, 0.006, 0.002, mStitch, 3), -0.048 + i * 0.024, -0.07, 0.04);
  }
  { // knife in sheath (front-right)
    const g = new THREE.Group(); g.position.set(-0.2, 0.82, ZB + 0.022); g.rotation.z = 0.28; torso.add(g);
    put(g, RB(0.062, 0.2, 0.036, 0.016, mLeatherD, 3), 0, -0.075, 0);
    put(g, SB(0.068, 0.035, 0.042, 0.012, mLeatherL), 0, 0.01, 0);
    put(g, SB(0.05, 0.02, 0.04, 0.008, mLeatherL), 0, -0.15, 0);
    put(g, SB(0.085, 0.018, 0.034, 0.008, mStone2), 0, 0.04, 0);
    put(g, new THREE.Mesh(new THREE.CapsuleGeometry(0.019, 0.075, 3, 8), mBone), 0, 0.095, 0);
    for (let i = 0; i < 3; i++) put(g, new THREE.Mesh(new THREE.TorusGeometry(0.02, 0.005, 4, 8), mCord), 0, 0.075 + i * 0.022, 0, Math.PI / 2);
    for (let i = 0; i < 5; i++) put(g, SB(0.005, 0.014, 0.006, 0.002, mStitch, 3), 0.02, -0.04 - i * 0.022, 0.018);
  }
  // --- loincloth (team colour), front & back ---
  for (const s of [1, -1]) {
    const g = new THREE.Group(); g.position.set(0, 0.85, s * (ZF + 0.036)); g.rotation.x = s > 0 ? -0.3 : 0.14; torso.add(g);
    const len = s > 0 ? 0.34 : 0.38;
    put(g, RB(0.215, len, 0.028, 0.013, mTeam, 3), 0, -len / 2, 0);
    put(g, SB(0.221, 0.03, 0.034, 0.012, mBone), 0, -len + 0.075, 0);
    put(g, SB(0.221, 0.014, 0.034, 0.006, mLeatherD), 0, -len + 0.045, 0);
    for (let i = 0; i < 5; i++) put(g, SB(0.03, 0.06, 0.02, 0.008, mTeam), -0.084 + i * 0.042, -len - 0.012 - (i % 2) * 0.012, 0);
  }
  // --- shield guige strap: over right shoulder, diagonal across chest and back ---
  {
    const g = new THREE.Group(); g.position.set(0.0375, 1.1425, 0); g.rotation.z = -0.684; torso.add(g);
    g.add(band(rrLoop(0.7676, TD + 0.054, 0.1, 4, 5), 0, 0.012, 0.029, mLeatherD, 6));
    const zb = -(ZF + 0.027 + 0.012);
    put(g, SB(0.06, 0.082, 0.016, 0.007, mBone), 0.06, 0, zb);
    put(g, SB(0.03, 0.045, 0.02, 0.005, mLeatherD), 0.06, 0, zb);
    for (let i = 0; i < 4; i++) put(g, new THREE.Mesh(new THREE.SphereGeometry(0.007, 6, 4), mStitch), -0.04 - i * 0.045, 0, zb + 0.002);
    for (let i = 0; i < 4; i++) put(g, new THREE.Mesh(new THREE.SphereGeometry(0.007, 6, 4), mStitch), -0.13 + i * 0.07, 0, -zb - 0.002);
  }
  // --- back: centre seam with cross stitches, patch ---
  {
    const zb = -(ZF + 0.024);
    put(torso, SB(0.01, 0.34, 0.008, 0.003, mLeatherD), 0.03, 1.075, zb - 0.001);
    for (let i = 0; i < 9; i++) put(torso, SB(0.042, 0.009, 0.007, 0.003, mStitch, 3), 0.03, 0.93 + i * 0.037, zb - 0.004, 0, 0, i % 2 ? 0.5 : -0.5);
    const g = new THREE.Group(); g.position.set(-0.155, 1.0, zb - 0.003); g.rotation.z = 0.14; torso.add(g);
    put(g, SB(0.15, 0.125, 0.014, 0.006, mHem), 0, 0, 0);
    for (let i = 0; i < 5; i++) for (const s of [-1, 1]) {
      put(g, SB(0.018, 0.007, 0.006, 0.002, mLeatherD, 3), -0.052 + i * 0.026, s * 0.05, -0.008);
      if (i < 4) put(g, SB(0.007, 0.018, 0.006, 0.002, mLeatherD, 3), s * 0.063, -0.036 + i * 0.024, -0.008);
    }
  }
  // --- necklace with 5 fangs ---
  {
    const half = [[0, 1.245, 0.197], [0.07, 1.268, 0.197], [0.13, 1.318, 0.192], [0.156, 1.343, 0.16], [0.166, 1.38, 0.122], [0.166, 1.394, 0.04], [0.12, 1.394, -0.08]];
    const ctrl = half.map(p => V(p[0], p[1], p[2])); ctrl.push(V(0, 1.394, -0.125));
    for (let i = half.length - 1; i >= 1; i--) ctrl.push(V(-half[i][0], half[i][1], half[i][2]));
    torso.add(closedTube(ctrl, (i, p) => V(p.x, 0.3, p.z + 0.2), 0.008, mCord, 36, 4));
    const fg = new THREE.ConeGeometry(1, 1, 7); fg.translate(0, -0.5, 0);
    [[-0.112, 1.298, 0.06], [-0.058, 1.262, 0.068], [0, 1.246, 0.082], [0.058, 1.262, 0.068], [0.112, 1.298, 0.06]].forEach(([x, y, l]) => {
      const f = put(torso, new THREE.Mesh(fg, mBone), x, y + 0.004, 0.203, 0.12, 0, -x * 1.6); f.scale.set(0.017, l, 0.014);
      put(torso, new THREE.Mesh(new THREE.SphereGeometry(0.012, 6, 5), mLeatherD), x, y + 0.002, 0.201);
    });
  }

  // =====================================================================
  // HEAD
  // =====================================================================
  const head = new THREE.Group(); head.position.set(0, 1.71, 0); head.rotation.y = 0.1; root.add(head);
  const HW = 0.60, HH = 0.54, HD = 0.56, HR = 0.19, hx = HW / 2, hy = HH / 2, hz = HD / 2;
  head.add(new THREE.Mesh(rbox(HW, HH, HD, HR, 9), mSkin));
  const surfZ = (x, y, k = 1) => { // front surface of (scaled) head
    const r = HR * k, dx = Math.max(Math.abs(x) - (hx - HR) * k, 0), dy = Math.max(Math.abs(y) - (hy - HR) * k, 0);
    return (hz - HR) * k + Math.sqrt(Math.max(0, r * r - dx * dx - dy * dy));
  };
  const surfY = (x, z, k = 1) => { // top surface
    const r = HR * k, dx = Math.max(Math.abs(x) - (hx - HR) * k, 0), dz = Math.max(Math.abs(z) - (hz - HR) * k, 0);
    return (hy - HR) * k + Math.sqrt(Math.max(0, r * r - dx * dx - dz * dz));
  };
  // --- painted face (canvas texture projected on the head) ---
  if (typeof document !== 'undefined') {
    const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d');
    g.setTransform(512 / 0.56, 0, 0, -512 / 0.5, 256, 256);
    const el = (x, y, rx, ry, col) => { g.fillStyle = col; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); g.fill(); };
    for (const s of [-1, 1]) {
      el(s * 0.118, 0.012, 0.068, 0.07, '#2b1a10');
      el(s * 0.118, 0.012, 0.059, 0.061, '#ffffff');
      el(s * 0.110, 0.004, 0.045, 0.047, '#6a3d1c');
      el(s * 0.110, 0.004, 0.029, 0.031, '#140b06');
      el(s * 0.110 + 0.018, 0.027, 0.015, 0.015, '#ffffff');
      el(s * 0.110 - 0.015, -0.014, 0.0065, 0.0065, '#ffffff');
      g.fillStyle = '#3a2212'; g.beginPath(); g.moveTo(s * 0.032, 0.036); g.lineTo(s * 0.2, 0.084); g.lineTo(s * 0.196, 0.126); g.lineTo(s * 0.028, 0.08); g.closePath(); g.fill();
      g.strokeStyle = TEAM; g.lineCap = 'round'; g.lineWidth = 0.021;
      g.beginPath(); g.moveTo(s * 0.178, -0.04); g.lineTo(s * 0.252, -0.064); g.stroke();
      g.beginPath(); g.moveTo(s * 0.172, -0.078); g.lineTo(s * 0.246, -0.102); g.stroke();
    }
    g.fillStyle = '#2b0f0c'; g.strokeStyle = '#2b0f0c'; g.lineJoin = 'round'; g.lineWidth = 0.014;
    g.beginPath(); g.moveTo(-0.07, -0.13); g.lineTo(0.076, -0.12); g.lineTo(0.06, -0.176); g.lineTo(-0.055, -0.181); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(-0.061, -0.135); g.lineTo(0.065, -0.126); g.lineTo(0.06, -0.15); g.lineTo(-0.057, -0.157); g.closePath(); g.fill();
    g.lineWidth = 0.004; g.lineCap = 'butt';
    for (const x of [-0.03, 0.002, 0.034]) { g.beginPath(); g.moveTo(x, -0.127); g.lineTo(x, -0.155); g.stroke(); }
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
    const pg = new THREE.PlaneGeometry(0.56, 0.5, 18, 14), pp = pg.attributes.position;
    for (let i = 0; i < pp.count; i++) pp.setZ(i, surfZ(pp.getX(i), pp.getY(i)) + 0.004);
    pg.computeVertexNormals();
    head.add(new THREE.Mesh(pg, new THREE.MeshStandardMaterial({ map: tex, alphaTest: 0.5, roughness: 0.75 })));
  }
  // --- hair shell (head-shaped cap clamped at the hairline) ---
  {
    const k = 1.07, g = rbox(HW * k, HH * k, HD * k, HR * k, 9), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const hl = lerp(0.15, -0.17, sstep(0.12, -0.06, p.getZ(i)));
      if (p.getY(i) < hl) p.setY(i, hl);
    }
    head.add(new THREE.Mesh(g, mHair));
  }
  // --- beard shell ---
  {
    const k = 1.05, g = rbox(HW * k, HH * k, HD * k, HR * k, 7), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      if (z < -0.04) { p.setXYZ(i, x * 0.85, Math.min(y, -0.1) * 0.85, z * 0.85); continue; }
      const jaw = Math.min(-0.105, -0.2 + 0.36 * Math.max(0, Math.abs(x) - 0.10));
      if (y > jaw) p.setY(i, jaw);
    }
    head.add(new THREE.Mesh(g, mBeard));
  }
  const HC = V(0, 0, 0);
  // --- headband (team) + knot + tails at the back ---
  head.add(band(rrLoop(HW + 0.024, HD + 0.024, HR + 0.012, 6, 3), 0.15, 0.017, 0.038, mTeam, 6));
  put(head, RB(0.06, 0.06, 0.045, 0.02, mTeam, 3), 0.11, 0.15, -hz - 0.03);
  const ribbon = t => t < 0.88 ? 1 : Math.max(0.02, (1 - t) / 0.12);
  head.add(lock([V(0.11, 0.15, -0.31), V(0.15, 0.03, -0.375), V(0.19, -0.13, -0.37), V(0.235, -0.27, -0.42)], 0.03, 0.008, HC, mTeam, 8, 6, ribbon));
  head.add(lock([V(0.11, 0.15, -0.31), V(0.095, 0.0, -0.385), V(0.1, -0.16, -0.36), V(0.075, -0.31, -0.39)], 0.027, 0.008, HC, mTeam, 8, 6, ribbon));
  // --- hair locks ---
  const K = 1.07;
  [-0.225, -0.113, 0, 0.113, 0.225].forEach((x0, i) => { // swept back over the top into the tie
    const pt = (x, z, lift) => V(x, surfY(x, z, K) + lift, z);
    head.add(lock([V(x0, 0.195, surfZ(x0, 0.195, K) + 0.004), pt(x0 * 1.02, 0.16, 0.03), pt(x0 * 0.95, -0.06, 0.035), pt(x0 * 0.62, -0.24, 0.025), V(x0 * 0.2, 0.13, -0.335)],
      0.078, 0.05, HC, i % 2 ? mHair2 : mHair, 8, 6));
  });
  [-0.17, -0.055, 0.06, 0.175].forEach((x0, i) => { // short spiky fringe above the headband
    head.add(lock([V(x0 - 0.02, 0.275, 0.17), V(x0, 0.262, 0.295), V(x0 + 0.04, 0.2, 0.352)], 0.062, 0.042, V(0, 0.05, 0), i % 2 ? mHair : mHair2, 6, 7));
  });
  for (const s of [-1, 1]) { // side locks
    head.add(lock([V(s * 0.322, 0.11, 0.11), V(s * 0.342, -0.08, 0.125), V(s * 0.328, -0.25, 0.15)], 0.072, 0.04, HC, mHair2, 7, 7));
    head.add(lock([V(s * 0.322, 0.11, -0.01), V(s * 0.346, -0.1, -0.01), V(s * 0.33, -0.275, 0.02)], 0.075, 0.04, HC, mHair, 7, 7));
    // moustache
    head.add(lock([V(s * 0.012, -0.078, 0.298), V(s * 0.095, -0.094, 0.3), V(s * 0.165, -0.15, 0.288), V(s * 0.182, -0.215, 0.278)], 0.03, 0.026, V(0, -0.1, 0), mHair, 8, 7));
  }
  [-0.21, -0.105, 0, 0.105, 0.21].forEach((x0, i) => { // beard locks
    const a = Math.abs(x0);
    head.add(lock([V(x0, -0.2 + a * 0.2, surfZ(x0, -0.2, 1.05) - 0.01), V(x0 * 1.05, -0.285 + a * 0.15, 0.295 - a * 0.25), V(x0 * 0.92, -0.365 + a * 0.3, 0.3 - a * 0.32)],
      0.058, 0.046, V(0, -0.25, 0.05), i % 2 ? mHair : mBeard, 7, 7));
  });
  // ponytail (tied at the back)
  put(head, new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.022, 6, 12), mBone), 0, 0.075, -0.4, -0.42);
  [-0.045, 0, 0.045].forEach((x0, i) => {
    head.add(lock([V(x0 * 0.5, 0.12, -0.32), V(x0 * 1.3, 0.05, -0.455), V(x0 * 2, -0.15, -0.48), V(x0 * 1.5, -0.38, -0.42)], 0.06, 0.048, V(0, -0.1, 0), mHair2, 9, 7));
  });

  // =====================================================================
  // ARMS
  // =====================================================================
  const SL = rotY(V(0.43, 1.30, 0), TW), SR = rotY(V(-0.43, 1.30, 0), TW);
  function bracer(f, y0, l) {
    put(f.g, RB(0.25, l, 0.25, 0.088, mLeatherL, 5), 0, y0, 0);
    const lp = rrLoop(0.262, 0.262, 0.094, 3, 1);
    put(f.g, band(lp, y0 + l / 2 - 0.016, 0.009, 0.014, mLeatherD, 6));
    put(f.g, band(lp, y0 - l / 2 + 0.016, 0.009, 0.014, mLeatherD, 6));
    for (const s of [-1, 1]) put(f.g, band(lp, 0, 0.006, 0.008, mCord, 5), 0, y0, 0, s * 0.28, 0, 0);
  }
  // ---- left arm + shield (centre-grip, held out to the side) ----
  const SC = V(0.89, 1.05, 0.40), sn = V(0.42, 0.05, 0.9).normalize();
  const sx = UP.clone().cross(sn).normalize(), sy = sn.clone().cross(sx);
  const HLp = SC.clone().addScaledVector(sn, -0.118), EL = V(0.67, 1.05, 0.07);
  limb(root, SL, EL, 0.22, 0.22, 0.075, mSkin, 0.05);
  ball(root, SL, 0.128, mSkin); ball(root, EL, 0.122, mSkin);
  {
    const fdir = HLp.clone().sub(EL).normalize(), wrist = HLp.clone().addScaledVector(fdir, -0.085);
    const fa = limb(root, EL, wrist, 0.215, 0.215, 0.075, mSkin, 0.035); bracer(fa, fa.len * 0.5 + 0.01, 0.15);
    const fxv = fdir.clone().sub(sx.clone().multiplyScalar(fdir.dot(sx))).normalize();
    const fist = basisGroup(HLp, fxv, sx, fxv.clone().cross(sx)); root.add(fist);
    put(fist, RB(0.2, 0.205, 0.2, 0.08, mSkin, 5));
  }
  const sh = basisGroup(SC, sx, sy, sn); root.add(sh);
  {
    const R = 0.31, Rp = R - 0.008, body = new THREE.Group(); body.rotation.z = -0.14; sh.add(body);
    const NP = 6, pw = 2 * Rp / NP;
    for (let i = 0; i < NP; i++) {
      const x0 = Math.max(-Rp + 0.004, -Rp + i * pw + 0.004), x1 = Math.min(Rp - 0.004, -Rp + (i + 1) * pw - 0.004);
      const s = new THREE.Shape(), K2 = 5, yb = x => Math.sqrt(Math.max(0, Rp * Rp - x * x));
      for (let k = 0; k <= K2; k++) { const x = lerp(x0, x1, k / K2); k ? s.lineTo(x, -yb(x)) : s.moveTo(x, -yb(x)); }
      for (let k = K2; k >= 0; k--) { const x = lerp(x0, x1, k / K2); s.lineTo(x, yb(x)); }
      const g = new THREE.ExtrudeGeometry(s, { depth: 0.028, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.004, bevelSegments: 1, steps: 1 });
      g.translate(0, 0, -0.014); body.add(new THREE.Mesh(g, i % 2 ? mWood : mWood2));
    }
    put(body, new THREE.Mesh(new THREE.TorusGeometry(R, 0.03, 6, 30), mLeatherD));
    for (let i = 0; i < 12; i++) { const a = (i + 0.5) / 12 * Math.PI * 2; put(body, new THREE.Mesh(new THREE.SphereGeometry(0.015, 7, 5), mBone), Math.cos(a) * R, Math.sin(a) * R, 0.028); }
    // chevrons (team)
    const chev = pts => { const s = new THREE.Shape(); pts.forEach((p, i) => i ? s.lineTo(p[0], p[1]) : s.moveTo(p[0], p[1]));
      return new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 0.008, bevelEnabled: false }), mTeam); };
    put(body, chev([[-0.145, 0.078], [0, 0.183], [0.145, 0.078], [0.145, 0.13], [0, 0.238], [-0.145, 0.13]]), 0, 0, 0.019);
    put(body, chev([[-0.14, -0.236], [0, -0.172], [0.14, -0.236], [0.14, -0.188], [0, -0.122], [-0.14, -0.188]]), 0, 0, 0.019);
    // umbo
    put(body, new THREE.Mesh(new THREE.CylinderGeometry(0.112, 0.118, 0.016, 20), mStone2), 0, 0, 0.026, Math.PI / 2);
    const um = put(body, new THREE.Mesh(new THREE.SphereGeometry(0.088, 18, 8, 0, Math.PI * 2, 0, Math.PI / 2), mUmbo), 0, 0, 0.03, Math.PI / 2); um.scale.set(1, 0.85, 1);
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; put(body, new THREE.Mesh(new THREE.SphereGeometry(0.01, 6, 4), mBone), Math.cos(a) * 0.1, Math.sin(a) * 0.1, 0.036); }
    // back: battens, grip bar
    for (const s of [-1, 1]) {
      put(sh, SB(0.5, 0.05, 0.016, 0.006, mWoodD), 0, s * 0.17, -0.028);
      put(sh, SB(0.05, 0.07, 0.085, 0.012, mWoodD), s * 0.19, 0, -0.06);
      put(sh, SB(0.035, 0.012, 0.3, 0.005, mLeatherD), s * 0.1, 0.24, -0.03, Math.PI / 2 - 0.1, 0, 0);
    }
    put(sh, new THREE.Mesh(new THREE.CylinderGeometry(0.021, 0.021, 0.44, 8), mWood), 0, 0, -0.092, 0, 0, Math.PI / 2);
  }
  // ---- fur pauldron on the shield-arm shoulder ----
  {
    const pc = V(SL.x + 0.03, SL.y + 0.065, SL.z), pr = V(0.2, 0.125, 0.205);
    const base = put(root, new THREE.Mesh(new THREE.SphereGeometry(1, 14, 9), mFurD), pc.x, pc.y, pc.z); base.scale.copy(pr);
    put(root, SB(0.035, 0.035, 0.05, 0.012, mBone), pc.x - 0.15, pc.y + 0.02, pc.z + 0.15, 0, 0.6, 0.3);
    const rowsP = [[78, 4, 0.3], [56, 8, 0], [34, 11, 0.25], [12, 13, 0], [-10, 14, 0.2]];
    rowsP.forEach(([lat, cnt, ph], ri) => {
      const la = lat * Math.PI / 180;
      for (let i = 0; i < cnt; i++) {
        const a = (i + ph + rnd() * 0.3) / cnt * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
        const nrm = V(Math.cos(la) * c, Math.sin(la), Math.cos(la) * s);
        const p = V(pc.x + nrm.x * pr.x, pc.y + nrm.y * pr.y, pc.z + nrm.z * pr.z);
        const dir = V(c * 0.75 + nrm.x * 0.3, -0.55 - ri * 0.1 + nrm.y * 0.25, s * 0.75 + nrm.z * 0.3).normalize();
        p.addScaledVector(dir, -0.03);
        tuft(root, p, dir, 0.11 + rnd() * 0.03, 0.058, [mFur, mFurL, mFur, mFurD][(i + ri) % 4]);
      }
    });
  }
  // ---- right arm (bare shoulder) raised with the war hammer ----
  const ER = V(-0.71, 1.22, -0.08), HDp = V(-0.75, 1.44, 0.20);
  limb(root, SR, ER, 0.22, 0.22, 0.075, mSkin, 0.05);
  ball(root, SR, 0.128, mSkin); ball(root, ER, 0.122, mSkin);
  const sAx = V(-0.08, 0.96, -0.22).normalize();
  {
    const fdir = HDp.clone().sub(ER).normalize(), wrist = HDp.clone().addScaledVector(fdir, -0.085);
    const fa = limb(root, ER, wrist, 0.215, 0.215, 0.075, mSkin, 0.035); bracer(fa, fa.len * 0.5 + 0.01, 0.16);
    const fxv = fdir.clone().sub(sAx.clone().multiplyScalar(fdir.dot(sAx))).normalize();
    const fist = basisGroup(HDp, fxv, sAx, fxv.clone().cross(sAx)); root.add(fist);
    put(fist, RB(0.2, 0.2, 0.2, 0.08, mSkin, 5));
    for (const y of [-0.05, 0, 0.05]) put(fist, SB(0.01, 0.008, 0.13, 0.003, mSkinD, 3), 0.1, y, 0);
    for (const s of [-1, 1]) put(fist, RB(0.1, 0.065, 0.045, 0.02, mSkin, 3), 0.035, 0.035, s * 0.095, 0, 0, -0.3);
  }
  {
    const hAx = V(1, 0, 0); hAx.sub(sAx.clone().multiplyScalar(hAx.dot(sAx))).normalize();
    const hm = basisGroup(HDp, hAx, sAx, hAx.clone().cross(sAx)); root.add(hm);
    const HY = 0.62, butt = -0.24, topY = HY + 0.15;
    put(hm, new THREE.Mesh(new THREE.CylinderGeometry(0.029, 0.034, topY - butt, 10), mWood), 0, (topY + butt) / 2, 0);
    put(hm, new THREE.Mesh(new THREE.SphereGeometry(0.046, 10, 7), mWoodD), 0, butt, 0).scale.set(1, 0.7, 1);
    put(hm, new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 5), mWoodD), 0, topY, 0).scale.set(1, 0.5, 1);
    // grip wrap
    put(hm, new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.04, 0.37, 10), mLeatherD), 0, -0.005, 0);
    for (let i = 0; i < 6; i++) put(hm, new THREE.Mesh(new THREE.TorusGeometry(0.04, 0.008, 4, 8), mLeatherL), 0, -0.17 + i * 0.066, 0, Math.PI / 2 + 0.22);
    // stone head: waist + two striking faces
    const stone = (w, h, d, r, mat, n = 7) => {
      const g = rbox(w, h, d, r, n), p = g.attributes.position, nn = g.attributes.normal;
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
        const dd = 0.007 * Math.sin(31 * x + 1.3) * Math.sin(37 * y + 2.1) + 0.006 * Math.sin(29 * z + 0.7) * Math.sin(23 * x + 4);
        p.setXYZ(i, x + nn.getX(i) * dd, y + nn.getY(i) * dd, z + nn.getZ(i) * dd);
      }
      return new THREE.Mesh(g, mat);
    };
    put(hm, stone(0.2, 0.16, 0.16, 0.05, mStone2, 5), 0, HY, 0);
    put(hm, stone(0.2, 0.245, 0.235, 0.06, mStone, 5), 0.17, HY, 0, 0.1, 0, 0);
    put(hm, stone(0.2, 0.235, 0.245, 0.06, mStone, 5), -0.17, HY + 0.004, 0, -0.08, 0, 0);
    put(hm, stone(0.04, 0.2, 0.19, 0.02, mStone2, 3), 0.262, HY, 0);
    put(hm, stone(0.04, 0.19, 0.2, 0.02, mStone2, 3), -0.262, HY + 0.004, 0);
    // crossed lashings (X seen from front and back) + wraps under the head
    for (const s of [-1, 1]) {
      const t = put(hm, new THREE.Mesh(new THREE.TorusGeometry(1, 0.11, 5, 16), mCord), 0, HY - 0.012, 0, 0, Math.PI / 2, 0);
      t.rotation.set(0, 0, 0); t.scale.set(0.128, 0.1, 0.128);
      // torus lies in XY; turn it to contain Z and the diagonal direction
      t.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(V(Math.sin(s * 0.55), Math.cos(s * 0.55), 0), V(0, 0, 1), V(Math.cos(s * 0.55), -Math.sin(s * 0.55), 0)));
      const t2 = put(hm, new THREE.Mesh(new THREE.TorusGeometry(1, 0.11, 5, 16), mCord), s * 0.02, HY - 0.012, 0); t2.scale.set(0.122, 0.097, 0.122);
      t2.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(V(Math.sin(s * 0.8), Math.cos(s * 0.8), 0), V(0, 0, 1), V(Math.cos(s * 0.8), -Math.sin(s * 0.8), 0)));
    }
    for (let i = 0; i < 4; i++) put(hm, new THREE.Mesh(new THREE.TorusGeometry(0.04, 0.011, 4, 8), mCord), 0, HY - 0.1 - i * 0.02, 0, Math.PI / 2 + (i % 2 ? 0.12 : -0.12));
  }
  return root;
}
