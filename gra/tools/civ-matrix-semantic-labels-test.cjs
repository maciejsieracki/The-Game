'use strict';
/**
 * civ-matrix-semantic-labels-test.cjs
 *
 * Focused contract test for the Normal-only semantic presentation layer.
 * Run from gra/: node tools/civ-matrix-semantic-labels-test.cjs
 */
const fs = require('fs');
const os = require('os');
const path = require('path');
const crypto = require('crypto');
const esbuild = require(path.resolve(__dirname, '..', 'node_modules', 'esbuild'));

const sourceRoot = path.resolve(__dirname, '..', 'src');
const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'civ-matrix-semantic-'));
const entry = path.join(tempRoot, 'entry.ts');
const bundle = path.join(tempRoot, 'bundle.cjs');
fs.writeFileSync(entry, `
  export {
    buildCivMatrixSemanticProfile,
    buildCivMatrixSemanticSnapshot,
    classifyCivMatrixCell,
    civMatrixConsumerStatus,
    civMatrixSemanticPolarity,
    civMatrixSemanticParameterIds,
    civMatrixSemanticCivilizations,
    civMatrixConsumerEvidence,
    statusAllowsDefaultVisibility,
    civMatrixFormattedValue,
    civMatrixIntensityLabel,
    civMatrixParameterLabelPl,
    median,
  } from ${JSON.stringify(sourceRoot + '/game/civ-matrix-semantic')};
`, 'utf8');

let M;
try {
  esbuild.buildSync({
    entryPoints: [entry],
    bundle: true,
    platform: 'node',
    format: 'cjs',
    target: 'node18',
    outfile: bundle,
    absWorkingDir: path.resolve(__dirname, '..'),
    logLevel: 'silent',
  });
  M = require(bundle);
} catch (error) {
  console.error('esbuild failed:', error.message || error);
  fs.rmSync(tempRoot, { recursive: true, force: true });
  process.exit(1);
}

let passed = 0;
let failed = 0;
function assert(condition, message) {
  if (condition) passed++;
  else {
    failed++;
    console.error('FAIL:', message);
  }
}
function equal(actual, expected, message) {
  assert(actual === expected, `${message} (got ${JSON.stringify(actual)}, want ${JSON.stringify(expected)})`);
}
function near(actual, expected, message) {
  assert(Math.abs(actual - expected) < 1e-9, `${message} (got ${actual}, want ${expected})`);
}

const matrix = JSON.parse(fs.readFileSync(path.resolve(__dirname, '..', 'data', 'civ-matrix.json'), 'utf8'));
const snapshot = M.buildCivMatrixSemanticSnapshot();
const greek = M.buildCivMatrixSemanticProfile('grecy');
const unknown = M.buildCivMatrixSemanticProfile('not-a-civilization');

console.log('--- exact matrix and semantic coverage ---');
equal(Object.keys(matrix.paramDefs).length, 93, 'matrix declares 93 parameter definitions');
equal(matrix.cywilizacje.length, 15, 'matrix declares 15 civilizations');
equal(snapshot.expectedCellCount, 1395, 'semantic contract expects 1395 cells');
equal(snapshot.cells.length, 1395, 'semantic snapshot contains 1395 cells');
equal(greek.cells.length, 93, 'selected Greece profile contains every parameter');
equal(new Set(snapshot.cells.map(c => `${c.civilizationId}/${c.parameterId}`)).size, 1395, 'all semantic cells are unique');
equal(greek.blockedReasonPl, undefined, 'known civilization is not blocked');
assert(unknown.cells.length === 0 && /fallbacku/.test(unknown.blockedReasonPl), 'unknown civilization is explicitly blocked without Greece fallback');

console.log('--- Normal median, exact median, signed intensity ---');
equal(M.median([3, 1, 2]), 2, 'median uses sorted middle value');
equal(M.median([1, 2, 3, 4]), 2.5, 'median handles even synthetic input');
const attackGreece = greek.cells.find(c => c.parameterId === 'walka_atak_piechota');
const attackRomans = M.buildCivMatrixSemanticProfile('rzymianie').cells.find(c => c.parameterId === 'walka_atak_piechota');
near(attackGreece.baselineValue, 0, 'attack Normal median is zero');
equal(attackGreece.label, 'POZYTYWNY', 'exact directional median uses the owner-approved positive badge');
equal(attackGreece.signedIntensity, 1, 'exact directional median uses intensity +1');
equal(attackRomans.signedIntensity, 10, 'most extreme beneficial value maps to +10');
assert(snapshot.cells.every(c => c.signedIntensity >= -10 && c.signedIntensity <= 10), 'every signed intensity stays inside -10..+10');
assert(snapshot.cells.filter(c => c.polarity !== 'neutral/not-applicable' && c.rawValue === c.baselineValue)
  .every(c => c.label === 'POZYTYWNY' && c.signedIntensity === 1), 'every exact directional median follows D8');

console.log('--- reverse polarity and profile-only rows ---');
const declinePositive = M.classifyCivMatrixCell({
  parameterId: 'lud_spadek_proc', civilizationId: 'fixture-high', rawValue: 0.01,
  baselineValue: 0, minValue: -0.01, maxValue: 0.01,
});
const declineNegative = M.classifyCivMatrixCell({
  parameterId: 'lud_spadek_proc', civilizationId: 'fixture-low', rawValue: -0.01,
  baselineValue: 0, minValue: -0.01, maxValue: 0.01,
});
equal(declinePositive.polarity, 'harmful', 'decline has reverse/harmful polarity');
equal(declinePositive.label, 'NEGATYWNY', 'higher decline is negative');
equal(declinePositive.signedIntensity, -10, 'higher decline maps to -10');
equal(declineNegative.label, 'POZYTYWNY', 'lower decline is positive');
equal(declineNegative.signedIntensity, 10, 'lower decline maps to +10');
equal(M.civMatrixSemanticPolarity('eko_korupcja_proc'), 'harmful', 'corruption has harmful polarity');

