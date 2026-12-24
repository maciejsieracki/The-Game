# 28 · Obrona, runda 5/5 · R-CLAUDE-D6-ULEPSZENIA-BUDOWA-SILNIK-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D6-ULEPSZENIA-BUDOWA-SILNIK-20261223
GOAL: Scalić świeży wip (826b1c77b) z gałęzią tematu z zachowaniem obu stron, wygenerować grupy testów, odpowiedzieć na zarzuty 1-3 Evaluatora r5, przejść pełne bramki na stanie po scaleniu, zapisać raport w commicie.
ZMIANY/COMMIT: Merge commit na gałęzi claude-wip/d6-ulepszenia (SHA: pole `commit` odpowiedzi; `git log -1`). Rodzice: ad468f90b (baza tematu, HEAD przed scaleniem) i 826b1c77b (wip). Pliki w commicie: rust-port/engine/src/domain/playable.rs, rust-port/engine/src/domain/render_frame.rs, rust-port/engine/tests/bridge_contract.rs (rozwiązane konflikty), rust-port/engine/tests/p6_ulepszenia_budowa_r2.rs (komentarz, zarzut 3), rust-port/engine/tests/suites/README.md, g11.rs, g12.rs (wygenerowane przez tests/suites/generate.py), ten raport. Poza tym scalenie wnosi zmiany z wip (1651 plików względem HEAD, w tym frontend-v2 i .github). Nie dotykano gra/. Worktree tematu nie usunięto.
TESTY: patrz sekcja „Bramki” niżej.
BLOKADY: (a) 45 testów frontu (`node --test`) czerwonych, zestaw identyczny na samym wip 826b1c77b: błąd zastany środowiska (brak obiektów git pinów 9b019a7d8, 86d510c6, „git fetch / pełny klon”). Nie naprawiano. (b) Lustro RUST_COMMAND_KINDS w src-tauri/frontend-v2/src/controller/bridgeTypes.typetest.ts ma 26 wpisów (`_TwentySixKinds`), Rust ma 30; już na wip było 28 przy lustrze 26. Poza tym tematem, nie zmieniano frontu (zgodnie z dopiskiem). (c) Komentarz w tests/p6_ulepszenia_budowa_r2.rs ok. 938: kotwica `render_frame.rs:1559` i `Some(Vec::new())` nie odpowiadają już kodowi (wejście K6 z ImprovementTurnKeys zastąpiło placeholder); tylko zmieniono zdanie wskazane w zarzucie 3, a twierdzenie o mutacji („daje PASSED”) nie było ponownie mierzone na obecnym kodzie.
RUNDY: 5/5 (ostatnia runda z dopisku). Zarzuty nowe ponad ten zakres podlegają LIMIT-5-EXCEEDED.
NASTĘPNY KROK: Evaluator r5 i Final Control na SHA merge commita; integracja i READY_FOR_DEPLOY poza tym etapem.
DEPLOY/PUSH: NIE WYKONANO

## Odpowiedzi na zarzuty

### 1. PRZYJMUJĘ — scalenie z wip
Wykonano `git merge --no-ff 826b1c77bec6136061b2fb327b53d048004bd45b`. Konflikty dokładnie w trzech plikach z zarzutu (playable.rs: 4 hunki, render_frame.rs: 1, bridge_contract.rs: 4). Rozwiązanie, bez ręcznego ruszania tests/suites:
- playable.rs, importy (ok. linii 17-60): suma obu stron; `brake_war_effects` z wip, pełna grupa `building_costs::p6_7b` z tematu (zawiera `StockRecord`), `turn_war_inputs::{web_owner_id, HUMAN_OWNER_ID}`.
- playable.rs, dwa bloki dopisane na końcu: blok K1-K2 (budowa/cofnięcie, `impl PlayableGame`) z tematu oraz `record_brake_war_card`, `record_join_war_card`, `record_war_card`, `war_card_owner_label` z wip (wojna z hamulca). Domknięcia `}` dodano jawnie dla obu bloków.
- playable.rs, moduły testów: `clearing_city_tests` z tematu, potem `#[cfg(test)] mod brake_war_advance_tests` z wip.
- render_frame.rs: sygnatura `pub(crate) fn improvement_build_state(state, turn_keys)` z tematu (wymagana przez playable.rs i K6). Zachowano akapit wip o złożach i rzekach (`map.features`, `hex.zloze`, `hex.rzeka.obecna`), bo treść funkcji go realizuje.
- bridge_contract.rs: `COMMAND_KINDS: [&str; 30]`; `build_improvement`, `undo_improvement` z tematu na indeksach 24, 25; `get_unit_card`, `get_city_panel`, `get_turn_events`, `get_diplo_list` z wip przenumerowane na 26-29; `command_index` i `every_command` z obiema stronami.
- Generator: `python3 tests/suites/generate.py` zapisał 3 pliki; `--check` zwraca 0; `tests/suites/test_generate.py` 7 testów OK. Dwie rejestracje z wip (`p6_wire_war_view`, `p6_wojna_hamulec`) przeszły z g11 do g12 (g12: 45 → 47 `#[path]`); strażnik suite_guard zielony.

