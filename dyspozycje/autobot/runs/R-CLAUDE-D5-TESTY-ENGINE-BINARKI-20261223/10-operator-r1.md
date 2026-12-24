# 10-operator-r1 — R-CLAUDE-D5-TESTY-ENGINE-BINARKI-20261223

STATUS: DECISION_REQUIRED
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-TESTY-ENGINE-BINARKI-20261223
GOAL: pełny zestaw testów silnika buduje się i biegnie w kilku–kilkunastu binarkach, z tą samą listą testów i asercji, wyraźnie szybciej niż przed zmianą.

## ZMIANY/COMMIT

Gałąź: claude-wip/d5-testy-engine-binarki (worktree /tmp/claude-0/s/978716030049/scratchpad/wt-testy-engine-binarki), baza 5694ee5fc (dispatch 3c1077c6). Commit lokalny, bez push.

Allowlista (rust-port/engine):
- `Cargo.toml`: `autotests = false` w [package]; sekcja `[[test]]` między znacznikami GENERATED (nowe cele).
- `tests/suite_guard.rs` (nowy): strażnik rejestracji, K6.
- `tests/suites/generate.py` (nowy): generator grup, listy samodzielnych targetów z uzasadnieniem, blok w Cargo.toml, README.
- `tests/suites/g01.rs` … `tests/suites/g12.rs` (nowe, generowane): każda grupa włącza 47–50 dawnych plików przez `#[path = "../<plik>.rs"] mod <plik>;`.
- `tests/suites/README.md` (nowy): mapa plik → target, jak uruchomić jeden dawny plik.
- `dyspozycje/autobot/runs/R-CLAUDE-D5-TESTY-ENGINE-BINARKI-20261223/`: ten raport oraz listy kanoniczne testów PRZED i PO (`k2-lista-*-kanon.tsv.gz`).

Nie zmieniono treści żadnego istniejącego pliku testu ani pliku w src/, .github/ czy gra/. Pliki testów zostają na miejscu.

