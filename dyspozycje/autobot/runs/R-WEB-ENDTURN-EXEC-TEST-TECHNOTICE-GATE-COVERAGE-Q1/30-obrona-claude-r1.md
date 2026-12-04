STATUS: BLOCK
DOMAIN: GAME
TEMAT: R-WEB-ENDTURN-EXEC-TEST-TECHNOTICE-GATE-COVERAGE-Q1
GOAL: asercja exec-testu: otwarta karta odkrycia technologii blokuje klik „Zakończ turę”; mutacja gałęzi isTechDiscoveryNoticeOpen w canPlayerInitiateEndTurn ma czerwienić test.
ZMIANY/COMMIT: gra/tools/endturn-battle-deadlock-exec-test.cjs (odporność needle M8, jedna zmiana). Kandydat bazowy gra/src bez zmian (git diff 4524b2ee6 -- gra/src: pusty). Commit: patrz pole sha w odpowiedzi StructuredOutput.
ODPOWIEDZI NA ZARZUTY EVALUATORA:
- ZARZUT 1 (harness: M3b przerywa run wyjątkiem needle M8): PRZYJĘTY, naprawiony. Przyczyna zmierzona: M8 używa replaceOnce(MAIN_FIXED, "      if (isTechDiscoveryNoticeOpen()) return;\n") na źródle z DYSKU; gdy bramka jest już usunięta w źródle (mutant nałożony w miejscu), needle ma 0 wystąpień i replaceOnce rzuca „[mutant] needle występuje 0x”. Poprawka: jeśli needle nie występuje, mutant jest już w źródle i scenariusz J uruchamia się na tym źródle; asercja [F-M8] nadal sprawdza czerwień. Dowód: patrz TESTY (przebieg M3b, 0 wyjątków). Dodane tylko 6 linii wokół bloku M8; istniejące asercje nietknięte.
- ZARZUT 2 (nierozważony scenariusz dla bramki w healStuck, main.ts:44153): ODRZUCONY Z DOWODEM. Scenariusz J już istnieje (dodany w NONDET-AUDIT r3) i dokładnie testuje tę bramkę: „modal technologii otwarty >8 s: klik NIE kasuje kolejki i NIE kończy tury” oraz J2 „po zamknięciu modalu odroczona bitwa wraca przez flush”. Mutacja usuwająca właśnie tę linię (M3b = M8) jest czerwona w J i J2 (surowe wyjście poniżej). Raport 10 nie wymienił J, bo go nie przeczytał.
- ZARZUT 3 (brak surowego wyjścia i SHA, bramki NIE_ZMIERZONO): PRZYJĘTY. Poniżej SHA bazy i surowe wyniki.
- Uwaga do scenariusza [L] (z dispatchu, kryterium ≥56/0): NIE DODANO. Probe z raportu 10 (klik przy otwartej karcie i pustej kolejce kończy turę, c1.ended=1) nie zmienił się; scenariusz [L] w formie z dispatchu byłby czerwony na bazie. Dodanie go wymagałoby zmiany gra/src (zakazane w tym temacie) albo decyzji, czy to błąd gry (kandydat BŁĄD-GRY, pkt 3 raportu 10). Decyzja dla orkiestratora.

TESTY:
- Baza: 4524b2ee6 (detached), gra/ `npm ci --ignore-scripts` w worktree (bez build/dev).
- Harness exec (po poprawce odporności, bez mutacji): `node tools/endturn-battle-deadlock-exec-test.cjs` -> EXIT=0, ostatnia linia: „endturn-battle-deadlock-exec-test: 54 pass, 0 fail”. Dwa przebiegi (przed i po poprawce) dają 54/0. Bazowe 54 nie zmienione.
- M3b (usunięta linia `if (isTechDiscoveryNoticeOpen()) return;` w healStuck, main.ts:44153, nałożona TYMCZASOWO w źródle i przywrócona przez zapis kopii; `git status` po przywróceniu: tylko tools/endturn-battle-deadlock-exec-test.cjs): EXIT=1, „52 pass, 2 fail”; czerwone: „FAIL [J] modal technologii otwarty >8 s” i „FAIL [J2] po zamknięciu modalu”; „ok [F-M8] usunięcie bramki technologii CZERWIENI scenariusz J”; brak wyjątku harnessu (grep „Error” pusty).
- [L] (scenariusz z dispatchu) NIE_ZMIERZONO jako dodany: nie dodano (patrz wyżej).
- Mutacja M3 (gałąź isTechDiscoveryNoticeOpen w canPlayerInitiateEndTurn): NIE_ZMIERZONO jako mutacja — gałęzi nie ma w tej funkcji (raport 10, BLOKADY pkt 1, potwierdzone przez grep: wystąpienia main.ts:36116, :44057, :44153, :51224).
- Bramki (wyniki surowe z uruchomień):
  - `npx tsc --noEmit` -> EXIT=0 (brak wyjścia).
  - tools/logic-test.cjs -> EXIT=0, „LOGIC OK (213/213)”.
  - tools/tech-tree-test.cjs -> EXIT=0, „tech-tree-test: 20 pass, 0 fail”.
  - tools/research-test.cjs -> EXIT=0, „ALL GREEN”.
  - tools/ai-unit-replace-same-rules-test.cjs -> EXIT=0, „45 passed, 0 failed” (dispatch zakładał 21; liczba z surowego wyjścia, rozbieżność do rozstrzygnięcia przez orkiestratora, nie zmieniam asercji).
  - tools/combat-test.cjs -> EXIT=0, „All sanity checks passed.”
  - unit-power 6/0: NIE_ZMIERZONO (nie zlokalizowano narzędzia o tej nazwie w tym czasie).
- Pliki logów (.obrona-*.log) są poza commitem i usunięte po pomiarze.

BLOKADY:
1. Kryterium binarne z dispatchu (≥56/0, czerwień po M3) NIESPEŁNIONE: brak scenariusza [L] (patrz ODPOWIEDZI, uwaga do [L]). Wynik 54/0.
2. M3 NIE_ZMIERZONO (brak gałęzi w funkcji, patrz wyżej).
3. Rozstrzygnięcie zachowania gry przy otwartej karcie (pkt 3 raportu 10) wymaga orkiestratora.

RUNDY: 2/5 (zużyte: 2; ostatni werdykt Evaluatora: zarzuty 1–3 z tej rundy; decyzja wymagana: pkt 3 BLOKADY i rozstrzygnięcie [L]).
NASTĘPNY KROK: orkiestrator decyduje: (a) temat BŁĄD-GRY „skrót klawiaturowy / advanceSeat przy otwartej karcie technologii” (gra/src; pytanie ABC, jeśli zamierzone); (b) zamknięcie tematu testowego jako zrobionego w zakresie harnessu (odporność M8 + J jako pokrycie bramki w healStuck) z [L] przeniesionym do tematu błędu gry; (c) zamknięcie jako NIE_DOTYCZY z uwagą o warstwie DOM.
DEPLOY/PUSH: NIE WYKONANO

UWAGI-DLA-ORKIESTRATORA:
- Stan worktree przed commitem: tylko gra/tools/endturn-battle-deadlock-exec-test.cjs; gra/src/main.ts przywrócony do HEAD po teście M3b.
- Commit podpisany bez obejść (bez --no-gpg-sign).
