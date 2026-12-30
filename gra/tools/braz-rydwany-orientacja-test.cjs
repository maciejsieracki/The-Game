/**
 * braz-rydwany-orientacja-test.cjs — R-WEB-GRAFIKA-BRAZ-G4.
 *
 * Kontrakt: front modelu jednostki to +Z przy rotation.y = 0 KORZENIA. Bitwa
 * (battleScene.ts) NADPISUJE rotation.y korzenia kursem ku wrogowi, wiec kazdy
 * obrot zapisany na korzeniu przez builder ginie i model stoi tylem do wroga.
 *
 * (A) kazda jednostka z units.json: korzen z buildUnitModel bez obrotu,
 * (B) rydwany i jezdzcy: nadpisanie rotation.y = 0 nie zmienia bryly,
 *     a zaprzeg/kon wystaje ku +Z dalej niz tyl wozu ku -Z (rydwany),
 * (C) mutacja: przywrocony obrot korzenia o PI (stan sprzed poprawki) czerwieni (B).
 *
 * Usage (z gra/): node tools/braz-rydwany-orientacja-test.cjs
 */
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const esbuild = require('esbuild');

const GRA = path.resolve(__dirname, '..');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'braz-orient-'));
const out = path.join(dir, 'bundle.cjs');

esbuild.buildSync({
  stdin: {
    contents: [
      "export * as THREE from 'three';",
      "export { buildUnitModel } from './src/render/units.ts';",
      "export { categoryOf } from './src/units/setup.ts';",
    ].join('\n'),
    resolveDir: GRA, loader: 'ts',
  },
  bundle: true, platform: 'node', format: 'cjs', outfile: out, logLevel: 'error',
  loader: { '.png': 'dataurl', '.jpg': 'dataurl', '.svg': 'dataurl' },
});

const { THREE, buildUnitModel, categoryOf } = require(out);
const units = JSON.parse(fs.readFileSync(path.join(GRA, 'data', 'units.json'), 'utf8'));
fs.rmSync(dir, { recursive: true, force: true });

let pass = 0, fail = 0;
const check = (name, ok, detail) => {
  if (ok) { pass++; console.log('PASS: ' + name); } else { fail++; console.log('FAIL: ' + name + ' — ' + JSON.stringify(detail)); }
};

const build = (u) => buildUnitModel(
  categoryOf(u['Jednostka'], u['Rola (linia)'] || '', u['Super-jednostka'] === 'TAK', u['Typ']), 0xd23b2e, u['Jednostka']);
const identity = (g) => Math.abs(g.quaternion.w) > 0.999999;
const zOf = (g, yaw) => {
  g.rotation.set(0, yaw, 0);
  g.updateMatrixWorld(true);
  const b = new THREE.Box3().setFromObject(g);
  return [b.min.z, b.max.z];
};

const obrocone = units.filter((u) => !identity(build(u))).map((u) => u['Jednostka']);
check('(A) korzen modelu bez obrotu dla wszystkich ' + units.length + ' jednostek z units.json', obrocone.length === 0, obrocone);

const RYDWANY = ['Rydwan egipski', 'Rydwan sumeryjski', 'Rydwan mykeński', 'Rydwan Shang', 'Rydwan celtycki'];
for (const name of RYDWANY) {
  const u = units.find((x) => x['Jednostka'] === name);
  const g = build(u);
  g.updateMatrixWorld(true);
  const przed = new THREE.Box3().setFromObject(g);
  const [zMin, zMax] = zOf(g, 0);
  check('(B) „' + name + '": po nadpisaniu kursu zaprzeg nadal z przodu (+Z)',
    Math.abs(zMin - przed.min.z) < 1e-6 && Math.abs(zMax - przed.max.z) < 1e-6 && zMax > -zMin, { zMin, zMax });
  // (C) stan sprzed poprawki: obrot PI zapisany na korzeniu ginie przy nadpisaniu kursu
  const m = build(u);
  for (const c of m.children) { c.position.applyAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI); c.rotateOnWorldAxis(new THREE.Vector3(0, 1, 0), Math.PI); }
  const [a, b] = zOf(m, 0);
  check('(C) „' + name + '": mutacja (bryla zbudowana ku -Z) jest wykrywana', !(b > -a), { zMin: a, zMax: b });
}

console.log('\nbraz-rydwany-orientacja-test: ' + pass + ' pass, ' + fail + ' fail');
process.exit(fail ? 1 : 0);