Układ po zmianie: 31 samodzielnych targetów (w tym `parity_suite`, `suite_guard`) + 12 grup = 43 cele testowe (przed: 600 plików = 600 binarek). Samodzielne:
- `parity_suite`: CI uruchamia go po nazwie (K5).
- `suite_guard`: strażnik nie może być modułem sprawdzanej grupy.
- `ai_turn`, `terrain_movement_fix`, oraz 18 plików, których ścieżki `crate::` (src/domain/save_load.rs, events.rs, tests/common/*) wiążą się z korzeniem crate'a pliku: `p4_1j_general_target_vectors`, `p4_1j_planned_march_bounds`, `p4_1j_planned_march_pin_vectors`, `p4_1j_planned_march_state`, `p4_364_render_frame`, `p4_371_reselect`, `p4_save_load_bridge`, `p6_repin_wojna_2_r4_save`, `p6_repin_wojna_3_hook`, `p6_wire_war_state`, `p6_wire_war_state_snapshot`, `p6_zapis_erawar_save`, `p6_zapis_migracje_meta_flags`, `p6_zapis_migracje_snapshot_flags`, `p6_zapis_migracje_snapshot_load`, `replay`, `save_load`, `view_overlays_siege_wonder_save`.
- `p6_m07a_grow` (ustawia env CIV_RIVER_PROFILE i czyta globalny profil rzek), `p6_repin_wojna_d_nav` (globalne nadpisanie war_all_in_capital), `p4_417a_manual_body_vectors` (zależność od liczby wątków).
- `p6_combat_harness`, `p6_combat_nan_inf`, `p6_m07b2_coast`, `p6_m07b2_edges`, `p6_m07b2_q2r4`, `p6_m07b_turn`: nazwy targetów wywoływane przez skrypty mutacji w tests/ (`cargo test --test <nazwa>`), nazwy zachowane.

Poprawka po pierwszym przebiegu: pierwsza wersja nie kompilowała się (grupy g11/g12: `crate::events`, `crate::save_load` w src/domain/save_load.rs). Dodano 18 plików do samodzielnych, po statycznym skanie ścieżek `crate::` (pliki i moduły włączane przez #[path]). Druga poprawka: clippy `-D warnings` zgłaszał `duplicate_mod` (ten sam plik w kilku grupach) i `module_inception`; dodano w nagłówku każdej grupy `#![allow(clippy::duplicate_mod, clippy::module_inception)]`, z uzasadnieniem w komentarzu. Lint dotyczy układu grup, nie treści testów.

## TESTY

Wszystkie pomiary na tej samej maszynie, która była współdzielona z innymi tematami (load avg 3–18; przy PRZED ~3–8, przy PO ~6–16). Czasy wall są więc obciążone szumem; czas CPU (user) jest stabilniejszy.

K1 PRZED (5694ee5fc):
- lista: 4835 testów (lib 241, bench 4, testy integracyjne 4590), 600 plików testowych + lib + bench; ignored: 2.
- build od zera (`cargo test --locked --all-targets --no-run`): real 18m28s, user 28m59s, sys 1m44s; target 3,7 GB.
- bieg (`cargo test --locked --all-targets --no-fail-fast`): real 32m31s, user 40m10s; passed 4833, failed 0, ignored 2.
- rozbicie fazy: baza (lib + deps, lib-test, bench) real 8m23s (user 8m56s); faza 600 binarek real 13m18s (user 15m46s).
- dysk przed/po buildzie: 37 GB / 36 GB wolne (próg 8 GB nieprzekroczony).

K1/K7 PO (układ opisany wyżej):
- lista: 4842 testy = 4835 + 7 nowych testów strażnika; ignored: 2.
- build od zera: real 16m03s, user 28m17s, sys 1m18s; target 1,5 GB (2,5× mniej).
- faza testowa 43 targetów: real 10m18s, user 14m23s.
- bieg PO-1 (przed dodaniem `#![allow]`): real 32m45s, user 36m29s; passed 4840, failed 0, ignored 2.
- bieg PO-A (finalny commit): real 42m57s, user 41m42s; passed 4840, failed 0, ignored 2.
- bieg PO-B (finalny commit): PRZERWANY sygnałem (rc 143) po 30 z 45 binarek, bez żadnej linii FAILED/panicked; do powtórzenia.
- koszt przebudowy po zmianie jednego pliku testu (`touch tests/p6_m03_centers.rs`, przebudowa celu): PRZED 2,7 s (1 binarka); PO 22 s (przebudowa grupy ~50 modułów + link).

K2 (lista PRZED vs PO, po mapowaniu prefiksu modułu na nazwę dawnej binarki):
- zero utraconych testów, zero dodanych testów silnika, zero zmian w ignored (ten sam zbiór 2 testów: `e2e::dump_tick1_econ_for_web_generator`, `pomiar_czasu_createsession_i_rozmiaru_odpowiedzi`).
- sha256 kanonicznej listy (bez strażnika): PRZED i PO identyczne: 17b0c6da93ff016451868c0097f8fbfb6be65d14e8f6136e2c786ae27198d1bb (4835 wierszy), pliki `k2-lista-*-kanon.tsv.gz`.
- jedyne różnice: 7 nowych testów `suite_guard` (K6, wymagane przez dispatch).
- żaden plik tests/*.rs nie zmienił treści.

K3 (wyniki PRZED vs PO): każdy z 4835 testów ma ten sam wynik (ok / ignored). Znany czerwony `edge_tax_for_work_amount_bitexact` jest zielony na obu układach (ok). Brak FAILED w PRZED, PO-1 i PO-A.

K4 (stan współdzielony):
- Stan procesu (env, cwd, hook): jedyny plik ustawiający env to `p6_m07a_grow` (CIV_RIVER_PROFILE) → samodzielny. Brak set_current_dir/set_hook.
- Globalne nadpisanie lib: `p6_repin_wojna_d_nav` (set_war_all_in_capital_override) → samodzielny; `p6_m07a_grow` czyta i zeruje globalny profil rzek → samodzielny.
- Zależne od wątków: `p4_417a_manual_body_vectors` (available_parallelism, thread::scope) → samodzielny.
- Statyki w plikach testowych: wyłącznie wewnątrz funkcji (brak statyków na poziomie modułu), więc łączenie plików w grupę ich nie współdzieli.
- Pozostałe współdzielone liczniki lib, zostawione w grupach z uzasadnieniem: `NEXT_SESSION_GENERATION` (src/bridge.rs) i `NEXT_LIVE_KEY` (src/domain/siege_battle_apply.rs) to monotoniczne liczniki unikalności. Testy porównują je względnie (np. bridge_contract.rs:1079–1117), bez wartości bezwzględnych (grep: brak asercji na konkretne numery). `FAITHFUL_MAP_CACHE` i cache OnceLock w derived.rs są deterministyczne. Dowód: biegi PO-1 i PO-A zielone.
- Dowód powtarzalności: 2 pełne zielone biegi na finalnym układzie + 1 na układzie poprzednim (różnica: wyłącznie atrybut `#![allow]`). Bieg PO-B przerwany; do powtórzenia (patrz BLOKADY).

K5 (nazwy targetów):
- `parity_suite` zachowany jako osobny target o tej samej nazwie (krok CI `cargo test --locked --test parity_suite` w .github/workflows/rust-engine.yml, Linux i Windows).
- Nazwy targetów użyte w skryptach engine (p6_harness_mutacje.sh, p6_combat_nan_inf_mutacje.sh, mutate_m07b*.py) zachowane (samodzielne).
- Pozostałe odwołania `--test <nazwa>` w dokumentach dyspozycje/autobot/runs/ są historyczne i nie zostały zmienione.
- Jak uruchomić jeden dawny plik: `cargo test --locked --test suite_g01 <stem>::` (tests/suites/README.md, mapa generowana).

K6 (strażnik): tests/suite_guard.rs, 7 testów: `guard_accepts_consistent_layout`, `guard_rejects_unregistered_new_file`, `guard_rejects_stale_standalone_registration`, `guard_rejects_stale_group_member`, `guard_rejects_group_without_cargo_target`, `guard_rejects_double_registration`, `real_tree_is_fully_registered`. Oba kierunki (nowy plik bez rejestracji i rejestracja wskazująca brak pliku) są sprawdzone. Wszystkie 7 zielone na obu biegach. Naprawa wskazana w komunikacie: `python3 tests/suites/generate.py`.

K7 (czas i dysk): NIE SPEŁNIONE (cel: co najmniej 3× krótsza kompilacja od zera).
- build od zera: 18m28s → 16m03s (1,15×); faza testowa 13m18s → 10m18s (1,29×); CPU user 28m59s → 28m17s.
- target: 3,7 GB → 1,5 GB (2,5× mniejszy): spełnione.
- bieg: CPU user 40m10s (PRZED) vs 36m29s i 41m42s (PO); wall 32m31s vs 32m45s i 42m57s przy wyższym obciążeniu. Brak dowodu spowolnienia, ale pomiar nie jest w tych samych warunkach.
- koszt przebudowy po zmianie jednego pliku: 2,7 s → 22 s (≈8× gorzej).
- Dlaczego nie 3×: po pomiarze fazy testowej największy koszt to kompilacja kodu włączanego przez #[path] do każdego pliku (każdy plik ma własną instancję modułów z src/ i tests/common/), a nie linkowanie. Grupowanie usuwa tylko narzut per binarka. Baza (lib + deps) to ok. 8,5 min i nie zależy od układu testów. Obniżenie czasu o 3× wymaga zmian w src/ (poza allowlistą) albo innej struktury włączania, co wykracza poza ten temat.

K8: `cargo fmt --all -- --check` zielony (rc 0). `cargo clippy --all-targets -- -D warnings` zielony (rc 0) po dodaniu `#![allow(clippy::duplicate_mod, clippy::module_inception)]` w grupach. `--locked` przechodzi, Cargo.lock bez zmian. Brak `rust-version` w Cargo.toml, więc MSRV nie dotyczy. Ścieżki: wyłącznie `/` i małe litery bez dowiązań, więc Windows nie powinien mieć problemów z wielkością liter. NIE ZBADANO natywnie na Windows (brak uruchomienia tutaj).

K9: NIE WYKONANO (wymaga push i przebiegu CI rust-engine na gałęzi; poza zakresem operatora).

## BLOKADY

1. K7 (3× kompilacja od zera) nie jest osiągalne tym układem; zmiana progu lub wybór wariantu to decyzja właściciela (patrz NASTĘPNY KROK).
2. Bieg PO-B przerwany sygnałem (rc 143) po 30/45 binarkach, bez błędów; K4 wymaga powtórzenia (pełne 3 zielone biegi na finalnym układzie nie są jeszcze spełnione: 2 na finalnym + 1 na poprzednim).
3. K9 wymaga push i CI; nie wykonano.
4. Windows: nie sprawdzono natywnie.
5. Krok CI `cargo bench --bench engine_modules --no-run` nie był uruchamiany w tej rundzie; cel bench nie został zmieniony.

Decyzja wymagana (właściciel): wybrać jeden wariant:
A. zaakceptować ten układ (12 grup, 31 samodzielnych), obniżyć K7 do wyniku zmierzonego (1,15× od zera, 2,5× mniejszy target) i zaakceptować koszt przebudowy 22 s po edycji pliku testu;
B. zwiększyć liczbę grup (np. 30–40), żeby obniżyć koszt przebudowy po edycji; wymaga osobnego pomiaru, bo kompilacja od zera nadal nie spadnie 3×;
C. zezwolić na zmiany w src/ (dedup włączania modułów), co dałoby szansę na 3×, ale wymaga zmiany allowlisty;
D. wycofać grupowanie i zostawić 600 binarek (wtedy K7 nie dotyczy, a dług CI pozostaje).

## RUNDY

1/5 (ta runda). Limit 5 nie został zużyty. Ostatni werdykt: brak (pierwsza runda). Decyzja wymagana: wybór wariantu K7 (A/B/C/D) przez właściciela.

## NASTĘPNY KROK

1. Właściciel wybiera wariant K7 (A–D). Przy B lub C: nowy dispatch z pomiarem.
2. Powtórzenie biegu PO (pełny `cargo test --locked --all-targets --no-fail-fast`), aby domknąć K4 (3 zielone biegi na finalnym układzie).
3. Evaluator i Final Control po zakończeniu decyzji i biegu.
4. Push wyłącznie po osobnej autoryzacji właściciela (K9).

DEPLOY/PUSH: NIE WYKONANO
