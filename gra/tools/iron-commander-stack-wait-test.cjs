'use strict';
/**
 * R-WEB-IRON-COMMANDER-FULL-STACK-FEEDBACK-IMPL-Q1 (Q48=A): komunikaty o czekaniu generała na wolne miejsce
 * w stosie stolicy. Run from gra/: node tools/iron-commander-stack-wait-test.cjs
 *
 * Czesc A: czyste funkcje decyzyjne z game/generals.ts (bundlowane esbuildem) -- kiedy pokazac komunikat.
 * Czesc B: straznik zrodla main.ts / cityPanel.ts -- przycisk ma powod przy pelnym stosie, karta pokazuje
 *          stały komunikat, zakup pokazuje jednorazowy toast; reguly zakupu i narodzin bez zmian.
 */
const fs = require('node:fs');
const path = require('node:path');
const esbuild = require(path.resolve(__dirname, '..', 'node_modules', 'esbuild'));

const GRA = path.resolve(__dirname, '..');
let failures = 0;
function check(name, ok, detail) {
  console.log(`${ok ? 'PASS' : 'FAIL'}: ${name}${ok || detail === undefined ? '' : ' -- ' + JSON.stringify(detail)}`);
  if (!ok) failures++;
}

const built = esbuild.buildSync({
  entryPoints: [path.resolve(GRA, 'src/game/generals.ts')], bundle: true, write: false, format: 'cjs', platform: 'node',
});
const G = { exports: {} };
new Function('module', 'exports', built.outputFiles[0].text)(G, G.exports);

// Czesc A -- decyzje
check('A1 generalBirthWaitsForStack: pelny stos + generał w kolejce -> czeka',
  typeof G.exports.generalBirthWaitsForStack === 'function' && G.exports.generalBirthWaitsForStack(1, 0) === true);
check('A2 generalBirthWaitsForStack: wolne miejsce -> nie czeka', G.exports.generalBirthWaitsForStack(1, 1) === false);
check('A3 generalBirthWaitsForStack: pelny stos bez generała w kolejce -> brak komunikatu', G.exports.generalBirthWaitsForStack(0, 0) === false);
check('A4 generalBirthWaitsForStack: ujemne wartosci bezpieczne', G.exports.generalBirthWaitsForStack(-2, -5) === false);
check('A5 generalPurchaseNeedsStackWarning: 1 wolne miejsce -> ostrzegaj', G.exports.generalPurchaseNeedsStackWarning(1) === true);
check('A6 generalPurchaseNeedsStackWarning: 0 wolnych -> ostrzegaj', G.exports.generalPurchaseNeedsStackWarning(0) === true);
check('A7 generalPurchaseNeedsStackWarning: duzo miejsca -> bez ostrzezenia', G.exports.generalPurchaseNeedsStackWarning(200) === false);
check('A8 generalStackFullReason zawiera limit', G.exports.generalStackFullReason(500).includes('500'));
check('A9 generalStackWaitNote zawiera limit i slowo czeka', G.exports.generalStackWaitNote(500).includes('czeka') && G.exports.generalStackWaitNote(500).includes('500'));

// Czesc B -- straznik zrodla
const main = fs.readFileSync(path.resolve(GRA, 'src/main.ts'), 'utf8');
const card = fs.readFileSync(path.resolve(GRA, 'src/ui/cityPanel.ts'), 'utf8');
check('B1 oferta generala liczy wolne miejsca w stosie stolicy',
  /const freeSlots = stackFreeSlots\(units, city\.ownerId, city\.q, city\.r, stackLimit\);/.test(main));
check('B2 przycisk generala dostaje powod przy pelnym stosie',
  /: freeSlots <= 0 \? generalStackFullReason\(stackLimit\) : undefined/.test(main));
check('B3 oferta niesie stały komunikat o czekaniu',
  /stackWaitNote: stackWaits \? generalStackWaitNote\(stackLimit\) : undefined/.test(main));
check('B4 karta generala pokazuje stackWaitNote',
  /if \(offer\.stackWaitNote\)[\s\S]{0,300}generalStackWait = 'true'/.test(card));
check('B5 zakup przy zapelniajacym sie stosie pokazuje toast',
  /showHintMessage\(generalStackWarningToast\(\), 4200\)/.test(main));
check('B6 regula zakupu nietknieta (odmowa przy pelnym stosie)',
  /hexHasRoomFor\(units, ownerId, city\.q, city\.r, armyStackLimit\(\), queuedHere \+ requestedQuantity\)/.test(main));

console.log(failures === 0 ? 'ALL PASS' : `FAILURES: ${failures}`);
process.exit(failures === 0 ? 0 : 1);
