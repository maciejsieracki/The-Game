'use strict';
/**
 * growth-difficulty-bonus-ai-inverse-test.cjs -- R-WEB-GROWTH-DIFFICULTY-BONUS-AI-INVERSE-AND-DESC-Q1.
 *
 * Decyzja wlasciciela (Q95, 2026-12-07): premia wzrostu ludnosci zalezna od trudnosci dla gracza
 * zostaje (Latwy +2 / Normalny +1 / Trudny 0), a AI ma wartosci ODWROTNE: Latwy 0 / Normalny +1 / Trudny +2.
 * Testy licza realna funkcje wzrostu (population-growth-v85.ts), nie kopie tabeli.
 * Run: cd gra && node tools/growth-difficulty-bonus-ai-inverse-test.cjs
 */

const fs = require('fs');
const path = require('path');

const esbuild = require(path.resolve(__dirname, '..', 'node_modules', 'esbuild'));

const ENTRY = path.resolve(__dirname, '.growth-difficulty-bonus-ai-inverse-entry.ts');
const BUNDLE = path.resolve(__dirname, '.growth-difficulty-bonus-ai-inverse-bundle.cjs');

fs.writeFileSync(ENTRY, `
export {
  computeGrowthPercentV85,
  populationGrowthDifficultyBonus,
  humanPopulationGrowthDifficultyBonus,
  buildRationParams,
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
  console.error('[growth-difficulty-bonus-ai-inverse-test] bundle failed:', e.message || e);
  process.exit(1);
}

const M = require(BUNDLE);
const society = require('../data/society-params.json');
const rationParams = M.buildRationParams(society, 'normal');

let passed = 0;
let failed = 0;
function eq(a, b, msg) {
  if (a === b) { passed++; console.log('  [OK] ' + msg); }
  else { failed++; console.error('  [FAIL] ' + msg + ' got=' + a + ' want=' + b); }
}

function breakdown(difficulty, isHumanOwner, civKey) {
  return M.computeGrowthPercentV85({
    population: 3,
    poziomRacji: 4,
    zdrowie: 0,
    szczescieNetto: 0,
    wealthPoziom: 1,
    spichlerzState: { ceramikaActive: false, solActive: false, maSpichlerzPop: false, maSpichlerzIIPop: false },
    civKey,
    ownerEra: 1,
    isHumanOwner,
    difficulty,
    rationParams,
  });
}

console.log('\n[growth-difficulty-bonus-ai-inverse-test]\n');

console.log('--- gracz-czlowiek: premia bez zmian ---');
eq(M.populationGrowthDifficultyBonus(true, 'easy', 'chinczycy'), 2, 'human Easy = +2 p.p.');
eq(M.populationGrowthDifficultyBonus(true, 'normal', 'chinczycy'), 1, 'human Normal = +1 p.p.');
eq(M.populationGrowthDifficultyBonus(true, 'hard', 'chinczycy'), 0, 'human Hard = 0 p.p.');

console.log('--- AI z listowana cywilizacja: wartosci ODWROTNE ---');
eq(M.populationGrowthDifficultyBonus(false, 'easy', 'chinczycy'), 0, 'AI Easy = 0 p.p.');
eq(M.populationGrowthDifficultyBonus(false, 'normal', 'chinczycy'), 1, 'AI Normal = +1 p.p.');
eq(M.populationGrowthDifficultyBonus(false, 'hard', 'chinczycy'), 2, 'AI Hard = +2 p.p.');
eq(M.populationGrowthDifficultyBonus(false, 'easy', 'rzymianie'), 0, 'AI Easy (rzymianie) = 0 p.p.');
eq(M.populationGrowthDifficultyBonus(false, 'hard', 'rzymianie'), 2, 'AI Hard (rzymianie) = +2 p.p.');

console.log('--- odwrocenie: gracz Latwy <-> AI Trudny, gracz Trudny <-> AI Latwy ---');
eq(M.populationGrowthDifficultyBonus(true, 'easy', 'egipt') - M.populationGrowthDifficultyBonus(false, 'hard', 'egipt'), 0,
  'Easy gracz (+2) i Hard AI (+2) daja te sama premie');
eq(M.populationGrowthDifficultyBonus(true, 'hard', 'egipt') - M.populationGrowthDifficultyBonus(false, 'easy', 'egipt'), 0,
  'Hard gracz (0) i Easy AI (0) daja te sama premie');

console.log('--- bez premii: nieznani wlasciciele i brak cywilizacji ---');
eq(M.populationGrowthDifficultyBonus(false, 'hard', null), 0, 'AI bez civKey (null) = 0 p.p. na Trudnym');
eq(M.populationGrowthDifficultyBonus(false, 'hard', undefined), 0, 'AI bez civKey (undefined) = 0 p.p. na Trudnym');
eq(M.populationGrowthDifficultyBonus(false, 'hard', 'city-state'), 0, 'nieznany klucz (city-state) = 0 p.p. na Trudnym');
eq(M.populationGrowthDifficultyBonus(false, 'hard', 'barbarian'), 0, 'nieznany klucz (barbarian) = 0 p.p. na Trudnym');

console.log('--- realna funkcja wzrostu: skladnik trudnoscGracza ---');
eq(breakdown('easy', true, 'chinczycy').trudnoscGracza, 2, 'breakdown gracz Easy = +2');
eq(breakdown('normal', false, 'chinczycy').trudnoscGracza, 1, 'breakdown AI Normal = +1');
eq(breakdown('hard', false, 'chinczycy').trudnoscGracza, 2, 'breakdown AI Hard = +2');
eq(breakdown('hard', false, null).trudnoscGracza, 0, 'breakdown AI bez cywilizacji Hard = 0');
eq(breakdown('hard', false, 'chinczycy').total - breakdown('easy', false, 'chinczycy').total, 2,
  'calkowity wzrost AI: Hard o 2 p.p. wiekszy niz Easy (reszta bez zmian)');

console.log('--- premia gracza nie zmienia sie ---');
eq(M.humanPopulationGrowthDifficultyBonus(true, 'easy'), 2, 'helper gracza Easy = +2');
eq(M.humanPopulationGrowthDifficultyBonus(false, 'hard'), 0, 'helper czysto ludzki: AI = 0 (bez zmian)');

console.log('\n' + passed + ' passed, ' + failed + ' failed');
process.exit(failed === 0 ? 0 : 1);
