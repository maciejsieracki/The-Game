# 30-obrona-claude — R-WEB-MAP-RIVER-Q55C-SMALL-LAND-SCALED-MOUTH-GAP-Q1 (obrona, runda 2)

STATUS: DECISION_REQUIRED
DOMAIN: GAME
TEMAT: R-WEB-MAP-RIVER-Q55C-SMALL-LAND-SCALED-MOUTH-GAP-Q1
GOAL: Q55=C z modyfikacją (ECHO 2026-12-04): (a) dozwolony odstęp ujść rzek na lądzie zależy proporcjonalnie od wielkości lądu (mniejszy ląd = mniejszy odstęp; duży ląd = 7); (b) od progu wielkości lądu wraca pełny układ rzek (główne/średnie/dopływy), poniżej krótkie rzeki do morza.
BAZA: 839d7e7de53871fbf512b7137c4f1ec563bbce47 (origin/main, kandydat Q47=B r5); kandydat obrony: 9f0115ad0 + commit obrony (SHA w polu sha).

## ODPOWIEDŹ NA ZARZUTY EWALUATORA

1. **Cel (b) niespełniony — PRZYJMUJĘ.** Pomiar potwierdza: obniżenie progu nie wprowadza głównych/średnich/dopływów (T8–T40: 0/0/0), bo blokuje je bilans 1:4:16 w `enforceRiverTreeParentRatio`. Zmiana tego bilansu dla małych lądów to zmiana reguły gry, a nie kodu — nie wprowadzam jej bez decyzji właściciela. Temat zostaje DECISION_REQUIRED.
2. **Przełącznik pomiarowy w kodzie produkcyjnym — ODRZUCAM z dowodem.** Ten sam wzorzec jest już w `gra/src/map/riverGenSwitch.ts` dla dwóch wcześniej zaakceptowanych tematów: `setRiverTreeModeOverride` (komentarz: „Wyłącznik testowy służy mutacji czerwonej testu proporcji") i `setRiverCoastStreamsLargeOverride` („Wyłącznik służy pomiarowi bazy ... i mutacji testu"). `setRiverTreeMinMassOverride` jest domyślnie `null`, więc nie zmienia zachowania gry (`riverTreeMinMass()` zwraca 57). Usunięcie uniemożliwiłoby odtworzenie pomiarów T8–T40 z `10-matrix-raw.jsonl` (`gra/tools/river-q55c-measure.cjs`, linie 58–67).
3. **Test B1 tylko do 56 hexów — PRZYJMUJĘ, naprawione.** `gra/tools/river-mouth-gap-scaled-test.cjs`: dodana asercja C1 „każdy ląd 57+ hexów: odstęp ujść <= 7" (łamań: 0). Komentarz nagłówkowy zaktualizowany (usunięto stwierdzenie, że 57+ nie jest asertowane).
4. **Wzór nieliniowy (√) — PRZYJMUJĘ jako jawne odejście od dosłownego „proporcjonalnie".** Wzór w kodzie pozostaje `round(7·√(min(1,size/57)))`, min 2, cap 5 dla mapy „mala". Nie zmieniam go na liniowy samodzielnie: liniowy `7·size/57` daje 2 dla lądów 8–14 hexów (ujścia zbyt gęste, wg mojej oceny, nie zmierzone w grze) — to decyzja o balansie. Odejście jest w komentarzu `maxMouthGapForLandSize` (`gra/src/map/gen-helpers.ts`, ok. l.5763–5770) i w tym raporcie. **Do potwierdzenia przez właściciela** (wariant liniowy vs √ — patrz ABC w sekcji BLOKADY).
5. **Pomiary niekompletne — PRZYJMUJĘ częściowo.** Nie uruchomiłem: porównania czasu z r5 na tej samej maszynie, tabeli Ziemi 168×120 dla baza/r5/nowa, pomiaru LEG na 3 ziarnach. Te pozycje pozostają NIE ZMIERZONO. Dodatkowo zmierzona teraz czerwona mutacja (patrz TESTY).
6. **Osierocony komentarz — PRZYJMUJĘ, usunięty.** `gra/src/map/gen-helpers.ts`: usunięta linia „Minimalna masa lądu (heksy), na której zakładamy drzewo." (została tylko linia o progu pełnego drzewa).

