'use strict';
/**
 * Test-only split measurement for population ration policy vs irrigation spending.
 * Usage: GAME_GRA_DIR=/abs/path/to/FALA949/gra node measure.cjs
 * Bundles unchanged production helpers in a temp file; writes JSON to stdout only.
 */
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { createRequire } = require('node:module');

const GRA_DIR = path.resolve(process.env.GAME_GRA_DIR || '/dev/shm/growth-audit-test/gra');
const requireFromGame = createRequire(path.join(GRA_DIR, 'package.json'));
const esbuild = requireFromGame('esbuild');
const entry = `
export { buildRationParams, computeCityRationCost, computeGrowthPercentV85, applyFractionalGrowthV85 } from ${JSON.stringify(path.join(GRA_DIR, 'src/game/population-growth-v85'))};
export { pickAutoImprovements } from ${JSON.stringify(path.join(GRA_DIR, 'src/game/auto-improvements'))};
export { getImprovementMeta, isImprovementTechUnlocked } from ${JSON.stringify(path.join(GRA_DIR, 'src/game/improvement-tech'))};
`;
const bundle = path.join(os.tmpdir(), `growth-irrigation-split-${process.pid}.cjs`);
try {
  esbuild.buildSync({ stdin: { contents: entry, resolveDir: GRA_DIR, sourcefile: 'growth-irrigation-split-entry.ts' },
    bundle: true, platform: 'node', format: 'cjs', target: 'node18', outfile: bundle, logLevel: 'silent' });
  const M = require(bundle);

  // Pure production ration/growth helpers. No map, irrigation, work pool, or purchase state.
  const rationParams = M.buildRationParams({});
  const spichlerzState = { ceramikaActive: false, solActive: false, maSpichlerzPop: false, maSpichlerzIIPop: false };
  const econParams = { akweduktProgLudnosci: 4, spichlerzProgLudnosci: 8, akweduktMaxLudnosci: 12 };
  function rationCase(level) {
    const growth = M.computeGrowthPercentV85({ population: 5, poziomRacji: level, zdrowie: 0, szczescieNetto: 0,
      wealthPoziom: 0, spichlerzState, rationParams, civKey: null, ownerEra: 1, isHumanOwner: false });
    const fractional = M.applyFractionalGrowthV85({ population: 5, wzrostUlamkowy: 0 }, growth.total, true, false,
      econParams, true, 0); // fixed Spichlerz cap room; its growth bonus remains off in spichlerzState.
    return { rationLevel: level, rationFoodCostPerTurn: M.computeCityRationCost(5, level, rationParams, undefined, 1),
      growthBreakdown: growth, nextPopulation: fractional.nowaLudnosc, nextFraction: fractional.wzrostUlamkowy };
  }

  // Picker fixture: one city, one identical worked river hex with a pre-existing farm.
  // The only treatment is adding the canonical irrigation prerequisite tech.
  const riverKey = '13,12';
  function makeMap() {
    const hexes = {};
    for (let q = 0; q < 24; q++) for (let r = 0; r < 24; r++) {
      hexes[`${q},${r}`] = { coords: { q, r }, terenBazowy: 'rownina', nakladka: 'brak', ulepszenie: 'brak',
        wlasciciel: null, wioska: { istnieje: false, ludnosc: 0 }, widocznosc: {}, rzeka: { obecna: false, krawedzie: [] } };
    }
    hexes[riverKey].rzeka = { obecna: true, krawedzie: [] };
    return { szerokoscQ: 24, wysokoscR: 24, hexes, seed: 42,
      riverPaths: [[{ q: 13, r: 12 }, { q: 13, r: 11 }, { q: 14, r: 11 }]] };
  }
  const city = { id: 'c1', ownerId: 0, q: 12, r: 12, name: 'Test', population: 5, ulepszeniaFocus: 'zrownowazone' };
  const common = { cities: [city], ownerId: 0, map: makeMap(),
    territoryNodes: [{ q: 12, r: 12, pop: 5, level: 1, ownerId: 0 }],
    placedImprovements: new Map([[riverKey, ['farma']]]), pracaAvailable: 200,
    pracaBudgetPercent: 33, improvementBudgetCap: undefined,
    unlockedTechs: new Set(), pracaSurplusThreshold: 30, skipWyrab: false,
    civArchetype: 'grecy', playerEra: 2,
    getWorkedHexKeys: () => new Set(['12,12', riverKey]), getFocus: () => 'zrownowazone', demandDriven: true };
  const costMeta = M.getImprovementMeta('irygacja', 2);
  const beforeTech = M.pickAutoImprovements({ ...common, unlockedTechs: new Set() });
  const afterTech = M.pickAutoImprovements({ ...common, unlockedTechs: new Set(['Gospodarka wodna']) });
  const afterTechLowBudget = M.pickAutoImprovements({ ...common, pracaAvailable: 150,
    unlockedTechs: new Set(['Gospodarka wodna']) });
  const before = { unlocked: M.isImprovementTechUnlocked('irygacja', new Set()), pool: 200, budgetPercent: 33,
    budgetCap: 66, picks: beforeTech.map(p => ({ key: p.key, cost: p.kosztPraca, q: p.q, r: p.r })),
    irrigationPicks: beforeTech.filter(p => p.key === 'irygacja').length };
  const after = { unlocked: M.isImprovementTechUnlocked('irygacja', new Set(['Gospodarka wodna'])), pool: 200, budgetPercent: 33,
    budgetCap: 66, picks: afterTech.map(p => ({ key: p.key, cost: p.kosztPraca, q: p.q, r: p.r })),
    irrigationPicks: afterTech.filter(p => p.key === 'irygacja').length };
  const afterTechInsufficientBudget = { unlocked: M.isImprovementTechUnlocked('irygacja', new Set(['Gospodarka wodna'])),
    pool: 150, budgetPercent: 33, budgetCap: 49.5,
    picks: afterTechLowBudget.map(p => ({ key: p.key, cost: p.kosztPraca, q: p.q, r: p.r })),
    irrigationPicks: afterTechLowBudget.filter(p => p.key === 'irygacja').length };
  const result = {
    source: { graDir: GRA_DIR, productionHelpers: ['population-growth-v85.ts', 'auto-improvements.ts', 'improvement-tech.ts'],
      fixtureSeed: 42, noMidRunGrant: true, helperModulesReadOnly: true, thisMeasurementModifiedProductionFiles: false },
    rationGrowthPolicy: { note: 'same pop=5 and bonuses=0; computes ration cost/growth independently of map and work spending',
      ration4: rationCase(4), ration6: rationCase(6) },
    irrigationSpendingBoundary: { note: 'same pre-existing farm, river, city, pool and budget; only Gospodarka wodna unlock differs',
      irrigationCostAtOwnerEra2: costMeta?.kosztPraca, beforeTech: before, afterTech: after,
      afterTechInsufficientBudget,
      budgetComparable: before.pool === after.pool && before.budgetCap === after.budgetCap,
      decision: before.irrigationPicks === 0 && after.irrigationPicks === 1
        && afterTechInsufficientBudget.irrigationPicks === 0 ? 'PASS' : 'FAIL' }
  };
  const ration4 = result.rationGrowthPolicy.ration4;
  const ration6 = result.rationGrowthPolicy.ration6;
  result.rationGrowthPolicy.decision = ration4.rationFoodCostPerTurn === 40 && ration6.rationFoodCostPerTurn === 60
    && ration4.growthBreakdown.racje === 4.5 && ration6.growthBreakdown.racje === 7
    && ration4.nextFraction === 0.275 && ration6.nextFraction === 0.4 ? 'PASS' : 'FAIL';
  console.log(JSON.stringify(result, null, 2));
  if (result.rationGrowthPolicy.decision !== 'PASS' || result.irrigationSpendingBoundary.decision !== 'PASS'
    || !result.irrigationSpendingBoundary.budgetComparable) process.exitCode = 1;
} finally {
  try { fs.unlinkSync(bundle); } catch (_) {}
}
