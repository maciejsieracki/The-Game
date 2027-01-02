STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-JEZYK-DLUG-DZIALY-20270101
GOAL: Ocena rundy 2 (commit aa23171578, gałąź claude-wip/d5-jddz) względem dispatchu (K1–K3) i dopisków orkiestratora: odtwarzalność skryptu, sumy, części U09, zakres allowlisty, bramka języka, uzasadnienie przypisań działów.
ZMIANY/COMMIT: brak zmian przez Evaluatora (nie poprawiano kodu, nie commitowano). Oceniany zakres: `git diff b2830a7fef aa23171578` = 5 plików, wszystkie w katalogu runu (`00-dispatch.md`, `10-operator-r1.md`, `12-obrona-r1.md`, `14-operator-r2.md`, `d5-dzialy.sh`). Allowlista zachowana. Poza katalogiem runu: brak zmian. `gra/` nietknięte. Świeży worktree oceny `/tmp/claude-0/s/978716030049/scratchpad/eval-ZYK-DLUG-DZIALY-20270101-r2` (detached na aa23171578) usunięto po ocenie.
TESTY:
- `bash dyspozycje/autobot/runs/R-CLAUDE-D5-JEZYK-DLUG-DZIALY-20270101/d5-dzialy.sh` z korzenia świeżego worktree: rc 0; dwa `CHECK OK` (suma działów 29582 = suma bramki; części U09 rozłączne, każda ≤ 400). Liczby zgodne z raportem r2: D1 142, D2 14, D3 590, D4 25, D5 15617, D6 13194; sporne 6257; default rule 15413 (poza src/ui 8036, w src/ui 7377); heurystyka 208; katalog/DZIALY 19; U09-a 284 / U09-b 284 / U09-c 283 = 851.
- Rozłączność U09: zakresy 3–1645, 1657–3160, 3161–4432, bez nachodzenia.
- `git diff --check b2830a7fef aa23171578`: rc 0.
- Bramka języka `node tools/i18n/check-new-code-en.mjs --base b2830a7fef --head aa23171578 --mode error`: rc 0, `0 hit(s); 0 in-scope added line(s) in 0 file(s)`. Wynik jest pusty, bo skrypt `.sh` i pliki `.md` w katalogu `dyspozycje/` są poza zakresem bramki; K3 „bramka 0” jest spełnione tylko formalnie.
- Ręczna kontrola języka skryptu: brak polskich znaków diakrytycznych w komentarzach i komunikatach; polskie tokeny pozostają tylko w literałach parsujących format raportu bramki (linie 57, 60–61, 77: `trafienie`, `trafienia`, `ostrzezenia`) oraz w identyfikatorach działów drukowanych na wyjściu.
- Sprawdzenie 3D: pliki z identyfikatorami 3D/kamery w `src/ui`, `src/controller`, `src/viewmodel`, które mają trafienia D5: `ui/entityCards/renderer.ts` 289, `controller/bridgeTypes.ts` 114, `controller/turnEvents.ts` 46, `controller/siegeEnd.test.mjs` 34, `controller/commands.ts` 31, `controller/cityAttack.test.mjs` 14, `controller/cityPick.test.mjs` 1 = 529 (zgodne z sekcją 6 skryptu). Pozostałe 25 plików z identyfikatorami 3D nie ma trafień.
BLOKADY: brak blokad technicznych. Wada merytoryczna (ustalenia 1–2) wymaga poprawki w Obronie.
RUNDY: 2/10
NASTĘPNY KROK: Obrona, runda 3: poprawki ustaleń 1–2 w `10-operator-r1.md` (sekcja 3 i 5) oraz w `d5-dzialy.sh`; potem Evaluator rundy 3 na nowym SHA.
DEPLOY/PUSH: NIE WYKONANO

## Ustalenia

