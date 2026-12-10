'use strict';
/**
 * wiki-no-dev-keys-guard-test.cjs — strażnik (R-WEB-DOCS-SALT-WORKS-DEVKEY-IN-WIKI-Q1):
 * wikiBundle.json (poradnik + encyklopedia dla gracza) nie może zawierać zapisów technicznych
 * typu „hex.zloze=sol”, „zloze=”, „hex.” ani słowa „legacy”.
 *
 * Opcjonalny argument: ścieżka do innego wikiBundle.json (test mutacji — dopisanie
 * „hex.zloze=sol” do bundla ma dać RED). Domyślnie: src/data/wikiBundle.json.
 * Run from gra/: node tools/wiki-no-dev-keys-guard-test.cjs [sciezka-bundle]
 */

const path = require('path');
const fs = require('fs');

const GRA_DIR = path.resolve(__dirname, '..');
const BUNDLE = process.argv[2]
  ? path.resolve(process.argv[2])
  : path.join(GRA_DIR, 'src', 'data', 'wikiBundle.json');

const ZABRONIONE = [
  { opis: 'klucz techniczny hex.<cecha>', re: /hex\./ },
  { opis: 'klucz techniczny zloze=<wartosc>', re: /zloze=/ },
  { opis: 'słowo techniczne legacy', re: /legacy/i },
];

function main() {
  const raw = fs.readFileSync(BUNDLE, 'utf8');
  const failures = [];
  for (const z of ZABRONIONE) {
    const m = raw.match(z.re);
    if (m) {
      const idx = m.index;
      const ctx = raw.slice(Math.max(0, idx - 40), idx + 40).replace(/\n/g, ' ');
      failures.push(z.opis + ' (…' + ctx + '…)');
    }
  }
  if (failures.length) {
    console.error('RED: ' + failures.length + ' FAIL: ' + failures.join(' | '));
    process.exitCode = 1;
  } else {
    console.log('GREEN: wiki-no-dev-keys-guard-test: ' + ZABRONIONE.length + ' wzorców bez trafień');
  }
}

main();