## ZMIANY / COMMIT
- `gra/src/map/gen-helpers.ts`: usunięty osierocony komentarz (1 linia; zero zmian logiki).
- `gra/tools/river-mouth-gap-scaled-test.cjs`: asercja C1 dla lądów 57+ (zamiast samego INFO); aktualizacja nagłówka.
- `dyspozycje/autobot/runs/R-WEB-MAP-RIVER-Q55C-SMALL-LAND-SCALED-MOUTH-GAP-Q1/30-obrona-claude.md` (ten raport).
- Zmiana zachowania gry: brak (kod generatora bez zmian; wartości limitu te same).

## TESTY (liczby z surowego wyjścia)
- `node tools/river-mouth-gap-scaled-test.cjs` (po poprawce): **WYNIK: 10 pass / 0 fail** — w tym A1–A4, B1 (łamań 0 z 81 lądów 8–56), C1 (łamań 0 dla lądów 57+).
- **Mutacja czerwona (nowa, zmierzona):** w `maxMouthGapForLandSize` zwrócono stały `cap` (stan sprzed zmiany, limit 7) → `FAIL: A2 mały ląd (8 hex) ma limit w [2,6]: f(8)=7`, **WYNIK: 9 pass / 1 fail**. Kod generatora przywrócony (`cmp` z kopią: RESTORED_OK; brak znacznika mutacji).
  - Uczciwie: B1 pozostało zielone pod tą mutacją, bo generator i test używają tej samej funkcji — B1 nie wykrywa mutacji funkcji. Czerwone jest A2. Mutacji „generator ignoruje funkcję" nie testowałem.
- `node tools/river-mouth-gap-enforce-test.cjs`: exit 0; asercje „ujścia main co ≤7 hex wzdłuż brzegu (worst 7)" PASS na kontynentach/pangei. Pełny wynik liczbowy: NIE ZMIERZONO w formacie WYNIK (skrypt nie drukuje podsumowania; sprawdzono kody wyjścia i linie PASS).
- `river-coast-streams-q47b-test.cjs`: NIE PONOWIONO w tej rundzie (zmiana komentarza w gen-helpers.ts i testu tylko C1 — poprzednio 12 pass / 0 fail).
- `tsc --noEmit`: NIE ZMIERZONO w tej rundzie (brak node_modules w worktree; poprzednio 0 błędów przed tą poprawką).
- `river-sea-buffer-test`, bramki gry (logic/tech-tree/research/unit-replace/combat/unit-power): NIE ZMIERZONO.
- Środowisko testu: `gra/node_modules` jest dowiązaniem symbolicznym do katalogu w scratchpadzie z esbuild 0.24.2 (gitignored; nie commitowane).

## POMIARY
- Tabele z rundy 1 (`10-operator-claude.md` §POMIARY) bez zmian — nie uruchamiałem ponownie.
- Porównanie z r5 na tej samej maszynie: NIE ZMIERZONO.

## BLOKADY
1. **(b) wymaga decyzji właściciela (ABC, język gry)** — nie da się go osiągnąć progiem. Warianty do pytania (nie zadawałem, subagent): i) słabszy bilans drzewa (1:4:16) dla małych lądów; ii) tryb legacy dla lądów poniżej progu; iii) zostawić tylko krótkie rzeki. Liczby: wyspy po Q40=C 40 ścieżek, legacy 103, B 64.
2. **Wzór odstępu (√ vs liniowy)** — do potwierdzenia przez właściciela; rekomendacja Operatora: √ (lądy 8–14 nie dostają gęstych ujść), ale to wybór balansu.
3. Porównanie czasu i tabela Ziemi 168×120 — NIE ZMIERZONO.
4. Konflikt z RIVQ56A (#297) i SEED1ND/RIVSLOW (gen-helpers.ts) — integracja przez orkiestratora; kandydat na 839d7e7de, nie na main.

## ZAŁOŻENIA
- „Odległość" = maksymalny odstęp między ujściami rzek wzdłuż wybrzeża na lądzie.
- Wielkość lądu = liczba hexów lądu (masa ≥ 8).
- Próg dużego lądu = 57 hexów (jak w Q47=B).

## RUNDY
RUNDY: 2 (obrona) / 5 — ostatni werdykt Evaluatora: r1 zarzuty 1–6; decyzja wymagana: TAK — (b) i wzór odstępu (ABC do właściciela).

## NASTĘPNY KROK
Orkiestrator: (1) pytanie ABC o (b) i o wzór √ vs liniowy (turniej C-018 przed pokazaniem właścicielowi); (2) po decyzji — runda 3 z wybranym wariantem, mutacja red-first dla reguły bilansu (nie tylko A2), pomiar T40 i r5 na tej samej maszynie.

DEPLOY/PUSH: NIE WYKONANO
