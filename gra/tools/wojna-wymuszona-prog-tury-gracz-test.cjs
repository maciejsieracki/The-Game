'use strict';
/**
 * wojna-wymuszona-prog-tury-gracz-test.cjs — R-WOJNA-WYMUSZONA-PROG-TURY-GRACZ-Q1.
 *
 * "REGULA PRZECIW SAMOOSZUKIWANIU" dispatchu zakazuje uznania progu tury gracza za
 * działający bez REALNEJ symulacji granic (nie tylko odczytu kodu). main.ts nie jest
 * bundlowalny wprost (monolityczny skrypt spięty z DOM), więc ta bramka:
 *
 *   (A) Guard tekstowy potwierdza, że próg t60 stosuje się wyłącznie w Kamieniu,
 *       a inne epoki zachowują globalny floor R1=t40.
 *   (B) Wywołuje PRAWDZIWY `isPlayerEligibleForEraWarPool` dla t59/t60 Kamienia oraz
 *       t39/t40 Brązu i Żelaza, łącznie z aktywną wojną i wejściem właściciela w epokę.
 *
 * Uruchamianie z gra/: node tools/wojna-wymuszona-prog-tury-gracz-test.cjs
 */

const fs = require('fs');
const path = require('path');
const esbuild = require(path.resolve(__dirname, '..', 'node_modules', 'esbuild'));

const GRA_ROOT = path.resolve(__dirname, '..');
const main = fs.readFileSync(path.join(GRA_ROOT, 'src', 'main.ts'), 'utf8');

let passed = 0;
let failed = 0;
function check(label, condition) {
  if (condition) {
    passed++;
    console.log(`PASS: ${label}`);
  } else {
    failed++;
    console.log(`FAIL: ${label}`);
  }
}

console.log('R-WOJNA-WYMUSZONA-PROG-TURY-GRACZ-Q1 — prog tury gracza (Krok C)');

