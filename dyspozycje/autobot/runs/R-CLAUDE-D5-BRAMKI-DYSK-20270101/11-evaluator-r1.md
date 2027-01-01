# 11-evaluator-r1 — R-CLAUDE-D5-BRAMKI-DYSK-20270101

STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-BRAMKI-DYSK-20270101
GOAL: Poz. 199: zużycie dysku przez bramki przed pushem (cargo target, node_modules, katalogi /tmp/civ-*): pomiar i automatyczne sprzątanie wyłącznie własnych plików.
OCENIANY COMMIT: 59882c79136ac207556a1edac5411d73a2b4a64a (claude-wip/d5-bdsk), baza 8169b5f0f6262c7afaf6280d424fcf587de79fec

## ZMIANY/COMMIT

Diff względem bazy (6 plików, +342/−11; raport operatora `10-operator-r1.md` dodatkowo w commicie):
- `tools/sprzatanie-biegu.mjs` (nowy) — createRunTracker, installAbortCleanup, measureBytes. Przeczytany w całości.
- `tools/sprzatanie-biegu.test.mjs` (nowy) — 8 testów, w tym kontrola negatywna.
- `tools/bramki-przed-push.mjs`, `tools/bramki-dlugie.mjs`, `tools/gpu3d-filtr.mjs` — podłączenie trackera i handlerów przerwania.

Allowlista `tools/**` jest zachowana: zmiany są wyłącznie w `tools/`. Dispatch i raport operatora są w katalogu runu. Nie ma zmian w `gra/`, progach ani wynikach bramek. Zakres diffu mieści się w allowliście.

Przegląd logiki (sceptyczny):
- `cargoTargetProvider` przy `celCargo === null` rejestruje katalog przez `tracker.adopt(createTemp())`; przy podanym `--cel-cargo` nie rejestruje nic i `own=false`. Poprawne.
- `gpu3d-filtr`: katalog tworzony wyłącznie przez `tracker.mkTemp`; przy `--cargo-target` / `CARGO_TARGET_DIR` nic nie jest rejestrowane. Poprawne.
- `installAbortCleanup`: sprzątanie na `exit`, SIGINT, SIGTERM; `uninstall` wyłącza wszystkie trzy. Podwójne wywołanie `cleanup()` jest idempotentne (`registered.pop()` + `lstatOrNull`).
- Brak dopasowywania po wzorcu nazwy — K2 w sensie „nie rusza cudzych katalogów” spełnione dla trzech podłączonych bramek.

## TESTY (mierzone przeze mnie w świeżym worktree `--detach 59882c79`, worktree usunięty po ocenie)

- `node --test tools/sprzatanie-biegu.test.mjs`: 8/8 pass.
- `node --test tools/*.test.mjs`: 810/810 pass, fail 0.
- `node --test tools/i18n/*.test.mjs`: 126/126 pass, fail 0 (razem 936, zgodnie z raportem operatora).
- `git diff --check 8169b5f0 HEAD`: czysto (exit 0).
- `node tools/i18n/check-new-code-en.mjs --mode error --base 8169b5f0f6262c7afaf6280d424fcf587de79fec --head HEAD`: `new-code-en: 0 hit(s); 0 warning(s); 264 in-scope added line(s) in 5 file(s)`. K3 spełnione.
- Stan /tmp w chwili oceny: nowe pozostałości `new-code-en-*` (m.in. `new-code-en-30nYa2`, `-54mecl`, `-5UPvDz`, utworzone 2027-01-01 08:11–08:12) oraz `fixtures-copy-HkwUo7`, `fixtures-repro-ref-cache` — zgodnie z raportem operatora pochodzą spoza biegów tego tematu i nie są zarejestrowane. Nie usuwałem ich (nie są mój zakres).

## BLOKADY

Brak blokad technicznych po stronie oceny. Ustalenia poniżej to wady wobec kryteriów K1/K2.