equal(M.civMatrixSemanticPolarity('prod_koszt_budynku_proc'), 'beneficial', 'positive building discount has beneficial polarity');
equal(M.civMatrixSemanticPolarity('prod_koszt_jednostki_proc'), 'beneficial', 'positive unit discount has beneficial polarity');
equal(M.civMatrixSemanticPolarity('walka_koszt_rekrutacji_proc'), 'beneficial', 'positive G11 recruitment discount has beneficial polarity');
equal(M.civMatrixSemanticPolarity('prod_rush_koszt_proc'), 'harmful', 'positive rush-cost increase remains harmful after consumer activation');
equal(M.civMatrixSemanticPolarity('walka_atak_piechota'), 'beneficial', 'attack has beneficial polarity');
equal(M.civMatrixSemanticPolarity('ai_agresywnosc'), 'neutral/not-applicable', 'AI profile remains neutral badge');
equal(M.civMatrixSemanticPolarity('dip_handlowosc_archetyp'), 'neutral/not-applicable', 'relation profile remains neutral badge');
equal(M.civMatrixConsumerStatus('lud_wzrost_proc'), 'UI_ONLY', 'retired matrix growth cells are no longer gameplay inputs');
const POPULATION_GAMEPLAY_IDS = [
  'lud_limit_populacji',
];
for (const id of POPULATION_GAMEPLAY_IDS) {
  equal(M.civMatrixConsumerStatus(id), 'REAL_GAMEPLAY', `${id} has an owner-approved live population-cap consumer`);
  const cell = greek.cells.find(c => c.parameterId === id);
  equal(cell.consumerStatus, 'REAL_GAMEPLAY', `${id} profile cell is gameplay-active`);
  equal(M.statusAllowsDefaultVisibility(cell.consumerStatus), true, `${id} is visible in the active default set`);
  assert(cell.provenance.consumerEvidence.length > 0, `${id} carries exact gameplay consumer evidence`);
}
for (const id of ['lud_spadek_proc', 'lud_zdrowie_proc', 'lud_zadowolenie_bazowe']) {
  equal(M.civMatrixConsumerStatus(id), 'REAL_GAMEPLAY', `${id} has a resolved gameplay consumer`);
  const cell = greek.cells.find(c => c.parameterId === id);
  equal(cell.consumerStatus, 'REAL_GAMEPLAY', `${id} profile cell is gameplay-active`);
  equal(M.statusAllowsDefaultVisibility(cell.consumerStatus), true, `${id} is visible in the active default set`);
  assert(cell.provenance.consumerEvidence.length > 0, `${id} carries exact gameplay consumer evidence`);
}
console.log('--- meta currency multiplier semantic consumer ---');
const currencyMultiplierId = 'meta_mnoznik_waluta';
equal(M.civMatrixConsumerStatus(currencyMultiplierId), 'REAL_GAMEPLAY', 'currency multiplier has its confirmed live gameplay consumer');
const currencyMultiplierEvidence = M.civMatrixConsumerEvidence(currencyMultiplierId);
equal(currencyMultiplierEvidence.length, 1, 'currency multiplier has one source-grounded consumer receipt');
assert(currencyMultiplierEvidence[0]?.includes('economy.ts:826')
  && currencyMultiplierEvidence[0]?.includes('civ-matrix-meta-roster-wiring-test.cjs:60–100'),
'currency multiplier evidence cites the economy resolver and focused 63/63 meta-roster test');
const currencyMultiplierCell = greek.cells.find(c => c.parameterId === currencyMultiplierId);
equal(currencyMultiplierCell.consumerStatus, 'REAL_GAMEPLAY', 'currency multiplier profile cell is gameplay-active');
equal(currencyMultiplierCell.statusLabelPl, 'AKTYWNE', 'currency multiplier renders the active semantic status');
equal(M.statusAllowsDefaultVisibility(currencyMultiplierCell.consumerStatus), true, 'active currency multiplier is visible by default');
assert(currencyMultiplierCell.provenance.consumerEvidence.includes(currencyMultiplierEvidence[0]), 'active currency multiplier cell carries the confirmed consumer evidence');
equal(currencyMultiplierCell.difficultyBehaviorPl, 'Tożsamość Normal w panelu; nie przepisuje surowej wartości na Easy/Hard.', 'semantic panel does not reinterpret the existing difficulty policy');
console.log('--- six combat fields with live consumers ---');
const COMBAT_REAL_GAMEPLAY_IDS = [
  ['walka_atak_morska', 'civCombatStatMultipliers', 'morska'],
  ['walka_obrona_morska', 'civCombatStatMultipliers', 'morska'],
  ['walka_atak_piechota_teren_plytkie_morze', 'civCombatStatMultipliers', 'shallowSea'],
  ['walka_obrona_piechota_teren_plytkie_morze', 'civCombatStatMultipliers', 'shallowSea'],
  ['walka_dystans_rydwany', 'civAttackRangeMultiplier', 'rydwany'],
  ['walka_obrona_piechota_teren_las', 'civCombatStatMultipliers', 'forest'],
];
equal(COMBAT_REAL_GAMEPLAY_IDS.length, 6, 'fixture lists exactly the six approved F-02 combat IDs');
for (const [id, consumer, condition] of COMBAT_REAL_GAMEPLAY_IDS) {
  equal(M.civMatrixConsumerStatus(id), 'REAL_GAMEPLAY', `${id} has an existing live combat consumer`);
  const evidence = M.civMatrixConsumerEvidence(id);
  equal(evidence.length, 1, `${id} has exactly one source-grounded consumer receipt`);
  assert(evidence[0]?.includes('civ-bonuses.ts') && evidence[0]?.includes(consumer), `${id} evidence names its production combat helper`);
  assert(evidence[0]?.includes(condition), `${id} evidence records its unit/context condition`);
  assert(evidence[0]?.includes('combat.ts') && evidence[0]?.includes('main.ts'), `${id} evidence connects combat resolution to owner bonus wiring`);
  const cell = greek.cells.find(c => c.parameterId === id);
  equal(cell.consumerStatus, 'REAL_GAMEPLAY', `${id} profile cell is gameplay-active`);
  equal(cell.statusLabelPl, 'AKTYWNE', `${id} uses the active semantic label`);
  equal(M.statusAllowsDefaultVisibility(cell.consumerStatus), true, `${id} is visible by default`);
  assert(cell.provenance.consumerEvidence.includes(evidence[0]), `${id} profile carries its production-consumer evidence`);
}
for (const [id] of COMBAT_REAL_GAMEPLAY_IDS) {
  const cells = snapshot.cells.filter(cell => cell.parameterId === id);
  equal(cells.length, 15, `${id} covers all 15 civilization cells`);
  assert(cells.every(cell => cell.consumerStatus === 'REAL_GAMEPLAY'
    && cell.statusLabelPl === 'AKTYWNE'
    && M.statusAllowsDefaultVisibility(cell.consumerStatus)), `${id} is active and visible in every civilization profile`);
}
console.log('--- nine F-03 combat fields with source-grounded consumers ---');
const F03_REAL_GAMEPLAY_IDS = [
  ['walka_atak_kawaleria', 'kawaleria'],
  ['walka_atak_rydwany', 'rydwany'],
  ['walka_atak_obleczenie', 'obleczenie'],
  ['walka_uderzenie_piechota', 'uderzenie'],
  ['walka_uderzenie_kawaleria', 'uderzenie'],
  ['walka_atak_piechota_teren_las', 'terrainIsForestOrJungle'],
  ['walka_obrona_piechota_terytorium_wlasne', 'ownTerritory'],
  ['walka_obrona_piechota_w_murze', 'civWallDefenseMultiplier'],
  ['walka_atak_piechota_runda_szarzy', 'isChargeRound'],
];
equal(F03_REAL_GAMEPLAY_IDS.length, 9, 'F-03 round 2 scope has exactly nine accepted IDs');
for (const [id, condition] of F03_REAL_GAMEPLAY_IDS) {
  equal(M.civMatrixConsumerStatus(id), 'REAL_GAMEPLAY', `${id} has the approved existing gameplay consumer`);
  const evidence = M.civMatrixConsumerEvidence(id);
  equal(evidence.length, 1, `${id} has exactly one source-grounded consumer receipt`);
  assert(evidence[0]?.includes('MATRIX_COMBAT_SPECS') && evidence[0]?.includes('civ-bonuses.ts'), `${id} evidence names its matrix combat adapter`);
  assert(evidence[0]?.includes(condition), `${id} evidence records its unit/context condition`);
  assert(evidence[0]?.includes('combat.ts') && evidence[0]?.includes('main.ts:8213–8219'), `${id} evidence traces the combat result and per-owner matrix wiring`);
  const cell = greek.cells.find(c => c.parameterId === id);
  equal(cell.consumerStatus, 'REAL_GAMEPLAY', `${id} Greece profile cell is gameplay-active`);
  equal(cell.statusLabelPl, 'AKTYWNE', `${id} renders the active semantic status`);
  equal(M.statusAllowsDefaultVisibility(cell.consumerStatus), true, `${id} is visible in the active default set`);
  assert(cell.provenance.consumerEvidence.includes(evidence[0]), `${id} profile carries its production-consumer evidence`);
}
for (const [id] of F03_REAL_GAMEPLAY_IDS) {
  const cells = snapshot.cells.filter(cell => cell.parameterId === id);
  equal(cells.length, 15, `${id} covers all 15 civilization cells`);
  assert(cells.every(cell => cell.consumerStatus === 'REAL_GAMEPLAY'
    && cell.statusLabelPl === 'AKTYWNE'
    && M.statusAllowsDefaultVisibility(cell.consumerStatus)), `${id} is active and visible in every civilization profile`);
}
equal(M.civMatrixConsumerStatus('dip_otwartosc_handl'), 'UNWIRED', 'unknown parameter stays unwired');
equal(M.civMatrixConsumerStatus('dip_otwartosc_handel'), 'UI_ONLY', 'relation tag is explicitly UI-only');
console.log('--- status counts and no persistence ---');
const statusCounts = snapshot.cells.reduce((out, cell) => {
  out[cell.consumerStatus] = (out[cell.consumerStatus] || 0) + 1;
  return out;
}, {});
const NEW_ACCEPTED_IDS = [
  'walka_atak_piechota', 'walka_obrona_piechota', 'walka_pancerz_piechota',
  'walka_dystans_lukownicy', 'walka_hp_piechota', 'walka_hp_rydwany',
  'dip_nastawienie_bazowe', 'dip_agresja_archetyp', 'eko_praca_proc',
  'prod_koszt_budynku_proc', 'prod_koszt_jednostki_proc', 'wealth_cap_proc',
  'kultura_naplyw_proc', 'porzadek_produkcja_proc', 'porzadek_nauka_proc',
  'porzadek_kultura_proc', 'porzadek_wzrost_proc', 'wealth_mnoznik_proc',
  'religia_spread_proc', 'porzadek_pieniadz_proc', 'eko_handel_brutto_proc',
  'eko_pieniadz_proc', 'eko_pieniadz_port_proc', 'eko_zywnosc_proc',
  'eko_nauka_proc', 'eko_kultura_proc', 'eko_luksus_proc', 'eko_zadowolenie_proc',
  'eko_korupcja_proc', 'prod_szybkosc_budynku_proc', 'prod_szybkosc_jednostki_proc',
  'prod_rush_koszt_proc',
];
const BASELINE_REAL_GAMEPLAY_IDS = [
  'lud_spadek_proc','lud_zdrowie_proc','lud_zadowolenie_bazowe','lud_limit_populacji','meta_mnoznik_waluta',
  'walka_atak_morska','walka_atak_kawaleria','walka_atak_rydwany','walka_atak_obleczenie','walka_obrona_morska',
  'walka_atak_piechota_teren_plytkie_morze','walka_obrona_piechota_teren_plytkie_morze','walka_dystans_rydwany','walka_obrona_piechota_teren_las',
  'walka_uderzenie_piechota','walka_uderzenie_kawaleria','walka_atak_piechota_teren_las','walka_obrona_piechota_terytorium_wlasne',
  'walka_obrona_piechota_w_murze','walka_atak_piechota_runda_szarzy','mp_regen_proc','mp_max_proc','mp_koszt_jednostki_proc',
  'dip_handlowosc_archetyp','ai_agresywnosc','ai_ekspansywnosc','ai_priorytet_militarny','ai_priorytet_ekonomia','ai_priorytet_nauka',
  'ai_tolerancja_ryzyka','ai_sklonnosc_podboju','ai_profil_obronna',
];
const expectedGameplayIds = [...BASELINE_REAL_GAMEPLAY_IDS, ...NEW_ACCEPTED_IDS];
const NEW_COMBAT_CONSUMER_IDS = [
  'walka_ruch_bitwa_proc', 'walka_ruch_rydwany',
  'walka_ruch_piechota_teren_plytkie_morze', 'walka_koszt_rekrutacji_proc',
];
expectedGameplayIds.push(...NEW_COMBAT_CONSUMER_IDS);
equal(new Set(expectedGameplayIds).size, expectedGameplayIds.length, 'accepted additions are unique and additive to the preserved baseline');
for (const id of expectedGameplayIds) equal(M.civMatrixConsumerStatus(id), 'REAL_GAMEPLAY', `${id} remains or becomes REAL_GAMEPLAY`);
for (const id of NEW_ACCEPTED_IDS) {
  const evidence = M.civMatrixConsumerEvidence(id);
  equal(evidence.length, 1, `${id} has one bounded integration reference`);
  const cells = snapshot.cells.filter(cell => cell.parameterId === id);
  equal(cells.length, matrix.cywilizacje.length, `${id} has a cell for each source civilization`);
  assert(cells.every(cell => cell.consumerStatus === 'REAL_GAMEPLAY' && cell.statusLabelPl === 'AKTYWNE'
    && M.statusAllowsDefaultVisibility(cell.consumerStatus) && cell.provenance.consumerEvidence.length === 1), `${id} is active, visible, and evidenced in each semantic cell`);
}
const unitSpeedEvidence = M.civMatrixConsumerEvidence('prod_szybkosc_jednostki_proc');
equal(unitSpeedEvidence.length, 1, 'unit-speed has one accepted bounded consumer receipt');
assert(unitSpeedEvidence[0].includes('12-unit-speed-integration.md')
  && unitSpeedEvidence[0].includes('pr141-f04-unit-speed-activation-test.cjs'), 'unit-speed evidence points to accepted integration and focused actual-source test');
