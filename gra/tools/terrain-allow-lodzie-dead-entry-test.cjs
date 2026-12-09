'use strict';
/**
 * terrain-allow-lodzie-dead-entry-test.cjs — bramka tematu
 * R-WEB-HYGIENE-DEAD-TERRAIN-ALLOW-LODZIE-RYBACKIE-Q1 (TDPANEL, FC d972eda8a).
 *
 * GOAL: martwy wpis TERRAIN_ALLOW.lodzie_rybackie zostaje usunięty bez zmiany zachowania.
 * Żywa reguła terenu lodzi to `case 'lodzie_rybackie'` w improvement-build.ts
 * (isWaterTerrain: Płytkie Morze albo Morze) — case wyprzedza default, więc wpis
 * w tabeli TERRAIN_ALLOW nigdy nie był czytany.
 *
 * Sprawdzane:
 *  • wpis TERRAIN_ALLOW.lodzie_rybackie nie istnieje w źródle;
 *  • żywy case 'lodzie_rybackie' -> isWaterTerrain(teren) pozostaje;
 *  • tabela wyników terenu × lodzie_rybackie (galleryTerrainEligible + isWaterTerrain)
 *    jest identyczna z wzorcem przed zmianą (wzorzec zapisany poniżej);
 *  • mutacja isWaterTerrain (dopisanie Wzgórz) MUSI czerwienić tabelę.
 *
 * Uruchamiaj z gra/:  node tools/terrain-allow-lodzie-dead-entry-test.cjs
 * Opcjonalnie OUT=<plik> zapisuje surową tabelę wyników (do porównania baza vs kandydat).
 */

const fs = require('fs');
const path = require('path');
const esbuild = require(path.resolve(__dirname, '..', 'node_modules', 'esbuild'));

const GRA = path.resolve(__dirname, '..');
const SRC = process.env.TERRAIN_SRC_DIR || path.join(GRA, 'src');
const ENTRY = path.resolve(__dirname, '.terrain-allow-lodzie-entry.ts');
const BUNDLE = path.resolve(__dirname, '.terrain-allow-lodzie-bundle.cjs');

fs.writeFileSync(ENTRY, `
export { galleryTerrainEligible } from ${JSON.stringify(SRC + '/map/improvement-build')};
export { isWaterTerrain } from ${JSON.stringify(SRC + '/units/setup')};
export { TerenBazowy } from ${JSON.stringify(SRC + '/types/hex')};
`);

let failed = 0;
function check(name, ok, detail) {
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${ok || detail === undefined ? '' : ' :: ' + JSON.stringify(detail)}`);
  if (!ok) failed++;
}

// Wzorzec oczekiwany (baza d16e1d04 — żywa reguła lodzi: tylko wody).
const EXPECTED = {
  laka: false, rownina: false, wzgorza: false, gory: false,
  plytkie_morze: true, morze: true, pustynia: false, polarny: false,
};

(async () => {
  const IB_SRC = fs.readFileSync(path.join(SRC, 'map', 'improvement-build.ts'), 'utf8');
  const SETUP_SRC = fs.readFileSync(path.join(SRC, 'units', 'setup.ts'), 'utf8');

  // 1) martwy wpis usunięty
  const deadEntry = /const TERRAIN_ALLOW[\s\S]*?\n\};/.exec(IB_SRC);
  const tableBody = deadEntry ? deadEntry[0] : '';
  check('wpis TERRAIN_ALLOW.lodzie_rybackie nie istnieje',
    !/^\s*lodzie_rybackie\s*:/m.test(tableBody));

  // 2) żywa reguła terenu zostaje
  check('żywy case lodzie_rybackie -> isWaterTerrain(teren) obecny',
    /case 'lodzie_rybackie':\s*terrainOk = inPlayerTerritory\(q, r\) && isWaterTerrain\(teren\);/.test(IB_SRC));

  // 3) tabela wyników terenu × lodzie_rybackie
  await esbuild.build({
    entryPoints: [ENTRY], bundle: true, platform: 'node', format: 'cjs', target: 'node18',
    outfile: BUNDLE, logLevel: 'silent',
  });
  const mod = require(BUNDLE);
  const table = {};
  for (const t of Object.values(mod.TerenBazowy)) {
    table[t] = {
      gallery: mod.galleryTerrainEligible('lodzie_rybackie', t),
      water: mod.isWaterTerrain(t),
    };
  }
  if (process.env.OUT) fs.writeFileSync(process.env.OUT, JSON.stringify(table, null, 2) + '\n');
  const galleryMismatch = Object.keys(EXPECTED).filter((t) => table[t] && table[t].gallery !== EXPECTED[t]);
  const waterMismatch = Object.keys(EXPECTED).filter((t) => table[t] && table[t].water !== EXPECTED[t]);
  check('tabela: galleryTerrainEligible(lodzie_rybackie, teren) == wzorzec przed zmianą',
    galleryMismatch.length === 0 && Object.keys(table).length === Object.keys(EXPECTED).length,
    { galleryMismatch, table });
  check('tabela: isWaterTerrain(teren) == wzorzec (Płytkie Morze, Morze)',
    waterMismatch.length === 0, { waterMismatch });

  // 4) warunek rozłączności wody z Wzgórzami/Górami w źródle
  const waterFn = /export function isWaterTerrain\(t: TerenBazowy\): boolean \{([^}]*)\}/.exec(SETUP_SRC);
  check('isWaterTerrain nie zawiera Wzgórz/Gór',
    !!waterFn && !/Wzgorza|Gory/.test(waterFn[1]), waterFn && waterFn[1]);

  console.log(failed === 0 ? 'WYNIK: 0 FAIL' : `WYNIK: ${failed} FAIL`);
  process.exit(failed === 0 ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(1); });
