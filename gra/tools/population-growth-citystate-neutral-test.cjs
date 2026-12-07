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

// ---------------------------------------------------------------------------
// BEHAWIORALNIE (PRAWDZIWY silnik): podgląd (previewCityEconomy) i wynik tury (advanceCityEconomy)
// dla miasta-państwa tego samego typu co gracz (owner 9, civ 'grecy' = civ gracza owner 0) muszą dawać
// wzrostProcent identyczny jak dla miasta bez wpisu civ (ścieżka neutralna z growthCivMapForSameTypeRivals).
// Test żyje w tym samym pliku co okablowanie, żeby pokrywać allowlistę populacja-growth-*.cjs.
// ---------------------------------------------------------------------------
console.log('\n=== Zachowanie (previewCityEconomy / advanceCityEconomy, silnik prawdziwy, poziom TRUDNY, tempo WYSOKIE) ===');
{
  const esb = require(path.resolve(__dirname, '..', 'node_modules', 'esbuild'));
  const ENTRY2 = path.resolve(__dirname, '.population-growth-citystate-neutral-behav-entry.ts');
  const BUNDLE2 = path.resolve(__dirname, '.population-growth-citystate-neutral-behav-bundle.cjs');
  fs.writeFileSync(ENTRY2, `
import { generateMap, DEFAULT_WIDTH, DEFAULT_HEIGHT } from '../src/map/generator';
import { computeStartPlacements } from '../src/units/setup';
import { foundCity, cityName } from '../src/game/cities';
import { loadGameData } from '../src/data/loader';
import { previewCityEconomy, advanceCityEconomy } from '../src/game/turn-economy';
export { generateMap, DEFAULT_WIDTH, DEFAULT_HEIGHT, computeStartPlacements, foundCity, cityName, loadGameData, previewCityEconomy, advanceCityEconomy };
`, 'utf8');
  let B;
  try {
    esb.buildSync({
      entryPoints: [ENTRY2], bundle: true, platform: 'node', format: 'cjs', outfile: BUNDLE2,
      loader: { '.json': 'json', '.ts': 'ts' }, target: ['node16'], logLevel: 'warning',
    });
    B = require(BUNDLE2);
  } catch (e) {
    console.error('[behav] bundle failed:', e.message || e);
    failed++;
    B = null;
  } finally {
    try { fs.unlinkSync(ENTRY2); } catch {}
    try { fs.unlinkSync(BUNDLE2); } catch {}
  }
  if (B) {
    const data = B.loadGameData();
    const map = B.generateMap(B.DEFAULT_WIDTH, B.DEFAULT_HEIGHT, 9191);
    const start = B.computeStartPlacements(map, data);
    const aiStart = start.aiStarts[0];
    const settler = {
      id: 'csneutral_behav_settler', ownerId: 9, typeId: 'Osadnik', category: 'osadnik',
      q: aiStart.q, r: aiStart.r, ruch: 2, ruchLeft: 2,
    };
    const city = B.foundCity(settler, [], map, B.cityName(9));
    eq(city !== null, true, 'fixture: miasto-państwo (owner 9) założone na prawdziwej mapie');
    if (city) {
      const cities = [city];
      const pid = city.id;
      const prev = (ownerCiv, humanIds) => {
        const r = B.previewCityEconomy(
          cities, map, data, 'hard', new Map(), 1, new Set(), ownerCiv, new Map(),
          undefined, undefined, new Map(), new Map(), undefined, new Map(), new Map(),
          undefined, undefined, undefined, new Map(), new Map(), new Map(), new Map(), humanIds,
        );
        const t = r.perCity.find(x => x.cityId === pid);
        return t ? t.wzrostProcent : undefined;
      };
      const adv = (ownerCiv) => {
        // Układ 24 argumentów zgodny z ai-nauka-podzial-tura1-seed-test.cjs (advanceArgs).
        const r = B.advanceCityEconomy(
          cities,            //  1 cities
          map,               //  2 map
          data,              //  3 data
          'hard',            //  4 difficulty
          [],                //  5 econUnits
          new Map(),         //  6 growthMultByCity
          new Map(),         //  7 builtByCity
          1,                 //  8 playerEra
          new Set(),         //  9 playerZbadane
          ownerCiv,          // 10 ownerCivByOwnerId
          new Map(),         // 11 orderMultByCity
          undefined,         // 12 resolveOwnerEra
          undefined,         // 13 resolveOwnerTech
          'wysoki',          // 14 wzrostLudnosciPace
          undefined, undefined, undefined, undefined, undefined, undefined, undefined, // 15-21
          new Map(),         // 22 ownerDefaultPodzialHandluByOwner
          undefined,         // 23 manpowerHeal
          new Map(),         // 24 ownerDefaultPodzialPracyByOwner
        );
        const t = r.perCity.find(x => x.cityId === pid);
        return t ? t.wzrostProcent : undefined;
      };
      const sameTypeMap = new Map([[0, 'grecy'], [9, 'grecy']]);   // miasto-państwo tego samego typu co gracz
      const neutralMap = new Map([[0, 'grecy']]);                  // ta sama sytuacja, miasto-państwo bez civ (ścieżka neutralna)
      const foreignMap = new Map([[0, 'grecy'], [9, 'chinczycy']]);// kontrola: inna cywilizacja, premia zostaje
      const pSame = prev(sameTypeMap, [0]);
      const pNeutral = prev(neutralMap, [0]);
      const pForeign = prev(foreignMap, [0]);
      console.log(`  [info] podgląd wzrostProcent: same-type=${pSame} neutral=${pNeutral} foreign-civ=${pForeign}`);
      eq(typeof pSame === 'number' && Number.isFinite(pSame), true, 'podgląd: miasto-państwo ma policzony wzrostProcent');
      // R-WEB-GROWTH-DIFFICULTY-BONUS-AI-INVERSE-AND-DESC-Q1 r2 (Q103=B): miasto-państwo tego samego typu dostaje premię
      // trudności AI (Trudny = +2 p.p.) -- jedyna różnica względem ścieżki neutralnej; premia cywilizacji/epoki nadal 0.
      eq(pSame - pNeutral, 2, 'podgląd (silnik prawdziwy): miasto-państwo tego samego typu co gracz = bez premii cywilizacji, z premią trudności AI (+2 p.p. na Trudnym)');
      eq(pForeign !== pNeutral, true, 'kontrola: miasto-państwo INNEJ cywilizacji zachowuje premię (wynik różny od neutralnego)');
      const aSame = adv(sameTypeMap);
      const aNeutral = adv(neutralMap);
      console.log(`  [info] tura wzrostProcent: same-type=${aSame} neutral=${aNeutral}`);
      eq(aSame - aNeutral, 2, 'wynik tury (silnik prawdziwy): miasto-państwo tego samego typu = bez premii cywilizacji, z premią trudności AI (+2 p.p.)');
    }
  }
}

console.log('\n--- wynik: ' + passed + ' pass, ' + failed + ' fail ---\n');
process.exit(failed > 0 ? 1 : 0);