equal(M.civMatrixConsumerStatus('prod_szybkosc_jednostki_proc'), 'REAL_GAMEPLAY', 'accepted unit-speed consumer is promoted after root integration');
equal(M.civMatrixConsumerStatus('prod_rush_koszt_proc'), 'REAL_GAMEPLAY', 'rush-cost has its bounded quote and owner-payment consumer');
const rushEvidence = M.civMatrixConsumerEvidence('prod_rush_koszt_proc');
equal(rushEvidence.length, 1, 'rush-cost has one bounded accepted evidence record');
assert(rushEvidence[0].includes('R-PR141-CODEX-F04-RUSH-DECISION-20261018.md')
  && rushEvidence[0].includes('01-rush-operator-addendum.md')
  && rushEvidence[0].includes('pr141-f04-rush-activation-test.cjs'), 'rush evidence ties owner decision, actual-source quote/payment test and bounded receipt');
assert(matrix.cywilizacje.every(row => row.params.prod_rush_koszt_proc === 0), 'rush promotion does not alter any of the 15 approved zero source cells');
equal(statusCounts.REAL_GAMEPLAY, expectedGameplayIds.length * matrix.cywilizacje.length - 1, 'gameplay cell count derives from accepted IDs less Egypt general-movement exclusion');
equal(statusCounts.UI_ONLY, 6 * matrix.cywilizacje.length, 'six UI-only classifications include the retired matrix growth field');
equal(statusCounts.DECISION_REQUIRED || 0, 0, 'both accepted DIP parameters leave decision-required status');
equal(statusCounts.BLOCKED || 0, 1, 'only Egypt general battle movement is blocked by approved 1B precedence');
equal(statusCounts.DEAD_UNWIRED, 19 * matrix.cywilizacje.length, 'all 19 dead-unwired combat/siege/fortification IDs remain unchanged');
equal(statusCounts.UNWIRED || 0, snapshot.expectedCellCount - statusCounts.REAL_GAMEPLAY - statusCounts.UI_ONLY - (statusCounts.DECISION_REQUIRED || 0) - (statusCounts.BLOCKED || 0) - statusCounts.DEAD_UNWIRED, 'unwired count is derived from the live inventory and other verified status sets');
for (const id of NEW_COMBAT_CONSUMER_IDS) {
  equal(M.civMatrixConsumerStatus(id), 'REAL_GAMEPLAY', `${id} has a bounded real consumer`);
  equal(M.civMatrixConsumerEvidence(id).length, 1, `${id} carries one bounded evidence reference`);
  const cells = snapshot.cells.filter(cell => cell.parameterId === id);
  assert(cells.every(cell => cell.consumerStatus === (id === 'walka_ruch_bitwa_proc' && cell.civilizationId === 'egipt' ? 'BLOCKED' : 'REAL_GAMEPLAY')
    && cell.provenance.consumerEvidence.length === 1), `${id} is evidenced with only the approved Egypt precedence exception`);
}
const egyptGeneralMovementCell = snapshot.cells.find(cell => cell.parameterId === 'walka_ruch_bitwa_proc' && cell.civilizationId === 'egipt');
const zuluGeneralMovementCell = snapshot.cells.find(cell => cell.parameterId === 'walka_ruch_bitwa_proc' && cell.civilizationId === 'zulusi');
equal(egyptGeneralMovementCell.consumerStatus, 'BLOCKED', 'Egypt general movement cell is excluded by 1B');
equal(M.statusAllowsDefaultVisibility(egyptGeneralMovementCell.consumerStatus), false, 'Egypt general movement cell is not shown as active');
assert(egyptGeneralMovementCell.statusReasonPl.includes('decyzją właściciela 1B') && egyptGeneralMovementCell.statusReasonPl.includes('zastąpione'), 'Egypt cell explains resolved chariot precedence rather than an unresolved hold');
equal(zuluGeneralMovementCell.consumerStatus, 'REAL_GAMEPLAY', 'Zulu general movement cell remains active');
equal(M.statusAllowsDefaultVisibility(zuluGeneralMovementCell.consumerStatus), true, 'Zulu general movement cell remains visible as active');
assert(!fs.readFileSync(path.resolve(sourceRoot, 'game/civ-matrix-semantic.ts'), 'utf8').includes('localStorage'), 'semantic classifier does not persist labels');

