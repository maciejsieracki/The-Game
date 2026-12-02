'use strict';

/**
 * R-EPOKA-KAMIEN-WYMUSZONA-WOJNA-Q1 — test czystego kontraktu Kamienia.
 * Uruchamianie z gra/: node tools/forced-war-stone-test.cjs
 */

const fs = require('fs');
const path = require('path');
const esbuild = require(path.resolve(__dirname, '..', 'node_modules', 'esbuild'));

const GRA_ROOT = path.resolve(__dirname, '..');
const entry = path.resolve(__dirname, '.forced-war-stone-entry.ts');
const bundle = path.resolve(__dirname, '.forced-war-stone-bundle.cjs');
fs.writeFileSync(entry, `
export {
  WOJNA_KAMIEN_WYMUSZONA_START_TURY,
  WOJNA_KAMIEN_WYMUSZONA_MAX_MIASTA_ZDOBYTE_LUB_STRACONE,
  WOJNA_KAMIEN_WYMUSZONA_ODPOCZYNEK_TUR,
  WOJNA_KAMIEN_WYMUSZONA_COOLDOWN_TA_SAMA_CYWILIZACJA_TUR,
  WOJNA_KAMIEN_WYMUSZONA_MAX_CZAS_TRWANIA_TUR,
  isEligibleForStoneForcedWar,
  pickStoneForcedWarTargetId,
  isRestingFromStoneForcedWar,
  serializeStoneForcedWarState,
  restoreStoneForcedWarState,
} from ${JSON.stringify(GRA_ROOT + '/src/game/forced-war-stone')};
export { decideAIDiplomacy } from ${JSON.stringify(GRA_ROOT + '/src/game/ai')};
`, 'utf8');

let passed = 0;
let failed = 0;
function assert(condition, message) {
  if (condition) passed++;
  else {
    failed++;
    console.error(`FAIL: ${message}`);
  }
}
function eq(actual, expected, message) {
  assert(actual === expected, `${message} (got ${JSON.stringify(actual)}, want ${JSON.stringify(expected)})`);
}
function deepEq(actual, expected, message) {
  assert(JSON.stringify(actual) === JSON.stringify(expected), message);
}

