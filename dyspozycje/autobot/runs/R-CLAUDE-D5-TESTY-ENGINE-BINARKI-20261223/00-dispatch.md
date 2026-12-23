# 00-dispatch — R-CLAUDE-D5-TESTY-ENGINE-BINARKI-20261223

TEMAT: R-CLAUDE-D5-TESTY-ENGINE-BINARKI-20261223 (niezmienne przez wszystkie rundy)
RUNDA: 1/5
DATA: 2026-12-23
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/high (rejestr, sekcja D5)
BAZA: 3c1077c6163caf90c821580ccd007b2bcd585e2d
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-testy-engine-binarki, gałąź claude-wip/d5-testy-engine-binarki

## WYZWALACZ
PILNY przydział orkiestratora 2026-12-23 09:54 UTC: D5-24.

## STAN PRZED
rust-port/engine/tests/ ma 600–601 plików *.rs, każdy to osobna binarka: osobna kompilacja, linkowanie i miejsce na dysku. Pełny cargo test silnika trwa 60–75 min (dane D6). Rozpoznanie działu: 372 pliki używają include_str!/include_bytes! (ścieżki względem pliku), 158 ma #[path], 160 ma mod, 14 CARGO_MANIFEST_DIR/BIN_EXE, 37 stan statyczny, 11 atrybuty wewnętrzne #![...], 1 zmienia stan procesu (env/cwd/hook). rust-engine.yml woła osobno „--test parity_suite” (Linux i Windows). Najwolniejsze binarki pod obciążeniem: 310, 309, 192 i 188 s.

## GOAL
Pełny zestaw testów silnika buduje się i biegnie w kilku–kilkunastu binarkach, z tą samą listą testów i asercji, wyraźnie szybciej niż przed zmianą.

## ROZWIĄZANIE ZALECANE (odstępstwo wymaga uzasadnienia w raporcie)
Pliki testów ZOSTAJĄ na miejscu, bez zmian treści: autotests = false w Cargo.toml, sekcje [[test]] dla grup, a plik główny grupy (np. tests/suites/<grupa>.rs) włącza je przez #[path = "../<plik>.rs"] mod <plik>;. Ścieżki include_str! i #[path] pozostają poprawne, a równoległe zmiany D6 w tych plikach nie kolidują. Pliki główne grup generuje skrypt.

## KRYTERIA KOŃCA — binarne
K1. PRZED: pełna lista testów (cargo test -- --list dla wszystkich targetów testowych), liczba testów, ignored, liczba binarek, czas kompilacji i czas biegu (ściana i CPU), rozmiar target. Zapis skrócony w runs/ (posortowana lista spakowana lub sha256 + liczby na plik).
K2. PO: lista testów identyczna po zamianie prefiksu modułu na nazwę dawnej binarki (porównanie skryptem, 0 różnic); te same ignored; zero usuniętych, dodanych i osłabionych testów; treść plików testów bez zmian poza wyjątkami wymienionymi z powodem.
K3. Wszystkie testy PO mają ten sam wynik co PRZED. Znany czerwony: edge_tax_for_work_amount_bitexact, jeśli nadal czerwony na bazie i danym rustc.
K4. Stan współdzielony: testy zmieniające stan procesu, liczniki globalne lub zależne od wątków zidentyfikowane i zostawione w osobnych binarkach; dowód 3 kolejnych zielonych biegów pełnego zestawu lub grup z ryzykiem.
K5. parity_suite pozostaje osobnym targetem o tej samej nazwie. Inne nazwy targetów używane w workflow, skryptach i dokumentach sprawdzone. README lub komentarz: jak uruchomić testy jednego dawnego pliku (filtr modułu).
K6. Strażnik: nowy plik tests/*.rs, którego nie ma w żadnej grupie, czerwieni zestaw z czytelnym komunikatem i poleceniem naprawy (generator). Test strażnika w obie strony. Bez niego nowe testy D3/D4/D6 zniknęłyby po cichu.
K7. Czas i dysk PO w tych samych warunkach co PRZED: cel co najmniej 3× krótsza kompilacja od zera i mniejszy target; bieg nie wolniejszy. Podać też skutek uboczny: koszt przebudowy po zmianie jednego pliku testu; liczbę grup dobrać do tego pomiaru.
K8. cargo fmt --check i clippy --all-targets -D warnings zielone; działa na rustc MSRV crate'u, jeśli jest zadeklarowany. Ścieżki działają na Windows (bez dowiązań, bez różnic wielkości liter).
K9. (dział, po rebase i pushu -fc) przebieg rust-engine na gałęzi: Linux i Windows, czas względem poprzednich 38/53 min dla „All engine targets”.

## ALLOWLISTA
rust-port/engine/Cargo.toml (tylko autotests i [[test]]), nowe pliki rust-port/engine/tests/suites/**, generator i strażnik w rust-port/engine/tests/ lub tools/, rust-port/engine/README lub komentarz, katalog runs/ tematu. Zmiana istniejącego pliku testu tylko gdy inaczej się nie skompiluje, z listą i powodem. rust-port/engine/src/** i .github/** bez zmian (potrzebna zmiana workflow → kandydat).

## BRAMKI
K2–K8, git diff --check, zakres = allowlista. Dysk: maszyna wspólna, wolne ok. 35 GB; przed pomiarem PRZED sprawdź df, target usuwaj po każdej bramce, poniżej 8 GB przerwij i zgłoś INFRA. Ciężkie polecenia uruchamiaj w tle z logiem, nie blokuj jednej komendy ponad 10 min.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
„Tyle samo testów” to nie dowód: porównaj nazwy. Zielony bieg grupy nie dowodzi, że każdy plik jest włączony. Zakaz #[ignore], zakaz pomijania wolnych testów, zakaz podawania czasów z opisu tematu jako pomiaru.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 5 rundach LIMIT-5-EXCEEDED.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Decyzja produktowa lub zmiana progu → DECISION_REQUIRED. Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout.
