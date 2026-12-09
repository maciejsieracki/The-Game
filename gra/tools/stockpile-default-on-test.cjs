#!/usr/bin/env node
/**
 * R-WEB-STOCKPILE-DEFAULT-ON-NEW-GAMES-Q1 (decyzja właściciela Q110=A, 2026-12-09):
 * „Korzystaj z zapasów” (autoRationsStockpileOwners) WŁĄCZONE domyślnie w NOWEJ grze
 * dla gracza-człowieka; AI bez zmian; wczytanie zapisu nie zmienia zapisanej wartości.
 *
 * Test źródłowy (sonda main.ts, wzorem bloku (H) w autowyzywienie-stan-przycisku-test.cjs):
 *   (1) inicjalizacja nowej gry dodaje każdego właściciela-człowieka do zbioru,
 *   (2) inicjalizacja NIE dodaje właścicieli AI (aiStartHexes),
 *   (3) wczytanie: zbiór czyszczony, a członkostwo wyznacza wyłącznie zapis;
 *       brak pola w zapisie (stary zapis) → zbiór pusty = wartość „wyłączone” jak dotąd,
 *   (4) mutacja: cofnięcie domyślnej (brak add) czerwieni test.
 * NIE ZMIERZONO: wykonanie w przeglądarce (nowa gra w Chromium) i pomiar 40 tur.
 */
'use strict';
const fs = require('fs');
const path = require('path');

const GRA = path.resolve(__dirname, '..');
const MAIN = path.resolve(GRA, 'src', 'main.ts');

let pass = 0;
let fail = 0;
function check(label, ok, detail) {
  if (ok) { pass++; console.log('PASS ' + label); }
  else { fail++; console.log('FAIL ' + label + (detail !== undefined ? ' ' + JSON.stringify(detail) : '')); }
}

function main() {
  const src = fs.readFileSync(MAIN, 'utf8');

  // Blok inicjalizacji nowej gry (initOwnerDefaultCityFields) — od deklaracji do clear().
  const initStart = src.indexOf('function initOwnerDefaultCityFields(');
  check('(0) znaleziono initOwnerDefaultCityFields', initStart >= 0);
  const clearIdx = src.indexOf('autoRationsStockpileOwners.clear();', initStart);
  const initBlock = src.slice(clearIdx, clearIdx + 400);

  check('(1) nowa gra: zbiór czyszczony przed ustawieniem domyślnej',
    clearIdx > initStart && clearIdx - initStart < 4000);
  check('(1) nowa gra: każdy właściciel-człowiek dodany do autoRationsStockpileOwners',
    /autoRationsStockpileOwners\.clear\(\);\s*for \(const ownerId of humanOwnerIds\) \{\s*autoRationsStockpileOwners\.add\(ownerId\);\s*\}/.test(initBlock),
    initBlock.slice(0, 200));

  // (2) AI nie trafia do zbioru w tej inicjalizacji (pętla po aiStartHexes nie dotyka zbioru).
  const aiLoopStart = src.indexOf('for (const ai of aiStartHexes)', clearIdx);
  const aiLoopBody = aiLoopStart >= 0 ? src.slice(aiLoopStart, aiLoopStart + 1200) : '';
  check('(2) pętla AI w inicjalizacji nie dodaje do autoRationsStockpileOwners',
    aiLoopStart > clearIdx && !/autoRationsStockpileOwners\.add/.test(aiLoopBody));

  // (3) Wczytanie: czyszczenie + wartość tylko z zapisu; brak pola → brak członkostw.
  const loadIdx = src.indexOf('const savedStockpileOwners: unknown = saved.meta?.autoRationsStockpileOwners;');
  check('(3) wczytanie czyta meta.autoRationsStockpileOwners', loadIdx >= 0);
  const loadBlock = loadIdx >= 0 ? src.slice(loadIdx - 80, loadIdx + 420) : '';
  check('(3) wczytanie: zbiór czyszczony przed odczytem zapisu',
    /autoRationsStockpileOwners\.clear\(\);\s*const savedStockpileOwners/.test(loadBlock));
  check('(3) wczytanie: dodanie tylko gdy pole jest tablicą (stary zapis bez pola = wyłączone)',
    /if \(Array\.isArray\(savedStockpileOwners\)\)/.test(loadBlock));
  check('(3) wczytanie: członkostwo wg zapisu (includes), zapis false zostaje false',
    /if \(savedStockpileOwners\.includes\(ownerId\)\) autoRationsStockpileOwners\.add\(ownerId\);/.test(loadBlock));

  // (4) Zapis: serializacja nadal zapisuje zbiór (round-trip).
  check('(4) zapis gry serializuje autoRationsStockpileOwners',
    /autoRationsStockpileOwners:\s*Array\.from\(autoRationsStockpileOwners\)/.test(src));

  // Mutacja: bez domyślnej (sam clear) regex z (1) musi nie przejść.
  const mutated = initBlock.replace(/for \(const ownerId of humanOwnerIds\) \{\s*autoRationsStockpileOwners\.add\(ownerId\);\s*\}/, '');
  check('(5) mutacja (cofnięcie domyślnej) wykrywana przez regex (1)',
    !/autoRationsStockpileOwners\.clear\(\);\s*for \(const ownerId of humanOwnerIds\) \{\s*autoRationsStockpileOwners\.add\(ownerId\);\s*\}/.test(mutated));

  console.log('\n' + (fail === 0 ? 'OK' : 'FAILED') + ` — pass ${pass}, fail ${fail}`);
  process.exit(fail === 0 ? 0 : 1);
}

main();
