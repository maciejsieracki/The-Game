# 19-evaluator-r3 — R-CLAUDE-D5-TESTY-ENGINE-BINARKI-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-TESTY-ENGINE-BINARKI-20261223
GOAL: Pełny zestaw testów silnika buduje się i biegnie w kilku–kilkunastu binarkach, z tą samą listą testów i asercji, wyraźnie szybciej niż przed zmianą.
RUNDA: 3/5 (Evaluator r3)
OCENIANY COMMIT: 52444de80e53c23fefce552273b2b46451fe01be (gałąź claude-wip/d5-testy-engine-binarki). Pomiary w świeżym worktree `eval--ENGINE-BINARKI-20261223-r3` (detached, usunięty po pomiarach).

## ZMIANY/COMMIT

Evaluator nie zmienia kodu i nie commituje.

- Zakres względem wip 794246a09 (baza tematu po merge wip w rundzie 2): 25 plików, wszystkie w allowliście:
  - `rust-port/engine/Cargo.toml`: `autotests = false` i blok GENERATED z [[test]] (45 celów: 33 samodzielne + 12 `suite_gNN`).
  - `rust-port/engine/tests/suite_guard.rs` (nowy, strażnik K6).
  - `rust-port/engine/tests/suites/`: g01.rs–g12.rs, generate.py, README.md (wszystkie nowe).
  - `tools/clean-test-binaries.sh`: 3 linie komentarza (R2-4).
  - `dyspozycje/autobot/runs/R-CLAUDE-D5-TESTY-ENGINE-BINARKI-20261223/`: dispatch, raporty, 4 listy K2 (gz).
- Zero zmian w `rust-port/engine/src/**`, `.github/**`, `gra/`, `WERSJE.md` oraz w istniejących plikach testów. Diff względem bazy dispatchu 3c1077c6 pokazuje `M` dla cluster_compute.rs, work_tax.rs, p6_8i_pick.rs i p6_repin_d_work_tax_edge.rs; to zmiany z wip, zmergowanego wcześniej, nie tematu.
- Od fc79a9dfd (ostatni kod mierzony przez FC r2) do 52444de80 zmieniły się wyłącznie `tests/suites/generate.py` i `tests/suites/README.md` oraz raporty. `src/`, `tests/` i `Cargo.toml` bez zmian.
- `git diff --check 794246a09 52444de80`: rc 0.
- Worktree operatora: poza commitem pozostają nieśledzone 15-evaluator-r2.md, 16-obrona-r2.md, 17-final-control-r2.md.

## TESTY (własne pomiary na 52444de80)

- `python3 tests/suites/generate.py --check`: rc 0.
- `cargo fmt --all -- --check`: rc 0.
- `cargo clippy --locked --all-targets -- -D warnings`: rc 0, 0 ostrzeżeń, 0 błędów.
- `cargo test --locked --all-targets --no-fail-fast` (CARGO_INCREMENTAL=0, CARGO_PROFILE_*_DEBUG=0, prywatny CARGO_TARGET_DIR, usunięty po bramkach): rc 0. 47 binarek (lib, 33 samodzielne, 12 `suite_gNN`, `suite_guard`, `benches/engine_modules`). passed 4844, failed 0, ignored 2. Czas ścienny 22m08s, CPU user 51m06s; maszyna współdzielona, czas nie jest pomiarem porównawczym.
- `cargo test --locked --test suite_guard` z dołożonym plikiem `tests/zz_probe_unregistered.rs` (K6): `real_tree_is_fully_registered` FAILED z komunikatem „tests/zz_probe_unregistered.rs nie ma rejestracji (ani [[test]], ani w grupie tests/suites)” i poleceniem „naprawa: python3 tests/suites/generate.py”. Po usunięciu sondy 7/7 ok. Sonda usunięta.
- `bash tools/clean-test-binaries.test.sh`: 85 ok, 0 FAIL.

K2 (lista testów PO = PRZED po mapowaniu):
- Własna lista PO z logu biegu (prefiks modułu grupy → stem dawnej binarki, lib → civ_engine, benches → engine_modules, sufiks `- should panic` zwinięty): 4846 wierszy. Diff z `k2-r2-lista-PO-kanon.tsv.gz`: 0 różnic.
- PO minus PRZED (`k2-r2-lista-PRZED-wip-kanon.tsv.gz`, 4839 wierszy): dokładnie 7 testów `suite_guard::*`. Brak usuniętych testów i brak duplikatów.
- Listy PRZED nie przebudowałem (wip, kolejne ok. 20 min kompilacji). Opieram się na artefakcie operatora, sprawdzonym pod kątem spójności wewnętrznej.

K3: PO 4844/0/2 = PRZED 4837/0/2 + 7 testów strażnika. `edge_tax_for_work_amount_bitexact` zielony (poprawka 9f0fa1973 w historii).

K4 (stan współdzielony):
- Mutowalne statics w `src/`, których testy dotykają, zidentyfikowane i zgodne z raportem: NEXT_SESSION_GENERATION (src/bridge.rs:30), NEXT_LIVE_KEY (src/domain/siege_battle_apply.rs:675), OVERRIDE (src/domain/war_all_in_capital.rs:43), RIVER_PROFILE (src/domain/mapgen/rivers_a/profile.rs:36), thread_local LIVE_SESSION (siege_battle_apply.rs:672), LAKE_CACHE (src/domain/freshwater.rs:163), CENTROID_MEMO (src/domain/mapgen/rivers_a/walk.rs:418).
- Pozostałe statics w `src/` (ok. 60 `OnceLock`) to cache danych niezmiennych, więc współdzielenie w binarce jest nieszkodliwe.
- `set_var` tylko w `tests/p6_m07a_grow.rs` (samodzielny). `available_parallelism`: `p6_8i_pick` (g04, wyniki sortowane po indeksie) i `p4_417a` (samodzielny).
- Dowód „3 zielonych biegów”: mój pełny bieg, FC r2 (pełny bieg i 12 grup), operator r2 (pełny i 2 biegi grup). Kod Rust od fc79a9dfd bez zmian.

