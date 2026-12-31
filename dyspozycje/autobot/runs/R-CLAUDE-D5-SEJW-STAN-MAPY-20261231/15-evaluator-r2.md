# 15-evaluator-r2 — R-CLAUDE-D5-SEJW-STAN-MAPY-20261231

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-SEJW-STAN-MAPY-20261231
GOAL: Poz. 155: zapis -> odczyt sejwu po turach daje identyczny stan złóż, ery złóż, wiosek i barbarzyńców; stary sejw bez tych pól wczytuje się z domyślnymi (K1-K4). Zakres wg dopisku D5 (wariant B): auto-eksploracja i obozy poza K1, luki zgłoszone do D6.
ZMIANY/COMMIT: ocenianie commit 4c06d9e040d7edfe685451885385c704479cc762 (gałąź claude-wip/d5-sejw). Diff względem bazy 6d91bd9568: 4 pliki, wszystkie w allowliście: `rust-port/engine/tests/p4_save_load_bridge.rs` (+171/-1 względem bazy; względem rundy 1 `123a575152` tylko komentarze i etykieta `#[ignore]`, +16/-7), `dyspozycje/autobot/runs/R-CLAUDE-D5-SEJW-STAN-MAPY-20261231/{00-dispatch,10-operator-r1,14-operator-r2}.md`. Brak zmian w `src/`, `gra/`, `Cargo.toml`, `Cargo.lock`. Ewaluator niczego nie commitował.
TESTY (wykonane w świeżym worktree `--detach 4c06d9e040`, usuniętym po bramkach; `CARGO_INCREMENTAL=0`, prywatny target, usunięty):
- `cargo test --test p4_save_load_bridge` (toolchain 1.97 lokalny): 67 passed, 0 failed, 1 ignored, finished in 23.00s. EXIT 0.
- `cargo test --test p4_save_load_bridge -- --include-ignored flaga`: `flaga_eksploracji_jednostki_przezywa_zapis` FAILED, `left: Null, right: Bool(true)`, `tests/p4_save_load_bridge.rs:1333` (operator podał :1340, patrz nit 1). Oczekiwana czerwień luki silnika; `flaga_miast_gracza_...` ok.
- K1 `zloza_era_zloz_wioski_i_barbarzynca_przezywaja_tury_zapisu`: ok (3 tury, pełna równość stanu przed/po wczytaniu, osobne asercje: 3 złoża, era `zelazo`=Some(2), `zloto` bez ery=None, 2 wioski pop=1, jednostka barbarzyńcy; zapis->odczyt->zapis punkt stały).
- K2 `zapis_sprzed_pol_mapy_laduje_sie_z_pustymi_polami`: ok (klucz `features` usunięty z JSON, wczytanie daje `PlayableMapFeatures::default()`).
- K3 mutacja: `src/domain/playable.rs:703` (atrybut pola `deposit_min_era`) zmieniony `skip_serializing_if = "Option::is_none"` na `skip`. Wynik: `zloza_era_zloz_wioski_i_barbarzynca_przezywaja_tury_zapisu` FAILED, panic `tests/p4_save_load_bridge.rs:1254` (`stan po wczytaniu = stan przed zapisem`, w zapisie brak `deposit_min_era`). Plik przywrócony z kopii; worktree czysty (`git status` pusty).
- K4 `cargo +1.100.1 clippy --test p4_save_load_bridge -- -D warnings`: EXIT 0.
- K4 `rustfmt 1.100.1 --edition 2021 --check tests/p4_save_load_bridge.rs`: EXIT 0.
- K4 `cargo +1.100.1 test --test suite_guard`: 36 passed, 0 failed.
- K4 `python3 rust-port/engine/tests/suites/generate.py --check`: OK (grupy i Cargo.toml zgodne), EXIT 0.
- K4 `git diff --check 6d91bd9568 HEAD`: EXIT 0.
- K4 `node tools/i18n/check-new-code-en.mjs --mode error --base 6d91bd9568 --head HEAD`: 0 hit(s), 7 warning(s) (nie blokują), EXIT 0.
- Weryfikacja odniesień web (pin 07d2fbd72): `gra/src/main.ts:6925` i `:8245` (`autoExplore`), `:37237` (`units: units.slice()`), `:37460-37467` (zapis `barbCamps`, `clearedBarbCampHexes`), `:46718-46735` (wczytanie obozów), `:47252` (`meta.zlozeGrants`) — zgodne z komentarzami testu i raportem operatora.
- Weryfikacja luki obozów: `git grep spawn_camps|tick_camps` w `rust-port/engine/src` poza `domain/barbarians.rs` — 0 wywołań (potwierdzone). Wywołania są tylko w `tests/barbarians.rs`.
BLOKADY: brak blokad po stronie tematu. Luki silnika (poza K1 wg decyzji B, zgłoszone do D6): auto-eksploracja (`PlayableUnit` bez `autoExplore`) i obozy barbarzyńców (brak w `PlayableState` i zapisie).
RUNDY: 2/10.
NASTĘPNY KROK: Final Control nad commitem `4c06d9e040` (bez integracji). Opcjonalnie przed FC: poprawka numeru linii w raporcie operatora (nit 1).

## Ustalenia

1. Nit (raport, nie kod): `14-operator-r2.md` podaje failure `flaga_eksploracji_jednostki_przezywa_zapis` jako `tests/p4_save_load_bridge.rs:1340`; w commicie 4c06d9e040 panic jest pod linią 1333. Poprawka: zmienić numer na :1333 w sekcji TESTY raportu operatora.
2. Nit (zakres): GOAL i K1 w dispatchu nadal wymieniają obozy i auto-eksplorację, a test K1 pokrywa tylko złoża, ery, wioski i barbarzyńców. To zgodne z dopiskiem D5 (wariant B), ale raport ma to jawnie wskazać jako odstępstwo od K1 w nagłówku wyniku (operator robi to w BLOKADACH; wystarczające).
3. Nit (słabość asercji): w K1 obecność barbarzyńcy sprawdza `any(owner == BARBARZYNCY)`. Pełna równość `expected_after_load(przed) == po` już obejmuje gracza-barbarzyńcę i jednostkę, więc luka nie unieważnia testu; nie wymaga zmiany w tym temacie.
4. Nit (lint): `check-new-code-en` zgłasza 7 ostrzeżeń o polskich literałach w nowym kodzie testu (np. `"jednostka"` w `.expect(...)`, linie 1336 i 1338). Nie blokują (0 hit), ale przy kolejnych rundach warto je przepisać na angielski, zgodnie z komentarzem tego skryptu.

## DEPLOY/PUSH: NIE WYKONANO
