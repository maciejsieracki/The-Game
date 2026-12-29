'use strict';
/**
 * war-limit-ai-natural-test.cjs — R-WEB-WAR-LIMIT-AI-NATURAL-VIOLATION-Q1.
 *
 * Regresja: seed 4242, tura 60 — AI 28 dostał DWIE wojny naturalne naraz (1↔28 i 22↔28)
 * przy limicie 1. Przyczyna: applyAllianceObligationsOnWar sprawdzał limit sojusznika
 * ZANIM główna wojna (attacker↔victim) została zapisana w diplomacyRelations, więc
 * obrońca (28) wyglądał na wolnego od wojen naturalnych.
 *
 * Test: (a) czysta funkcja limitu na liście wojen zawierającej wojnę oczekującą — blokuje;
 * (b) źródło main.ts: bramka dołączenia sojusznika dostaje `pendingPrincipal` (asercja
 * negatywna: stara bramka bez argumentu nie może wystąpić); (c) helper pendingPrincipalCounts
 * i liczenie wojny oczekującej w warTypesForOwner.
 * Mutacja: usunięcie argumentu `pendingPrincipal` z bramki sojusznika -> ten test czerwony.
 * Run: node tools/war-limit-ai-natural-test.cjs   (wymaga gra/node_modules z esbuild)
 */
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const MAIN_TS = process.env.WAR_LIMIT_MAIN_TS || path.resolve(ROOT, 'src', 'main.ts');
const mainSrc = fs.readFileSync(MAIN_TS, 'utf8');

let pass = 0;
let fail = 0;
function ok(name, cond, detail) {
  if (cond) pass++;
  else { fail++; console.log(`FAIL ${name}${detail ? ': ' + detail : ''}`); }
}
function count(haystack, needle) {
  let n = 0;
  let at = haystack.indexOf(needle);
  while (at !== -1) { n++; at = haystack.indexOf(needle, at + needle.length); }
  return n;
}

// (a) czysta logika limitu: wojna oczekująca w liście blokuje drugą naturalną (obrońca 28).
let limitMod = null;
try {
  const esbuild = require(path.resolve(ROOT, 'node_modules', 'esbuild'));
  const BUNDLE = path.resolve(__dirname, '.war-limit-ai-natural-bundle.cjs');
  esbuild.buildSync({
    entryPoints: [path.resolve(ROOT, 'src', 'game', 'diplomacy-war-limit.ts')],
    bundle: true, format: 'cjs', platform: 'node', outfile: BUNDLE, logLevel: 'silent',
  });
  limitMod = require(BUNDLE);
  try { fs.unlinkSync(BUNDLE); } catch (_) { /* ignore */ }
} catch (e) {
  console.log('UWAGA: brak esbuild/node_modules, pomijam test czystej logiki: ' + String(e && e.message).slice(0, 120));
}
if (limitMod) {
  const P = { limitWojenAktywny: true, maxWojenEpoki: 1, maxWojenNaturalnych: 1 };
  limitMod.setWarLimitEnabledForTest(null);
  // 28 ma już wojnę oczekującą (1↔28, naturalna) -> druga naturalna dla 28 zablokowana.
  ok('obrońca z wojną oczekującą: blok', limitMod.warLimitAllows('naturalna', [], ['naturalna'], P) === false);
  // Bez oczekującej wojny (stan przed poprawką) — wolno. To jest błąd, który test wyłapuje w mainie.
  ok('obrońca bez wojny: dozwolone', limitMod.warLimitAllows('naturalna', [], [], P) === true);
  // Wojna epoki nie liczy się do limitu naturalnego.
  ok('epoka nie blokuje naturalnej', limitMod.warLimitAllows('naturalna', [], ['epoki'], P) === true);
}

// (a2) zachowanie rdzenia: pendingPrincipalCounts (wywoływane z warTypesForOwner w main.ts).
// statusOf: mapa par (klucz "min-max"); domyślnie 'pokoj'. Kontrolne przypadki:
//  - obrońca 28, wojna oczekująca 1↔28, pomijany 22 -> liczy się (true);
//  - pomijany = partner (1) -> nie liczy się (false), bo para główna jest pomijana;
//  - oczekująca wojna już zapisana jako 'wojna' -> nie liczy się drugi raz (false);
//  - ownerId nie w parze (owner 22 vs para 1↔28) -> false (sojusznik nie jest stroną wojny głównej);
//  - atakujący 1 z pomijanym 28 (para główna) -> false.
let coreMod = null;
try {
  const esbuild = require(path.resolve(ROOT, 'node_modules', 'esbuild'));
  const BUNDLE_CORE = path.resolve(__dirname, '.war-limit-ai-natural-core-bundle.cjs');
  esbuild.buildSync({
    entryPoints: [path.resolve(ROOT, 'src', 'game', 'diplomacy-war-limit.ts')],
    bundle: true, format: 'cjs', platform: 'node', outfile: BUNDLE_CORE, logLevel: 'silent',
  });
  coreMod = require(BUNDLE_CORE);
  try { fs.unlinkSync(BUNDLE_CORE); } catch (_) { /* ignore */ }
} catch (e) {
  console.log('UWAGA: brak esbuild/node_modules, pomijam test rdzenia: ' + String(e && e.message).slice(0, 120));
}
if (coreMod) {
  const mk = (pairs) => (x, y) => {
    const k = Math.min(x, y) + '-' + Math.max(x, y);
    return pairs[k] || 'pokoj';
  };
  const pend = { a: 1, b: 28, typ: 'naturalna' };
  ok('rdzeń: obrońca 28 z oczekującą 1↔28 liczy się',
    coreMod.pendingPrincipalCounts(28, 22, pend, mk({})) === true);
  ok('rdzeń: pomijany = partner -> nie liczy się',
    coreMod.pendingPrincipalCounts(28, 1, pend, mk({})) === false);
  ok('rdzeń: para już w stanie wojna -> nie liczy się drugi raz',
    coreMod.pendingPrincipalCounts(28, 22, pend, mk({ '1-28': 'wojna' })) === false);
  ok('rdzeń: owner spoza pary -> false',
    coreMod.pendingPrincipalCounts(22, 28, pend, mk({})) === false);
  ok('rdzeń: atakujący 1 z pomijanym 28 (para główna) -> false',
    coreMod.pendingPrincipalCounts(1, 28, pend, mk({})) === false);
}