try {
  esbuild.buildSync({
    entryPoints: [entry],
    bundle: true,
    platform: 'node',
    format: 'cjs',
    target: 'node18',
    outfile: bundle,
    absWorkingDir: GRA_ROOT,
    logLevel: 'silent',
  });
  const api = require(bundle);
  const {
    WOJNA_KAMIEN_WYMUSZONA_START_TURY: startTurn,
    WOJNA_KAMIEN_WYMUSZONA_MAX_MIASTA_ZDOBYTE_LUB_STRACONE: cityLimit,
    WOJNA_KAMIEN_WYMUSZONA_ODPOCZYNEK_TUR: restTurns,
    WOJNA_KAMIEN_WYMUSZONA_COOLDOWN_TA_SAMA_CYWILIZACJA_TUR: cooldownTurns,
    WOJNA_KAMIEN_WYMUSZONA_MAX_CZAS_TRWANIA_TUR: maxDurationTurns,
    isEligibleForStoneForcedWar,
    pickStoneForcedWarTargetId,
    isRestingFromStoneForcedWar,
    serializeStoneForcedWarState,
    restoreStoneForcedWarState,
    decideAIDiplomacy,
  } = api;

  console.log('--- kontrakt Q1/Q3, R-WOJNA-WYMUSZONA-REGULY-Q1 Część A/C ---');
  eq(startTurn, 60, 'R-WEB-STONE-ERA-WAR-TURN-60-Q1: start po 60 turach (z war-rules-params.json)');
  eq(cityLimit, 2, 'pokój po 2 miastach');
  eq(restTurns, 20, 'odpoczynek 20 tur');
  eq(cooldownTurns, 20, 'cooldown tej samej cywilizacji 20 tur');
  eq(maxDurationTurns, 20, 'R-WOJNA-WYMUSZONA-REGULY-Q1 (Część C): limit czasu trwania pary = 20 tur');

  console.log('--- trigger t59/t60 i guardy ownera (R-WEB-STONE-ERA-WAR-TURN-60-Q1) ---');
  const eligibility = (currentTurn, overrides = {}) => isEligibleForStoneForcedWar({
    isMainAiCiv: true,
    isAlreadyAtWarAnyRole: false,
    currentTurn,
    isStoneEra: true,
    ...overrides,
  });
  assert(!eligibility(59), 't59: Kamień zablokowany');
  assert(eligibility(60), 't60: Kamień otwarty (inclusive threshold)');
  assert(eligibility(61), 't61: Kamień pozostaje otwarty');
  assert(!eligibility(60, { isMainAiCiv: false }), 'brak dla player/miasta-państwa/barbarzyńcy');
  assert(!eligibility(60, { isAlreadyAtWarAnyRole: true }), 'brak dla ownera już w wojnie');
  assert(!eligibility(60, { isStoneEra: false }), 'brak dla ownera poza epoką Kamienia');

  console.log('--- R-WEB-PEACE-RULES-R8R9-Q1 R9: brak automatycznego końca wojny Kamienia (czas / 2 miasta) ---');
  {
    // R-WEB-PEACE-RULES-R8R9-Q1 R9: helper auto-końca usunięty z modułu (kontrakt źródła).
    const srcTxt = require('fs').readFileSync(require('path').resolve(__dirname, '..', 'src', 'game', 'forced-war-stone.ts'), 'utf8');
    assert(!/shouldEnd\w*ForcedWarBy(CityCount|Duration)/.test(srcTxt), 'R9: brak shouldEnd*ForcedWarBy(CityCount|Duration) w forced-war-stone.ts');
  }

  console.log('--- target guard: najbliższy i wykluczenia ---');
  const distance = (aq, ar, bq, br) => (
    Math.abs(aq - bq) + Math.abs(aq - bq + ar - br) + Math.abs(ar - br)
  ) / 2;

  // R-WOJNA-WYMUSZONA-PAROWANIE-ZAMIAST-DOMINA-Q1: sekcja "pickStoneForcedWarTargetIdCoordinated"
  // USUNIĘTA -- funkcja zniknęła z forced-war-stone.ts (main.ts woła teraz JEDNĄ wspólną
  // procedurę, `assignForcedWarPairings` z forced-war-common.ts, dowiedzioną osobno w
  // tools/wojna-wymuszona-parowanie-test.cjs). `pickStoneForcedWarTargetId` (bez koordynacji,
  // niżej) zostaje NIETKNIĘTA -- to nadal prawdziwy rdzeń wyboru najbliższego kandydata.

  const candidates = [
    { ownerId: 3, q: 8, r: 8 },
    { ownerId: 4, q: 1, r: 1 },
    { ownerId: 5, q: 2, r: 2 },
  ];
  eq(
    pickStoneForcedWarTargetId(candidates, { q: 0, r: 0 }, distance),
    4,
    'wybiera najbliższego sąsiada terytorialnego',
  );
  eq(
    pickStoneForcedWarTargetId(
      candidates,
      { q: 0, r: 0 },
      distance,
      { blockedOwnerIds: new Set([4]) },
    ),
    5,
    'NAP/blokada pokoju/sojusz z celem wyklucza najbliższego',
  );
  eq(
    pickStoneForcedWarTargetId(
      [{ ownerId: 8, q: 1, r: 1 }, { ownerId: 2, q: 1, r: 1 }],
      { q: 0, r: 0 },
      distance,
    ),
    2,
    'remis dystansu rozstrzyga niższy ownerId',
  );

  console.log('--- R9: 2 miasta, odpoczynek i cooldown (brak auto-końca po miastach) ---');
  assert(isRestingFromStoneForcedWar(100, 120), 'odpoczynek działa przed restUntil');
  assert(!isRestingFromStoneForcedWar(120, 120), 'odpoczynek kończy się na restUntil');
  eq(
    pickStoneForcedWarTargetId(
      [{ ownerId: 4, q: 1, r: 1 }, { ownerId: 5, q: 4, r: 4 }],
      { q: 0, r: 0 },
      distance,
      { blockedOwnerIds: new Set([4]) },
    ),
    5,
    'cooldown tej samej cywilizacji blokuje ponowny target',
  );

  console.log('--- decideAIDiplomacy: finalny target guard ---');
  const rel = {
    partnerId: '7',
    relation: { status: 'neutralny', zaufanie: 0, respekt: 50 },
    respektWzgledny: 0.5,
    stanWojny: false,
  };
  const stoneCommand = (extra = {}) => decideAIDiplomacy({
    myPlayerId: '1',
    relacje: [{ ...rel, ...extra }],
    agresja: 0.1,
    currentTurn: 20,
    stoneForceWarTargetId: 7,
  });
  assert(stoneCommand().some(c => c.type === 'wypowiedz_wojne'), 'Stone target generuje DOW');
  assert(!stoneCommand({ stanWojny: true }).some(c => c.type === 'wypowiedz_wojne'), 'target w wojnie blokuje DOW');
  assert(stoneCommand({ peaceLocked: true }).some(c => c.type === 'wypowiedz_wojne'), 'peace lock NIE blokuje wojny epoki (R-WEB-ERA-WAR-IGNORE-TREATIES-Q1)');
  assert(stoneCommand({ hasNapTreaty: true }).some(c => c.type === 'wypowiedz_wojne'), 'NAP NIE blokuje wojny epoki (R-WEB-ERA-WAR-IGNORE-TREATIES-Q1)');
  assert(stoneCommand({ hasAllianceTreaty: true }).some(c => c.type === 'wypowiedz_wojne'), 'sojusz z celem NIE blokuje wojny epoki (R-WOJNA-EPOKA-SOJUSZ-NIE-BLOKUJE-Q1)');

  console.log('--- save/load i mutacje stanu ---');
  const pending = new Set([2]);
  const cycle = new Set([2]);
  const restUntil = new Map([[2, 55]]);
  const active = new Map([
    ['3_7', { attackerId: 3, targetId: 7, capturedByAttacker: 1, capturedByDefender: 0 }],
  ]);
  const save = JSON.parse(JSON.stringify(
    serializeStoneForcedWarState(pending, cycle, restUntil, active),
  ));
  const loaded = restoreStoneForcedWarState(save);
  deepEq([...loaded.pendingOwners], [2], 'pending przetrwał save/load');
  deepEq([...loaded.cycleOwners], [2], 'cycle przetrwał save/load');
  deepEq([...loaded.restUntilByOwner.entries()], [[2, 55]], 'restUntil przetrwał save/load');
  deepEq(
    loaded.activeByPairKey.get('3_7'),
    { attackerId: 3, targetId: 7, capturedByAttacker: 1, capturedByDefender: 0 },
    'licznik aktywnej wojny przetrwał save/load',
  );
  assert(loaded.activeByPairKey.has('3_7'), 'saved active Stone war remains active after restore');
  assert(!eligibility(59) && loaded.pendingOwners.has(2), 'pending owner loaded from save remains pending but cannot start at t59');
  assert(eligibility(60) && loaded.pendingOwners.has(2), 'pending owner loaded from save becomes eligible at t60 without being discarded');
  loaded.activeByPairKey.get('3_7').capturedByAttacker++;
  loaded.pendingOwners.delete(2);
  loaded.restUntilByOwner.set(2, 75);
  assert(loaded.activeByPairKey.get('3_7').capturedByAttacker === 2, 'mutacja licznika działa');
  assert(!loaded.pendingOwners.has(2), 'mutacja pending działa');
  eq(loaded.restUntilByOwner.get(2), 75, 'mutacja odpoczynku działa');
  const oldSave = restoreStoneForcedWarState(undefined);
  eq(oldSave.pendingOwners.size, 0, 'stary save bez pól jest bezpieczny');

  console.log(`PASSED: ${passed} / FAILED: ${failed} / TOTAL: ${passed + failed}`);
  if (failed > 0) process.exitCode = 1;
} finally {
  for (const file of [entry, bundle]) {
    try { fs.unlinkSync(file); } catch {}
  }
}
