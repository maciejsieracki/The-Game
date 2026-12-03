STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-MAP-RIVER-Q47B-COAST-STREAMS-Q1
GOAL: Niezależny końcowy werdykt FC dla kandydata 46aac1e4a (baza 1f45ba7290b1ab930a7f06c6ac9168f8cfe9e4c4, runda 4/5): czy poprawka weryfikatora sieci rzek usuwa regresję „0 sierot w sieci” przy Q47=B bez zmiany generatora.

ZMIANY/COMMIT:
- Łańcuch: 1f45ba729 jest przodkiem 46aac1e4a (`git merge-base --is-ancestor` = OK). Kandydat = 1f45ba729 + 9f76d15e9 (raport operatora r4, evidence) + 5ca830bf3 (poprawka kodu) + 46aac1e4a (raport obrony).
- `git diff 1f45ba729 46aac1e4a -- gra/`: dokładnie jedna zmiana, `gra/src/map/gen-helpers.ts`, 4 linie (+3/-1), w `buildOceanReachableRiverHexKeys`: warunek `eligibleShort` = `size >= 8 && (isRiverCoastStreamsLarge() || size <= RIVER_TREE_SHORT_STREAM_MAX_MASS)`. Zmiana dotyka wyłącznie weryfikatora (liczenia sierot), nie generatora; przy B wyłączonym zachowanie identyczne jak przed zmianą. Zgodne z logiką generatora (l. ~9719). Pozostałe pliki w diffie to raporty i evidence (runs/…), w allowliście.
- Brak zmian w gra/data, WERSJE.md, gra-robocza/, rust-port/.

TESTY (własne uruchomienie w czystym worktree na 46aac1e4a, `npm ci --ignore-scripts`, liczby z surowego wyjścia):
- `tsc --noEmit`: exit 0, brak błędów.
- logic-test 213/213; tech-tree-test 20/0; research-test 33/33; unit-replace-test 21/21; combat-test 6/6; unit-power-test 6/0 (wszystkie 5 bramek referencyjnych + tsc zgodne z punktem odniesienia).
- river-coast-streams-q47b-test: 10 pass / 0 fail (w tym F: mutacja z wyłączonym B = 0 dodatkowych rzek).
- river-tree-proportion-test --quick: 68 pass / 0 fail.
- river-mouth-gap-enforce-test: 4 pass / 0 fail (pangea seed 7: worst 7, limit 7 spełniony).
- Własny pomiar sierot (skrypt poza repo, `generujSwiat`, rozmiar standardowy 168x120, rivers=high = maksymalna gęstość rzek w generatorze; B domyślnie włączone, bo `isRiverCoastStreamsLarge()` zwraca true bez override):
  - kontynenty seed 42: rivers 401, orphans 0, tribViolations 0
  - kontynenty seed 7: rivers 364, orphans 0, trib 0
  - kontynenty seed 123: rivers 446, orphans 0, trib 0
  - kontynenty seed 777: rivers 465, orphans 0, trib 0
  - kontynenty seed 2026: rivers 425, orphans 0, trib 0
  - pangea seed 7: rivers 702, orphans 0, trib 0
  - pangea seed 42: rivers 535, orphans 0, trib 0
  (to potwierdza naprawę niezależnie od liczb obrony, która mierzyła rivers=medium na seedach 42 i 7: 395→0 i 531→0).
- Ocena zarzutów: nr 1 (przyczyna regresji w weryfikatorze) — trafny, naprawiony poprawką 5ca830bf3, potwierdzony moim pomiarem (0 sierot na 7 mapach, 0 naruszeń dopływów). Diagnoza Operatora („kandydat nie nadaje się”) była błędna; wniosek jest cofnięty przez dowód. Nr 3 (sprzeczność raportu) — wycofana w obronie; nr 6 (higiena) — commit zawiera tylko gen-helpers.ts i raport. Nr 5 — nota (mechanizm wiarygodny: te same drzewa główne, mniej krótkich rzek).
- NIE_ZMIERZONO przeze mnie: pełny map-gen-regression-test (>30 min; pełna sekcja „Sieć rzek + dopływy” 40 map — zmierzyłem 7 map z niej, wszystkie 0 sierot), sekcja „Pangea nieregularna” baza vs kandydat, czas generowania (maszyna obciążona, loadavg ~7,8; pojedyncze generowania 55-90 s na 168x120 przy równoległych workflowach, więc nie jest to pomiar porównawczy), zrzuty z renderowanego Chromium, metryka „najdalszy ląd od rzeki”.

BLOKADY: brak blokad kodu. Luki dowodowe (nie błędy kodu):
1. Zrzuty z Chromium (kryterium dispatchu r4) wciąż niewykonane; są tylko schematyczne PNG. Zarzut 2 Evaluatora pozostaje otwarty.
2. Sekcja „Pangea nieregularna” 4/5 FAIL w map-gen-regression nie porównana z bazą 4aadd3f01 — nie wiadomo, czy to regresja.
3. Brak testu regresji dla poprawki weryfikatora w river-coast-streams-q47b-test.cjs (dowód tylko pomiarowy, 7 map u mnie, 2 u obrony). Pokrycie spadkowe dla gracza: brak metryki najdalszego lądu od rzeki.

RUNDY: 4/5; ostatni werdykt Evaluatora: zarzuty 1-6; moja ocena: nr 1 zamknięty, nr 3/6 zamknięte, nr 2/4/5 pozostają jako noty (NIE_ZMIERZONO).

UWAGI-DLA-ORKIESTRATORA:
- Kod kandydata 46aac1e4a jest poprawny i minimalny; wszystkie bramki zielone, limit 7 pól spełniony, 0 sierot. Przed wdrożeniem na ROBOCZĄ decyzja orkiestratora, czy luki 1-2 wymagają jeszcze rundy 5 (zrzuty Chromium; porównanie „Pangea nieregularna” baza vs kandydat, np. skrócone ziarna jak w #281 MAPREG-SPLIT). Rekomendacja: runda 5 tylko jeśli luka 2 ma być bramką; inaczej integracja możliwa z notami.
- Stare zapisy bez mapSnapshot dostaną inną sieć rzek (zgłoszone wcześniej, #282).
- Warto dopisać asercję regresyjną dla weryfikatora (sieroty = 0 przy B na mapie 168x120 kontynenty) — temat dla Operatora, nie blokuje.

NASTĘPNY KROK: orkiestrator decyduje o rundzie 5 (Chromium + Pangea nieregularna baza vs kandydat) albo integracji z notami i READY_FOR_DEPLOY po własnej weryfikacji.
DEPLOY/PUSH: NIE WYKONANO
