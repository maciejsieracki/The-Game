'use strict';
/**
 * population-growth-citystate-neutral-test.cjs — R-WEB-CITYSTATE-NEUTRAL-GROWTH-IMPL-Q1 (decyzja Q52=A).
 * Miasta-państwa „tego samego typu” co cywilizacja gracza: wzrost i limit populacji liczone jak dla
 * cywilizacji BEZ premii (brak wpisu w mapie wzrostu). Właściciele ludzcy i inne cywilizacje AI bez zmian.
 * Run: cd gra && node tools/population-growth-citystate-neutral-test.cjs
 */

const fs = require('fs');
const path = require('path');

const esbuild = require(path.resolve(__dirname, '..', 'node_modules', 'esbuild'));

const ENTRY = path.resolve(__dirname, '.population-growth-citystate-neutral-entry.ts');
const BUNDLE = path.resolve(__dirname, '.population-growth-citystate-neutral-bundle.cjs');

fs.writeFileSync(ENTRY, `
export {
  growthCivMapForSameTypeRivals,
  populationGrowthCivEraBonus,
  resolvePopulationMatrixForCiv,
  computeGrowthPercentV85,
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
  console.error('[population-growth-citystate-neutral-test] bundle failed:', e.message || e);
  process.exit(1);
}

const M = require(BUNDLE);

let passed = 0;
let failed = 0;

function eq(a, b, msg) {
  if (a === b) { passed++; console.log('  [OK] ' + msg); }
  else { failed++; console.error('  [FAIL] ' + msg + ' got=' + JSON.stringify(a) + ' want=' + JSON.stringify(b)); }
}

const NEUTRAL = M.resolvePopulationMatrixForCiv(null);

console.log('\n=== Gracz Grecy (owner 0), rywale Grecy (9, 10), obcy AI Chińczycy (2) ===');
{
  const src = new Map([[0, 'grecy'], [2, 'chinczycy'], [9, 'grecy'], [10, 'grecy']]);
  const before = new Map(src);
  const out = M.growthCivMapForSameTypeRivals(src, [0]);
  eq(out.has(9), false, 'rywal tego samego typu (9) -> brak wpisu (neutralny)');
  eq(out.has(10), false, 'rywal tego samego typu (10) -> brak wpisu (neutralny)');
  eq(out.get(0), 'grecy', 'właściciel człowiek zachowuje cywilizację');
  eq(out.get(2), 'chinczycy', 'obca cywilizacja AI bez zmian');
  eq(src.size, before.size, 'wejściowa mapa nie jest modyfikowana (rozmiar)');
  eq(src.get(9), 'grecy', 'wejściowa mapa nie jest modyfikowana (wpis 9)');
}

console.log('\n=== Gracz Egipcjanin (owner 0), rywale Egipcjanie (9, 10) ===');
{
  const src = new Map([[0, 'egipt'], [9, 'egipt'], [10, 'egipt']]);
  const out = M.growthCivMapForSameTypeRivals(src, [0]);
  eq(out.has(9) || out.has(10), false, 'oba rywale neutralne');
  eq(M.populationGrowthCivEraBonus(out.get(0) ?? null, 2) > 0, true, 'gracz Egipcjanin dalej ma premię epoki');
  eq(M.populationGrowthCivEraBonus(out.get(9) ?? null, 2), 0, 'rywal neutralny: premia epoki = 0');
  eq(M.resolvePopulationMatrixForCiv(out.get(9) ?? null).populationCapDelta, NEUTRAL.populationCapDelta, 'rywal neutralny: limit populacji = neutralny');
  const playerCap = M.resolvePopulationMatrixForCiv(out.get(0)).populationCapDelta;
  eq(playerCap !== NEUTRAL.populationCapDelta, true, 'gracz Egipcjanin: limit populacji różny od neutralnego (własna premia)');
}

console.log('\n=== Wzrost: ten sam rywal, różny klucz cywilizacji ===');
{
  const base = {
    population: 6, poziomRacji: 2, zdrowie: 0, szczescieNetto: 0, wealthPoziom: 1,
    spichlerzState: { ceramikaActive: false, solActive: false, maSpichlerzPop: false, maSpichlerzIIPop: false },
    ownerEra: 2, isHumanOwner: false, difficulty: 'hard',
    rationParams: undefined,
  };
  // Parametry racji nie są tu kluczowe (porównujemy tylko wpływ klucza cywilizacji); używamy neutralnej macierzy.
  const withEgypt = M.computeGrowthPercentV85({ ...base, civKey: 'egipt', populationMatrix: M.resolvePopulationMatrixForCiv('egipt') });
  const neutral = M.computeGrowthPercentV85({ ...base, civKey: null, populationMatrix: NEUTRAL });
  eq(withEgypt.total > neutral.total, true, 'premia Egiptu daje wyższy wzrost niż wartości neutralne');
}

console.log('\n=== Okablowanie w main.ts: wzrost i limit czytają mapę neutralną (nie ownerCivMap) ===');
{
  // Test okablowania: sprawdza źródło main.ts, bo sama funkcja czysta nie dowodzi, że ścieżka tury
  // z niej korzysta. Na bazie (bez zmiany) te asercje są czerwone.
  const mainSrc = fs.readFileSync(path.resolve(__dirname, '..', 'src', 'main.ts'), 'utf8');
  eq(mainSrc.includes('growthCivMapForSameTypeRivals(ownerCivMap, humanSeats.humanOwnerIds)'), true,
    'main.ts buduje growthCivMap z ownerCivMap i humanSeats.humanOwnerIds');
  eq(mainSrc.includes('ownerCivByOwnerId: growthCivMap,'), true,
    'naliczenie tury (applyPostCentralPopulationGrowth) dostaje growthCivMap');
  eq(mainSrc.includes('const civKey = growthCivMap.get(city.ownerId) ?? null;'), true,
    'wzrost miasta (computeGrowthPercentV85) czyta civKey z growthCivMap');
  eq(mainSrc.includes('populationMatrixByOwnerId: growthPopulationMatrixByOwnerId,'), true,
    'macierz populacji w naliczeniu tury liczona z growthCivMap');
}

console.log('\n=== Podgląd (previewCityEconomy / advanceCityEconomy): wzrost jak ścieżka rzeczywista ===');
{
  // R-WEB-CITYSTATE-NEUTRAL-GROWTH-PREVIEW-Q1: wzrostProcent w podglądzie i w wyniku tury liczony z tej
  // samej mapy wzrostu co naliczenie w main.ts (growthCivMapForSameTypeRivals), nie z ownerCivMap.
  // Test okablowania źródła (bundle turn-economy wymaga pełnego zestawu danych gry).
  const teSrc = fs.readFileSync(path.resolve(__dirname, '..', 'src', 'game', 'turn-economy.ts'), 'utf8');
  eq(teSrc.includes('growthCivMapForSameTypeRivals(ownerCivByOwnerId, humanOwnerIds)'), true,
    'previewCityEconomy buduje mapę wzrostu z ownerCivByOwnerId i humanOwnerIds');
  eq(teSrc.includes('growthCivMapForSameTypeRivals(ownerCivByOwnerId, options?.humanOwnerIds ?? [0])'), true,
    'advanceCityEconomy buduje mapę wzrostu z ownerCivByOwnerId i options.humanOwnerIds');
  eq((teSrc.match(/civKey: growthCivByOwner\.get\(city\.ownerId\) \?\? null,/g) || []).length, 2,
    'oba miejsca computeGrowthPercentV85 (podgląd i tura) czytają civKey z mapy wzrostu');
  eq(teSrc.includes('civKey: ownerCivByOwnerId.get(city.ownerId) ?? null,\n      ownerEra: resolveOwnerEra'), false,
    'podgląd nie czyta już civKey wprost z ownerCivByOwnerId');
}

console.log('\n--- wynik: ' + passed + ' pass, ' + failed + ' fail ---\n');
process.exit(failed > 0 ? 1 : 0);
