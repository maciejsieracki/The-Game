# R-CLAUDE-D6-DATA-REPIN-JEDNOSTKI-20261223 — Evaluator, runda 4/5

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D6-DATA-REPIN-JEDNOSTKI-20261223
GOAL: dane jednostek silnika = pin web 07d2fbd72 (units.json bajt w bajt, dane pochodne i wektory z generatorów uruchomionych na pinie), kryteria K1–K6 z dispatchu i dopisków rund 2–4.
ZMIANY/COMMIT: oceniany commit 15a60a7d65ba6a41fa7ae0ed37910545c11784f4 (gałąź claude-wip/d6-repin-jednostki). Zakres względem ostatniego dołączonego wip 582e412d8: 40 plików, wszystkie w allowliście tematu (units.json; derived: unit-food, unit-gold-costs, unit-gold-states, unit-stock-costs; src/domain/ai_turn_purchase.rs tylko komentarze nagłówka; tests/**: data_compliance.rs, data_units_combat.rs, recruitment.rs, p6_repin_jednostki.rs (nowy), p6_tura_ai_d_purchase_gen.ts, wektory q3/q5/q6/empirefood/web-vectors/purchase-vectors/unit_price, suites/README.md i g09–g12 (wynik generatora); runs/ tematu). Brak zmian w gra/, WERSJE.md, ZADANIA-DZIALOW. git diff --check czysto. Evaluator niczego nie zmienił ani nie commitował; własny worktree i katalog target usunięte.

## Pomiary kryteriów

- K1 (tabela stara → pin): obecna w 10-operator-r1.md (sekcja PRZED). Wartości bazy sprawdzone: Falanga meleeAttack 5, meleeDefence 10, piercing 2, fieldPower 52.5, Bonus vs Spearman 0; Procarz fieldPower 12; Konnica i Jeździec chiński w epoce Brąz (pieniądz 11/14). Spełnione.
- K2 (units.json = pin bajt w bajt): `git show 07d2fbd72:gra/data/units.json | cmp - rust-port/engine/data/units.json` — IDENTYCZNE. Spełnione.
- K3 (derived zależne od jednostek, generowane z pinu): Evaluator uruchomił na `git archive 07d2fbd72 gra` generatory gen-round4.mjs, gen-work-gold.mjs i gen-web.mjs. Wyniki: unit-food, unit-gold-states, unit-gold-costs, unit-stock-costs strukturalnie identyczne z plikami w repo. Różnica tylko w tekstowych polach meta (zrodlo, pin_web), które w repo opisują źródło ręcznie; generator zapisuje etykiety edb8fb56. Spełnione co do danych.
- K4 (wektory z generatorów na pinie):
  - q5, q6, empirefood: regen-ekonomia-r3.sh uruchomiony poza repo (SCRATCH i ESB poza repo). Odtworzony hybrid2 = 9d8d4d7a9ba756aeed0ca74c2c8dbe280c63782e. Wyniki PIN: sha256 identyczne z plikami w repo. Wyniki KONTROLA: identyczne z plikami sprzed zmiany (582e412d8), różnica tylko w polu pin. Różnice PIN względem KONTROLI wynikają z jednostek: potwierdza to pomiar wariantu mieszanego Operatora r3 i FC r3 (MIX == PIN bajt w bajt); Evaluator nie powtórzył rozbicia różnic na poszczególne pola.
  - q3 (pin 23dd158e): generator gen-q3-pin23dd-kopia-z-tools.mjs; wariant PIN (units z 07d2fbd72 przez patch_units.py) = repo bajt w bajt; wariant KONTROLA = plik sprzed zmiany (0 różnic strukturalnych). Jedyna różnica PIN vs KONTROLA: unitTable Konnica i Jeździec chiński 6↔12.
  - unit_table_0..5 q5 i q6: zgodne z repo.
  - purchase-vectors.json, unit_price.json, web-vectors.json: nie powtórzone przez Evaluatora (koszt); FC r3 zmierzył je jako identyczne z generatorem na pinie, a zmiany są ograniczone do wierszy Konnica i Jeździec chiński (unit_price: wiersze [8] i [14] ×2; web-vectors: dataFnv.units, strip, node 22.22→22.24).
  Spełnione dla zmierzonych wektorów; zarzut 3 rozstrzygnięty dopiskiem rundy 4 (pkt 1), bez decyzji człowieka.
- K5 (test statystyk Falangi i GetFieldPower, czerwony na bazie):
  - Zielony na danych bieżących: pin_falanga_combat_stats_match_web_pin, pin_field_power_cache_matches_pin_values, pin_field_power_formula_matches_cache, pin_horse_units_moved_to_iron_era, units_count_is_pin_count, pin_get_field_power_command_matches_pin_values (EngineCommand::GetFieldPower przez most, Falanga 58.5 i Procarz 16.0, bez weterana).
  - Czerwony na danych bazy (97671f26c), statycznie: Falanga meleeAttack 5 ≠ 7, fieldPower 52.5 ≠ 58.5; Procarz fieldPower 12 ≠ 16; Konnica w epoce Brąz ≠ Żelazo. Dynamicznie czerwony wg Operatora r4 (5/5); Evaluator nie powtórzył przebiegu na bazie.
  Spełnione (zakres GetFieldPower: patrz ustalenie 4).
- K6 (komentarze o starym pinie danych jednostek): ai_turn_purchase.rs:25–33 zaktualizowany do 07d2fbd72; data_units_combat.rs:41–46 zaktualizowany; recruitment.rs:28–30 zaktualizowany (treść po polsku, ustalenie 1); p6_tura_ai_d_purchase_gen.ts:12–14 zaktualizowany; data_compliance.rs:838 „N2 = 122”. Przeliczenie tabeli RT_PINNED_NORMALIZATIONS (29 wierszy): N1 = 1202, N2 = 122. Spełnione. Pozostałe wzmianki „edb8fb56”/„91dc998a” w src/ dotyczą pinów innych modułów, nie danych jednostek.

## Bramki (Evaluator, CARGO_BUILD_JOBS=2, CARGO_INCREMENTAL=0, debug wyłączone)

- cargo test --locked --no-fail-fast (rust-port/engine, toolchain domyślny 1.97.0): EXIT 0, 52 binarki, passed 5760, failed 0, ignored 8. Zielone m.in. p6_repin_jednostki (wszystkie pin_* i GetFieldPower), p6_adv_q5_tick (2), p6_adv_q6_wire (2), p6_empirefood_e2e (2) — czerwone w rundzie 3, bez zmiany asercji.
- cargo +1.100.1 clippy --locked --all-targets -- -D warnings: EXIT 0.
- cargo fmt --all -- --check: EXIT 0 na 1.97.0 i 1.100.1.
- cargo +1.88 check --locked (kod silnika, MSRV, bez --tests): EXIT 0.
- node tools/msrv-spojnosc.mjs i node --test tools/msrv-spojnosc.test.mjs: OK, 24/24.
- python3 tests/suites/generate.py --check: OK.
- git diff --check 582e412d8 HEAD: czysto.
- node tools/i18n/check-new-code-en.mjs --mode error --base 97671f26c: 0 blokad, 8 ostrzeżeń (ustalenie 2).
- node tools/bramki-przed-push.mjs --base 582e412d8: kod 0. Zielone: git-diff-check, i18n-kod-en, bridge-contract-engine, engine-inputs-clippy. Nie uruchomiono długich bramek (bridge-contract-cjs, engine-clippy, engine-testy, client-clippy, src-tauri-clippy oraz bramki tylko CI); pełny test i clippy silnika wykonane osobno powyżej.

## Ustalenia

1. Polskie komentarze w liniach dodanych przez temat, `rust-port/engine/tests/recruitment.rs:28–30` (m.in. „Epoka Zelazo”, „wczesniej Braz x2”, „Surowiec Braz”, „Utrzymanie surowiec Braz”, „Zrodlo”). Dopisek rundy 4 (KOD PO ANGIELSKU) wymaga angielskich komentarzy we wszystkich liniach tematu, także w poprzednich rundach. Poprawka: przetłumaczyć na angielski bez zmiany liczb i odwołań do plików, np. „Konnica is in the Iron era (x4, previously Bronze x2). Stock Bronze 25 -> 100 ...”. Gdy kolejny Evaluator zmierzy checker, ostrzeżenie dla recruitment.rs:28 ma zniknąć.
2. Polskie nazwy gry w kodzie i komentarzach bez markera `i18n-allow` (dopisek rundy 4: „Polskie dane gry w kodzie: dopisek i18n-allow w linii albo wpis w tools/i18n/kod-en-dopuszczenia.tsv”): `rust-port/engine/tests/p6_repin_jednostki.rs:32` („Procarz”), `:34` („Procarz (Huaracoc)”), `:66` i `:115` („Sztuka wojenna”), `:118` („Konnica”), `:182` („Procarz”); komentarze z „Jezdziec chinski”: `rust-port/engine/src/domain/ai_turn_purchase.rs:29`, `rust-port/engine/tests/data_units_combat.rs:44`, `rust-port/engine/tests/p6_tura_ai_d_purchase_gen.ts:14`. Poprawka: dopisać `i18n-allow: game unit name` (lub `game tech name`) w liniach kodu albo wpisy do kod-en-dopuszczenia.tsv; w komentarzach użyć angielskiego opisu z nazwą w nawiasie. Nazwy identyfikatorów z ID tematu (p6_repin_jednostki, REPIN-DATA-JEDNOSTKI) zostają: dispatch je wymaga.
3. Raport Operatora `22-operator-r4.md` podaje STATUS DECISION_REQUIRED i w BLOKADACH „zarzut 3 do decyzji człowieka”. Dopisek rundy 4 (pkt 1) rozstrzyga zarzut 3 bez decyzji człowieka, a pola pin wektorów pochodzą z generatora. Poprawka w raporcie kolejnego etapu: status i BLOKADY zgodne z dopiskiem.
4. (uwaga, nie blokuje) Zakres K5: GetFieldPower sprawdzany dla 2 z 9 jednostek ze zmienionym fieldPower (Falanga, Procarz), zgodnie z ustaleniem FC r3 pkt 1. Pozostałe 7 (Łucznik, Procarz (Huaracoc), Łucznik egipski, nubijski, sumeryjski, akadyjski, asyryjski) pokrywają tylko pin_field_power_cache_matches_pin_values i pin_field_power_formula_matches_cache. Świadome zawężenie można opisać w raporcie albo rozszerzyć pętlę, jeśli most obsługuje te typy.
5. (uwaga, decyzja dispatchu) Pola `pin`: q3 = 23dd158e; q5, q6, empirefood = 9d8d4d7a9ba756aeed0ca74c2c8dbe280c63782e. Ten ostatni to commit odtwarzany skryptem z drzewa 1ec5ddd3; nie występuje w historii repo (ustalenie FC r3). Skrypt odtwarza hash, więc wynik jest powtarzalny. Zgodnie z dopiskiem rundy 4 akceptowane; przy D6-67 (econ-params) wektory trzeba regenerować.
6. (uwaga) Metadane derived: pola meta.zrodlo i meta.pin_web w czterech plikach są opisem napisanym ręcznie (07d2fbd72), a generator zapisuje etykiety edb8fb56. Dane są identyczne z wyjściem generatora na pinie. Pole `pin` w web-vectors.json pozostaje „edb8fb56” (stała generatora, opisana w raportach 10 i 14).
7. (uwaga) Nie powtórzone przez Evaluatora: generatory purchase-vectors, p6_tura_ai_d unit_price i gen-p61d web-vectors. Opiera się to na pomiarze FC r3 (identyczne z generatorem na pinie).

## Blokady

Brak blokad technicznych. Ustalenia 1 i 2 są poprawkami w zakresie tematu (defenseNeeded), nie wadami danych ani bramek.

RUNDY: 4/5 (ocena Evaluatora, runda 4).
NASTĘPNY KROK: Obrona lub Operator: poprawki ustaleń 1–3 na tym samym ID i gałęzi (bez zmian danych i wektorów); następnie Final Control. Bez poprawki ustaleń 1 i 2 checker i18n-kod-en nadal przechodzi (0 blokad), więc to nie jest bramka zamykająca temat.
DEPLOY/PUSH: NIE WYKONANO
