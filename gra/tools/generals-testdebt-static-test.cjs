'use strict';
/**
 * R-WEB-GENERALS-TESTDEBT-AFTER-F957-Q1 (pkt 5 i 6 z dlugu testowego po FALI 957).
 *  (5) hak removeAt (blok __frozenTestDebug w main.ts) istnieje TYLKO pod ?civTest=1,
 *  (6) obie sciezki configureCityPanel (onPurchaseGeneral) uzywaja jednego helpera
 *      notifyGeneralPurchaseStackWarning po zakupie generala.
 * Test statyczny: czyta src/main.ts. Kazda regula ma mutacje w pamieci (bez zapisu na dysk),
 * ktora MUSI ja zlamac — dowod, ze strażnik nie jest pusty.
 */
const fs = require('fs');
const path = require('path');

const GRA = path.resolve(__dirname, '..');
const MAIN_PATH = path.join(GRA, 'src/main.ts');
const MAIN = fs.readFileSync(MAIN_PATH, 'utf8');

const GUARD = 'if (isCivTestEnabled(window.location.search)) (window as any).__frozenTestDebug = {';
const CALL = 'notifyGeneralPurchaseStackWarning(cityId, accepted);';

// (5) removeAt wolno wystawic wylacznie w bloku __frozenTestDebug, a ten blok tylko pod bramka ?civTest=1.
function removeAtGatedByCivTest(src) {
  const guardAt = src.indexOf(GUARD);
  if (guardAt < 0) return false;
  if (src.indexOf('__frozenTestDebug = {') !== src.indexOf(GUARD) + GUARD.indexOf('(window as any).__frozenTestDebug')) {
    // Druga, niestrzezona instalacja __frozenTestDebug = niedopuszczalna.
    if (src.split('__frozenTestDebug = {').length !== 2) return false;
  }
  const removeAt = src.indexOf('removeAt: (q: number, r: number, n: number)');
  if (removeAt < 0) return false;
  if (src.split('removeAt: (q: number, r: number, n: number)').length !== 2) return false;
  const nextGuard = src.indexOf('if (isCivTestEnabled', guardAt + GUARD.length);
  return removeAt > guardAt && (nextGuard < 0 || removeAt < nextGuard);
}

// (6) obie sciezki onPurchaseGeneral (dwa configureCityPanel) wolaja helper po zakupie.
function bothGeneralPurchasePathsNotify(src) {
  const helperDef = src.indexOf('function notifyGeneralPurchaseStackWarning(cityId: string, accepted: boolean): void {');
  if (helperDef < 0) return false;
  const handlers = [];
  let at = src.indexOf('onPurchaseGeneral: (cityId: string, itemId: string, koszt: number, origin: RecruitOrigin');
  while (at >= 0) {
    handlers.push(at);
    at = src.indexOf('onPurchaseGeneral: (cityId: string, itemId: string, koszt: number, origin: RecruitOrigin', at + 1);
  }
  if (handlers.length < 2) return false;
  return handlers.every(h => {
    const window = src.slice(h, h + 600);
    return window.includes(CALL) && window.includes('purchaseRecruitmentUnit(cityId, itemId, koszt, city.ownerId, 1, { isGeneral: true, origin })');
  });
}

let pass = 0;
let fail = 0;
function expect(label, ok) {
  if (ok) { pass++; console.log('PASS: ' + label); }
  else { fail++; console.error('FAIL: ' + label); }
}

// Mutacje: musza zlamac regule (inaczej regula jest pusta).
expect('pkt 5 (zywy): removeAt lezy w bloku __frozenTestDebug pod ?civTest=1', removeAtGatedByCivTest(MAIN));
expect('pkt 5 mutacja: bez bramki isCivTestEnabled regula pada',
  !removeAtGatedByCivTest(MAIN.replace(GUARD, '(window as any).__frozenTestDebug = {')));
// Wyciek: druga, niestrzezona definicja removeAt przed bramka ?civTest=1 -> regula musi paść.
expect('pkt 5 mutacja: niestrzezona druga definicja removeAt przed bramka pada',
  !removeAtGatedByCivTest(MAIN.replace(GUARD, 'const __leak = { removeAt: (q: number, r: number, n: number): number => 0 };\n' + GUARD)));

expect('pkt 6 (zywy): obie sciezki onPurchaseGeneral wołają notifyGeneralPurchaseStackWarning',
  bothGeneralPurchasePathsNotify(MAIN));
expect('pkt 6 mutacja: usuniecie wywolania w jednej sciezce pada',
  !bothGeneralPurchasePathsNotify(MAIN.replace(CALL, '/* usunieto */')));
expect('pkt 6 mutacja: brak helpera pada',
  !bothGeneralPurchasePathsNotify(MAIN.replace('function notifyGeneralPurchaseStackWarning(cityId: string, accepted: boolean): void {', 'function notifyOther(cityId: string, accepted: boolean): void {')));

console.log(`\ngenerals-testdebt-static-test: ${pass} pass, ${fail} fail`);
process.exitCode = fail ? 1 : 0;
