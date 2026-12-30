'use strict';
/**
 * braz-g5-modele-test.cjs — R-WEB-GRAFIKA-BRAZ-20261230-G5
 *
 * Modele jednostek cywilizacji epoki brązu (styl avatara Roblox):
 *   - routing: nazwy PL i EN z units.json trafiają w nowe modele, sąsiedzi (Shang, żelazny khopesh PL) nie;
 *   - koszt: najwyżej 3 meshe na żeton, wersja bliska i daleka w budżecie trójkątów;
 *   - geometrie wspólne dla żetonów różnych graczy, materiały osobne na żeton;
 *   - kolor gracza jest na osobnym meshu z niepustą geometrią.
 *
 * Uruchomienie z gra/: node tools/braz-g5-modele-test.cjs
 */
const fs = require('fs');
const path = require('path');
const GRA_DIR = path.resolve(__dirname, '..');
let pass = 0, fail = 0;
function check(label, cond, detail) {
  if (cond) { pass++; console.log('  PASS: ' + label); }
  else { fail++; console.log('  FAIL: ' + label + (detail ? ' -- ' + detail : '')); }
}
const esbuild = require(path.resolve(GRA_DIR, 'node_modules', 'esbuild'));
const entry = path.resolve(__dirname, '.braz-g5-entry.ts');
const bundle = path.resolve(__dirname, '.braz-g5-bundle.cjs');
fs.writeFileSync(entry, `export { buildUnitModel } from '../src/render/units';\n`);

const UNITS = [
  { pl: 'Wojownik mykeński', en: 'Mycenaean Warrior', cat: 'miecznik', model: 'braz-mykenski' },
  { pl: 'Wojownik Sherden', en: 'Sherden Warrior', cat: 'miecznik', model: 'braz-sherden' },
  { pl: 'Wojownik z khopesh', en: 'Khopesh Warrior', cat: 'miecznik', model: 'braz-khopesh' },
  { pl: 'Medżaj (Gwardia Faraona)', en: "Medjay (Pharaoh's Guard)", cat: 'super', model: 'braz-medzaj' },
  { pl: 'Wojownik tyrreński', en: 'Tyrrhenian Warrior', cat: 'topor', model: 'braz-tyrrenski' },
  { pl: 'Wojownik szekelesz', en: 'Shekelesh Warrior', cat: 'wlocznik', model: 'braz-szekelesz' },
];
const OWNER_A = 0x3366ee, OWNER_B = 0xdd2222;
const MAX_TRIS_NEAR = 34000, MAX_TRIS_FAR = 11000, MIN_TRIS_NEAR = 15000;

const meshesOf = (g) => { const out = []; g.traverse((o) => { if (o.isMesh) out.push(o); }); return out; };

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
    check('units.json ma jednostkę z tą nazwą PL i EN', !!row && row['Nazwa EN'] === u.en, row && row['Nazwa EN']);
    const a = buildUnitModel(u.cat, OWNER_A, u.pl);
    const b = buildUnitModel(u.cat, OWNER_B, u.pl);
    const en = buildUnitModel(u.cat, OWNER_A, u.en);
    check('nazwa PL trafia w ' + u.model, a.name === u.model, a.name);
    check('nazwa EN trafia w ' + u.model, en.name === u.model, en.name);
    const ma = meshesOf(a), mb = meshesOf(b);
    check('żeton = 3 meshe (ciało, kolor gracza, metal)', ma.length === 3, ma.length);
    const near = ma.reduce((s, m) => s + m.geometry.drawRange.count / 3, 0);
    const far = ma.reduce((s, m) => s + m.geometry.drawRange.start / 3, 0);
    check(`trójkąty z bliska w [${MIN_TRIS_NEAR}, ${MAX_TRIS_NEAR}]`, near >= MIN_TRIS_NEAR && near <= MAX_TRIS_NEAR, near);
    check(`wersja daleka <= ${MAX_TRIS_FAR} i > 0`, far > 0 && far <= MAX_TRIS_FAR, far);
    check('geometrie wspólne dla dwóch graczy', ma.every((m, i) => m.geometry === mb[i].geometry));
    check('materiały osobne na żeton', ma.every((m, i) => m.material !== mb[i].material));
    check('userData: mats = materiały meshy, perTokenGeos puste',
      a.userData.mats.length === 3 && a.userData.perTokenGeos.length === 0
      && ma.every((m) => a.userData.mats.includes(m.material)));
    const team = ma.filter((m) => m.material.color.getHex() === OWNER_A);
    check('jeden mesh w kolorze gracza, niepusty', team.length === 1 && team[0].geometry.drawRange.count > 300,
      team.length);
    check('kolor drugiego gracza inny', mb.some((m) => m.material.color.getHex() === OWNER_B));
    const metal = ma.filter((m) => m.material.metalness > 0.3);
    check('jeden połyskliwy mesh metalu', metal.length === 1, metal.length);
  }

  console.log('--- sąsiedzi bez zmian routingu');
  const shang = buildUnitModel('halabardnik', OWNER_A, 'Halabardnik Shang');
  check('Halabardnik Shang nie dostaje modelu G5', !/^braz-(mykenski|sherden|khopesh|medzaj|tyrrenski|szekelesz)$/.test(shang.name), shang.name);
  const iron = buildUnitModel('miecznik', OWNER_A, 'Wojownik z żelaznym khopesh');
  check('Wojownik z żelaznym khopesh (PL) zachowuje własny model', iron.name !== 'braz-khopesh' && meshesOf(iron).length > 3,
    iron.name + ' / ' + meshesOf(iron).length);
} catch (e) {
  fail++;
  console.log('  FAIL: wyjątek — ' + (e && e.stack || e));
} finally {
  for (const f of [entry, bundle]) if (fs.existsSync(f)) fs.unlinkSync(f);
}
console.log(`\nbraz-g5-modele-test: ${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
