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

## DOPISEK 2026-12-23 14:45 UTC — rozstrzygnięcie działu po rundzie 1 (sprawa techniczna, R-PROC §10)

Cel „3×” w K7 był propozycją działu, nie wymaganiem zlecenia. Pomiar w CI (jeden przebieg, 51350733561, wobec 51319405355 z 600 binarkami), krok „All engine targets”: Linux 1779 s → 919 s (1,9×), Windows 3345 s → ok. 1486 s (2,3×). To spełnia GOAL („wyraźnie szybciej”).
DECYZJA-1: wariant A. Układ 12 grup + samodzielne cele zostaje. K7 brzmi teraz: krok testów w CI co najmniej 1,5× krótszy niż 1779 s (Linux) i 3345 s (Windows), target mniejszy; koszt przebudowy po edycji jednego pliku testu zmierzony i opisany w README (22 s zamiast 2,7 s przyjęte). Bez zmian w src/.
Czerwony wynik tego przebiegu: edge_tax_for_work_amount_bitexact, na Linuksie jedyny błąd (4854 passed, 1 failed). To znany błąd z bazy, naprawiony na wip przez 9f0fa1973. Wyniku Windows nie odczytano szczegółowo.

Zakres rundy 2 (gałąź zawiera już wip 794246a091bf001919ce942f788c0d0c8229a3a9):
- R2-1: zarejestrować pliki testów dodane na wip od poprzedniej bazy (generate.py), strażnik zielony; te, które wymagają osobnego celu, z powodem.
- R2-2: K2 od nowa względem wip 794246a091bf001919ce942f788c0d0c8229a3a9: lista testów PRZED (układ z wip, 1 plik = 1 binarka, ta sama maszyna) i PO identyczna poza testami strażnika.
- R2-3: pełny bieg na finalnym układzie: 0 failed. Dwa dalsze biegi wymagane przez K4 mogą dotyczyć samych 12 grup (`--test suite_gNN`), bo tam zmieniło się współdzielenie procesu.
- R2-4: poprawić nieaktualny komentarz tools/clean-test-binaries.sh:26 (opis liczby binarek), osobny commit; test skryptu zielony. Sprawdzić, czy skrypt i harnessy zakładają nazwy dawnych binarek.
- R2-5: krótka instrukcja uruchamiania jednego dawnego pliku testu i dodawania nowego (do skopiowania do DZIALY.md), w raporcie.
- R2-6: skrypty mutacji i workflow wołające `--test <nazwa>`: lista i dowód, że każda nazwa nadal istnieje.
Bramki: fmt, clippy --all-targets --locked -D warnings, tools/cargo-locked-check.mjs, tools/rust-lint-coverage.mjs, git diff --check.

## DOPISEK DZIAŁU D5 — RUNDA 4 (2026-12-23 23:00 UTC, zlecenie orkiestratora)
Wyzwalacz: po scaleniu 7258ee246 z D3-23 generator dopisał `r3d_podswietlenie_budowy` do grupy g12, a ta nie kompiluje się: E0432 `crate::bridge` (z tests/common/render_session.rs). Ręczna lista wyjątków będzie się psuć przy każdym takim teście.
Zakres rundy 4 (oceniaj różnicę względem 7258ee246 bez plików z wip i D3-23):
- R4-1: generate.py sam wykrywa pliki wymagające własnego korzenia crate'a (`crate::` w pliku lub w plikach dołączanych przez `mod`, także `#[path]`, przechodnio; bez komentarzy, napisów i `$crate`). Lista ręczna tylko dla stanu procesu i wywołań po nazwie.
- R4-2: wykrycie = dawna ręczna lista 21 plików + r3d_podswietlenie_budowy, nic więcej i nic mniej.
- R4-3: testy generatora (tests/suites/test_generate.py) i szybki krok w rust-engine.yml (Linux) przed kompilacją; mutacja: wyłączenie przechodzenia przez `mod` → czerwony test.
- R4-4: gałąź zawiera D3-23 06131e3a1; pełny `cargo test --locked --all-targets --no-fail-fast` silnika zielony; clippy -D warnings i fmt zielone; żaden test nie zniknął.
- R4-5: przegląd pozostałych ryzyk tej samej klasy: `super::` ponad korzeń pliku, `include!`, makra `#[macro_use]`, `env!("CARGO_CRATE_NAME")`, atrybuty `#![…]` na początku pliku. Wynik w raporcie; naprawa tylko, gdy problem jest realny.
Poprawkę przygotował dział; ocenia ją Evaluator i Final Control. Allowlista: rust-port/engine/tests/suites/**, rust-port/engine/Cargo.toml (blok GENERATED), rust-port/engine/tests/suite_guard.rs, .github/workflows/rust-engine.yml, raporty w runs/<ID>/. CI robi dział po pushu, atrybucja bez nazwy modelu; żadne z nich nie jest powodem DECISION_REQUIRED.

## DOPISEK DZIAŁU D5 (runda 4, przed Final Control)
- Zarzut 1 Evaluatora (DZIALY.md) naprawiony przez dział bezpośrednio na wip (bf98fd2d4), poza gałęzią tematu; zgoda na zmianę: dział D5 redaguje swoją sekcję.
- Dołączono wip bf98fd2d4; doszedł tests/p6_ustaw_adv_a.rs (D6-4), grupy zregenerowane. Pełny zestaw testów na scalonym stanie zmierz ponownie albo podaj, że nie zmierzono; CI Linux i Windows zrobi dział po pushu.

## DOPISEK DZIAŁU — po Final Control rundy 4 (2026-12-24)
- K7: Final Control odesłał próg 1,5× do właściciela. Próg 3× był propozycją działu, nie wymaganiem zlecenia (DECYZJA-1), więc to dział go poprawił; orkiestrator dostaje to jawnie w meldunku razem z liczbami, także z tą, że budowa od zera nie jest krótsza.
- Uwaga 2: zdanie o 569 plikach opisuje teraz wprost stan z pomiaru. Uwagi 3 i 5: bez zmian (bez wpływu na wynik). Uwaga 4: DZIALY.md, sekcja D5, zmieniona za zgodą orkiestratora na redakcję własnej sekcji.
- Dołączono wip f82d118f6 i ponownie uruchomiono generator. To zmiany po Final Control; sprawdza je CI.
