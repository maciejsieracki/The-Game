'use strict';
/**
 * resource-zero-mark-test.cjs — R-WEB-UI-RESOURCE-ZERO-MARK-AND-TERRAIN-NAMES-Q1 (zadanie #252):
 * oznaczenie „×N" przy dobrach handlowych pokazuje się tylko dla surowców ILOŚCIOWYCH.
 * Sól i Koń (dostęp boolean, bez liczonego zapasu w City.surowce) nie dostają „×0".
 * Surowce ilościowe (Drewno, Ruda miedzi, …) z zapasem 0 zachowują „×0" (informacja o magazynie).
 */
const fs = require('fs');
const path = require('path');
const esbuild = require(path.resolve(__dirname, '..', 'node_modules', 'esbuild'));
const BUNDLE = path.resolve(__dirname, '.res-zero-mark-bundle.cjs');
const entry = path.resolve(__dirname, '.res-zero-mark-entry.ts');
fs.writeFileSync(entry, `
export { tradableGoodsForOwner, formatTradeGoodDisplayLabel } from '../src/game/diplomacy-goods.ts';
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
const { tradableGoodsForOwner, formatTradeGoodDisplayLabel } = require(BUNDLE);
try { fs.unlinkSync(entry); } catch (_) { /* ignore */ }
try { fs.unlinkSync(BUNDLE); } catch (_) { /* ignore */ }

let pass = 0;
let fail = 0;
function ok(c, m) { if (c) { pass++; console.log('  OK:', m); } else { fail++; console.error('  FAIL:', m); } }

console.log('resource-zero-mark-test');

const goods = tradableGoodsForOwner({
  activeResourceLabels: ['Sól', 'Koń', 'Drewno', 'Ruda'],
  citySurowceSum: {},
});
const byKey = Object.fromEntries(goods.map(g => [g.key, g]));

ok(formatTradeGoodDisplayLabel(byKey.sol) === 'Sól', 'Sól (boolean, zapas 0) → bez „×0"');
ok(formatTradeGoodDisplayLabel(byKey.kon) === 'Koń', 'Koń (boolean, zapas 0) → bez „×0"');
ok(formatTradeGoodDisplayLabel(byKey.drewno) === 'Drewno ×0', 'Drewno (ilościowy, zapas 0) → „×0" zachowane');
ok(formatTradeGoodDisplayLabel(byKey.ruda) === 'Ruda miedzi ×0', 'Ruda (ilościowa, zapas 0) → „×0" zachowane');

const stocked = tradableGoodsForOwner({
  activeResourceLabels: ['Sól', 'Drewno'],
  citySurowceSum: { sol: 4, drewno: 7 },
});
const st = Object.fromEntries(stocked.map(g => [g.key, g]));
ok(formatTradeGoodDisplayLabel(st.sol) === 'Sól', 'Sól z wpisem w magazynie → nadal bez liczby');
ok(formatTradeGoodDisplayLabel(st.drewno) === 'Drewno ×7', 'Drewno z zapasem 7 → „×7"');

console.log(`resource-zero-mark-test: ${pass} pass / ${fail} fail`);
process.exit(fail === 0 ? 0 : 1);
