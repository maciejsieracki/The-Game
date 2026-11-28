'use strict';
/**
 * civpedia-okno-laski-zapis-tekst-guard-test.cjs — strażnik nowych haseł poradnika o oknie łaski
 * barbarzyńców (tury 1–15), utrzymaniu jednostek gracza w oknie oraz blokadzie zapisu przed
 * założeniem pierwszego miasta (R-WEB-WIKI-GRACE-SAVE-TEXT-Q1, tag WIKI2).
 *
 * Pilnuje, żeby wikiBundle.json zawierał:
 *  1. poradnik 14-ai-zagrozenia (§90): okno łaski 1–15, brak tur barbarzyńców, klucz ai-params,
 *  2. poradnik 08-ekonomia-imperium (§50.3): utrzymanie 0 dla gracza w tury 1–15, od tury 16 wraca,
 *  3. poradnik 17-zaawansowane (§100): blokada zapisu do pierwszego miasta + komunikat, wczytanie działa,
 *  4. poradnik 01-pierwsze-kroki (§1.3): ta sama blokada zapisu w sekcji zapisu.
 *
 * Opcjonalny argument: ścieżka do innego wikiBundle.json (test mutacji — na bazie bez nowych haseł
 * ma wyjść RED). Domyślnie: src/data/wikiBundle.json.
 * Run from gra/: node tools/civpedia-okno-laski-zapis-tekst-guard-test.cjs [sciezka-bundle]
 */

const path = require('path');
const fs = require('fs');

const GRA_DIR = path.resolve(__dirname, '..');
const BUNDLE = process.argv[2]
  ? path.resolve(process.argv[2])
  : path.join(GRA_DIR, 'src', 'data', 'wikiBundle.json');

const WYMAGANE = [
  { id: '14-ai-zagrozenia', frag: 'Okno łaski (tury 1–15)', opis: 'okno łaski 1–15 w §90' },
  { id: '14-ai-zagrozenia', frag: 'barbarzyncy_okno_laski_tury', opis: 'klucz ai-params okna łaski w §90' },
  { id: '14-ai-zagrozenia', frag: 'nie ruszają i nie atakują', opis: 'brak tur barbarzyńców w oknie' },
  { id: '08-ekonomia-imperium', frag: 'Okno łaski (tury 1–15)', opis: 'okno łaski w §50.3' },
  { id: '08-ekonomia-imperium', frag: 'utrzymanie **0**', opis: 'utrzymanie gracza 0 w oknie' },
  { id: '08-ekonomia-imperium', frag: 'Od tury 16 wraca normalne utrzymanie', opis: 'powrót utrzymania od tury 16' },
  { id: '17-zaawansowane', frag: 'Blokada zapisu na początku gry', opis: 'blokada zapisu przed pierwszym miastem (§100)' },
  { id: '17-zaawansowane', frag: 'Zapis niedostępny przed założeniem pierwszego miasta', opis: 'komunikat blokady zapisu (§100)' },
  { id: '17-zaawansowane', frag: 'Wczytanie zapisu działa zawsze', opis: 'wczytanie nie jest blokowane (§100)' },
  { id: '01-pierwsze-kroki', frag: 'Zapis niedostępny przed założeniem pierwszego miasta', opis: 'blokada zapisu w §1.3' },
];

function main() {
  const failures = [];
  const check = (cond, label) => { if (!cond) failures.push(label); };

  const bundle = JSON.parse(fs.readFileSync(BUNDLE, 'utf8'));
  const poradniki = Array.isArray(bundle.poradnik) ? bundle.poradnik : [];

  for (const w of WYMAGANE) {
    const rozdzial = poradniki.find(p => p.id === w.id);
    check(!!rozdzial, `rozdział poradnika ${w.id} istnieje w wikiBundle`);
    const content = rozdzial ? (rozdzial.content || '') : '';
    check(content.includes(w.frag), `poradnik ${w.id} zawiera (${w.opis}): „${w.frag}”`);
  }

  if (failures.length > 0) {
    console.error('RED: ' + failures.join(' | '));
    process.exitCode = 1;
  } else {
    console.log('GREEN: civpedia-okno-laski-zapis-tekst-guard-test: ' + WYMAGANE.length + ' PASS, 0 FAIL');
  }
}

main();
