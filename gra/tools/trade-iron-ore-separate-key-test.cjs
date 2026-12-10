'use strict';
/**
 * trade-iron-ore-separate-key-test.cjs — R-WEB-TRADE-IRON-ORE-SEPARATE-KEY-Q1 (Q121=B):
 * „Ruda miedzi" (klucz `ruda`) i „Ruda żelaza" (klucz `ruda_zelaza`) to DWA osobne dobra
 * handlowe: osobny wpis, własny zapas z magazynu, bez czytania zapasu jednej rudy z drugiej.
 */
const fs = require('fs');
const path = require('path');
const esbuild = require(path.resolve(__dirname, '..', 'node_modules', 'esbuild'));
const BUNDLE = path.resolve(__dirname, '.trade-iron-ore-separate-key-bundle.cjs');
const entry = path.resolve(__dirname, '.trade-iron-ore-separate-key-entry.ts');
fs.writeFileSync(entry, `
export {
  tradableGoodsForOwner,
  formatTradeGoodDisplayLabel,
} from '../src/game/diplomacy-goods.ts';
export { resourceDisplayLabel } from '../src/game/diplomacy-display.ts';
export {
  diplomacyHandelSurowiecCenaZaBlok,
  diplomacyHandelSurowiecKrok,
} from '../src/game/diplomacy-value-catalog.ts';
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
const {
  tradableGoodsForOwner,
  formatTradeGoodDisplayLabel,
  resourceDisplayLabel,
  diplomacyHandelSurowiecCenaZaBlok,
  diplomacyHandelSurowiecKrok,
} = require(BUNDLE);

let pass = 0;
let fail = 0;
function ok(c, m) { if (c) { pass++; console.log('  OK:', m); } else { fail++; console.error('  FAIL:', m); } }
function find(goods, key) { return goods.find(g => g.key === key); }

console.log('trade-iron-ore-separate-key-test');

// 1) Obie rudy aktywne: dwa osobne wpisy z poprawnymi zapasami.
{
  const goods = tradableGoodsForOwner({
    activeResourceLabels: ['Ruda', 'Ruda żelaza'],
    citySurowceSum: { ruda: 5, ruda_zelaza: 8 },
  });
  const cu = find(goods, 'ruda');
  const fe = find(goods, 'ruda_zelaza');
  ok(goods.length === 2, 'dwie rudy aktywne → dwa wpisy (nie jeden wspólny)');
  ok(cu && cu.ilosc === 5 && cu.label === 'Ruda miedzi', 'Ruda miedzi: klucz ruda, zapas 5 (miedź)');
  ok(fe && fe.ilosc === 8 && fe.label === 'Ruda żelaza', 'Ruda żelaza: klucz ruda_zelaza, zapas 8 (żelazo)');
  ok(formatTradeGoodDisplayLabel(fe) === 'Ruda żelaza ×8', 'etykieta żelaza z ilością „Ruda żelaza ×8"');
}

// 2) Tylko żelazo: brak wpisu miedzi, zapas żelaza nie jest czytany z miedzi.
{
  const goods = tradableGoodsForOwner({
    activeResourceLabels: ['Ruda żelaza'],
    citySurowceSum: { ruda: 40, ruda_zelaza: 3 },
  });
  const fe = find(goods, 'ruda_zelaza');
  ok(find(goods, 'ruda') === undefined || find(goods, 'ruda').ilosc === 40,
    'miedź nie jest mylona z żelazem (zapas miedzi = 40, nie 3)');
  ok(fe && fe.ilosc === 3, 'zapas żelaza = 3 (własny magazyn), nie 40 z miedzi');
}

// 3) Żelazo bez aktywnego dostępu, ale z zapasem w magazynie: dopisane z własnym kluczem.
{
  const goods = tradableGoodsForOwner({
    activeResourceLabels: [],
    citySurowceSum: { ruda_zelaza: 6 },
  });
  const fe = find(goods, 'ruda_zelaza');
  ok(fe && fe.ilosc === 6, 'magazyn żelaza bez etykiety dostępu → wpis ruda_zelaza ×6');
  ok(fe && fe.label === 'Ruda żelaza', 'etykieta fallback: „Ruda żelaza" (nie „Ruda_zelaza")');
}

// 4) Zgodność wsteczna: stary zapis z kluczem `ruda` nadal daje miedź (bez zmiany zapisu).
{
  const goods = tradableGoodsForOwner({
    activeResourceLabels: ['Ruda'],
    citySurowceSum: { ruda: 12 },
  });
  ok(goods.length === 1 && goods[0].key === 'ruda' && goods[0].ilosc === 12,
    'klucz ruda (miedź) bez zmian: jeden wpis, zapas 12');
}

// 4b) Żelazo aktywne, zapas żelaza 0, miedź w magazynie: żelazo NIE może podpiąć zapasu miedzi.
{
  const goods = tradableGoodsForOwner({
    activeResourceLabels: ['Ruda żelaza'],
    citySurowceSum: { ruda: 40 },
  });
  const fe = find(goods, 'ruda_zelaza');
  const cu = find(goods, 'ruda');
  ok(fe && fe.ilosc === 0 && fe.label === 'Ruda żelaza', 'aktywne żelazo bez zapasu → ruda_zelaza ×0 (nie zapas miedzi 40)');
  ok(cu && cu.ilosc === 40 && cu.label === 'Ruda miedzi', 'miedź 40 pozostaje osobnym wpisem Ruda miedzi');
}

// 5) Ruda cyny: etykieta aktywna mapuje na własny klucz ruda_cyny (bez duplikatu).
{
  const goods = tradableGoodsForOwner({
    activeResourceLabels: ['Ruda cyny'],
    citySurowceSum: { ruda_cyny: 2 },
  });
  const tin = find(goods, 'ruda_cyny');
  ok(goods.length === 1 && tin && tin.ilosc === 2, 'Ruda cyny: jeden wpis ruda_cyny ×2 (bez duplikatu)');
}

// 6) Etykiety wyświetlane w negocjacjach (koszyk, karta umowy): osobne rudy, nie surowy klucz.
{
  ok(resourceDisplayLabel('ruda_zelaza') === 'Ruda żelaza', 'koszyk: ruda_zelaza → „Ruda żelaza" (nie „Ruda_zelaza")');
  ok(resourceDisplayLabel('ruda_cyny') === 'Ruda cyny', 'koszyk: ruda_cyny → „Ruda cyny"');
  ok(resourceDisplayLabel('ruda') === 'Ruda miedzi', 'koszyk: ruda (miedź) → „Ruda miedzi" bez zmian');
}

// 7) Wycena AI osobna: żelazo ma własną pozycję cennika (cena_ruda_zelaza), nie cenę miedzi.
{
  const cuPrice = diplomacyHandelSurowiecCenaZaBlok('ruda');
  const fePrice = diplomacyHandelSurowiecCenaZaBlok('ruda_zelaza');
  ok(typeof fePrice === 'number' && fePrice > 0, 'wycena: ruda_zelaza ma własną cenę za blok (>0)');
  ok(typeof cuPrice === 'number' && cuPrice > 0, 'wycena: ruda (miedź) ma cenę za blok (>0)');
  ok(diplomacyHandelSurowiecKrok('ruda_zelaza') === diplomacyHandelSurowiecKrok('ruda'),
    'krok handlu rudy żelaza = krok rudy miedzi (ta sama reguła bloku, osobna pozycja)');
}

console.log(`\nWynik: ${pass} OK / ${fail} FAIL`);
try { fs.unlinkSync(entry); } catch (_) { /* ignore */ }
try { fs.unlinkSync(BUNDLE); } catch (_) { /* ignore */ }
process.exit(fail === 0 ? 0 : 1);