Dowód, że nic nie zniknęło (skrypt: każda linia dodana względem obu rodziców, `git diff -U0 6d6d748..ad468f9` i `6d6d748..826b1c7`, sprawdzona w pliku wynikowym):
- Brakujące linie strony tematu: (1) `use super::turn_war_inputs::HUMAN_OWNER_ID;` scalony w grupę `{web_owner_id, HUMAN_OWNER_ID}`; (2) doc „mapa bez zloz i rzek” zastąpiony akapitem wip, bo wip czyta złoża i rzeki z `map.features` (zdanie było nieprawdziwe); (3) `COMMAND_KINDS [&str; 26]` → 30.
- Brakujące linie strony wip: (1) `use super::turn_war_inputs::web_owner_id;` scalony w grupę; (2) `use super::building_costs::p6_7b::StockRecord;` — ten symbol jest już w grupie tematu; (3) dwa zdania doc o `pendingImprovementsTurn puste` i `(RENDER_FRAME_STATE_DEFAULTS)` — nieaktualne po wpięciu `ImprovementTurnKeys` (K6); (4) `const COMMAND_KINDS: [&str; 28]` i cztery wpisy z numerami 24-27 → 26-29 (renumeracja po dodaniu dwóch komend tematu); (5) wygenerowane `tests/suites/g11.rs`, `g12.rs`, `README.md`.
- Jawne zastąpienia wejść wip przez K6 tematu (decyzja wprost z dopisku, punkt K6): w render_frame.rs `let undo = HashSet::new()` → `turn_keys.pending_undo_keys` (1135), `clearing_hex_keys = Some(BTreeSet::new())` i `pending_undo_keys = Some(Vec::new())` → wartości z `turn_keys` (1604-1605); wywołania `overlays_view(...)` i `improvement_build_state(...)` dostają `turn_keys`. Są to placeholdery wip, nie zapisy użytkowe; zostawienie ich łamałoby K6. Ocena tej zamiany należy do Evaluatora.
- Strona tematu inna niż wymienione: `use super::save_load::{...}` w playable.rs jest nadzbiorem wersji wip (dodane SavedHexClearing i SavedPendingImprovement z K4).

Sprawdzenie kompilacji po scaleniu: `cargo check --all-targets` (1.97.0) EXIT 0 po jednej poprawce (zduplikowana linia sygnatury w render_frame.rs, powstała przy rozwiązywaniu konfliktu).

### 2. PRZYJMUJĘ — kompilacja na Rust 1.88.0
Polecenia zgodne z .github/workflows/msrv.yml, wszystkie z `--locked`, `CARGO_BUILD_JOBS=2`:
- `cargo +1.88.0 check --locked` w rust-port/engine: EXIT 0, bez ostrzeżeń.
- `cargo +1.88.0 check --locked --test bridge_contract` w rust-port/engine: EXIT 0.
- `cargo +1.88.0 check --locked` w rust-port/client: EXIT 0.
- ... w rust-port/view-model: EXIT 0.
- ... w rust-port/i18n: EXIT 0.
- ... w src-tauri (domyślne cechy): EXIT 0.
- `cargo +1.88.0 check --locked --features gpu3d` w src-tauri: EXIT 0.
Nie uruchamiano natywnej aplikacji Tauri. `--all-targets` na 1.88 pominięto, bo CI też wyłącza to świadomie (decyzja D3 w msrv.yml).

### 3. PRZYJMUJĘ — komentarz w tests/p6_ulepszenia_budowa_r2.rs ok. 936-940
Zdanie „nie ma skutku w ramce” usunięto. Obecnie (linie 938-939): „Wejscie KWALIFIKATORA (`render_frame.rs:1559`, `Some(Vec::new())`) nie zmienia podswietlenia, jedynego wyjscia mierzonego w tym tescie: wynik to kwalifikowane minus cofniecia, …”. Dowód: `git diff --cached -- rust-port/engine/tests/p6_ulepszenia_budowa_r2.rs`; `cargo fmt --check` EXIT 0; test suite_g11 (zawiera ten plik) 509/509 na 1.100.1 i z pełnym testem na 1.97.0.

## Bramki (stan po scaleniu i po poprawkach)

Rust 1.97.0 (domyślny), rust-port/engine:
- `cargo fmt --check`: EXIT 0 (po `cargo fmt`: porządek importów w playable.rs).
- `git diff --check` i `git diff --cached --check`: czysto.
- `cargo check --all-targets`: EXIT 0.
- `cargo clippy --all-targets -- -D warnings`: EXIT 0.
- `cargo test --no-fail-fast`: 51 binarek, 5650 passed, 0 failed, 4 ignored, EXIT 0. Czerwień nie wystąpiła, więc porównanie z bazą nie było potrzebne.

Rust 1.100.1 (CI), rust-port/engine:
- `cargo fmt --check`: EXIT 0; `cargo clippy --all-targets -- -D warnings`: EXIT 0.
- `cargo test --locked --no-fail-fast --test bridge_contract`: 66 passed, 0 failed.
- `--test r3d_podswietlenie_budowy`: 41 passed, 2 ignored.
- `--test suite_g11` (zawiera p6_ulepszenia_budowa_r1 i _r2): 509 passed, 0 failed.
- Pełny zestaw na 1.100.1 nie był uruchamiany (zgodnie z procedurą dopisku rundy 2). Znany stan zastany `edge_tax_for_work_amount_bitexact` nie leży w uruchomionych binarkach.

Front (src-tauri/frontend-v2, scalenie wnosi 160 plików frontu z wip): `npm ci` (53 pakiety), `node --test $(find src tools -name '*.test.mjs')`: 611 testów, 565 pass, 45 fail, 1 skipped. Ten sam zestaw 45 nieudanych testów występuje na 826b1c77b (sprawdzone w tymczasowym worktree, usuniętym po sprawdzeniu). Przyczyna: `verify-port-completeness` i pokrewne wymagają obiektów git pinów 9b019a7d8 i 86d510c6 (płytki klon). Błąd zastany, nie naprawiono.

Sprzątanie: katalog bramek `.target/` usunięto po bramkach; wpis `.target/` dopisany przez tę rundę do wspólnego pliku wykluczeń repo (`info/exclude`) należy usunąć przy sprzątaniu.
