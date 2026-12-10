'use strict';
/**
 * resource-zero-mark-test.cjs — R-WEB-UI-RESOURCE-ZERO-MARK-AND-TERRAIN-NAMES-Q1 (zadanie #252):
 * oznaczenie „×N" w kategoriach „Dobra handlowe" nie pokazuje się przy surowcach DOSTĘPOWYCH
 * (Sól, Koń, Żelazo — boolean, bez liczonego zapasu). Surowce ilościowe z zapasem 0 zachowują „×0".
 * Indeks (ilosc, filtry oferty/kupna) pozostaje bez zmian — test sprawdza tylko etykiety.
 */
const fs = require('fs');
const path = require('path');
const esbuild = require(path.resolve(__dirname, '..', 'node_modules', 'esbuild'));
const BUNDLE = path.resolve(__dirname, '.res-zero-mark-bundle.cjs');
const entry = path.resolve(__dirname, '.res-zero-mark-entry.ts');
fs.writeFileSync(entry, `
export { tradableGoodsForOwner, formatTradeGoodDisplayLabel } from '../src/game/diplomacy-goods.ts';
export { goodsCategoryDisplayLabel } from '../src/ui/diplomacyGoodsLabel.ts';
`);
esbuild.buildSync({
  entryPoints: [entry],
  bundle: true,
  platform: 'node',
  format: 'cjs',
  outfile: BUNDLE,
  absWorkingDir: path.resolve(__dirname, '..'),
  logLevel: 'silent',
});
const { tradableGoodsForOwner, formatTradeGoodDisplayLabel, goodsCategoryDisplayLabel } = require(BUNDLE);
try { fs.unlinkSync(entry); } catch (_) { /* ignore */ }
try { fs.unlinkSync(BUNDLE); } catch (_) { /* ignore */ }

let pass = 0;
let fail = 0;
function ok(c, m) { if (c) { pass++; console.log('  OK:', m); } else { fail++; console.error('  FAIL:', m); } }

console.log('resource-zero-mark-test');

const goods = tradableGoodsForOwner({
  activeResourceLabels: ['Sól', 'Koń', 'Żelazo', 'Drewno', 'Ruda'],
  citySurowceSum: {},
});
const byKey = Object.fromEntries(goods.map(g => [g.key, g]));
const shown = g => goodsCategoryDisplayLabel(formatTradeGoodDisplayLabel(g));

ok(byKey.sol && byKey.sol.ilosc === 0, 'Sól w indeksie z ilosc 0 (dane bez zmian)');
ok(byKey.kon && byKey.kon.ilosc === 0, 'Koń w indeksie z ilosc 0 (dane bez zmian)');
ok(byKey.zelazo && byKey.zelazo.ilosc === 0, 'Żelazo w indeksie z ilosc 0 (dane bez zmian)');
ok(shown(byKey.sol) === 'Sól', 'Sól (dostępowy, zapas 0) → bez „×0"');
ok(shown(byKey.kon) === 'Koń', 'Koń (dostępowy, zapas 0) → bez „×0"');
ok(shown(byKey.zelazo) === 'Żelazo', 'Żelazo (dostępowy, zapas 0) → bez „×0"');
ok(shown(byKey.drewno) === 'Drewno ×0', 'Drewno (ilościowy, zapas 0) → „×0" zachowane');
ok(shown(byKey.ruda) === 'Ruda miedzi ×0', 'Ruda (ilościowa, zapas 0) → „×0" zachowane');

const stocked = tradableGoodsForOwner({
  activeResourceLabels: ['Sól', 'Drewno'],
  citySurowceSum: { sol: 4, drewno: 7 },
});
const st = Object.fromEntries(stocked.map(g => [g.key, g]));
ok(shown(st.sol) === 'Sól ×4', 'Sól z zapasem 4 → „×4" jak dotąd (ukrywany tylko zapas 0)');
ok(shown(st.drewno) === 'Drewno ×7', 'Drewno z zapasem 7 → „×7"');

ok(goodsCategoryDisplayLabel('Żelazo ×0') === 'Żelazo', 'helper: Żelazo ×0 → Żelazo');
ok(goodsCategoryDisplayLabel('Brąz ×0') === 'Brąz ×0', 'helper: Brąz ×0 bez zmian (ilościowy)');
ok(goodsCategoryDisplayLabel('Sól ×2') === 'Sól ×2', 'helper: Sól ×2 bez zmian (nie zapas 0)');

console.log(`resource-zero-mark-test: ${pass} pass / ${fail} fail`);
process.exit(fail === 0 ? 0 : 1);
