'use strict';
/**
 * population-growth-v85-bonus-test.cjs — PYTANIE-85 Batch P85-B2 (Q4,Q5,Q8,Q9)
 * Run: cd gra && node tools/population-growth-v85-bonus-test.cjs
 */

const fs = require('fs');
const path = require('path');

const esbuild = require(path.resolve(__dirname, '..', 'node_modules', 'esbuild'));

const ENTRY = path.resolve(__dirname, '.population-growth-v85-bonus-entry.ts');
const BUNDLE = path.resolve(__dirname, '.population-growth-v85-bonus-bundle.cjs');

fs.writeFileSync(ENTRY, `
export {
  computeGrowthPercentV85,
  populationGrowthCivEraBonus,
  humanPopulationGrowthDifficultyBonus,
  buildRationParams,
  computeCityRationCost,
} from '../src/game/population-growth-v85';
export { citizenConsumptionEraMultiplier } from '../src/game/citizen-consumption-era';
export { setEraRebalanceEnabledForTest } from '../src/game/econ-era-rebalance';
export {
  spichlerzGrowthBonusPercent,
  spichlerzHealthBonus,
  spichlerzRationFoodCostMultiplier,
  resolveSpichlerzCityBonusState,
} from '../src/game/building-resource-gate';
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
  console.error('[population-growth-v85-bonus-test] bundle failed:', e.message || e);
  process.exit(1);
}

const M = require(BUNDLE);
// Test dotyczy reguł legacy (wartosci sprzed R-WEB-ECONOMY-ERA-REBALANCE-ENABLE-Q1): flaga rebalansu jawnie OFF; rebalans testuje econ-era-rebalance-test.
M.setEraRebalanceEnabledForTest(false);
const society = require('../data/society-params.json');

let passed = 0;
let failed = 0;

function eq(a, b, msg) {
  if (a === b) { passed++; console.log('  [OK] ' + msg); }
  else { failed++; console.error('  [FAIL] ' + msg + ' got=' + a + ' want=' + b); }
}
function ok(cond, msg) {
  if (cond) { passed++; console.log('  [OK] ' + msg); }
  else { failed++; console.error('  [FAIL] ' + msg); }
}

const rationParams = M.buildRationParams(society, 'normal');

function baseInput(overrides = {}) {
  return {
    population: 4,
    poziomRacji: 4,
    zdrowie: 0,
    szczescieNetto: 0,
    wealthPoziom: 1,
    spichlerzState: {
      ceramikaActive: false,
      solActive: false,
      maSpichlerzPop: false,
      maSpichlerzIIPop: false,
    },
    civKey: null,
    rationParams,
    ...overrides,
  };
}

console.log('\n[population-growth-v85-bonus-test]\n');

// Q4: Spichlerz bez surowca = 0% ze spichlerza
console.log('--- Q4 Spichlerz ---');
{
  const noDrain = M.resolveSpichlerzCityBonusState(['spichlerz'], { ceramikaPaid: false, solPaid: false });
  eq(M.spichlerzGrowthBonusPercent(noDrain), 0, 'Spichlerz bez drain → 0% ze spichlerza');
  const bd = M.computeGrowthPercentV85(baseInput({ spichlerzState: noDrain }));
  eq(bd.spichlerz, 0, 'breakdown.spichlerz = 0 bez drain');
}

// Q4: II + Ceramika only = +1%
{
  const iiCeramika = M.resolveSpichlerzCityBonusState(['spichlerz_ii'], { ceramikaPaid: true, solPaid: false });
  eq(M.spichlerzGrowthBonusPercent(iiCeramika), 1, 'Spichlerz II + Ceramika only → +1%');
  const bd = M.computeGrowthPercentV85(baseInput({ spichlerzState: iiCeramika }));
  eq(bd.spichlerz, 1, 'breakdown.spichlerz = 1 (II ceramika only)');
}

// Q4: pełny II = +2%
{
  const fullII = M.resolveSpichlerzCityBonusState(['spichlerz_ii'], { ceramikaPaid: true, solPaid: true });
  eq(M.spichlerzGrowthBonusPercent(fullII), 2, 'Spichlerz II pełny → +2%');
}

// Q5: civilization/era and human-only difficulty bonuses.
console.log('--- Q5 cywilizacja addytywnie ---');
{
  const bd = M.computeGrowthPercentV85(baseInput({ civKey: 'chinczycy', ownerEra: 1 }));
  eq(bd.cywilizacja, 2, 'Chiny Stone → +2 p.p.');
  eq(M.populationGrowthCivEraBonus('chinczycy', 2), 3, 'Chiny Bronze → +3 p.p.');
  eq(M.populationGrowthCivEraBonus('chinczycy', 3), 4, 'Chiny Iron → +4 p.p.');
  eq(M.humanPopulationGrowthDifficultyBonus(true, 'easy'), 2, 'human Easy → +2 p.p.');
  eq(M.humanPopulationGrowthDifficultyBonus(true, 'normal'), 1, 'human Normal → +1 p.p.');
  eq(M.humanPopulationGrowthDifficultyBonus(true, 'hard'), 0, 'human Hard → 0 p.p.');
  eq(M.humanPopulationGrowthDifficultyBonus(false, 'easy'), 0, 'human-only helper: AI → 0 p.p.');
  // R-WEB-GROWTH-DIFFICULTY-BONUS-AI-INVERSE (Q95): AI cywilizacja dostaje odwróconą premię (Normalny +1).
  eq(bd.trudnoscGracza, 1, 'AI listowana cywilizacja na Normalnym: odwrócona premia +1 p.p.');
  eq(bd.total, bd.racje + bd.maleMiasto + bd.spichlerz + bd.zdrowie + bd.szczescie + bd.cywilizacja + bd.trudnoscGracza,
    'total = suma składników breakdown');
}

// Q8: brak capa — suma >20% dozwolona
console.log('--- Q8 brak capa ---');
{
  const fullII = M.resolveSpichlerzCityBonusState(['spichlerz_ii'], { ceramikaPaid: true, solPaid: true });
  const bd = M.computeGrowthPercentV85(baseInput({
    population: 1,
    poziomRacji: 6,
    spichlerzState: fullII,
    civKey: 'chinczycy',
    ownerEra: 3,
    zdrowie: 35,
  }));
  // racje 7 + maleMiasto 5 + spichlerz 2 + zdrowie 3 + civilization/era 4 = 21; + AI Normal +1 (Q95) = 22
  ok(bd.total > 20, 'suma WZROST% >20% bez capa (got=' + bd.total + ')');
  eq(bd.total, 22, 'total = 22% (7+5+2+3+4 + AI Normal +1)');
}

// Q9: zdrowie 25 → floor(25/10)×1% = +2%
console.log('--- Q9 Zdrowie → wzrost% ---');
{
  const bd = M.computeGrowthPercentV85(baseInput({ zdrowie: 25 }));
  eq(bd.zdrowie, 2, 'zdrowie 25 pkt → +2% wzrostu (floor÷10)');
}

// Składniki nazwane w breakdown
{
  const bd = M.computeGrowthPercentV85(baseInput({ poziomRacji: 4, population: 3 }));
  eq(bd.racje, 4.5, 'Wyżywienie 4 → +4.5%');
  eq(bd.maleMiasto, 3, 'maleMiasto pop=3 → max(0,6-3)=3');
  ok(
    ['total', 'racje', 'maleMiasto', 'spichlerz', 'zdrowie', 'szczescie', 'cywilizacja', 'trudnoscGracza']
      .every(k => typeof bd[k] === 'number'),
    'GrowthPercentBreakdown ma wszystkie pola nazwane',
  );
}

// P84-SPICHLERZ: Zdrowie + tańsza racja
console.log('--- P84 Spichlerz Zdrowie + racje ---');
{
  const tierI = M.resolveSpichlerzCityBonusState(['spichlerz'], { ceramikaPaid: true, solPaid: false });
  eq(M.spichlerzHealthBonus(tierI), 5, 'Spichlerz I → +5 Zdrowia');
  eq(M.spichlerzGrowthBonusPercent(tierI), 1, 'Spichlerz I → nadal +1% wzrostu');
  eq(M.spichlerzRationFoodCostMultiplier(tierI), 0.75, 'Spichlerz I → koszt racji ×0.75');
  const fullII = M.resolveSpichlerzCityBonusState(['spichlerz_ii'], { ceramikaPaid: true, solPaid: true });
  eq(M.spichlerzHealthBonus(fullII), 10, 'Spichlerz II pełny → +10 Zdrowia');
  eq(M.spichlerzRationFoodCostMultiplier(fullII), 0.5, 'Spichlerz II pełny → koszt racji ×0.5');
  const rationParams = M.buildRationParams({
    ekonomia_miasta: {
      racje_zywnosc_1: { normal: 1 },
      racje_zywnosc_2: { normal: 2 },
      racje_zywnosc_3: { normal: 3 },
      racje_wzrost_proc_1: { normal: 3 },
      racje_wzrost_proc_2: { normal: 5 },
      racje_wzrost_proc_3: { normal: 7 },
    },
  }, 'normal');
  eq(M.computeCityRationCost(10, 3, rationParams, fullII), 30, 'pop 10 racje 3 ×0.5 = 30');
  eq(M.computeCityRationCost(10, 3, rationParams), 60, 'bez Spichlerza = 60');

  // Citizen upkeep follows owner era, then applies the existing local granary discount.
  // R-WEB-CITIZEN-CONSUMPTION-ERA-MULT-Q1: m(e)=1+0,5(e-1) zastąpiło 1/2/4 (decyzja właściciela 2026-11-05).
  eq(M.citizenConsumptionEraMultiplier(1), 1, 'Stone citizen multiplier = 1');
  eq(M.citizenConsumptionEraMultiplier(2), 1.5, 'Bronze citizen multiplier = 1.5');
  eq(M.citizenConsumptionEraMultiplier(3), 2, 'Iron citizen multiplier = 2');
  eq(M.citizenConsumptionEraMultiplier(undefined), 1, 'missing era defaults to Stone');
  for (const level of [0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5, 5.5, 6]) {
    const base = M.computeCityRationCost(10, level, rationParams);
    eq(M.computeCityRationCost(10, level, rationParams), base, `Stone level ${level}`);
    eq(M.computeCityRationCost(10, level, rationParams, undefined, 2), base * 1.5, `Bronze level ${level}`);
    eq(M.computeCityRationCost(10, level, rationParams, undefined, 3), base * 2, `Iron level ${level}`);
  }
  const fullI = { ceramikaActive: true, solActive: false, maSpichlerzPop: true, maSpichlerzIIPop: false };
  eq(M.computeCityRationCost(10, 4, rationParams, fullI, 3), 120, 'Iron epoch scaling (x2) before Spichlerz I -25%');
  eq(M.computeCityRationCost(10, 4, rationParams, fullII, 3), 80, 'Iron epoch scaling (x2) before Spichlerz II -50%');
}

console.log('\n--- wynik: ' + passed + ' pass, ' + failed + ' fail ---\n');
process.exit(failed > 0 ? 1 : 0);
