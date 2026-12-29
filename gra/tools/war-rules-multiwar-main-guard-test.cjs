'use strict';

/**
 * war-rules-multiwar-main-guard-test.cjs — R-WEB-WAR-RULES-MULTIWAR-Q1 r5, zadanie (2).
 *
 * Tekstowa bramka okablowania `gra/src/main.ts` (wzorem `forced-war-stone-main-guard-test.cjs`).
 * Pilnuje, że bramki R1/R2/R3 i W1/W2 są podpięte w ścieżkach, dla których czyste moduły
 * (`war-rules-multiwar-test.cjs`) nie wystarczają:
 *  - wypowiedzenie wojny w pętli `wypowiedz_wojne` (R1 + R2 + R3) PRZED `chargeWarDeclarationCredibility`,
 *  - licznik wojen epoki (R3) inkrementowany PO wypowiedzeniu,
 *  - klaster państw-miast -> gracz (`interCivWarBlockedForAi`) PRZED wypowiedzeniem,
 *  - sojusznik dołączający do wojny (`applyAllianceObligationsOnWar`) PRZED `joinAllyToWar`,
 *  - definicja `interCivWarBlockedForAi` (flaga OFF = false, gracz nieograniczony),
 *  - wyłączenie garnizonów miejskich z puli armii wroga (W1),
 *  - reset opóźnienia R1 (`isInterCivWarOpenAtTurn`) w ścieżce wojen wymuszonych.
 *
 * Źródło: domyślnie `src/main.ts`; mutanty testowane przez zmienną środowiskową
 * `WAR_MAIN_TS=<ścieżka>` (kopia main.ts z usuniętą jedną bramką -- test MUSI wtedy paść).
 *
 * Uruchomienie (z katalogu gra/): node tools/war-rules-multiwar-main-guard-test.cjs
 */

const fs = require('fs');
const path = require('path');

const MAIN_PATH = process.env.WAR_MAIN_TS
  ? path.resolve(process.env.WAR_MAIN_TS)
  : path.join(__dirname, '..', 'src', 'main.ts');
const main = fs.readFileSync(MAIN_PATH, 'utf8');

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

/** Okno tekstu zaczynające się od `marker` (pierwsze wystąpienie), długości `len`. */
function windowAfter(source, marker, len) {
  const i = source.indexOf(marker);
  if (i < 0) return '';
  return source.slice(i, i + len);
}

console.log(`R-WEB-WAR-RULES-MULTIWAR-Q1 — okablowanie main.ts (${path.basename(MAIN_PATH)})`);

check(
  'main.ts importuje bramki z war-rules-multiwar',
  /from '\.\/game\/war-rules-multiwar';/.test(main)
    && /\bevaluateInterCivWarGate,/.test(main)
    && /\bevaluateEraForcedWarGate,/.test(main)
    && /\bforcedEraTagFromPowod,/.test(main)
    && /\bisInterCivWarOpenAtTurn,/.test(main)
    && /\bisWarRulesMultiwarEnabled,/.test(main),
);