## RUNDY

1/10. Werdykt FAIL: wada w zakresie tematu (K1, K2), poprawka w tej samej gałęzi i tym samym ID.

## USTALENIA (numerowane; plik:linia, oczekiwana poprawka)

1. K2 — bramka języka nie sprząta po przerwaniu. `tools/i18n/check-new-code-en.mjs` tworzy `new-code-en-*` (raport operatora, BLOKADY pkt 1) i nie ma `installAbortCleanup`. Skutek w tym samym stanie repo: SIGINT/SIGTERM zostawia katalog (w /tmp widać cztery takie katalogi z 2027-01-01 08:11–08:12). Dispatch K2 wymaga, by narzędzie bramek usuwało po sobie wszystko, co utworzyło, także przy przerwaniu. Powód operatora (test L1 kopiuje bramkę samą do klona i bez importu zwraca ERR_MODULE_NOT_FOUND) jest techniczny, a nie zakresowy. Poprawka: w `tools/i18n/check-new-code-en.mjs` podłączyć tracker (mkTemp + installAbortCleanup), a w teście L1 w `tools/bramki-przed-push.test.mjs` (lub `tools/i18n/check-new-code-en.test.mjs`) skopiować obok bramki także `tools/sprzatanie-biegu.mjs`. Alternatywnie, jeśli właściciel zdecyduje inaczej, jawnie zapisać to jako odstępstwo od K2 z decyzją właściciela — nie jako „pozostaje do osobnego tematu” bez decyzji.
   Dowód do dodania: test przerwania bramki językowej (SIGTERM → katalog `new-code-en-*` usunięty) oraz zachowanie testu L1 na zielono.

2. K1 — brak pomiaru rzeczywistego zużycia cargo. Raport operatora (sekcja „Uwaga o pomiarze cargo”) nie uruchomił builda i sprawdził ścieżkę artefaktem 4 MiB. Powołał się na zakaz „długich buildów poniżej 8 GB”, ale sam podał wolne ≈8.46 GiB ≈ 9.08 GB, czyli ponad próg 8 GB — warunek zakazu nie był spełniony. K1 wymaga pomiaru „ile zajmują” i „przed/po w bajtach” dla bramek cargo. Poprawka: uruchomić jedną bramkę cargo (np. `bramki-przed-push --tylko <prefiks>` lub `gpu3d-filtr` na najmniejszym module) z mierzeniem `measureBytes` przed/po i zapisać liczby w raporcie; jeśli wolne miejsce w chwili biegu jest < 8 GB, zapisać to jako powód pominięcia.

3. K1 — niepełny pomiar bramek z fixtures. `tools/fixtures-generatory.mjs` i `tools/fixtures-repro.mjs` tworzą `fixtures-*-*` (asynchroniczne `rm`, brak przerwania), a operator oznaczył je jako „poza zakresem”, bez pomiaru przed/po dla tego biegu. K1 wymaga pomiaru „które bramki i testy tworzą jakie katalogi” — poprawka: w raporcie dopisać przed/po dla tych dwóch narzędzi (bajty i katalogi) oraz jawnie wskazać, czy są objęte zakresem; przy objęciu — podłączyć do trackera analogicznie do pkt 1.

Uwaga nienumerowana (nit, nie blokuje): w `tools/gpu3d-filtr.mjs` import `./sprzatanie-biegu.mjs` wstawiono między `node:fs` a `node:path`; kolejność importów niespójna z resztą pliku.

## NASTĘPNY KROK

Operator (ta sama gałąź, ten sam ID, runda 2/10): pkt 1 i 2 obowiązkowo, pkt 3 jako pomiar lub jawne wyłączenie z zakresu. Potem Evaluator i Final Control zgodnie z obiegiem. Integracja do wip i push wyłącznie po osobnej autoryzacji właściciela.

## DEPLOY/PUSH: NIE WYKONANO
