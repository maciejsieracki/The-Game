'use strict';
/**
 * civ-matrix-difficulty-test.cjs — Q1 real consumer regression.
 * Run: cd gra && node tools/civ-matrix-difficulty-test.cjs
 *
 * Verifies the only matrix row currently classified REAL_GAMEPLAY:
 * `lud_wzrost_proc` in population-growth-v85.ts. The test covers both the
 * pure breakdown and the post-central production path that mutates the live
 * city/tick state. UI-only/dead matrix fields are intentionally not imported.
 */
const fs = require('fs');
const path = require('path');
const esbuild = require(path.resolve(__dirname, '..', 'node_modules', 'esbuild'));

const ENTRY = path.resolve(__dirname, '.civ-matrix-difficulty-entry.ts');
const BUNDLE = path.resolve(__dirname, '.civ-matrix-difficulty-bundle.cjs');

fs.writeFileSync(ENTRY, `
export {
  applyPostCentralPopulationGrowth,
  buildRationParams,
  computeGrowthPercentV85,
  populationGrowthCivEraBonus,
  humanPopulationGrowthDifficultyBonus,
  growthCivMapForSameTypeRivals,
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
  console.error('[civ-matrix-difficulty-test] bundle failed:', e.message || e);
  process.exit(1);
}

const M = require(BUNDLE);
const society = require('../data/society-params.json');
const rationParams = M.buildRationParams(society, 'normal');
let passed = 0;
let failed = 0;

function eq(got, want, msg) {
  if (got === want) {
    passed++;
    console.log('PASS:', msg);
  } else {
    failed++;
    console.error('FAIL:', msg, 'got=' + got, 'want=' + want);
  }
}
function ok(condition, msg) {
  if (condition) {
    passed++;
    console.log('PASS:', msg);
  } else {
    failed++;
    console.error('FAIL:', msg);
  }
}
function growthBreakdown(civKey, difficulty, ownerEra = 1, isHumanOwner = false) {
  return M.computeGrowthPercentV85({
    population: 3,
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
    civKey,
    ownerEra,
    isHumanOwner,
    difficulty,
    rationParams,
  });
}

console.log('\n[civ-matrix-difficulty-test]\n');
console.log('--- fixed civilization/era and player difficulty bonuses ---');
const matrix = require('../data/civ-matrix.json');
for (const row of matrix.cywilizacje) {
  const expected = ['egipt', 'chinczycy', 'harappa', 'sumer'].includes(row.ikonaId) ? [2, 3, 4] : [1, 2, 3];
  for (let era = 1; era <= 3; era++) {
    eq(M.populationGrowthCivEraBonus(row.ikonaId, era), expected[era - 1], `${row.ikonaId} era ${era} = +${expected[era - 1]} p.p.`);
  }
}
eq(M.populationGrowthCivEraBonus('city-state', 3), 0, 'unlisted city-state owner receives no civilization bonus');
eq(M.populationGrowthCivEraBonus('barbarian', 3), 0, 'unlisted barbarian owner receives no civilization bonus');
eq(M.humanPopulationGrowthDifficultyBonus(true, 'easy'), 2, 'human Easy bonus = +2 p.p.');
eq(M.humanPopulationGrowthDifficultyBonus(true, 'normal'), 1, 'human Normal bonus = +1 p.p.');
eq(M.humanPopulationGrowthDifficultyBonus(true, 'hard'), 0, 'human Hard bonus = 0 p.p.');
eq(M.humanPopulationGrowthDifficultyBonus(false, 'easy'), 0, 'human-only helper gives AI 0 (AI bonus lives in populationGrowthDifficultyBonus)');

console.log('--- pure REAL_GAMEPLAY consumer ---');
const easy = growthBreakdown('chinczycy', 'easy', 1, true);
const normal = growthBreakdown('chinczycy', 'normal', 1, true);
const hard = growthBreakdown('chinczycy', 'hard', 1, true);
eq(easy.cywilizacja, 2, 'China Stone bonus is +2 p.p. on every difficulty');
eq(normal.cywilizacja, 2, 'China Stone bonus is not multiplied on Normal');
eq(hard.cywilizacja, 2, 'China Stone bonus is not multiplied on Hard');
eq(easy.trudnoscGracza, 2, 'human Easy adds +2 p.p.');
eq(normal.trudnoscGracza, 1, 'human Normal adds +1 p.p.');
eq(hard.trudnoscGracza, 0, 'human Hard adds 0 p.p.');
const aiEasy = growthBreakdown('chinczycy', 'easy', 1, false);
const aiHard = growthBreakdown('chinczycy', 'hard', 1, false);
eq(aiHard.total - aiEasy.total, 2, 'AI civilization growth: Hard gives +2 p.p. more than Easy (inverse difficulty bonus)');
eq(aiEasy.trudnoscGracza, 0, 'AI Easy difficulty bonus = 0 p.p.');
eq(aiHard.trudnoscGracza, 2, 'AI Hard difficulty bonus = +2 p.p.');

console.log('--- post-central production path ---');
function runPostCentral(difficulty, ownerId = 0, humanOwnerIds = [0], ownerEra = 1, fed = true) {
  const city = {
    id: 'difficulty-city', ownerId, q: 0, r: 0, name: 'Difficulty',
    population: 3, poziomRacji: 4, wzrostUlamkowy: 0,
  };
  const tick = {
    cityId: city.id, ownerId, oblegany: false, zdrowie: 0,
    spichlerzCeramika: false, spichlerzSol: false,
  };
  const efResult = {
    perOwner: [{
      ownerId,
      perCityRows: [{ cityId: city.id, ownerId }],
      fedByCityId: new Map([[city.id, fed]]),
    }],
  };
  M.applyPostCentralPopulationGrowth({
    cities: [city],
    econ: { perCity: [tick], growth: 0, starved: 0 },
    efResult,
    map: { hexes: {} },
    territoryNodes: [],
    econParams: {
      akweduktProgLudnosci: 4,
      spichlerzProgLudnosci: 8,
      akweduktMaxLudnosci: 12,
    },
    rationParams,
    difficulty,
    ownerCivByOwnerId: new Map([[ownerId, 'chinczycy']]),
    ownerEraByOwner: new Map([[ownerId, ownerEra]]),
    humanOwnerIds,
    builtByCity: new Map([[city.id, []]]),
  });
  return { growth: tick.wzrostProcent, fractional: city.wzrostUlamkowy };
}
const postEasy = runPostCentral('easy');
const postNormal = runPostCentral('normal');
const postHard = runPostCentral('hard');
eq(postEasy.growth, 11.5, 'production Easy adds civilization +2 and human +2 p.p.');
eq(postNormal.growth, 10.5, 'production Normal adds civilization +2 and human +1 p.p.');
eq(postHard.growth, 9.5, 'production Hard adds civilization +2 and human +0 p.p.');
ok(postEasy.fractional > postNormal.fractional && postNormal.fractional > postHard.fractional,
  'human difficulty bonus is Easy > Normal > Hard');

const equivalent = postNormal.growth === normal.total;
ok(equivalent, 'production Normal total equals pure consumer total');
const hotseat = runPostCentral('easy', 7, [0, 7], 2);
const aiWithHumanSeat = runPostCentral('easy', 8, [0, 7], 2);
const unfedHuman = runPostCentral('easy', 7, [0, 7], 2, false);
eq(hotseat.growth, 12.5, 'hotseat human owner 7 gets Bronze +3 plus Easy +2 p.p.');
eq(aiWithHumanSeat.growth, 10.5, 'AI owner outside human seats gets Bronze +3 only');
eq(unfedHuman.fractional, 0, 'unfed human city receives no fractional population growth');
// R-WEB-GROWTH-DIFFICULTY-BONUS-AI-INVERSE-AND-DESC-Q1: production path for a listed AI civilization
// (owner 8 is not a human seat). Measured at the maximum growth pace 'wysoki' (x1.5, the default of
// applyPostCentralPopulationGrowth), so the expected step is the bonus step x1.5: Normal +1 -> +1.5, Hard +2 -> +3.
const AI_PROD_MAX_PACE = 1.5;
const aiProdEasy = runPostCentral('easy', 8, [0], 1);
const aiProdNormal = runPostCentral('normal', 8, [0], 1);
const aiProdHard = runPostCentral('hard', 8, [0], 1);
eq(aiProdNormal.growth - aiProdEasy.growth, 1 * AI_PROD_MAX_PACE, 'production AI civ Normal adds +1 p.p. (x1.5 max pace) over Easy (inverse bonus)');
eq(aiProdHard.growth - aiProdEasy.growth, 2 * AI_PROD_MAX_PACE, 'production AI civ Hard adds +2 p.p. (x1.5 max pace) over Easy (inverse bonus)');

// R-WEB-GROWTH-DIFFICULTY-BONUS-AI-INVERSE-AND-DESC-Q1 r2 (Q103=B): production path for a SAME-TYPE RIVAL AI owner
// (owner 2, same civilization as human owner 0). Mirrors main.ts: ownerCivByOwnerId = growthCivMapForSameTypeRivals(raw)
// (rival key removed: civilization/era bonus stays neutral), difficultyCivByOwnerId = raw, NOT neutralized map.
function runPostCentralRival(difficulty) {
  const rawCivByOwner = new Map([[0, 'chinczycy'], [2, 'chinczycy']]);
  const neutralCivByOwner = M.growthCivMapForSameTypeRivals(rawCivByOwner, [0]);
  const city = { id: 'rival-city', ownerId: 2, q: 0, r: 0, name: 'Rival', population: 3, poziomRacji: 4, wzrostUlamkowy: 0 };
  const tick = { cityId: city.id, ownerId: 2, oblegany: false, zdrowie: 0, spichlerzCeramika: false, spichlerzSol: false };
  const efResult = { perOwner: [{ ownerId: 2, perCityRows: [{ cityId: city.id, ownerId: 2 }], fedByCityId: new Map([[city.id, true]]) }] };
  M.applyPostCentralPopulationGrowth({
    cities: [city],
    econ: { perCity: [tick], growth: 0, starved: 0 },
    efResult,
    map: { hexes: {} },
    territoryNodes: [],
    econParams: { akweduktProgLudnosci: 4, spichlerzProgLudnosci: 8, akweduktMaxLudnosci: 12 },
    rationParams,
    difficulty,
    ownerCivByOwnerId: neutralCivByOwner,
    difficultyCivByOwnerId: rawCivByOwner,
    ownerEraByOwner: new Map([[2, 1]]),
    humanOwnerIds: [0],
    builtByCity: new Map([[city.id, []]]),
  });
  return { growth: tick.wzrostProcent, neutralKeyHas: neutralCivByOwner.has(2) };
}
const rivalEasy = runPostCentralRival('easy');
const rivalNormal = runPostCentralRival('normal');
const rivalHard = runPostCentralRival('hard');
eq(rivalEasy.neutralKeyHas, false, 'same-type rival civ key is neutralized for civilization/era bonus (Q52 unchanged)');
eq(rivalNormal.growth - rivalEasy.growth, 1 * AI_PROD_MAX_PACE, 'production same-type rival AI Normal adds +1 p.p. (x1.5) over Easy');
eq(rivalHard.growth - rivalEasy.growth, 2 * AI_PROD_MAX_PACE, 'production same-type rival AI Hard adds +2 p.p. (x1.5) over Easy');

// Wiring guard: main.ts must pass the raw (un-neutralized) owner->civ map as difficultyCivByOwnerId, not the neutralized growth map.
const mainSrc = fs.readFileSync(path.resolve(__dirname, '..', 'src', 'main.ts'), 'utf8');
ok(/ownerCivByOwnerId: growthCivMap,[\s\S]{0,400}difficultyCivByOwnerId: ownerCivMap,/.test(mainSrc),
  'main.ts production call passes growthCivMap as ownerCivByOwnerId and raw ownerCivMap as difficultyCivByOwnerId');

console.log('\n' + passed + ' passed, ' + failed + ' failed');
process.exit(failed > 0 ? 1 : 0);
