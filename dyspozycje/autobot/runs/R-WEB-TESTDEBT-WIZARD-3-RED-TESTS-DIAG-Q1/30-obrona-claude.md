# R-WEB-TESTDEBT-WIZARD-3-RED-TESTS-DIAG-Q1 — obrona Operatora (runda 1/5)

STATUS: PASS-WITH-NOTES
DOMAIN: GAME/TESTY
TEMAT: R-WEB-TESTDEBT-WIZARD-3-RED-TESTS-DIAG-Q1
GOAL: obrona kandydata 250464bdc wobec zarzutów Evaluatora (raport a6ad9d43a); poprawki wyłącznie w allowliście (3 testy w gra/tools + runs/R-WEB-TESTDEBT-WIZARD-3-RED-TESTS-DIAG-Q1/**); gra/src i gra/data bez zmian.
ZMIANY/COMMIT: commit obrony (patrz sekcja "Zmiany"); baza kodu bez zmian względem kandydata poza komentarzem launchera.

## Odpowiedzi na zarzuty

### Zarzut 1 (nota) — przyczyna przejścia testów live (E) — PRZYJMUJĘ
Evaluator ma rację: sekcja E w 10-operator-claude.md przypisała przejście rewizji 1243 w /opt/pw-browsers, a faktyczną przyczyną jest fallback `_chrome-path.cjs` (CHROME_PATH → CHROMIUM_PATH → /usr/bin/google-chrome → /usr/bin/chromium). Dowód tej obrony: uruchomienie `newgame-adv-apply-btn-test.cjs` z wyczyszczonymi CHROME_PATH, CHROMIUM_PATH i PLAYWRIGHT_CHROMIUM_EXECUTABLE daje 87 OK / 0 FAIL, bo fallback wybiera /usr/bin/google-chrome (log: /tmp/claude-0/r1/newgame-noenv.log). Warunek „bez kandydata oba testy padają z rewizją 1228” pochodzi z raportu Evaluatora i NIE ZMIERZONO w tej rundzie (środowiska bez /usr/bin/google-chrome nie da się tu odtworzyć). Poprawka jest więc warunkowa środowiskowo; korekta tekstu sekcji E w 10-operator-claude.md jest tu wiążąca przez ten raport.

### Zarzut 2 (nota, kosmetyka) — nieaktualny komentarz w newgame-adv-apply-btn-test.cjs — PRZYJMUJĘ
Stary komentarz (l. 82–83) opisywał kolejność „domyślny Chromium, a gdy brak — env”. Zastąpiony opisem zgodnym z kodem: PLAYWRIGHT_CHROMIUM_EXECUTABLE, a bez niego wspólny wybór z _chrome-path.cjs; gdy i tego brak — domyślny Chromium Playwrighta. Zmiana wyłącznie komentarza.

### Zarzut 3 (nota) — 5 bramek referencyjnych „NIE ZMIERZONO” i tsc — PRZYJMUJĘ
Zmierzone teraz na kandydacie 250464bdc (po `npm ci --ignore-scripts` w gra/). Surowe wyjścia w /tmp/claude-0/r1/*.log:
- logic-test: `LOGIC OK (213/213)`, rc=0 — referencja 213/213.
- tech-tree-test: `tech-tree-test: 20 pass, 0 fail`, rc=0 — referencja 20/20.
- research-test: `ALL GREEN`, rc=0 — referencja 33/33.
- unit-replace-test: `WSZYSTKIE TESTY ZIELONE (21/21)`, rc=0 — referencja 21/21.
- combat-test: `All sanity checks passed.`, rc=0 — referencja 6/6.
- unit-power-test: `=== unit-power-test: 6 pass, 0 fail ===`, rc=0 — referencja 6/0.
- tsc --noEmit: rc=2, 1 błąd: `src/ui/eventViewport.ts(38,24): error TS2488`. Referencja mówi 0 błędów. Plik eventViewport.ts nie jest zmieniany przez kandydata (`git diff 3e81324e8 250464bdc -- gra/src gra/data` = 0 linii), więc błąd jest przedistniejący w bazie 3e81324e8. Bazy NIE ZMIERZONO osobno w tej rundzie; rozbieżność z referencją to dług środowiskowy/wersji lib, poza zakresem tematu.

## Wyniki testów tematu (kandydat 250464bdc, zmierzone w tej rundzie)

| test | przed (baza 3e81324e8) | po (kandydat 250464bdc) | werdykt | dowód |
|---|---|---|---|---|
| administrators-wizard-test | 57 pass / 1 fail (wg Operatora r1; baza NIE ponowiona w obronie) | 58 passed, 0 failed | W (asercja siatki) | /tmp/claude-0/r1/administrators-wizard.log |
| newgame-adv-apply-btn-test | 0 OK / 1 FAIL, rewizja 1228 (wg Evaluatora; NIE ponowione w obronie) | 87 OK, 0 FAIL (także bez env) | E | /tmp/claude-0/r1/newgame-adv-apply-btn.log, newgame-noenv.log |
| world-detail-wizard-live-test | 0 OK / 1 FAIL, rewizja 1228 (wg Evaluatora; NIE ponowione) | 14 OK, 0 FAIL | E | /tmp/claude-0/r1/world-detail-wizard-live.log |

Mutacje M1–M3 (Evaluator: asercja „opcja w GŁÓWNEJ siatce” czerwienieje, 57/1) NIE ponowione w obronie; moc asercji W opiera się na wiązaniu z `SETT_MAIN_GRID_KEYS` i `renderSettingRows(layout, SETT_MAIN_GRID_KEYS)` w newGameFlow.ts.

Werdykt G: brak kandydata błędu gry dla trzech testów (E, W, E); gra/src nietknięte.

## Zmiany (commit) — allowlista
- gra/tools/newgame-adv-apply-btn-test.cjs — tylko komentarz (zarzut 2).
- dyspozycje/autobot/runs/R-WEB-TESTDEBT-WIZARD-3-RED-TESTS-DIAG-Q1/30-obrona-claude.md — ten raport.
- Testy live nadpisują śledzone PNG w runs/R-WEB-NEWGAME-ADV-APPLY-BTN-Q1/evidence/; zmiany przywrócone `git checkout`, nie są w commicie.
- gra/src, gra/data: 0 zmian.

## Pozostałe testy kreatora (newgame-*, wizard*)
Nie uruchamiane baza vs kandydat w tej obronie. Kandydat nie zmienia gra/src ani helperów (_chrome-path.cjs bez zmian), więc regresji z konstrukcji nie ma. NIE ZMIERZONO.

## UWAGI-DLA-ORKIESTRATORA
- Wspólny fallback launchera dla pozostałych ~44 testów live pozostaje osobnym tematem (sekcja 10 Operatora); nie dotykano.
- Testy live zapisują PNG do śledzonych katalogów runs/*/evidence; warto przekierować zrzuty poza repo.

BLOKADY: brak
RUNDY: 2/5 (obrona r1)
NASTĘPNY KROK: Final Control (Sonnet) na 30-obrona-claude.md i kandydacie
DEPLOY/PUSH: NIE WYKONANO