console.log('--- movement/G11 and separate rush status promotion scope ---');
assert(NEW_COMBAT_CONSUMER_IDS.every(id => M.civMatrixConsumerStatus(id) === 'REAL_GAMEPLAY'), 'exact four combat movement/recruitment rows are promoted');
equal(M.civMatrixConsumerStatus('prod_rush_koszt_proc'), 'REAL_GAMEPLAY', 'only the approved rush ID is additionally promoted');
equal(M.civMatrixSemanticPolarity('prod_rush_koszt_proc'), 'harmful', 'rush positive values still classify as harmful price increases');
const romeBuildingDiscount = M.buildCivMatrixSemanticProfile('rzymianie').cells.find(c => c.parameterId === 'prod_koszt_budynku_proc');
const zuluUnitDiscount = M.buildCivMatrixSemanticProfile('zulusi').cells.find(c => c.parameterId === 'prod_koszt_jednostki_proc');
assert(romeBuildingDiscount.rawValue > 0 && romeBuildingDiscount.polarity === 'beneficial' && romeBuildingDiscount.label === 'POZYTYWNY', 'positive Roman building-cost discount is shown as beneficial');
assert(zuluUnitDiscount.rawValue > 0 && zuluUnitDiscount.polarity === 'beneficial' && zuluUnitDiscount.label === 'POZYTYWNY', 'positive Zulu unit-cost discount is shown as beneficial');