// (b) źródło main.ts: bramka dołączenia sojusznika musi dostać wojnę główną.
const allyGateWithPending = 'warLimitRefuses: (allyId, targetId) => !isHuman(allyId) && !warLimitAllowsDeclaration(allyId, targetId, typWojny, pendingPrincipal)';
ok('bramka sojusznika dostaje pendingPrincipal', count(mainSrc, allyGateWithPending) === 1);
ok('pendingPrincipal jest argumentem limitu sojusznika', count(mainSrc, 'warLimitAllowsDeclaration(allyId, targetId, typWojny, pendingPrincipal)') === 1);
ok('pendingPrincipal zbudowany w applyAllianceObligationsOnWar',
  count(mainSrc, 'const pendingPrincipal: PendingPrincipalWar = { a: attackerId, b: victimId, typ: typWojny };') === 1);

// (c) warTypesForOwner dopisuje wojnę oczekującą przez czysty helper z modułu (zob. (a2)).
ok('warTypesForOwner przyjmuje pending', count(mainSrc, 'function warTypesForOwner(ownerId: number, pomijany: number, pending?: PendingPrincipalWar): TypWojny[]') === 1);
ok('warTypesForOwner dopisuje wojnę oczekującą',
  count(mainSrc, 'if (pending && pendingPrincipalCounts(ownerId, pomijany, pending, (x, y) => getDiploRelation(x, y).status)) {') === 1
    && count(mainSrc, 'wars.push(pending.typ);') >= 1);
ok('helper pendingPrincipalCounts importowany z diplomacy-war-limit',
  count(mainSrc, 'type PendingPrincipalWar, pendingPrincipalCounts,') === 1);
ok('helper pendingPrincipalCounts zdefiniowany w module czystym',
  count(fs.readFileSync(path.resolve(ROOT, 'src', 'game', 'diplomacy-war-limit.ts'), 'utf8'),
    'export function pendingPrincipalCounts(') === 1);

// F1034 integration guarantees: voluntary initiators are capacity-gated, while forced defense skips it;
// current war counting includes truce metadata even while relation status is peace.
ok('war counter uses isWarForLimit with pair metadata',
  /isWarForLimit\(getDiploRelation\(ownerId, otherId\)\.status, getDiploPairMeta\(ownerId, otherId\)\)/.test(mainSrc));
ok('alliance obligation callback enforces pendingPrincipal war limit',
  /warLimitRefuses: \(allyId, targetId\) => !isHuman\(allyId\) && !warLimitAllowsDeclaration\(allyId, targetId, typWojny, pendingPrincipal\)/.test(mainSrc));
ok('alliance obligation callback passes defensive capacity bypass',
  /blockedByWarRules: \(allyId, targetId\) => !isHuman\(allyId\) && interCivWarBlockedForAi\(allyId, targetId, true\),/.test(mainSrc));
ok('war help path explicitly passes defensive capacity bypass',
  /ownerDeclareWarOn\(live\.helperOwnerId, live\.targetOwnerId, false, undefined, true\)/.test(mainSrc));
ok('ordinary AI declarations are capacity-gated before declaration',
  /function ownerDeclareWarOn\([\s\S]{0,400}?if \(!isMe\(attackerId\) && !force && voluntaryWarCapacityBlocked\(attackerId, defenderId, skipConcurrentWarLimit, true\)\) return;/.test(mainSrc));
ok('rejected AI war threats use same owner declaration capacity gate',
  /declareAi: \(ownerId: number, targetId: number\): void => ownerDeclareWarOn\(ownerId, targetId\)/.test(mainSrc));
ok('forced protection bypasses voluntary gate with force=true',
  /ownerDeclareWarOn\(newOwner, rebelPrevOwnerId, true, 'wymuszona_inna'\)/.test(mainSrc));
ok('capacity helper forwards skip flag and computes gate result',
  /function voluntaryWarCapacityBlocked\([\s\S]{0,700}?skipConcurrentWarLimit,\n\s+skipR1,\n\s+\}\) !== 'ok';/.test(mainSrc));

console.log(`war-limit-ai-natural-test: PASS ${pass} / FAIL ${fail}`);
process.exit(fail === 0 ? 0 : 1);
