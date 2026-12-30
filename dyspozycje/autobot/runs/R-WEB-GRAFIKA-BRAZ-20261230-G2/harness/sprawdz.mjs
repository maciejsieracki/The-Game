// Kontrola zarzutów Evaluatora (runda 1) na bryłach przed scaleniem, bez przeglądarki.
// PRZED = kod Operatora (8fbc130b3, przez `git show`), PO = drzewo robocze.
// node sprawdz.mjs <katalog-roboczy>
import { execFileSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';
const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = execFileSync('git', ['-C', HERE, 'rev-parse', '--show-toplevel']).toString().trim();
const GRA = path.join(ROOT, 'gra', 'src');
const esbuild = createRequire(path.join(ROOT, 'gra', 'package.json'))('esbuild');
const BASE = '8fbc130b3';
const OUT = path.resolve(process.argv[2] ?? 'out');
mkdirSync(OUT, { recursive: true });
const entry = `
import * as THREE from 'three';
import { G3Model } from './kamien-ksztalty-g3';
import * as KonP from 'przed:braz-konnica-opus5';
import * as TarP from 'przed:braz-taran-opus5';
import * as Kon from './braz-konnica-opus5';
import * as Tar from './braz-taran-opus5';
G3Model.prototype.finish = function () { this.root.updateMatrixWorld(true); return this.root; };
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const hex = (m) => { const c = m.geometry.getAttribute('color'); return c ? new THREE.Color(c.getX(0), c.getY(0), c.getZ(0)).getHex() : -1; };
const size = (m) => { m.geometry.computeBoundingBox(); return m.geometry.boundingBox.getSize(V(0, 0, 0)); };
const dbl = (m) => { m.material.side = THREE.DoubleSide; return m; };

/** Grzywa: wzdłuż normalnej pasa (od osi na zewnątrz) suma brył nie może mieć przerwy. */
function mane(build) {
  const root = build(0xd23b2e);
  const horse = root.children[0].children[0];
  const parts = horse.children.filter((m) => {
    if (!m.isMesh || ![0x3a2917, 0x6d4c26].includes(hex(m))) return false;
    // bryła w układzie konia (m jest bezpośrednim dzieckiem grupy konia)
    m.geometry.computeBoundingBox(); m.updateMatrix();
    const b = m.geometry.boundingBox.clone().applyMatrix4(m.matrix);
    // środek nad nasadą szyi i wąsko w X konia (liczone po obrocie bryły)
    return b.getCenter(V(0, 0, 0)).y > 1.2 && b.getSize(V(0, 0, 0)).x < 0.2;
  }).map(dbl);
  const curve = new THREE.CatmullRomCurve3([V(0, 1.24, 0.34), V(0, 1.45, 0.5), V(0, 1.64, 0.64), V(0, 1.73, 0.76)], false, 'centripetal');
  const scale = horse.getWorldScale(V(0, 0, 0)).x;
  let gaps = 0, maxGap = 0, rays = 0;
  for (let k = 0; k <= 400; k++) {
    const u = 0.01 + 0.98 * k / 400;
    const p = curve.getPoint(u).add(V(0.0007, 0, 0)), t = curve.getTangent(u);
    const n = V(0, 0.8, -0.6); n.addScaledVector(t, -n.dot(t)).normalize();
    const o = horse.localToWorld(p.clone()), d = horse.localToWorld(p.clone().add(n)).sub(o).normalize();
    const iv = [];
    for (const m of parts) {
      const hits = new THREE.Raycaster(o, d, 0, 0.4 * scale).intersectObject(m, false).map((h) => h.distance / scale);
      const uniq = hits.filter((x, i) => i === 0 || x - hits[i - 1] > 1e-5);
      if (uniq.length % 2) uniq.unshift(0);
      for (let i = 0; i + 1 < uniq.length; i += 2) iv.push([uniq[i], uniq[i + 1]]);
    }
    iv.sort((a, b) => a[0] - b[0]);
    let end = 0, gap = 0;
    for (const [a, b] of iv) { if (a > end + 1e-3) gap = Math.max(gap, a - end); end = Math.max(end, b); }
    rays++; if (gap) gaps++; maxGap = Math.max(maxGap, gap);
  }
  return { bryly: parts.length, najwyzejY_ja: +Math.max(...parts.map((m) => m.geometry.boundingBox.clone().applyMatrix4(m.matrix).max.y)).toFixed(3), promienie: rays, promienieZPrzerwa: gaps, najwiekszaPrzerwa_ja: +maxGap.toFixed(4) };
}

/** Ściegi szczytów: promień z zewnątrz (tył: od −Z, przód: od +Z) ma trafić najpierw w ścieg. */
function stitches(build) {
  const root = build(0xd23b2e);
  const all = []; root.traverse((m) => { if (m.isMesh) all.push(dbl(m)); });
  const st = all.filter((m) => { const s = size(m); return Math.abs(s.x - 0.012) < 1e-4 && Math.abs(s.y - 0.05) < 1e-4 && Math.abs(s.z - 0.012) < 1e-4; });
  let visible = 0;
  for (const m of st) {
    const p = m.getWorldPosition(V(0, 0, 0)), dir = Math.sign(p.z);
    const first = new THREE.Raycaster(p.clone().add(V(0, 0, 2 * dir)), V(0, 0, -dir)).intersectObjects(all, false)[0];
    if (first && first.object === m) visible++;
  }
  return { sciegi: st.length, widoczneZZewnatrz: visible };
}

for (const [label, kon, tar] of [['PRZED', KonP, TarP], ['PO', Kon, Tar]]) {
  console.log(label, 'grzywa', JSON.stringify(mane(kon.buildKonnicaBrazOpus5)));
  console.log(label, 'szczyty', JSON.stringify(stitches(tar.buildTaranOkutyOpus5)));
}
`;
const plugin = { name: 'alias', setup(b) {
  b.onResolve({ filter: /^przed:/ }, (a) => ({ path: a.path.slice(6), namespace: 'przed' }));
  b.onLoad({ filter: /.*/, namespace: 'przed' }, (a) => ({
    contents: execFileSync('git', ['-C', ROOT, 'show', `${BASE}:gra/src/render/${a.path}.ts`]).toString(),
    loader: 'ts', resolveDir: path.join(GRA, 'render'),
  }));
} };
const outfile = path.join(OUT, 'sprawdz.mjs');
await esbuild.build({ stdin: { contents: entry, resolveDir: path.join(GRA, 'render'), loader: 'js' }, bundle: true, outfile,
  platform: 'node', format: 'esm', target: 'es2022', nodePaths: [path.join(ROOT, 'gra', 'node_modules')], plugins: [plugin], logLevel: 'warning' });
await import(pathToFileURL(outfile));