1. [important] `10-operator-r1.md:56` (Wniosek sekcji 3) twierdzi, że z 8348 reszta „to narzędzia, CI i i18n”, czyli zakres D5 z DZIALY. To nieprawda dla części reguły domyślnej poza `tools/`, `.github/` i `dom-harness`: `src-tauri/frontend-v2/src/controller` 948 trafień, `src-tauri/frontend-v2/src/viewmodel` 216, pliki `src-tauri/frontend-v2/src/*.ts` (main*, viewRefresh, newGameWizard 196 i inne) 236, `src-tauri/frontend-v2/src/rendering` 25 (łącznie około 1425 trafień) to kod aplikacji frontu, nie narzędzia, CI ani i18n. DZIALY.md (D5) wymienia tylko „i18n frontu” i „locales/**”, a D2 obejmuje w froncie wyłącznie wywołania 3D. Zgodnie z K1 („każdy przypisany katalog ma uzasadnienie… sporne oznaczone jako sporne, nie zgadywane”) te katalogi nie mają uzasadnienia z katalogu ani z treści i są przypisane przez eliminację. Oczekiwana poprawka: (a) poprawić zdanie Wniosku; (b) w `d5-dzialy.sh` (funkcja `dept_of`, przed wzorcem `*)`, linie 27–54) dodać wzorce dla `src-tauri/frontend-v2/src/controller/*`, `src-tauri/frontend-v2/src/viewmodel/*` i `src-tauri/frontend-v2/src/*.ts` ze statusem `disputed` (decyzja właściciela, czy to D5 „i18n frontu”, czy D2/D3); (c) dopisać te pozycje do sekcji 5 raportu r1 z liczbami; (d) `src-tauri/frontend-v2/src/ui/**` (7377) zostawić w D5 tylko z jawnym uzasadnieniem (UI strings z polskimi znakami, 229 plików) albo też oznaczyć jako sporne, i wskazać to uzasadnienie w raporcie.

2. [nit] Sporne oznaczone nie wszędzie: 529 trafień w siedmiu plikach z identyfikatorami 3D (`d5-dzialy.sh:159–161`, sekcja 6 skryptu) ma w tabeli klasyfikacji status `default rule` (`d5-dzialy.sh:115–116` i linia z `D5 hits by department and status`: 15413 default rule). Są ujęte tylko w osobnej liście sekcji 6. Oczekiwana poprawka: w `dept_of` (lub przez dodatkowy krok po klasyfikacji na liście `3d-files.txt`) oznaczyć te pliki jako `disputed`. Wtedy spodziewany wynik: disputed 6786 (6257 + 529), default rule 14884 (15413 − 529), a suma działów bez zmian (29582). Raport r3 powinien podać te liczby zmierzone, nie wyliczone z głowy.

3. [nit, bez poprawki wymaganej] Bramka języka dla K3 daje 0 trafień, ale tylko dlatego, że zakres jest pusty (0 plików w zakresie). Język skryptu wymaga więc kontroli ręcznej, którą operator wykonał poprawnie (patrz TESTY). Nazwy działów drukowane przez skrypt (`CI-NARZEDZIA-I18N`, `ROZGRYWKA`, `OKNO`, `SILNIK-DTO`, `MAPGEN`) oraz nazwa `uruchom-mape.sh` zostają po polsku jako identyfikatory z DZIALY.md; operator zgłosił to jako residuum do decyzji orkiestratora. Nie jest to naruszenie K3 w brzmieniu „skrypt i komentarze po angielsku”.

## Zgodność z kryteriami

- K1: skrypt odtwarzalny i zgodny z sumami (spełnione). Uzasadnienie przypisań: spełnione dla statusów `catalog/DZIALY`, `heuristic`, `disputed` (z wyjątkiem ustalenia 2); NIE spełnione dla reguły domyślnej poza tools/CI/harness/i18n (ustalenie 1).
- K2: spełnione (851 = 284 + 284 + 283, każda część ≤ 400, zakresy linii rozłączne).
- K3: zmiany tylko w katalogu runu (spełnione); `git diff --check` czysty; bramka 0 formalnie (ustalenie 3).
- Dopisek „sprawdzić trafienia reguły domyślnej (ok. 8348)”: liczba 8348 zgadza się z arytmetyką (21897 − 6172 − 7377); klasyfikacja tych trafień jest niepełna (ustalenie 1).