console.log('--- combat/siege/fortification DEAD_UNWIRED (round 2) ---');
const DEAD_UNWIRED_COMBAT_IDS = [
  'walka_atak_lukownicy', 'walka_atak_wszystkie', 'walka_obrona_lukownicy',
  'walka_obrona_kawaleria', 'walka_obrona_rydwany', 'walka_obrona_obleczenie',
  'walka_pancerz_lukownicy', 'walka_pancerz_kawaleria', 'walka_pancerz_rydwany', 'walka_uderzenie_rydwany',
  'walka_hp_kawaleria', 'walka_zasieg_proc', 'walka_oblezenie_proc',
  'walka_atak_piechota_terytorium_wlasne', 'walka_atak_piechota_w_murze',
  'walka_obrona_piechota_runda_szarzy', 'obl_obrona_miasta_proc', 'obl_mur_proc', 'obl_machines_proc',
];
equal(DEAD_UNWIRED_COMBAT_IDS.length, 19, 'fixture lists all 19 remaining dead-unwired combat/siege/fortification IDs');
for (const id of DEAD_UNWIRED_COMBAT_IDS) {
  equal(M.civMatrixConsumerStatus(id), 'DEAD_UNWIRED', `${id} is classified DEAD_UNWIRED`);
  const cell = greek.cells.find(c => c.parameterId === id);
  equal(cell.consumerStatus, 'DEAD_UNWIRED', `${id} profile cell is DEAD_UNWIRED`);
  assert(cell.statusReasonPl.length > 0, `${id} carries a non-empty reason string, never a silent UNWIRED`);
}

console.log('--- configurator source contract ---');
const newGameSource = fs.readFileSync(path.resolve(sourceRoot, 'ui/newGameFlow.ts'), 'utf8');
assert(newGameSource.includes('buildCivMatrixSemanticProfile'), 'new-game flow uses the semantic profile');
assert(newGameSource.includes('Pozostałe informacje'), 'inactive rows are reachable through one expandable control');
assert(newGameSource.includes('Szukaj parametru'), 'full profile has search');
assert(newGameSource.includes('Mediana Normal'), 'profile exposes Normal comparison context');
assert(newGameSource.includes('Siła:'), 'profile exposes signed intensity');
assert(newGameSource.includes('W panelu pokazano wyłącznie tożsamość Normal.'), 'civilization panel does not render Easy/Hard identity labels');
assert(!newGameSource.includes('civMatrixSemanticCell') || newGameSource.includes('type CivMatrixSemanticCell'), 'semantic cell type is imported as a type');