// --- definicja bramki dla AI (klaster / sojusznicy) ---
const gateDef = windowAfter(main, 'function voluntaryWarCapacityBlocked(attackerId: number, targetId: number, skipConcurrentWarLimit = false, skipR1 = isHuman(attackerId)): boolean {', 900);
const aiGateDef = windowAfter(main, 'function interCivWarBlockedForAi(attackerId: number, targetId: number, skipConcurrentWarLimit = false): boolean {', 500);
check(
  'voluntaryWarCapacityBlocked: flag OFF -> false (zachowanie bazowe)',
  /if \(!isWarRulesMultiwarEnabled\(\)\) return false;/.test(gateDef),
);
check(
  'AI-only adapter leaves direct player path to shared gate',
  /return isHuman\(attackerId\) \? false : voluntaryWarCapacityBlocked\(attackerId, targetId, skipConcurrentWarLimit, false\);/.test(aiGateDef),
);
check(
  'playerDeclareWarOnOwner: direct UI declaration uses shared per-era capacity gate',
  /function playerDeclareWarOnOwner\(ownerId: number, skipConcurrentWarLimit = false\): boolean \{[\s\S]{0,300}voluntaryWarCapacityBlocked\(ME\(\), ownerId, skipConcurrentWarLimit\)/.test(main),
);
check(
  'voluntaryWarCapacityBlocked: delegates to evaluateInterCivWarGate with era + war counts',
  /evaluateInterCivWarGate\(\{/.test(gateDef)
    && /countActiveWarsForOwnerExcludingBarbarians\(attackerId\)/.test(gateDef)
    && /countActiveWarsForOwnerExcludingBarbarians\(targetId\)/.test(gateDef)
    && /!== 'ok';/.test(gateDef),
);

// --- W3: główna pętla wypowiedzenia (R1 + R2 + R3) przed jakąkolwiek zmianą stanu ---
const declGateBlock = windowAfter(main, "if (cmd.type === 'wypowiedz_wojne' && isWarRulesMultiwarEnabled()) {", 1600);
const declRel = main.indexOf("chargeWarDeclarationCredibility(ownerId, targetId);");
const declGateIdx = main.indexOf("if (cmd.type === 'wypowiedz_wojne' && isWarRulesMultiwarEnabled()) {");
check(
  'wypowiedz_wojne: blok bramki R1/R2/R3 istnieje (flaga ON)',
  declGateIdx > 0,
);
// R-WEB-ERA-WAR-COUNTER-Q1 (r3, ZMIANA ŚWIADOMA): globalny limit R3 (`canDeclareEraForcedWar`,
// `maxEraForcedWarsPerEra`) zniesiony (null). Zastąpiony licznikiem per (cywilizacja, epoka) w czystej
// funkcji `evaluateEraForcedWarGate`, wołanej w main.ts PRZED blokiem R1/R2. Asercja R3 sprawdza
// nowy kontrakt na całym `main` (okno 1600 znaków od bloku R1/R2 go nie obejmuje).
check(
  'wypowiedz_wojne: licznik epoki per cywilizacja -- evaluateEraForcedWarGate(counts: eraWarCountByCivKey, attacker+target) -> continue',
  /const eraGateVerdict = evaluateEraForcedWarGate\(\{[\s\S]{0,400}counts: eraWarCountByCivKey[\s\S]{0,400}attackerId: ownerId[\s\S]{0,400}targetId,[\s\S]{0,600}\}, WAR_RULES_PARAMS\);\s*if \(eraGateVerdict !== 'ok'\) (?:continue;|\{[^}]*continue;\s*\})/.test(main),
);
check(
  'wypowiedz_wojne: R1/R2 -- evaluateInterCivWarGate z turn/era/liczbą wojen napastnika i celu',
  /const gateVerdict = evaluateInterCivWarGate\(\{[\s\S]{0,400}turn,[\s\S]{0,400}attackerWarCount: countActiveWarsForOwnerExcludingBarbarians\(ownerId\)[\s\S]{0,400}targetWarCount: countActiveWarsForOwnerExcludingBarbarians\(targetId\)/.test(declGateBlock),
);
check(
  'wypowiedz_wojne: werdykt != ok -> continue (pominięcie komendy, pending nie konsumowany)',
  /if \(gateVerdict !== 'ok'\) (?:continue;|\{[^}]*continue;\s*\})/.test(declGateBlock),
);
check(
  'wypowiedz_wojne: bramka wykonuje się PRZED chargeWarDeclarationCredibility(ownerId, targetId)',
  declRel > 0 && declGateIdx > 0 && declGateIdx < declRel,
);
const declTagSlice = windowAfter(main, 'const declaredEraTag = forcedEraTagFromPowod(cmd.powod);', 500);
check(
  'R3: inkrementacja licznika jest w bloku if (declaredEraTag !== null) (nie bezwarunkowo)',
  /if \(declaredEraTag !== null\) \{[\s\S]{0,180}forcedEraWarDeclaredByTag\.set\(/.test(declTagSlice),
);
const declCountIdx = main.indexOf('forcedEraWarDeclaredByTag.set(');
check(
  'R3: licznik wojen epoki inkrementowany PO wypowiedzeniu (po applyAllianceObligationsOnWar)',
  declCountIdx > 0 && declRel > 0 && main.indexOf('applyAllianceObligationsOnWar(ownerId, targetId);', declRel) < declCountIdx,
);

// --- klaster państw-miast -> gracz ---
const clusterLoopIdx = main.indexOf('for (const csOwnerId of clusterDowOwners) {');
const clusterSlice = windowAfter(main, 'for (const csOwnerId of clusterDowOwners) {', 900);
check(
  'klaster państw-miast: interCivWarBlockedForAi(csOwnerId, ME()) -> continue PRZED wypowiedzeniem',
  clusterLoopIdx > 0
    && /if \(interCivWarBlockedForAi\(csOwnerId, ME\(\)\)\) continue;/.test(clusterSlice)
    && clusterSlice.indexOf('interCivWarBlockedForAi') < clusterSlice.indexOf('chargeWarDeclarationCredibility(csOwnerId, ME());'),
);

// --- sojusznik dołączający do wojny (applyAllianceObligationsOnWar + joinAllyToWar) ---
// Okno 3200 (było 2600): po dopisaniu pendingPrincipal joinAllyToWar jest w ~2771 znaku od początku funkcji.
const blockIdx = main.indexOf('blockedByWarRules: (allyId, targetId) => !isHuman(allyId) && interCivWarBlockedForAi(allyId, targetId, true)');
const joinIdx = main.indexOf('joinAllyToWar(allyId, targetId, attackerId, ob.sojuszPelny === true)');
check(
  'applyAllianceObligationsOnWar: alliance defense bypasses new voluntary cap',
  blockIdx > 0,
);
check(
  'applyAllianceObligationsOnWar: bramka sojusznika PRZED joinAllyToWar',
  blockIdx > 0 && joinIdx > 0,
);
check(
  'joinAllyToWar: istnieje i zapisuje wojnę przez setDiploRelation(... wojna_wypowiedziana)',
  /function joinAllyToWar\(/.test(main)
    && main.includes("'wojna_wypowiedziana'"),
);

// --- R1 reset w ścieżce wojen wymuszonych ---
// R-WEB-ERA-DELAY-Q1: przed turą 40 pula NIE jest już czyszczona w całości -- Kamień i gracz
// wypadają, a wojny epoki Brązu/Żelaza (eraForcedWarIgnoreR1) zostają.
check(
  'R1: reset triggeredSubjects przed turą 40 (isInterCivWarOpenAtTurn) w ścieżce wymuszeń (R-WEB-ERA-DELAY-Q1: bez Brązu/Żelaza)',
  /if \(isWarRulesMultiwarEnabled\(\) && !isInterCivWarOpenAtTurn\(turn\)\) \{\s*for \(let ti = triggeredSubjects\.length - 1; ti >= 0; ti--\) \{\s*if \(!isEraForcedWarIgnoringR1\(triggeredSubjects\[ti\]!\.era, WAR_RULES_PARAMS\)\) triggeredSubjects\.splice\(ti, 1\);/.test(main),
);

// --- W1: garnizony wyłączone z puli armii wroga; flaga OFF -> brak kontekstu ---
const pool = windowAfter(main, 'const ownCityHexKeys = new Set(cities.map(c => `${c.ownerId}:${c.q},${c.r}`));', 900);
check(
  'W1: garnizon (jednostka na własnym mieście) NIE trafia do enemyArmies',
  /if \(ownCityHexKeys\.has\(`\$\{u\.ownerId\}:\$\{u\.q\},\$\{u\.r\}`\)\) continue;[\s\S]{0,120}enemyArmies\.push/.test(pool),
);
check(
  'W1: cywile i zwiadowcy wyłączeni z puli armii (przed push)',
  /if \(isCivilianUnit\(u\) \|\| isScoutUnit\(u\)\) continue;[\s\S]{0,400}enemyArmies\.push/.test(pool),
);
check(
  'W1/W2: flaga OFF zwraca kontekst bez pól (zachowanie bazowe)',
  /if \(!isWarRulesMultiwarEnabled\(\) \|\| isBarbarian\(selfOwnerId\)\) return \{ targets \};/.test(main),
);
check(
  'R1 (r6, MARCH-BEFORE-40-Q1): warAllInContextFor bramka R1 = para w aktywnej wojnie epoki (isWarMarchOpenForPair), reszta zablokowana',
  /const r1Closed = isWarRulesMultiwarEnabled\(\) && !isBarbarian\(selfOwnerId\)\s*&& !isInterCivWarOpenAtTurn\(turn\);[\s\S]*isWarMarchOpenForPair\(turn, activeEraWarTagForPair\(selfOwnerId, o\)\)[\s\S]*if \(r1Closed && !ownerIds\.some\(o => engage\(o\)\)\) return undefined;/.test(main),
);
check(
  'R3/zapis (r6): warRulesForcedEraDeclared w meta save tylko przy fladze ON',
  /\.\.\.\(isWarRulesMultiwarEnabled\(\)\s*\?\s*\{ warRulesForcedEraDeclared:/.test(main),
);

console.log(`\n${passed} PASS / ${failed} FAIL`);
process.exit(failed > 0 ? 1 : 0);
