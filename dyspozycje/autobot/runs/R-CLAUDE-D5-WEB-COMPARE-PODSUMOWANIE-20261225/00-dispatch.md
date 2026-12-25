# 00-dispatch — R-CLAUDE-D5-WEB-COMPARE-PODSUMOWANIE-20261225

TEMAT: R-CLAUDE-D5-WEB-COMPARE-PODSUMOWANIE-20261225 (niezmienne przez wszystkie rundy)
RUNDA: 1/5
DATA: 2026-12-25
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/high (rejestr, sekcja D5)
BAZA: bb0db3cbdd55e58ec0e683d7a8e900f264cf788c
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-podsumowanie, gałąź claude-wip/d5-podsumowanie

## WYZWALACZ
Rejestr D5 poz. 77. Wyniki porównania obrazu web kontra Rust widać tylko w logu (tysiące linii) i w artefakcie (średnio 26 MB). Działy 3D pobierają artefakt, żeby zobaczyć jedną liczbę.

## GOAL
Strona przebiegu na GitHubie pokazuje jedną czytelną tabelę wszystkich scen web_compare z wynikiem medium i high, także gdy krok porównania jest czerwony.

## STAN (sprawdzony przez dział)
- Kroki medium i high w rust-renderer.yml, job web-compare; wyniki w target/web_compare/<medium|high>/<scena>/metrics.json. Artefakt wysyła je z `if: always()`.
- Baza tego tematu zawiera poz. 76 (strażnik listy high).

## KRYTERIA
- S1: skrypt Node bez zależności czyta metrics.json i dopisuje Markdown do $GITHUB_STEP_SUMMARY: scena, maskowany MAE, BAD%, SSIM, najgorszy ROI (nazwa i SSIM), osobno medium i high; sceny poniżej progu i brakujące na górze i wyraźnie oznaczone; jedna linia podsumowania (ile scen, ile czerwonych, najgorsza). Pola weź z prawdziwego metrics.json (artefakt ostatniego przebiegu na wip przez gh api, tylko odczyt; w katalogu tymczasowym), nie z domysłu.
- S2: progi bierz z compare.mjs albo z metrics.json; nie wpisuj ich drugi raz. Jeśli trzeba je zdublować, test pilnuje zgodności.
- S3: krok biegnie po czerwonym porównaniu (`success() || failure()`), nie zmienia wyniku joba: brak danych daje w tabeli „no data” i ostrzeżenie, a błąd skryptu nie zasłania wyniku porównania. Nie może też pokazać „wszystko zielone”, gdy brakuje scen względem oczekiwanej listy.
- S4: rozmiar mieści się w limicie podsumowania GitHuba (1 MiB na krok) przy 100 scenach.
- S5: testy na małych próbkach: komplet zielony, scena czerwona, brak sceny, brak całego katalogu, uszkodzony JSON, scena bez ROI. Mutacja usuwająca oznaczenie brakującej sceny czerwieni.
- S6: przykładowy wynik na prawdziwych danych wklejony do raportu (pierwsze 15 wierszy).
- S7: actionlint, `node --test tools/*.test.mjs tools/i18n/*.test.mjs`, rust-testy-po-lint, check-web-compare-high, mapa bramek, KOD-EN z `--base <BAZA>`, `git diff --check` zielone.

## ALLOWLISTA
.github/workflows/rust-renderer.yml, tools/ (skrypt z testem i próbkami), tools/bramki-przed-push.map.json i jego test, katalog runu. Bez zmian w compare.mjs, run.sh i kodzie renderera (D1). Teksty tabeli i komentarze po angielsku.

## PLAN TESTÓW
S5–S7. web_compare nie uruchamiaj.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Zakaz zgadywania nazw pól: pokaż w raporcie wycinek prawdziwego metrics.json, z którego czyta skrypt.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 5 rundach LIMIT-5-EXCEEDED.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Zanim zgłosisz pytanie lub DECISION_REQUIRED, sprawdź web (pin 07d2fbd72: git show/git grep gra/src, gra/data). Jeśli web rozstrzyga, zrób jak w webie i zapisz w raporcie plik:linia; pytanie „czy jak w webie” jest zakazane, także w uwagach „decyzja człowieka”. DECISION_REQUIRED tylko, gdy web nie rozstrzyga albo sprawa jest spoza gry (limit rund, uprawnienia, środowisko, zmiana progu). Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout.