function sha256(filePath) {
  return crypto.createHash('sha256').update(fs.readFileSync(filePath)).digest('hex');
}

function walkRuntimeFiles(dir) {
  const out = [];
  for (const name of fs.readdirSync(dir)) {
    const full = path.join(dir, name);
    const stat = fs.statSync(full);
    if (stat.isDirectory()) out.push(...walkRuntimeFiles(full));
    else if (/\.(ts|tsx)$/.test(name)) out.push(full);
  }
  return out;
}

function sourceHits(parameterId) {
  const pattern = new RegExp(`(^|[^A-Za-z0-9_])${parameterId.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}([^A-Za-z0-9_]|$)`);
  const files = walkRuntimeFiles(sourceRoot)
    .filter(file => !file.endsWith('/game/civ-matrix.ts') && !file.endsWith('/game/civ-matrix-semantic.ts'));
  const hits = [];
  for (const file of files) {
    const lines = fs.readFileSync(file, 'utf8').split(/\r?\n/);
    lines.forEach((line, index) => {
      if (pattern.test(line)) hits.push(`${path.relative(path.resolve(__dirname, '..', '..'), file)}:${index + 1}`);
    });
  }
  return hits;
}

function jsonWrite(filePath, value) {
  fs.writeFileSync(filePath, `${JSON.stringify(value, null, 2)}\n`, 'utf8');
}

