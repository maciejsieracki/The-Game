'use strict';
/**
 * city-panel-growth-civ-neutral-test.cjs — R-WEB-UI-CITYPANEL-CIV-COMPONENT-Q52-NEUTRAL-Q1 (zadanie #406).
 * Składnik „Cywilizacja” w rozbiciu wzrostu panelu miasta musi być taki, jak stosuje silnik po
 * neutralizacji Q52 (main.ts: growthCivMap / difficultyCivByOwnerId = ownerCivMap).
 *   (a) miasto gracza (owner 0, Egipcjanie),
 *   (b) rywal innej cywilizacji (owner 2, Chińczycy),
 *   (c) rywal tej samej cywilizacji co gracz (owner 9, Egipcjanie) -- składnik 0, neutralna macierz.
 * Run: cd gra && node tools/city-panel-growth-civ-neutral-test.cjs
 */

const fs = require('fs');
const path = require('path');

const esbuild = require(path.resolve(__dirname, '..', 'node_modules', 'esbuild'));

const ENTRY = path.resolve(__dirname, '.city-panel-growth-civ-neutral-entry.ts');
const BUNDLE = path.resolve(__dirname, '.city-panel-growth-civ-neutral-bundle.cjs');

fs.writeFileSync(ENTRY, `
export { growthCivKeyForOwner } from '../src/game/growth-civ-neutral';
export {
  growthCivMapForSameTypeRivals,
  computeGrowthPercentV85,
  resolvePopulationMatrixForCiv,
} from '../src/game/population-growth-v85';
`, 'utf8');

try {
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
} catch (e) {
  console.error('[city-panel-growth-civ-neutral-test] bundle failed:', e.message || e);
  process.exit(1);
}

const M = require(BUNDLE);

let passed = 0;
let failed = 0;

function eq(a, b, msg) {
  if (a === b) { passed++; console.log('  [OK] ' + msg); }
  else { failed++; console.error('  [FAIL] ' + msg + ' got=' + JSON.stringify(a) + ' want=' + JSON.stringify(b)); }
}

const HUMAN_IDS = [0];
// Stan gry: gracz Egipcjanin (0), AI Chińczycy (2), AI Egipcjanin tej samej cywilizacji co gracz (9).
const ownerCivMap = new Map([[0, 'egipt'], [2, 'chinczycy'], [9, 'egipt']]);
const getCivKey = (oid) => ownerCivMap.get(oid);

const base = {
  population: 6, poziomRacji: 2, zdrowie: 0, szczescieNetto: 0, wealthPoziom: 1,
  spichlerzState: { ceramikaActive: false, solActive: false, maSpichlerzPop: false, maSpichlerzIIPop: false },
  ownerEra: 2, difficulty: 'hard', rationParams: undefined, citizenResourceGrowthPct: 0,
};

// Silnik (main.ts ~44433, ~46179, ~44625): growthCivMap dla civKey + macierzy, ownerCivMap dla trudności.
const growthCivMap = M.growthCivMapForSameTypeRivals(ownerCivMap, HUMAN_IDS);
function engineBreakdown(oid) {
  const civ = growthCivMap.get(oid) ?? null;
  return M.computeGrowthPercentV85({
    ...base,
    isHumanOwner: HUMAN_IDS.includes(oid),
    civKey: civ,
    difficultyCivKey: ownerCivMap.get(oid) ?? null,
    populationMatrix: M.resolvePopulationMatrixForCiv(civ),
  });
}

// Panel po poprawce: ten sam klucz wzrostu (helper) + surowy klucz do trudności.
function panelBreakdown(oid) {
  const civ = M.growthCivKeyForOwner(oid, getCivKey, HUMAN_IDS);
  return M.computeGrowthPercentV85({
    ...base,
    isHumanOwner: HUMAN_IDS.includes(oid),
    civKey: civ,
    difficultyCivKey: getCivKey(oid) ?? null,
  });
}

const cases = [
  ['(a) miasto gracza (owner 0, Egipcjanie)', 0],
  ['(b) rywal innej cywilizacji (owner 2, Chińczycy)', 2],
  ['(c) rywal tej samej cywilizacji co gracz (owner 9, Egipcjanie)', 9],
];

for (const [label, oid] of cases) {
  console.log('\n=== ' + label + ' ===');
  const eng = engineBreakdown(oid);
  const pan = panelBreakdown(oid);
  eq(pan.cywilizacja, eng.cywilizacja, 'składnik „Cywilizacja” panelu = silnik');
  eq(pan.zdrowie, eng.zdrowie, 'składnik „Zdrowie” (macierz) panelu = silnik');
  eq(pan.trudnoscGracza, eng.trudnoscGracza, 'premia trudności panelu = silnik');
  eq(pan.total, eng.total, 'łączny wzrost panelu = silnik');
}

console.log('\n=== Przypadek (c): składnik 0 i neutralna macierz ===');
eq(panelBreakdown(9).cywilizacja, 0, 'rywal tej samej cywilizacji: składnik „Cywilizacja” = 0');
eq(M.growthCivKeyForOwner(9, getCivKey, HUMAN_IDS), null, 'rywal tej samej cywilizacji: klucz wzrostu = null');
eq(M.growthCivKeyForOwner(0, getCivKey, HUMAN_IDS), 'egipt', 'gracz: klucz wzrostu zachowany');
eq(M.growthCivKeyForOwner(2, getCivKey, HUMAN_IDS), 'chinczycy', 'obca AI: klucz wzrostu zachowany');
eq(panelBreakdown(0).cywilizacja > 0, true, 'gracz: składnik „Cywilizacja” > 0 (premia epoki)');

console.log('\n=== Okablowanie: panel miasta używa wspólnego helpera (nie surowego civKey do wzrostu) ===');
{
  const panelSrc = fs.readFileSync(path.resolve(__dirname, '..', 'src', 'ui', 'cityPanel.ts'), 'utf8');
  eq(panelSrc.includes("import { growthCivKeyForOwner } from '../game/growth-civ-neutral';"), true,
    'cityPanel.ts importuje growthCivKeyForOwner');
  eq(panelSrc.includes('civKey: growthCivKeyForOwner(city.ownerId, oid => cfg.getCivKey?.(oid), cfg.humanOwnerIds ?? [0]),'), true,
    'rozbicie wzrostu (computeGrowthPercentV85) czyta civKey z growthCivKeyForOwner');
  eq(panelSrc.includes('difficultyCivKey: rawCivKeyForGrowth,'), true,
    'premia trudności w panelu zostaje na surowym kluczu (jak silnik)');
}

console.log('\n' + passed + ' passed, ' + failed + ' failed');
process.exit(failed > 0 ? 1 : 0);
