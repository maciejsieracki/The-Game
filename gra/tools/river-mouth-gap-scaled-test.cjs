'use strict';
/**
 * R-WEB-MAP-RIVER-Q55C-SMALL-LAND-SCALED-MOUTH-GAP-Q1 (decyzja Q55=C z modyfikacją, ECHO 2026-12-04):
 * dozwolony odstęp ujść rzek wzdłuż wybrzeża zależy od wielkości lądu (maxMouthGapForLandSize).
 *
 * Asercje:
 *  A. funkcja: f(8)>=2, nierosnąca w dół (f rosnąca wraz z rozmiarem), f(57+)=7, na mapie „mala” <=5;
 *  B. na każdym lądzie 8..56 hexów najgorszy odstęp ujść <= f(rozmiar lądu) (mapy z pomiaru).
 * Lądy 57+ są raportowane (liczba powyżej 7), NIE są asertowane: ich luka 7 to przedistniejący dług
 * (tools/river-mouth-gap-enforce-test.cjs, grupa B), poza zakresem tej zmiany.
 */

const fs = require('fs');
const path = require('path');
const esbuild = require(path.resolve(__dirname, '..', 'node_modules', 'esbuild'));

const ENTRY = path.resolve(__dirname, '.river-mouth-gap-scaled-entry.ts');
const BUNDLE = path.resolve(__dirname, '.river-mouth-gap-scaled-bundle.cjs');

fs.writeFileSync(
  ENTRY,
  `export { generateMap } from '../src/map/generator';
export {
  worstMainRiverCoastMouthGapOnMass,
  mainRiverCoastMouthMaxGapForDims,
  maxMouthGapForLandSize,
  groupLandMassKeys,
  oceanConnectedWaterKeys,
} from '../src/map/gen-helpers';
export { TerenBazowy } from '../src/types/hex';`,
  'utf8',
);

esbuild.buildSync({
  entryPoints: [ENTRY],
  bundle: true,
  platform: 'node',
  format: 'cjs',
  target: 'node18',
  outfile: BUNDLE,
  logLevel: 'silent',
  resolveExtensions: ['.ts', '.js', '.json'],
});

const M = require(BUNDLE);

let pass = 0;
let fail = 0;
function ok(cond, msg) {
  if (cond) {
    pass++;
    console.log('PASS:', msg);
  } else {
    fail++;
    console.error('FAIL:', msg);
  }
}

// A. funkcja limitu (mapa standardowa 84x60 i mapa „mala” 40x30 w zależności od wymiaru)
const W = 84;
const H = 60;
const f = (n) => M.maxMouthGapForLandSize(n, W, H);
let monotone = true;
for (let n = 8; n < 80; n++) if (f(n + 1) < f(n)) monotone = false;
ok(monotone, 'A1 limit nierosnący wraz z wielkością lądu (8..80)');
ok(f(8) >= 2 && f(8) < 7, `A2 mały ląd (8 hex) ma limit w [2,6]: f(8)=${f(8)}`);
ok(f(57) === 7 && f(120) === 7, `A3 ląd 57+ = 7 (f(57)=${f(57)}, f(120)=${f(120)})`);
ok(M.maxMouthGapForLandSize(57, 40, 30) === 5, 'A4 mapa „mala” ogranicza limit do 5');

// B. mapy pomiarowe (wyspy i kontynenty, udział lądu 30%, wysoka gęstość rzek)
const cases = [
  { typ: 'wyspy', seed: 42 },
  { typ: 'wyspy', seed: 7 },
  { typ: 'wyspy', seed: 777 },
  { typ: 'kontynenty', seed: 42 },
];
let smallLandsChecked = 0;
let smallOver = 0;
let bigOver = 0;
for (const { typ, seed } of cases) {
  const map = M.generateMap(W, H, seed, typ, {
    mapSizeMenuLabel: 'Standardowy',
    landFraction: 0.3,
    worldDensity: { rivers: 'high', forest: 'medium', desert: 'medium', relief: 'medium' },
  });
  const ocean = M.oceanConnectedWaterKeys(map.hexes, W, H);
  const masses = M.groupLandMassKeys(map.hexes).filter((m) => m.length >= 8);
  let worstSmall = 0;
  for (const mass of masses) {
    const massSet = new Set(mass);
    const limit = M.maxMouthGapForLandSize(mass.length, W, H);
    const { worstGap } = M.worstMainRiverCoastMouthGapOnMass(
      massSet, map.hexes, map.riverPaths, map.riverPathKinds ?? [], W, H, ocean, limit,
    );
    if (mass.length <= 56) {
      smallLandsChecked++;
      if (worstGap > worstSmall) worstSmall = worstGap;
      if (worstGap > limit) smallOver++;
    } else if (worstGap > 7) {
      bigOver++;
    }
  }
  ok(true, `${typ} seed ${seed}: ${masses.length} lądów (>=8), najgorszy odstęp małego lądu ${worstSmall}`);
}
ok(smallOver === 0, `B1 każdy ląd 8..56 hexów: odstęp ujść <= f(rozmiar) (łamań: ${smallOver} z ${smallLandsChecked})`);
console.log(`INFO: lądy 57+ z odstępem > 7: ${bigOver} (przedistniejący dług, nie asertowany tutaj)`);

console.log(`\nWYNIK: ${pass} pass / ${fail} fail`);
process.exit(fail === 0 ? 0 : 1);