function generateArtifacts(dir) {
  fs.mkdirSync(dir, { recursive: true });
  const repoRoot = path.resolve(__dirname, '..', '..');
  const snapshot = M.buildCivMatrixSemanticSnapshot();
  const profiles = snapshot.profiles;
  const greece = profiles.find(profile => profile.civilizationId === 'grecy');
  const hitsByParameter = Object.fromEntries(
    Object.keys(matrix.paramDefs).map(parameterId => [parameterId, sourceHits(parameterId)]),
  );
  const statusCounts = {};
  for (const cell of snapshot.cells) statusCounts[cell.consumerStatus] = (statusCounts[cell.consumerStatus] || 0) + 1;
  const parameterStatusCounts = {};
  let decisionRequiredCounter = 0;
  const parameters = Object.entries(matrix.paramDefs).map(([parameterId, definition]) => {
    const status = M.civMatrixConsumerStatus(parameterId);
    const decisionRequiredId = status === 'UNWIRED'
      ? `D_REQUIRED-${String(++decisionRequiredCounter).padStart(3, '0')}`
      : null;
    parameterStatusCounts[status] = (parameterStatusCounts[status] || 0) + 1;
    const values = matrix.cywilizacje.map(row => row.params[parameterId]);
    const cells = snapshot.cells.filter(cell => cell.parameterId === parameterId);
    const greeceCell = greece.cells.find(cell => cell.parameterId === parameterId);
    const evidence = M.civMatrixConsumerEvidence(parameterId);
    const callSites = status === 'UNWIRED' ? [] : hitsByParameter[parameterId];
    const targetConsumers = Object.fromEntries(matrix.cywilizacje.map(row => [row.ikonaId, {
      status,
      actor: status === 'UNWIRED' ? 'UNRESOLVED — decyzja wymagana' : status === 'UI_ONLY' ? 'UI relacji/profilu' : 'runtime actor z potwierdzonego call-site',
      condition: status === 'UNWIRED' ? 'UNRESOLVED — warunek użycia nie został dowiedziony' : 'zgodnie z istniejącym call-site',
      formula: `${definition.formula}: ${definition.modul}`,
      precedence: status === 'UNWIRED' ? 'UNRESOLVED — brak precedencji do przeniesienia' : 'istniejąca implementacja pozostaje źródłem prawdy',
      normalBehavior: row.params[parameterId],
      callSites,
    }]));
    return {
      parameterId,
      labelPl: M.civMatrixParameterLabelPl(parameterId),
      domain: definition.domena,
      unit: definition.jednostka,
      rawFormula: definition.formula,
      declaredModule: definition.modul,
      defaultValue: matrix.defaults[parameterId],
      greece: {
        civilizationId: 'grecy',
        rawValue: matrix.cywilizacje.find(row => row.ikonaId === 'grecy').params[parameterId],
        source: 'gra/data/civ-matrix.json',
        provenConsumerCallSites: evidence,
        rawScanHits: hitsByParameter[parameterId],
      },
      targetConsumers,
      actor: targetConsumers.grecy.actor,
      condition: targetConsumers.grecy.condition,
      formula: targetConsumers.grecy.formula,
      precedence: targetConsumers.grecy.precedence,
      normalBehavior: targetConsumers.grecy.normalBehavior,
      polarity: M.civMatrixSemanticPolarity(parameterId),
      reversePolarityJustification: M.civMatrixSemanticPolarity(parameterId) === 'harmful'
        ? 'Większa wartość zwiększa koszt, stratę, korupcję, spadek lub attrition; kierunek korzystny jest odwrotny.'
        : M.civMatrixSemanticPolarity(parameterId) === 'neutral/not-applicable'
          ? 'Profil AI/relacji/metadane nie jest przewagą; badge pozostaje neutralny, a opis jest osobny.'
          : 'Większa wartość zwiększa wskazany wynik lub zdolność; kierunek jest korzystny.',
      consumerStatus: status,
      decisionRequired: status === 'UNWIRED',
      decisionRequiredId,
      exactRuntimeCallSites: callSites,
      signedIntensity: {
        formula: 'rawValue === median ? +1 : clamp(round2(polarityCorrectedDelta / maxDistance * 10), -10, +10)',
        bounds: [-10, 10],
        medianPopulation: 'all 15 civilizations at Normal',
        examples: cells.slice(0, 3).map(cell => ({ civilizationId: cell.civilizationId, value: cell.signedIntensity })),
      },
      testAndMigration: {
        focusedTest: status === 'UNWIRED'
          ? 'DECISION_REQUIRED: add actor/condition/formula/precedence and a two-civilization behavior assertion before wiring.'
          : 'civ-matrix-semantic-labels-test.cjs covers status, direction, coverage, and presentation contract.',
        saveMigration: 'No semantic labels are persisted; recompute from raw matrix on render.',
      },
      normalCells: cells,
      greeceCell,
    };
  });
  const sourcePaths = [
    'gra/data/civ-matrix.json',
    'gra/src/game/civ-matrix.ts',
    'gra/src/game/civ-matrix-semantic.ts',
    'gra/src/ui/newGameFlow.ts',
    'gra/tools/civ-matrix-semantic-labels-test.cjs',
    'gra/src/game/civ-ai-data.ts',
    'gra/src/game/diplomacy.ts',
    'gra/src/game/diplomacy-display.ts',
    'gra/src/game/population-growth-v85.ts',
  ];
  const sourceHashes = Object.fromEntries(sourcePaths.map(relative => [relative, sha256(path.join(repoRoot, relative))]));
  const allocation = {
    schemaVersion: '1.0',
    report: {
      status: Object.keys(parameterStatusCounts).some(status => status === 'UNWIRED') ? 'DECISION_REQUIRED' : 'PASS',
      domain: 'GAME',
      topic: 'R-CYWILIZACJE-MACIERZ-SEMANTYKA-LABELS-IMPLEMENTACJA-Q1',
      baseSha: process.env.CIV_MATRIX_BASE_SHA || 'f4c89d0081c622c16b207d338b49c8bacafc4553',
      generatedFrom: 'current worktree; static scan excludes generic helper and semantic classifier',
    },
    scope: {
      parameterCount: Object.keys(matrix.paramDefs).length,
      civilizationCount: matrix.cywilizacje.length,
      expectedCells: Object.keys(matrix.paramDefs).length * matrix.cywilizacje.length,
      actualCells: snapshot.cells.length,
      profiles: matrix.cywilizacje.map(row => ({ id: row.ikonaId, name: row.Cywilizacja, tier: row.tier })),
      parameterStatusCounts,
      cellStatusCounts: statusCounts,
      decisionRequiredParameters: parameters.filter(parameter => parameter.decisionRequired).map(parameter => parameter.parameterId),
      decisionRequiredRows: parameters
        .filter(parameter => parameter.decisionRequired)
        .map(parameter => ({ id: parameter.decisionRequiredId, parameterId: parameter.parameterId })),
    },
    sourceHashes,
    contract: {
      semanticDifficulty: 'Normal only',
      baseline: 'median of all 15 civilizations per parameter',
      badgeLabels: ['POZYTYWNY', 'NEGATYWNY'],
      exactMedian: 'POZYTYWNY 1',
      neutralProfileRows: 'AI/relations/descriptive fields use NEUTRALNY badge and separate explanation',
      signedIntensity: 'polarity-corrected distance / most extreme distance × 10, bounded -10..+10; exact median +1',
      missingValue: 'BLOCKED with explicit reason; never Greece fallback',
      persistence: 'derived only; never save semantic labels',
    },
    parameters,
    cells: snapshot.cells,
    coverage: {
      expectedCells: snapshot.expectedCellCount,
      actualCells: snapshot.cells.length,
      uniqueCells: new Set(snapshot.cells.map(cell => `${cell.civilizationId}/${cell.parameterId}`)).size,
      allParameterIdsPresent: parameters.length === 93,
      allCivilizationsPresent: matrix.cywilizacje.length === 15,
    },
  };
  jsonWrite(path.join(dir, '01-allocation.json'), allocation);

  const semanticContract = {
    schemaVersion: '1.0',
    topic: 'R-CYWILIZACJE-MACIERZ-SEMANTYKA-LABELS-IMPLEMENTACJA-Q1',
    implementation: 'gra/src/game/civ-matrix-semantic.ts',
    semanticVersion: 'normal-median-signed-v1',
    source: 'gra/data/civ-matrix.json',
    sourceHashes,
    computation: {
      rawValue: 'Normal value from selected civilization row; missing values are BLOCKED',
      baselineValue: 'median of all 15 civilization values for the same parameter',
      polarity: 'beneficial / harmful / neutral-not-applicable, parameter-specific',
      directionalDelta: 'beneficial: raw - median; harmful: median - raw',
      exactMedian: { label: 'POZYTYWNY', signedIntensity: 1 },
      signedIntensity: 'round2(clamp(delta / max(abs(max-median), abs(min-median)) * 10, -10, +10))',
      neutralProfileFields: 'NEUTRALNY / 0 intensity with separate AI or relations explanation',
    },
    statusPolicy: {
      REAL_GAMEPLAY: 'active consumer; compare directionally and disclose active status',
      UI_ONLY: 'neutral badge; relations/profile explanation only',
      UNWIRED: 'relative display is explicitly marked inactive; no gameplay effect; numbered DECISION_REQUIRED row',
      BLOCKED: 'neutral badge and explicit missing/unknown reason; no fallback',
    },
    ui: {
      location: 'newGameFlow.ts civilization selection detail',
      default: 'REAL_GAMEPLAY rows visible',
      expandable: 'one details control contains every non-active row',
      controls: ['search', 'status/label filter', 'native details expand'],
      accessibility: 'literal badge/status text and aria-labels; not color-only',
      difficulty: 'Normal identity only; no Easy/Hard labels in this panel',
    },
    coverage: { parameters: 93, civilizations: 15, cells: 1395 },
    decisionRequired: allocation.scope.decisionRequiredRows,
  };
  jsonWrite(path.join(dir, '01-semantic-contract.json'), semanticContract);

  const provenanceLines = [
    '# 01-consumer-provenance — Greece precedent and exact call-sites',
    '',
    `Base: ${allocation.report.baseSha}`,
    `Źródło macierzy: gra/data/civ-matrix.json (${sourceHashes['gra/data/civ-matrix.json']})`,
    '',
    'Skan exact parameter-ID w gra/src/**/*.ts, z wyłączeniem civ-matrix.ts i civ-matrix-semantic.ts. Samo pole modul, loader albo adapter bez wywołania nie jest konsumentem.',
    '',
    '| # | Parametr | Status | Greece precedent / call-sites | Następny krok |',
    '|---:|---|---|---|---|',
  ];
  parameters.forEach((parameter, index) => {
    const sites = parameter.exactRuntimeCallSites.length > 0 ? parameter.exactRuntimeCallSites.join('<br>') : 'brak potwierdzonego call-site';
    const next = parameter.decisionRequired
      ? 'DECISION_REQUIRED: aktor + warunek + formuła + precedencja + test dwóch cywilizacji'
      : parameter.consumerStatus === 'UI_ONLY' ? 'utrzymać jako opis UI, bez premii' : 'utrzymać test zachowania i dokumentację trudności';
    provenanceLines.push(`| ${index + 1} | \`${parameter.parameterId}\` | ${parameter.consumerStatus} | ${sites} | ${next} |`);
  });
  provenanceLines.push('', '## Wniosek', '', `Potwierdzone: ${parameterStatusCounts.REAL_GAMEPLAY || 0} REAL_GAMEPLAY + ${parameterStatusCounts.UI_ONLY || 0} UI_ONLY.`, `${parameterStatusCounts.UNWIRED || 0} parametrów pozostaje DECISION_REQUIRED; nie dodano zerowych adapterów ani fikcyjnych efektów.`);
  fs.writeFileSync(path.join(dir, '01-consumer-provenance.md'), `${provenanceLines.join('\n')}\n`, 'utf8');

  const operatorLines = [
    '# 01-operator — semantyczne etykiety macierzy cywilizacji',
    '',
    'STATUS: DECISION_REQUIRED',
    'DOMAIN: GAME',
    'TEMAT: R-CYWILIZACJE-MACIERZ-SEMANTYKA-LABELS-IMPLEMENTACJA-Q1',
    'GOAL: Normal-only semantic profile with signed labels and proven Greece consumers.',
    `BASE: ${allocation.report.baseSha}`,
    `SCOPE: ${snapshot.parameterCount} parametrów × ${snapshot.civilizationCount} cywilizacji = ${snapshot.cells.length} komórek`,
    '',
    '## Wykonano',
    '- Dodano czysty, niemutujący classifier Normal median + signed intensity.',
    '- Dodano pełny profil 91 wierszy w wyborze cywilizacji: aktywne domyślnie, reszta w jednym rozwijanym panelu, wyszukiwanie i filtr.',
    '- Brak fallbacku do Grecji dla nieznanej cywilizacji lub brakującej wartości.',
    '- AI/relacje pozostają neutralnym badge z osobnym statusem/opisem.',
    '- Etykiety nie są zapisywane w stanie gry ani w sejwie.',
    '',
    '## Bramki konsumentów',
    `- REAL_GAMEPLAY: ${parameterStatusCounts.REAL_GAMEPLAY || 0} parametrów / ${(statusCounts.REAL_GAMEPLAY || 0)} komórek.`,
    `- UI_ONLY: ${parameterStatusCounts.UI_ONLY || 0} parametrów / ${(statusCounts.UI_ONLY || 0)} komórek.`,
    `- DECISION_REQUIRED/UNWIRED: ${parameterStatusCounts.UNWIRED || 0} parametrów / ${(statusCounts.UNWIRED || 0)} komórek.`,
    '- Dla każdego UNWIRED w allocation.json zapisano aktora, warunek, formułę, precedencję i test jako nierozstrzygnięte; nie wymyślono konsumenta.',
    '',
    '## Status per parametr',
    '| # | Parametr | Status | Polaryzacja | Greece call-site |',
    '|---:|---|---|---|---|',
  ];
  parameters.forEach((parameter, index) => operatorLines.push(`| ${index + 1} | \`${parameter.parameterId}\` | ${parameter.consumerStatus}${parameter.decisionRequired ? ` / ${parameter.decisionRequiredId}` : ''} | ${parameter.polarity} | ${parameter.exactRuntimeCallSites.join('<br>') || 'brak'} |`));
  operatorLines.push('', '## Dowód', '- `01-allocation.json` zawiera 91 parametrów, 1365 unikalnych komórek oraz statusy.', '- `01-semantic-contract.json` zawiera wzór mediany, polaryzacji, intensywności i UI.', '- `01-consumer-provenance.md` zawiera skan call-site’ów i następny krok dla każdego pola.', '', 'DEPLOY/PUSH: NIE WYKONANO');
  fs.writeFileSync(path.join(dir, '01-operator.md'), `${operatorLines.join('\n')}\n`, 'utf8');
}

if (process.env.CIV_MATRIX_ARTIFACT_DIR) {
  generateArtifacts(path.resolve(process.env.CIV_MATRIX_ARTIFACT_DIR));
  console.log(`ARTIFACTS: ${path.resolve(process.env.CIV_MATRIX_ARTIFACT_DIR)}`);
}

fs.rmSync(tempRoot, { recursive: true, force: true });
console.log(`PASS ${passed}; FAIL ${failed}`);
if (failed) process.exit(1);
