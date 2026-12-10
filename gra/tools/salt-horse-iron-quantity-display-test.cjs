'use strict';
/**
 * salt-horse-iron-quantity-display-test.cjs — R-WEB-ECON-SALT-HORSE-IRON-SHOW-QUANTITY-Q1 (SALTFIX, Q122=B).
 * Sól, Koń i Żelazo są pokazywane jak towary sztukowe: „×N" z rzeczywistą ilością, także „×0"
 * (w kategoriach „Dobra handlowe" i w dropdownie ofert). Test sprawdza etykiety i indeks;
 * NIE zmienia produkcji, zużycia, cen ani kroku bloku.
 * Sekcja MEASURE (tylko wypis, bez asercji) pokazuje, w których katalogach występują Sól/Koń/Żelazo
 * (dostęp boolean = surowiec_boolean vs ilość = surowiec_ilosc) — dane do decyzji o duplikacie pozycji.
 */
const fs = require('fs');
const path = require('path');
const esbuild = require(path.resolve(__dirname, '..', 'node_modules', 'esbuild'));
const BUNDLE = path.resolve(__dirname, '.salt-horse-iron-display-bundle.cjs');
const entry = path.resolve(__dirname, '.salt-horse-iron-display-entry.ts');
fs.writeFileSync(entry, `
export { tradableGoodsForOwner, formatTradeGoodDisplayLabel } from '../src/game/diplomacy-goods.ts';
export { priceableGoodOptionLabel } from '../src/ui/diplomacyGoodsLabel.ts';
export { diplomacyResourceAccessCatalog, diplomacyHandelSurowceCatalog } from '../src/game/diplomacy-value-catalog.ts';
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
  priceableGoodOptionLabel,
  diplomacyResourceAccessCatalog,
  diplomacyHandelSurowceCatalog,
} = require(BUNDLE);
try { fs.unlinkSync(entry); } catch (_) { /* ignore */ }
try { fs.unlinkSync(BUNDLE); } catch (_) { /* ignore */ }

let pass = 0;
let fail = 0;
function ok(c, m) { if (c) { pass++; console.log('  OK:', m); } else { fail++; console.error('  FAIL:', m); } }

console.log('salt-horse-iron-quantity-display-test');

const ACCESS = ['sol', 'kon', 'zelazo'];
const label = g => formatTradeGoodDisplayLabel(g);
const offer = g => priceableGoodOptionLabel(g);

// Zapas 0: wszystkie trzy aktywne, bez magazynu.
const zero = tradableGoodsForOwner({
  activeResourceLabels: ['Sól', 'Koń', 'Żelazo', 'Brąz', 'Drewno', 'Ruda'],
  citySurowceSum: {},
});
const z = Object.fromEntries(zero.map(g => [g.key, g]));

ok(label(z.sol) === 'Sól ×0', 'kategoria: Sól przy zapasie 0 → „Sól ×0"');
ok(label(z.kon) === 'Koń ×0', 'kategoria: Koń przy zapasie 0 → „Koń ×0"');
ok(label(z.zelazo) === 'Żelazo ×0', 'kategoria: Żelazo przy zapasie 0 → „Żelazo ×0"');
ok(offer(z.sol) === 'Sól ×0', 'oferta: Sól przy zapasie 0 → „Sól ×0"');
ok(offer(z.kon) === 'Koń ×0', 'oferta: Koń przy zapasie 0 → „Koń ×0"');
ok(offer(z.zelazo) === 'Żelazo ×0', 'oferta: Żelazo przy zapasie 0 → „Żelazo ×0"');
ok(label(z.braz) === 'Brąz ×0', 'Brąz (ilościowy, zapas 0) → „Brąz ×0" bez zmian');
ok(label(z.drewno) === 'Drewno ×0', 'Drewno (ilościowy, zapas 0) → „Drewno ×0" bez zmian');
ok(label(z.ruda) === 'Ruda miedzi ×0', 'Ruda (ilościowa, zapas 0) → „Ruda miedzi ×0" bez zmian');

// Zapas > 0: „×N" z rzeczywistą ilością.
const stocked = tradableGoodsForOwner({
  activeResourceLabels: ['Sól', 'Koń', 'Żelazo'],
  citySurowceSum: { sol: 4, kon: 2, zelazo: 3 },
});
const s = Object.fromEntries(stocked.map(g => [g.key, g]));
ok(label(s.sol) === 'Sól ×4', 'Sól z zapasem 4 → „Sól ×4"');
ok(label(s.kon) === 'Koń ×2', 'Koń z zapasem 2 → „Koń ×2"');
ok(label(s.zelazo) === 'Żelazo ×3', 'Żelazo z zapasem 3 → „Żelazo ×3"');

// Brak duplikatu w indeksie dóbr: jeden wpis na klucz.
const keysZero = zero.map(g => g.key);
ok(new Set(keysZero).size === keysZero.length, 'indeks dóbr: brak zduplikowanych kluczy (sol/kon/zelazo po jednym)');

// Ceramika nadal bez liczenia sztuk (poza zakresem Q122).
const cer = tradableGoodsForOwner({ activeResourceLabels: ['Ceramika'], citySurowceSum: {} });
ok(cer.length === 1 && cer[0].ilosc === undefined, 'Ceramika: brak liczenia sztuk (ilosc undefined) bez zmian');

// MEASURE (wypis, bez asercji): gdzie występują Sól/Koń/Żelazo w katalogach ofert.
const priceable = diplomacyResourceAccessCatalog();
const priced = diplomacyHandelSurowceCatalog();
const measure = {
  access_boolean: ACCESS.filter(k => Object.prototype.hasOwnProperty.call(priceable, k)),
  quantity_ilosc: ACCESS.filter(k => Object.prototype.hasOwnProperty.call(priced, k)),
};
console.log('  MEASURE salt-horse-iron-catalogs:', JSON.stringify(measure));
ok(measure.quantity_ilosc.length === ACCESS.length, 'POMIAR: Sól/Koń/Żelazo mają pozycję ilościową (surowiec_ilosc) w katalogu handlu sztukowego');

// STRAŻNIK ŹRÓDŁA (uzupełnienie braku testu renderu audiencji, zarzut 4 Evaluatora): moduł audiencji
// ciągnie DOM/audio, więc nie da się go zbundlować w tym teście. Sprawdzamy więc, że render kategorii
// nie wraca do helpera ukrywającego „×0" i że pozycja używa etykiety formatTradeGoodDisplayLabel.
const fsSrc = require('fs');
const audSrc = fsSrc.readFileSync(path.resolve(__dirname, '..', 'src', 'ui', 'diplomacyAudience.ts'), 'utf8');
const labelSrc = fsSrc.readFileSync(path.resolve(__dirname, '..', 'src', 'ui', 'diplomacyGoodsLabel.ts'), 'utf8');
ok(!/goodsCategoryDisplayLabel|NO_COUNT_DISPLAY_LABELS/.test(audSrc + labelSrc), 'STRAŻNIK: brak helpera ukrywającego „×0" w audiencji i etykietach dóbr');
ok(/goodsCategoriesHtml[\s\S]*?esc\(g\)/.test(audSrc), 'STRAŻNIK: render kategorii audiencji wyświetla etykietę dobra przez esc(g)');

console.log(`salt-horse-iron-quantity-display-test: ${pass} pass / ${fail} fail`);
process.exit(fail === 0 ? 0 : 1);