K5:
- `parity_suite` istnieje jako cel samodzielny; `.github/workflows/rust-engine.yml` wywołuje `--test parity_suite`.
- Wszystkie `--test <nazwa>` z `.github`, `tools`, `rust-port/engine`, `src-tauri` mają cel, poza nazwami z `rust-port/renderer` (osobny crate) i flagami `node --test` (nie dotyczy).
- Kolizja podciągu w filtrze `<stem>::` sprawdzona na 4308 testach grup: jedyna kolizja to `combat` (łapie `data_units_combat::`). Udokumentowana w README z `--skip`.
- Test `--list` / nazwy: ok, patrz K2.

K6: strażnik 7/7; sonda potwierdza czerwienie z komunikatem i poleceniem naprawy.

K7:
- CI (odczyt przez gh API): `3e55584ee`, run 51319405355, success: „All engine targets” Linux 11:26:23→11:56:02 = 1779 s; Windows 11:26:55→12:22:40 = 3345 s.
- `ecfcb2ee7`, run 51350733561, failure: Linux 14:05:59→14:21:18 = 919 s; Windows 14:08:21→14:33:07 = 1486 s.
- Stosunek 1,94× (Linux) i 2,25× (Windows), próg 1,5× z DECYZJI-1 spełniony. Pomiar dotyczy `ecfcb2ee7`, nie 52444de80; pomiar na tym commicie wymaga push.
- Krok ma `--no-fail-fast` w obu commitach, więc krótszy czas nie wynika z przerwania biegu po czerwonym teście.
- Target 1,5 GB i build od zera (FC r2) nie powtórzone; mój target usunięty.

K8: fmt rc 0, clippy -D warnings rc 0. MSRV nie zadeklarowany (nie dotyczy). Natywny Windows nie uruchomiony (statycznie: FC r2).

K9: NIE WYKONANO (wymaga push).

## USTALENIA

1. `rust-port/engine/tests/suites/generate.py:85` (generowany nagłówek: `rust-port/engine/tests/suites/g01.rs:5`, analogicznie g02–g12). Komentarz „ten sam plik może być włączony w kilku grupach (osobne instancje, …)” jest nieprawdziwy. `group_stems` przydziela każdy stem do dokładnie jednej grupy, a strażnik odrzuca podwójną rejestrację. Oczekiwana poprawka: zmienić tekst w `render_group` na zgodny z kodem (np. „każdy plik należy dokładnie do jednej grupy”), uruchomić `python3 tests/suites/generate.py`, potwierdzić `--check` rc 0. Zmiana tylko dokumentacyjna.
2. `dyspozycje/autobot/runs/R-CLAUDE-D5-TESTY-ENGINE-BINARKI-20261223/14-operator-r2.md:45` i `:165`, oraz `18-operator-r3.md:51`. Zapis „6 nieparsowanych wierszy na stronę, nie zbadano dlaczego” ma znaną przyczynę: to 6 testów `should_panic`, których wiersz w logu ma postać `nazwa - should panic ... ok` (np. `p6_m03_jsmath::sin_beyond_reconstructed_domain_panics_in_debug_builds`, `p4_1h_move_q6::movement_points_new_odrzuca_nan_w_debug`, `p6_k5loop_close_r4::ucieczka_kontrakt_stanu_miedzy_start_a_complete`, `p4_1h_move_q6::movement_points_from_f64_odrzuca_nieskonczonosc_w_debug`, `domain::siege_tactics_loop::march_incremental_tests::drugi_marsz_w_slocie_to_blad_kontraktu`). Kanoniczne listy są kompletne (PO 4846 = 4840 + 6). Oczekiwana poprawka: dopisać tę przyczynę do 14-operator-r2.md. Zmiana tylko dokumentacyjna.

Oceniony zakres kodu nie zawiera błędów funkcjonalnych ani poza allowlistą.

## BLOKADY / OGRANICZENIA

- K7 na 52444de80 i K9: wymagają push (NIE WYKONANO), zgodnie z zakazem pushu.
- Lista PRZED i wynik PRZED nie przebudowane przeze mnie (artefakt operatora; spójność sprawdzona).
- Natywny Windows: nie uruchomiony.
- Pomiar CI: pojedyncza próbka po każdej stronie, na wspólnym runnerze.
- Raporty 15–17 (rundy 2) pozostają nieśledzone; decyzja orkiestratora, czy wejdą do commita (zakaz `git add -A`).

## RUNDY

3/5. Limit 5 nie został przekroczony.

## NASTĘPNY KROK

Obrona r3: ustalenia 1–2 (dokumentacja; bez zmian w kodzie testów, Cargo.toml i src; po zmianie `python3 tests/suites/generate.py --check` rc 0 i `git diff --check`). Następnie Final Control r3 (ten sam ID, ta sama gałąź). Push, K7 i K9 dopiero po osobnej autoryzacji.

DEPLOY/PUSH: NIE WYKONANO
