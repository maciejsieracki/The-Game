STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-SEJW-STAN-MAPY-20261231
GOAL: Poz. 155: round-trip stanu mapy po turach (złoża, era złóż, wioski, barbarzyńcy) przez zapis i odczyt; stary sejw bez tych pól wczytuje się z domyślnymi. Zakres runda 2 (wariant B, dopisek D5): obozy i auto-eksploracja poza K1.
ZMIANY/COMMIT: Stan badany: 25d5a3fa7b (gałąź claude-wip/d5-sejw). Baza 6d91bd9568 (merge-base potwierdzony). Commity tematu: 4de745297c, 123a575152, 37b060a4a4, 81601c8fc1, 4c06d9e040, b052919f6c, 25d5a3fa7b. Zakres diff względem bazy: 5 plików, 383+ / 1-. Kod testów: tylko rust-port/engine/tests/p4_save_load_bridge.rs (+171 / -1), reszta to katalog runu. Allowlista (rust-port/engine/tests/**, katalog runu) zachowana. src/ i gra/ nietknięte (git diff --stat). Ta runda nie commituje, nie pushuje, nie merguje. Moja mutacja w src/domain/playable.rs została cofnięta z kopii zapasowej (cmp: identyczny); worktree weryfikacyjne usunięte.
TESTY:
- cargo +1.100.1 test --locked --test p4_save_load_bridge: 67 passed, 0 failed, 1 ignored (unit_auto_explore_flag_survives_save, powód w #[ignore]). Czas: real 4m08s, user 6m04s (kompilacja w tym przebiegu).
- cargo +1.100.1 test --locked --test p4_save_load_bridge -- --ignored: FAILED, panic tests/p4_save_load_bridge.rs:1333:5 (potwierdza zarzut 1: numer 1333, nie 1340).
- cargo +1.100.1 test --locked --test suite_guard: 36 passed, 0 failed.
- cargo +1.100.1 clippy --locked --test p4_save_load_bridge -- -D warnings: exit 0.
- cargo +1.100.1 fmt --check (rust-port/engine): exit 0.
- python3 tests/suites/generate.py --check (rust-port/engine): OK, exit 0.
- git diff --check 6d91bd9568..25d5a3fa7b: exit 0, bez wyjścia.
- node tools/i18n/check-new-code-en.mjs --mode error --base 6d91bd9568 --fallback-base origin/main --own-branch claude-wip/d5-sejw: exit 0, 0 hit, 0 warning, 170 dodanych linii w 1 pliku.
- Mutacja K3: w src/domain/playable.rs pole deposit_min_era dostało #[serde(default, skip_serializing)] (zamiast skip_serializing_if = Option::is_none). cargo test --locked --test p4_save_load_bridge zloza: FAILED, panic :1254:5. Po przywróceniu pliku testy wróciły do stanu zielonego (poza ignorowanym).
BLOKADY: brak blokad procesu. Odstępstwo od GOAL i K1 w 00-dispatch (obozy i auto-eksploracja nie są mierzone przez K1) jest jawnie objęte dopiskiem D5 wariant B i opisane w komentarzu testu (p4_save_load_bridge.rs:1174-1181). Luka silnika (autoExplore, obozy) pozostaje otwarta i ma naprawę w dziale D6, poza tym tematem.
RUNDY: 2/10
NASTĘPNY KROK: integracja orkiestratora (poza Final Control). Zarzuty 1 i 4 wymagają zgodności tekstu raportu Operatora z kodem (patrz niżej).
DEPLOY/PUSH: NIE WYKONANO

## Tabela kryteriów końca (K1 z dispatchu, K2-K4, dopiski rund)

| kryterium | pomiar (polecenie i wynik) | wynik |
|---|---|---|
| K1: zapis -> odczyt po N turach daje identyczny stan każdej części, osobne asercje, niepuste dane (złoża, era, wioski, barbarzyńca) | cargo +1.100.1 test --locked --test p4_save_load_bridge zloza_era_...: ok; asercje w p4_save_load_bridge.rs:1254-1260 (pełna równość przed/po), :1263-1295 (złoża=3, era 2 dla żelaza, złoże bez ery dla złota, wioski=2, barbarzyńca i jego jednostka, zapis->odczyt->zapis punkt stały) | spełnione |
| K2: stary sejw bez pól wczytuje się z domyślnymi | cargo test ... zapis_sprzed_pol_mapy_laduje_sie_z_pustymi_polami: ok (usunięte map.features, oczekiwany stan z Default) | spełnione |
| K3: mutacja (pole pominięte w zapisie) czerwieni | mutacja deposit_min_era (skip_serializing) -> FAILED :1254:5; plik przywrócony i zweryfikowany cmp | spełnione |
| K4a: clippy 1.100.1 | cargo +1.100.1 clippy --locked --test p4_save_load_bridge -- -D warnings: exit 0 (zakres: target testu p4, nie cały workspace) | spełnione (w zakresie zmienionego targetu) |
| K4b: fmt 1.100.1 | cargo +1.100.1 fmt --check w rust-port/engine: exit 0 | spełnione |
| K4c: suite_guard | cargo +1.100.1 test --locked --test suite_guard: 36 passed | spełnione |
| K4d: generate --check | python3 tests/suites/generate.py --check: OK | spełnione |
| K4e: git diff --check | git diff --check 6d91bd9568..25d5a3fa7b: pusty wynik, exit 0 | spełnione |
| K4f: check-new-code-en (dopisek D5) | node tools/i18n/check-new-code-en.mjs --mode error --base 6d91bd9568 ...: 0 hit, 0 warning | spełnione |
| Dopisek D5: bez zmian w src/ | git diff --stat 6d91bd9568..25d5a3fa7b: brak src/ | spełnione |
| Dopisek D5: auto-eksploracja poza K1 z #[ignore] i powodem | #[ignore = "D5-155 BLOCK: ..."] przy unit_auto_explore_flag_survives_save; --ignored: FAILED :1333:5 zgodnie z oczekiwaniem | spełnione |
| Dopisek D5: obozy - luka opisana w komentarzu testu | komentarz p4_save_load_bridge.rs:1174-1181 (BarbCamp tylko w barbarians.rs, brak wywołań spawn_camps/tick_camps poza plikiem, brak w stanie i zapisie, naprawa D6) | spełnione |
| Brak naruszeń granic (gra/, push, PR, merge) | git diff --stat: brak gra/; nie wykonano push/merge/PR | spełnione |
| GOAL/K1 w 00-dispatch: obozy i auto-eksploracja w K1 | sprzeczne z dopiskiem D5 (wariant B), które wyłącza je z K1 | niespełnione wprost, ale odstępstwo objęte dopiskiem (patrz zarzut 2) |

Niemierzalne: brak. Czas CPU podano w TESTY (real/user) zgodnie z dispatchem, bez porównania z innymi tematami.

## Orzeczenia per zarzut

1. NAPRAW (zweryfikowane w kodzie, raport nie sprawdzony). Panic jest faktycznie w :1333:5 (assert_eq! zaczyna się w linii 1333, zamykające `);` w :1340), więc odpowiedź 1 jest prawdziwa. Zastrzeżenie: zarzut wymienia nazwę testu flaga_eksploracji_jednostki_przezywa_zapis, a w kodzie na b052919f6c jest unit_auto_explore_flag_survives_save. Sekcja TESTY raportu Operatora ma używać bieżącej nazwy i numeru :1333. Treści raportu nie czytałem, zgodnie z zakazem czytania katalogu raportów, więc poprawki w nim nie potwierdzam.

2. ODDAL. Zakres K1 (złoża, era, wioski, barbarzyńcy) wynika z dopisku D5 (decyzja orkiestratora, wariant B), a odstępstwo od GOAL i K1 jest opisane w sekcji BLOKADY i w 14-operator-r2.md. Treść 00-dispatch należy do orkiestratora i jest poza allowlistą tego tematu, więc jej nie zmieniam. Orkiestrator decyduje, czy redukcja GOAL wymaga osobnej akceptacji właściciela.

3. ODDAL. Zarzut nie wymaga zmiany. Asercja any(owner == BARBARZYNCY) w :1286-1291 jest tylko dodatkowa. Pełna równość assert_eq!(po, expected_after_load(przed.clone())) w :1260 obejmuje units z ich owner_id, a expected_after_load (p4_save_load_bridge.rs:142-152) czyści wyłącznie selected, march_* i capture_events. Barbarzyńca i jego jednostka są więc w porównaniu równości.

4. NAPRAW (wykonane w b052919f6c; lint zweryfikowany: 0 hit, 0 warning). Jedno zastrzeżenie do opisu w odpowiedzi 4: nazwa testu przepisana na angielski to tylko unit_auto_explore_flag_survives_save (:1323). Test zloza_era_zloz_wioski_i_barbarzynca_przezywaja_tury_zapisu (:1244) oraz komunikaty asercji w :1267, :1272, :1284 i :1295 nadal są po polsku. Linter ich nie flaguje, więc bramka przechodzi i nie blokuje integracji. Zalecenie niebłokujące: przy kolejnej okazji przepisać na angielski zgodnie z regułą kodu w języku angielskim albo poprawić opis odpowiedzi.

## Ustalenia do naprawy przed integracją
Brak ustaleń blokujących. Uwagi niebłokujące: punkt 1 (zgodność nazwy testu w sekcji TESTY raportu Operatora) i punkt 4 (polskie identyfikatory i komunikaty w teście :1244-1295 przy opisie "przepisane na angielski").
