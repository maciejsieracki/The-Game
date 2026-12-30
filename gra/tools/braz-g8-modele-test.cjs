'use strict';
/**
 * braz-g8-modele-test.cjs — R-WEB-GRAFIKA-BRAZ-20261230-G8
 *
 * Modele jednostek Zulusów i Inków z epoki brązu (styl avatara Roblox):
 *   - routing: nazwy PL i EN z units.json trafiają w nowe modele, sąsiedzi nie;
 *     („Axe Warrior” nie ma reguły EN w routingu — stan sprzed tematu, nie zmieniany);
 *   - koszt: 2 meshe na żeton, wersja bliska i daleka w budżecie trójkątów;
 *   - geometrie wspólne dla żetonów różnych graczy, materiały osobne na żeton;
 *   - kolor gracza jest na osobnym meshu z niepustą geometrią;
 *   - stopy na ziemi, wysokość w zakresie nowych żetonów, brak NaN.
 *
 * Uruchomienie z gra/: node tools/braz-g8-modele-test.cjs
 */
const fs = require('fs');
const path = require('path');
const GRA_DIR = path.resolve(__dirname, '..');
let pass = 0, fail = 0;
function check(label, cond, detail) {
  if (cond) { pass++; console.log('  PASS: ' + label); }
  else { fail++; console.log('  FAIL: ' + label + (detail !== undefined ? ' -- ' + detail : '')); }
}
const esbuild = require(path.resolve(GRA_DIR, 'node_modules', 'esbuild'));
const entry = path.resolve(__dirname, '.braz-g8-entry.ts');
const bundle = path.resolve(__dirname, '.braz-g8-bundle.cjs');
fs.writeFileSync(entry, `export { buildUnitModel } from '../src/render/units';\n`);

const UNITS = [
  { pl: 'Impi', en: 'Impi', cat: 'wlocznik', model: 'braz-impi' },
  { pl: 'uThulwana (Białe Tarcze)', en: 'uThulwana (White Shields)', cat: 'super', model: 'braz-uthulwana' },
  { pl: 'Wojownik z toporem', en: null, cat: 'topor', model: 'braz-topornik-inka' },
  { pl: 'Procarz (Huaracoc)', en: 'Slinger (Huaraca)', cat: 'procarz', model: 'braz-huaracoc' },
  { pl: 'Gwardzista z champi', en: 'Champi Guardsman', cat: 'maczuga', model: 'braz-champi' },
  { pl: 'Królewska Gwardia', en: 'Royal Guard', cat: 'super', model: 'braz-krolewska-gwardia' },
];
const NEIGHBOURS = [
  { cat: 'wlocznik', name: 'iButho z iklwa' },
  { cat: 'oszczepnik', name: 'Oszczepnik Zulu (Izijula)' },
  { cat: 'maczuga', name: 'Wojownik z maczugą (Chaska)' },
  { cat: 'super', name: 'Gwardia Królewska Sumeru' },
  { cat: 'super', name: 'Sumerian Royal Guard' },
  { cat: 'super', name: "Medjay (Pharaoh's Guard)" },
];
const OWNER_A = 0x3366ee, OWNER_B = 0xdd2222;
const MAX_TRIS_NEAR = 36000, MAX_TRIS_FAR = 11500, MIN_TRIS_NEAR = 15000;

const meshesOf = (g) => { const out = []; g.traverse((o) => { if (o.isMesh) out.push(o); }); return out; };

