'use strict';
/**
 * endturn-heal-flush-not-clear-q1-test.cjs
 *
 * R-WEB-ENDTURN-HEAL-STUCK-PREBATTLE-FLUSH-NOT-CLEAR-Q1 (dług N1 z TRIAGE2):
 * healStuckDeferredPreBattleQueueOnEndTurnAttempt() (main.ts) po 8 s kasował zaległą kolejkę
 * odłożonych bitew przez clearDeferredAutoPreBattleQueue(), zamiast najpierw ją pokazać.
 * Atak AI/barbarzyńców ginął wtedy po cichu (bez callbacku, bez okna bitwy).
 *
 * POPRAWKA (main.ts, wyłącznie ciało healStuckDeferredPreBattleQueueOnEndTurnAttempt):
 *  (a) bitwa rozstrzygana teraz (battleUiResolving) -> nie czyścimy (N2, jak w gałęzi 1);
 *  (b) w trakcie tury świata (endTurnInProgress) flush jest pominięty, a kolejkę wznowi finally
 *      endActiveHumanTurn() -> NIE czyścimy tutaj (inaczej zaległa bitwa znika po cichu);
 *  (c) czyszczenie tylko gdy kolejka po flushu NADAL jest niepusta (hasPendingAutoPreBattle).
 *
 * Test jest pinem tekstowym na main.ts (monolityczny bootstrap nie da się zbundlować do
 * węzłowego harnessu) -- ten sam wzorzec co endturn-battle-deadlock-test.cjs.
 * Opcjonalny argument: ścieżka do alternatywnego pliku main.ts (używane do testu mutacyjnego).
 *
 * Usage (z gra/): node tools/endturn-heal-flush-not-clear-q1-test.cjs [ścieżka/main.ts]
 */
const fs = require('fs');
const path = require('path');

let pass = 0, fail = 0;
function ok(cond, label) {
  if (cond) { pass++; }
  else { fail++; console.error('FAIL:', label); }
}

const MAIN_TS = process.argv[2]
  ? path.resolve(process.argv[2])
  : path.join(__dirname, '..', 'src', 'main.ts');
const src = fs.readFileSync(MAIN_TS, 'utf8');

const SIG = 'function healStuckDeferredPreBattleQueueOnEndTurnAttempt(): void {';
const start = src.indexOf(SIG);
ok(start >= 0, 'sygnatura healStuckDeferredPreBattleQueueOnEndTurnAttempt istnieje');
let body = '';
if (start >= 0) {
  // Koniec ciała: pierwsze domknięcie na tym samym poziomie wcięcia (4 spacje + "}").
  const endIdx = src.indexOf('\n    }\n', start);
  body = endIdx >= 0 ? src.slice(start, endIdx + 7) : '';
}
ok(body.length > 0, 'ciało funkcji da się wyciąć');

// Pozycje kluczowych instrukcji w ciele (-1 = brak).
const posFlush = body.indexOf("flushDeferredPreBattleSafely('healStuck')");
const posBattleGuard = body.indexOf('if (battleUiResolving) return;');
const posWorldGuard = body.indexOf('if (endTurnInProgress) return;');
// Uwaga: ta sama linia stoi też na początku funkcji (wczesny wyjątek), więc szukamy OSTATNIEGO
// wystąpienia -- tego po flushu, tuż przed czyszczeniem.
const posHasPending = body.lastIndexOf('if (!hasPendingAutoPreBattle()) return;');
const posClear = body.indexOf('clearDeferredAutoPreBattleQueue();');

// Pin 1: N2 -- strażnik battleUiResolving obecny i przed flushem.
ok(posBattleGuard >= 0, 'N2: strażnik battleUiResolving obecny w healStuck');
ok(posBattleGuard >= 0 && posFlush > posBattleGuard, 'N2: strażnik battleUiResolving przed flushem');

// Pin 2: flush (pokaż zaległą bitwę) wykonywany przed jakimkolwiek czyszczeniem.
ok(posFlush >= 0, 'flushDeferredPreBattleSafely(healStuck) obecny');
ok(posClear >= 0 && posFlush >= 0 && posFlush < posClear, 'flush wywoływany PRZED clearDeferredAutoPreBattleQueue');

// Pin 3: w trakcie tury świata nie czyścimy (gałąź endTurnInProgress zwraca przed czyszczeniem).
ok(posWorldGuard >= 0, 'gałąź endTurnInProgress zwraca bez czyszczenia');
ok(posWorldGuard >= 0 && posClear >= 0 && posWorldGuard < posClear, 'strażnik endTurnInProgress przed clear');

// Pin 4: czyszczenie tylko gdy kolejka po flushu nadal niepusta.
ok(posHasPending >= 0, 'strażnik hasPendingAutoPreBattle po flushu obecny');
ok(posHasPending >= 0 && posClear >= 0 && posHasPending < posClear, 'clear dopiero po sprawdzeniu, że kolejka nadal niepusta');
ok(posHasPending >= 0 && posFlush >= 0 && posFlush < posHasPending, 'sprawdzenie niepustości po flushu');

// Pin 5: clear zachowuje odblokowanie przycisku (aiTurnAwaitingBattle/aiCmdResume) -- bez regresji.
ok(/aiTurnAwaitingBattle = false;/.test(body) && /aiCmdResume = null;/.test(body),
  'po clear nadal zerowane aiTurnAwaitingBattle/aiCmdResume (odblokowanie Zakończ turę)');

console.log(`endturn-heal-flush-not-clear-q1-test: pass=${pass} fail=${fail}`);
if (fail > 0) process.exit(1);