// (A) Guard tekstowy: Krok C uses the Stone start only for Stone, retaining R1 for other eras.
const krokCStart = main.indexOf('// Krok C:');
// R-WEB-ERA-WAR-PLAYER-POOL-DESPITE-STONE-WAR-Q1: okno kończy się na wejściu do triggeredSubjects
// (zamiast stałego 900/4200 znaków); kryteria progu i „brak wojny" żyją w isPlayerEligibleForEraWarPool.
const krokCEnd = krokCStart >= 0 ? main.indexOf('triggeredSubjects.push({ ownerId: 0', krokCStart) : -1;
const krokCSlice = krokCStart >= 0 && krokCEnd > krokCStart ? main.slice(krokCStart, krokCEnd + 60) : '';
const warRulesMultiwarSrc = fs.readFileSync(path.join(GRA_ROOT, 'src', 'game', 'war-rules-multiwar.ts'), 'utf8');
check(
  'Krok C zawiera blok warunkowy dołączenia gracza do triggeredSubjects',
  /if \(\s*\n?\s*playerCity[\s\S]{0,600}triggeredSubjects\.push\(\{ ownerId: 0/.test(krokCSlice),
);
check(
  'Krok C wybiera próg t60 tylko w Kamieniu, a dla pozostałych epok zachowuje R1=t40',
  /const playerPoolStartTurn = playerEraTagNow === 'stone'\s*\?\s*WOJNA_KAMIEN_WYMUSZONA_START_TURY\s*:\s*WAR_RULES_PARAMS\.delayInterCivWarsUntilTurn/.test(krokCSlice)
    && /poolStartTurn: playerPoolStartTurn/.test(krokCSlice)
    && /currentTurn < inp\.poolStartTurn\) return false/.test(warRulesMultiwarSrc),
);
check(
  'warunek zachowuje istniejące kryterium totalActiveForcedWarsByOwner(0) === 0 (activeForcedWarsTotal; === 0 w helperze)',
  /activeForcedWarsTotal: totalActiveForcedWarsByOwner\(0\)/.test(krokCSlice)
    && /inp\.activeForcedWarsTotal === 0/.test(warRulesMultiwarSrc),
);
check(
  'literał progu NIE jest zreimplementowany ręcznie w Kroku C',
  !/turn >= (40|60)\b/.test(krokCSlice) && !/poolStartTurn: (40|60)\b/.test(krokCSlice),
);

// (B) Symulacja realna, prawdziwy import stałej progu (ZERO reimplementacji formuły).
const entry = path.resolve(__dirname, '.wojna-wymuszona-prog-tury-gracz-entry.ts');
const bundle = path.resolve(__dirname, '.wojna-wymuszona-prog-tury-gracz-bundle.cjs');
fs.writeFileSync(entry, `
export { WOJNA_KAMIEN_WYMUSZONA_START_TURY } from ${JSON.stringify(GRA_ROOT + '/src/game/forced-war-stone')};
export { WAR_RULES_PARAMS, isPlayerEligibleForEraWarPool } from ${JSON.stringify(GRA_ROOT + '/src/game/war-rules-multiwar')};
`, 'utf8');

try {
  esbuild.buildSync({
    entryPoints: [entry],
    bundle: true,
    platform: 'node',
    format: 'cjs',
    outfile: bundle,
    logLevel: 'silent',
  });
  delete require.cache[require.resolve(bundle)];
  const { WOJNA_KAMIEN_WYMUSZONA_START_TURY, WAR_RULES_PARAMS, isPlayerEligibleForEraWarPool } = require(bundle);

  check(
    'stała progu Stone równa 60',
    WOJNA_KAMIEN_WYMUSZONA_START_TURY === 60,
  );
  check('globalny floor R1 pozostaje równy 40', WAR_RULES_PARAMS.delayInterCivWarsUntilTurn === 40);

  function joinsTriggeredPool(turn, playerEpoch, eraEnterTurn, playerHasActiveForcedWar = false) {
    const poolStartTurn = playerEpoch === 1
      ? WOJNA_KAMIEN_WYMUSZONA_START_TURY
      : WAR_RULES_PARAMS.delayInterCivWarsUntilTurn;
    return isPlayerEligibleForEraWarPool({
      currentTurn: turn,
      playerEpoch,
      activeForcedWarsTotal: playerHasActiveForcedWar ? 1 : 0,
      activeForcedWarsInPlayerEra: playerHasActiveForcedWar ? 1 : 0,
      eraEnterTurn,
      poolStartTurn,
    }, WAR_RULES_PARAMS);
  }

  let firstStoneJoinTurn = null;
  for (let turn = 1; turn <= 60; turn++) {
    if (joinsTriggeredPool(turn, 1, undefined) && firstStoneJoinTurn === null) firstStoneJoinTurn = turn;
  }
  check(
    'Stone pool: player remains out at t59',
    joinsTriggeredPool(59, 1, undefined) === false,
  );
  check(
    `Stone pool: first player entry exactly t${WOJNA_KAMIEN_WYMUSZONA_START_TURY}`,
    firstStoneJoinTurn === WOJNA_KAMIEN_WYMUSZONA_START_TURY,
  );
  check('Stone player with active forced war stays out at t60', joinsTriggeredPool(60, 1, undefined, true) === false);
  for (const [label, epoch] of [['Bronze', 2], ['Iron', 3]]) {
    check(`${label} player already in era stays under R1 floor at t39`, joinsTriggeredPool(39, epoch, 10) === false);
    check(`${label} player already in era joins at global R1 t40`, joinsTriggeredPool(40, epoch, 10) === true);
    check(`${label} player cannot join with an active forced war at t40`, joinsTriggeredPool(40, epoch, 40, true) === false);
  }
} finally {
  try { fs.unlinkSync(entry); } catch (e) {}
  try { fs.unlinkSync(bundle); } catch (e) {}
}

console.log('');
console.log(`PASSED: ${passed}, FAILED: ${failed}`);
if (failed > 0) process.exit(1);