/** Zakres Y i liczność NaN po wszystkich wierzchołkach (żeton ma transformy w grupie). */
function extent(g) {
  g.updateMatrixWorld(true);
  let minY = Infinity, maxY = -Infinity, nan = 0;
  for (const m of meshesOf(g)) {
    const p = m.geometry.getAttribute('position');
    const e = m.matrixWorld.elements;
    for (let i = 0; i < p.count; i++) {
      const y = e[1] * p.getX(i) + e[5] * p.getY(i) + e[9] * p.getZ(i) + e[13];
      if (!Number.isFinite(y)) { nan++; continue; }
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
  }
  return { minY, maxY, nan };
}

try {
  esbuild.buildSync({
    entryPoints: [entry], bundle: true, platform: 'node', format: 'cjs', target: 'node18', outfile: bundle,
    absWorkingDir: GRA_DIR, logLevel: 'silent', loader: { '.png': 'dataurl', '.jpg': 'dataurl', '.webp': 'dataurl' },
  });
  const { buildUnitModel } = require(bundle);
  const data = JSON.parse(fs.readFileSync(path.resolve(GRA_DIR, 'data', 'units.json'), 'utf8'));
  const rows = Array.isArray(data) ? data : data.units;

  for (const u of UNITS) {
    console.log('--- ' + u.pl);
    const row = rows.find((r) => r['Jednostka'] === u.pl);
    check('units.json ma jednostkę z tą nazwą', !!row && (u.en === null || row['Nazwa EN'] === u.en), row && row['Nazwa EN']);
    const a = buildUnitModel(u.cat, OWNER_A, u.pl);
    const b = buildUnitModel(u.cat, OWNER_B, u.pl);
    check('nazwa PL trafia w ' + u.model, a.name === u.model, a.name);
    if (u.en !== null) {
      const en = buildUnitModel(u.cat, OWNER_A, u.en);
      check('nazwa EN trafia w ' + u.model, en.name === u.model, en.name);
    }
    const ma = meshesOf(a), mb = meshesOf(b);
    check('żeton = 2 meshe (ciało, kolor gracza)', ma.length === 2, ma.length);
    const near = ma.reduce((s, m) => s + m.geometry.drawRange.count / 3, 0);
    const far = ma.reduce((s, m) => s + m.geometry.drawRange.start / 3, 0);
    check(`trójkąty z bliska w [${MIN_TRIS_NEAR}, ${MAX_TRIS_NEAR}]`, near >= MIN_TRIS_NEAR && near <= MAX_TRIS_NEAR, near);
    check(`wersja daleka <= ${MAX_TRIS_FAR} i > 0`, far > 0 && far <= MAX_TRIS_FAR, far);
    check('geometrie wspólne dla dwóch graczy', ma.every((m, i) => m.geometry === mb[i].geometry));
    check('materiały osobne na żeton', ma.every((m, i) => m.material !== mb[i].material));
    check('userData: mats = materiały meshy, perTokenGeos puste',
      a.userData.mats.length === 2 && a.userData.perTokenGeos.length === 0
      && ma.every((m) => a.userData.mats.includes(m.material)));
    const team = ma.filter((m) => m.material.color.getHex() === OWNER_A);
    check('jeden mesh w kolorze gracza, niepusty', team.length === 1 && team[0].geometry.drawRange.count > 900,
      team.length);
    check('kolor drugiego gracza inny', mb.some((m) => m.material.color.getHex() === OWNER_B));
    const x = extent(a);
    check('brak NaN w wierzchołkach', x.nan === 0, x.nan);
    check('stopy na ziemi (min Y w [-0.01, 0.01])', Math.abs(x.minY) <= 0.01, x.minY);
    check('wysokość w [0.65, 0.85]', x.maxY >= 0.65 && x.maxY <= 0.85, x.maxY);
  }

  console.log('--- sąsiedzi nie dostają modeli G8');
  const own = new Set(UNITS.map((u) => u.model));
  for (const n of NEIGHBOURS) {
    const g = buildUnitModel(n.cat, OWNER_A, n.name);
    check(`${n.name} bez modelu G8`, !own.has(g.name), g.name);
  }
} catch (e) {
  fail++;
  console.log('  FAIL: wyjątek — ' + (e && e.stack || e));
} finally {
  for (const f of [entry, bundle]) if (fs.existsSync(f)) fs.unlinkSync(f);
}
console.log(`\nbraz-g8-modele-test: ${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
