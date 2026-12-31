# 16-obrona-r2 — R-CLAUDE-D5-SEJW-STAN-MAPY-20261231

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-SEJW-STAN-MAPY-20261231
GOAL: Poz. 155: zapis -> odczyt sejwu po turach daje identyczny stan złóż, ery złóż, wiosek i barbarzyńców; stary sejw bez tych pól wczytuje się z domyślnymi (K1-K4). Runda 2 wg dopisku D5 (wariant B). Obrona: odpowiedź na zarzuty 1-4 Evaluatora (15-evaluator-r2.md).
ZMIANY/COMMIT: commit `b052919f6c` (`D5-155 sejw: runda 2 obrona (nity 1 i 4 Evaluatora)`) w gałęzi `claude-wip/d5-sejw`, po `4c06d9e040`. Pliki (git add konkretnych plików): `rust-port/engine/tests/p4_save_load_bridge.rs` (zmiana nazwy testu `flaga_eksploracji_jednostki_przezywa_zapis` -> `unit_auto_explore_flag_survives_save`, cztery komunikaty `expect`/`assert` przepisane na angielski; treść asercji i logika bez zmian; `src/` nietknięte), `dyspozycje/autobot/runs/R-CLAUDE-D5-SEJW-STAN-MAPY-20261231/14-operator-r2.md` (linia panicu :1340 -> :1333, nazwa testu zaktualizowana). Ten raport: osobny commit. `15-evaluator-r2.md` jest nieśledzony i NIE został dodany do commita (artefakt Evaluatora). Brak zmian w `gra/`, `src/`, `Cargo.toml`, `Cargo.lock`.
TESTY:
- `cargo +1.100.1 test --test p4_save_load_bridge`: 67 passed, 0 failed, 1 ignored, finished in 21.06s, EXIT 0 (przed zmianą nazwy: 67/0/1 w rundzie 2).
- `cargo test --test p4_save_load_bridge -- --include-ignored unit_auto`: FAILED, `tests/p4_save_load_bridge.rs:1333:5`, `left: Null, right: Bool(true)` — oczekiwana czerwień luki silnika (BLOCK, dział D6).
- `cargo +1.100.1 clippy --test p4_save_load_bridge -- -D warnings`: Finished, bez ostrzeżeń.
- `rustfmt --edition 2021 --check tests/p4_save_load_bridge.rs`: EXIT 0.
- `cargo +1.100.1 test --test suite_guard`: 36 passed, 0 failed.
- `python3 rust-port/engine/tests/suites/generate.py --check`: OK, EXIT 0.
- `git diff --check`: EXIT 0. `git diff -- rust-port/engine/src`: pusty.
- `node tools/i18n/check-new-code-en.mjs --mode error --base 6d91bd9568 --head HEAD`: 0 hit(s), 0 warning(s), EXIT 0 (przed commitem `b052919f6c`: 0 hit, 7 warning).
- Cargo: prywatny `CARGO_TARGET_DIR` w worktree usunięty po bramkach (`.target` nie istnieje). Worktree tematu nie usunięty.

ODPOWIEDZI:

1. PRZYJMUJĘ — numer linii panicu w sekcji TESTY raportu Operatora poprawiony: `14-operator-r2.md` teraz podaje `tests/p4_save_load_bridge.rs:1333` (dowód: wynik `--include-ignored` powyżej, panic `:1333:5`; w pliku linia 1333 to początek `assert_eq!` z testu). Commit `b052919f6c`.

2. PRZYJMUJĘ — odstępstwo od K1/GOAL w dispatchu jest opisane jawnie: w tym raporcie (sekcja ODSTĘPSTWO poniżej) oraz w `14-operator-r2.md` BLOKADY pkt 1-2 (auto-eksploracja i obozy barbarzyńców poza K1, decyzja B). Treści GOAL/K1 w dispatchu nie zmieniam: należą do orkiestratora, a dopisek D5 jest jego decyzją.

   ODSTĘPSTWO OD DISPATCHU (jawnie): test K1 `zloza_era_zloz_wioski_i_barbarzynca_przezywaja_tury_zapisu` (`p4_save_load_bridge.rs:1244-1292`) pokrywa złoża, erę złóż, wioski i barbarzyńcę. Auto-eksploracja (`unit_auto_explore_flag_survives_save`, `#[ignore]`, `:1321-1341`) i obozy barbarzyńców (brak testu, komentarz `:1179-1181`) są poza K1 tego tematu.

3. ODRZUCAM — zarzut nie wymaga zmiany w tym temacie (zgodnie z treścią zarzutu). Dowód: asercja obecności barbarzyńcy (`p4_save_load_bridge.rs:1286-1291`, `any(owner == BARBARZYNCY)`) jest uzupełniona przez pełną równość stanu: `:1254-1258` (`state_of(&d) == expected_after_load(przed)`) oraz `:1260` (`po == expected_after_load(przed)`). Ta równość obejmuje gracza-barbarzyńcę i jego jednostkę, więc asercja obecności nie jest jedynym strażnikiem. Kod bez zmian.

4. PRZYJMUJĘ — siedem ostrzeżeń lintu usunięto. Zmiany: nazwa testu `flaga_eksploracji_jednostki_przezywa_zapis` -> `unit_auto_explore_flag_survives_save` (`:1179`, `:1323`); literał `"barbarzynca i jego jednostka"` -> `"barbarian and its unit"` (`:1290`); `.expect("jednostki")` -> `.expect("units")` i `.expect("jednostka")` -> `.expect("unit")` (`:1328`, `:1330`, `:1336`, `:1338`). Dowód: `check-new-code-en` na HEAD `b052919f6c`: `0 hit(s); 0 warning(s)`. Nazwa testu zaktualizowana także w `14-operator-r2.md`, żeby raport i kod się zgadzały. Mutacja K3 nie była powtarzana: zmiany dotyczą nazwy i komunikatów, nie logiki serializacji.

DECISION_REQUIRED: brak.

RUNDY: 2/10.

NASTĘPNY KROK: Evaluator (kontrola odpowiedzi na zarzuty 1-4) oraz Final Control nad commitem `b052919f6c` i commitem raportu obrony. Bez integracji, bez merge, bez PR.

DEPLOY/PUSH: NIE WYKONANO.
