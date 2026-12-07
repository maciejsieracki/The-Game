'use strict';
/**
 * difficulty-desc-no-unit-cost-test.cjs -- R-WEB-UI-DIFFICULTY-DESC-NO-UNIT-COST-Q1.
 *
 * Decyzja wlasciciela (2026-11-19): poziom trudnosci NIE wplywa na koszt jednostek.
 * Kod to potwierdza (production.ts unitMoneyCost; kontrola: unit-cost-difficulty-removed-test.cjs).
 * Trudnosc mnozy koszt BUDYNKOW i BADAN (difficulty-cost.ts), wiec opisy w kreatorze
 * (gra/data/ui-params.json, klucz "difficulty", pole descs) maja wymieniac tylko "budynki" i "badania".
 *
 * Sprawdza: zaden opis trudnosci nie wymienia "jednostek"/"jednostki" w kontekscie kosztu,
 * kazdy opis (poza "Symetryczne") wymienia budynki i badania.
 * Opcjonalny argument: sciezka do innego ui-params.json (mutacja -- stara wersja MUSI dac RED).
 *
 *   node tools/difficulty-desc-no-unit-cost-test.cjs [sciezka-ui-params.json]
 */
const fs = require('fs');
const path = require('path');

const GRA_ROOT = path.resolve(__dirname, '..');
const FILE = process.argv[2]
  ? path.resolve(process.argv[2])
  : path.join(GRA_ROOT, 'data', 'ui-params.json');

let pass = 0;
let fail = 0;
function check(name, ok, detail) {
  if (ok) {
    pass++;
    console.log('  ok   ' + name);
  } else {
    fail++;
    console.log('  FAIL ' + name + (detail !== undefined ? ' -> ' + JSON.stringify(detail) : ''));
  }
}

const raw = JSON.parse(fs.readFileSync(FILE, 'utf8'));
const groups = [];
(function walk(node) {
  if (Array.isArray(node)) { node.forEach(walk); return; }
  if (node && typeof node === 'object') {
    if (node.key === 'difficulty' && Array.isArray(node.descs)) groups.push(node);
    Object.values(node).forEach(walk);
  }
})(raw);

check('znaleziono pole difficulty.descs', groups.length === 1, groups.length);
const descs = groups.length === 1 ? groups[0].descs : [];
check('difficulty.descs ma 3 opisy (Łatwy/Normalny/Trudny)', descs.length === 3, descs.length);

const jednostki = /jednost/i;
descs.forEach((d, i) => {
  check('opis ' + i + ' nie wymienia jednostek (koszt jednostek nie zalezy od trudnosci)', !jednostki.test(d), d);
});
descs.forEach((d, i) => {
  if (/Symetryczne/.test(d)) return;
  check('opis ' + i + ' wymienia budynki i badania', /budynki/.test(d) && /badania/.test(d), d);
});

// Kopia tekstu w kodzie: tooltipy kreatora (applyDifficultyTooltipContent w newGameFlow.ts)
// nadpisuja row.descs w czasie dzialania -- to ten tekst widzi gracz, wiec musi byc czysty.
const NGF = path.join(GRA_ROOT, 'src', 'ui', 'newGameFlow.ts');
const ngfSrc = fs.readFileSync(NGF, 'utf8');
const fnStart = ngfSrc.indexOf('function applyDifficultyTooltipContent');
const fnEnd = fnStart >= 0 ? ngfSrc.indexOf('applyDifficultyTooltipContent();', fnStart) : -1;
check('znaleziono applyDifficultyTooltipContent w newGameFlow.ts', fnStart >= 0 && fnEnd > fnStart);
const fnBody = fnStart >= 0 && fnEnd > fnStart ? ngfSrc.slice(fnStart, fnEnd) : '';
const tooltipBlocks = fnBody.split('row.descs[').slice(1);
check('tooltip kreatora ma 3 przypisania row.descs', tooltipBlocks.length === 3, tooltipBlocks.length);
tooltipBlocks.forEach((blk, i) => {
  // blok = tresc od przypisania do kolejnego (lub konca funkcji); tylko literaly tekstu
  const text = (blk.match(/'[^']*'/g) || []).join('');
  check('tooltip kreatora ' + i + ' nie wymienia jednostek', !jednostki.test(text), text);
  if (!/Symetryczne/.test(text)) {
    check('tooltip kreatora ' + i + ' wymienia budynki i badania', /budynki/.test(text) && /badania/.test(text), text);
  }
});

console.log('WYNIK: ' + pass + ' ok, ' + fail + ' FAIL');
process.exit(fail === 0 ? 0 : 1);
