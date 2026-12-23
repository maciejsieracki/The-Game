# 10-operator-r1 — R-CLAUDE-D5-CI-BRIDGE-CONTRACT-B-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-BRIDGE-CONTRACT-B-20261223
GOAL: Dowieść logiem CI z najnowszego zakończonego przebiegu rust-engine na wip oraz lokalnym uruchomieniem na bazie d945c4d, czy bridge_contract przechodzi po naprawie cc20afa96; jeśli nie, podać przyczynę.
ZMIANY/COMMIT: allowlista runs/R-CLAUDE-D5-CI-BRIDGE-CONTRACT-B-20261223/; SHA raportu fe5ea6a8c; brak zmian kodu
ODCZYT: 2026-12-23 08:31–08:37 UTC (stan CI w tej chwili; tip wip przesunął się w trakcie, patrz K1).

## Wynik (K5)

Wniosek: **zamknięte w zakresie bridge_contract**. Test `bridge_contract` przechodzi po naprawie cc20afa96: 34/34 ok na Linux i na Windows w przebiegu 51204577778 (z logów jobów, mój odczyt) oraz 34/34 ok lokalnie na bazie d945c4d (rustc 1.97.0).

Zastrzeżenie (poza zakresem tego tematu): sam przebieg 51204577778 ma conclusion `failure`, bo w obu jobach pada inny test binarki `p6_repin_d_work_tax_edge` (`edge_tax_for_work_amount_bitexact`, plik `rust-port/engine/tests/p6_repin_d_work_tax_edge.rs:40`). Zielony przebieg całości nie jest więc dowiedziony; to wymaga osobnego tematu.

## K1 — CI, najnowszy ZAKOŃCZONY przebieg rust-engine na wip

- Gałąź: `rust-port-wip/civ3-claude-20261220` (ta, którą dispatch nazywa „wip”; w repo nie ma gałęzi o nazwie `wip`).
- Przebieg: run **51204577778**, workflow „Rust engine (Linux + Windows parity)”, head SHA **f668ff23a25bc1323e8f3422ac75050c4ac121c0**, created 2026-12-23T00:06:25Z, completed 2026-12-23T00:50:17Z, conclusion **failure**.
- Późniejszy przebieg 51279417140 (SHA 5f44dc5ba136, start 07:47:08Z) był o 08:36 UTC nadal `in_progress`, więc nie jest „zakończonym” w rozumieniu K1.
- Job **158155870633** „Public parity, tests, clippy and benchmarks” (Linux): `Running tests/bridge_contract.rs` → `test result: ok. 34 passed; 0 failed; 0 ignored`, czas 31.95 s. Krok „All engine targets” zakończył się exit 101 po `edge_tax_for_work_amount_bitexact` (00:34:07Z).
- Job **158155870167** „Native Windows parity, tests, clippy and benchmarks” (Windows): `bridge_contract.exe` → `test result: ok. 34 passed; 0 failed; 0 ignored`, czas 30.23 s. Krok „All engine targets” zakończył się exit 1 po tym samym teście (00:38:01Z).
- Zbiór 34 nazw testów jest identyczny na obu platformach (porównanie posortowanych list). Wszystkie 34 mają wynik `ok`, w tym `tauri_shell_wires_the_same_command_and_event_contract`. Lista w sekcji „Załącznik A”.
- Przebieg 51204577778 jest w CI zbudowany na rustc 1.100.1 (wersja zapisana w logach jobów).
- Obserwacja o dispatchu: poz. 1 podaje „zielony wynik na Linux i Windows w przebiegu 51204577778”. Część dotycząca `bridge_contract` potwierdza się z mojego odczytu logu. Część „zielony przebieg” nie: conclusion całego przebiegu to failure. Nie przepisywałem wyniku z poz. 1; ustalenia są z własnego odczytu.
- Tip gałęzi wip: o ok. 08:30 UTC ls-remote pokazywał d945c4d2250462a238454d3927db2a1f7bdfe171; o 08:36 UTC pokazywał **ec43520e93003ff2aecd465824c36a3872081a97**. Przesunięcie nie jest wadą raportu (dispatch). Ponieważ nowszy tip nie ma zakończonego przebiegu, K1 nadal dotyczy 51204577778.

## K2 — naprawa cc20afa962de8dfae9e8eef5c7a14633b919baeb

- Tytuł: „R-CLAUDE-R3D-SHELL-KONTRAKT-20261222: jawny zbiór komend i zdarzeń powłoki Tauri w bridge_contract”; autor „Claude”, 2026-12-22 23:40:24 +0000.
- Zakres zmian: **wyłącznie** `rust-port/engine/tests/bridge_contract.rs` (+66 / −4). Kod powłoki `src-tauri/src/lib.rs` w tym commicie się nie zmienia. Naprawa jest więc po stronie oczekiwań testu, a nie kodu.
- Commit cc20afa96 ma dwa hunki w `rust-port/engine/tests/bridge_contract.rs` (`git show cc20afa96 -- rust-port/engine/tests/bridge_contract.rs`). Nagłówki podane w numeracji przed zmianą (cc20afa96^) i po zmianie (cc20afa96). Późniejsze commity zmieniły ten plik, więc numery w bazie d945c4d22 podaję osobno, w nawiasach. Wszystkie zmiany są w funkcji `fn tauri_shell_wires_the_same_command_and_event_contract` (w d945c4d22 na linii 1565).
  - Hunk A `@@ -1519,10 +1519,66 @@` (przed zmianą linie 1519–1528; po zmianie linie 1519–1584):
    1. Stara asercja `TAURI_SHELL.matches("#[tauri::command]").count() == 2` (przed zmianą linia 1522, dawny powód padania) zastąpiona jawną listą sześciu komend: `engine_command, render_session, get_map_view, set_map_view, focus_map3d, gpu3d_input` (d945c4d22: linie 1576–1598).
    2. Dodano sprawdzenie, że komendy są prywatne (`pub fn`), oraz że tylko `engine_command` woła `.handle(` i żadna komenda shell-only nie buduje `EngineCommand::` (d945c4d22: linie 1601–1630; `.handle(` w linii 1618, `EngineCommand::` w linii 1624).
  - Hunk B `@@ -1542,10 +1598,16 @@` (przed zmianą linie 1542–1551; po zmianie linie 1598–1613):
    3. Lista `generate_handler!` rozszerzona o `get_map_view`, `set_map_view`, `focus_map3d`, `gpu3d_input` (oczekiwana lista handlerów w d945c4d22: linie 1647–1654, nowe wpisy w liniach 1651–1654).
    4. Asercja zdarzeń: `assert!(TAURI_SHELL.contains("app.emit("))` (przed zmianą linia 1548) zamieniona na `assert_eq!(TAURI_SHELL.matches(".emit(").count(), 1)` oraz `assert!(TAURI_SHELL.contains("app.emit(event.channel(), event)"))` (d945c4d22: linie 1659–1660).
- Ancestry (zweryfikowane dwukrotnie): GitHub compare `cc20afa96...d945c4d` → status ahead, ahead_by 173, behind_by 0, merge_base = cc20afa96. Lokalnie `git merge-base --is-ancestor cc20afa96 f668ff23a` → tak. Zatem naprawa jest w przebiegu 51204577778 i w bazie.

## K3 — zmiany ścieżek czytanych lub kompilowanych przez bridge_contract, run f668ff23a → baza d945c4d

Zakres ustalony z kodu testu:
- bezpośrednio: `#[path = "../src/bridge.rs"] mod bridge` (`rust-port/engine/src/bridge.rs`) oraz `include_str!("../../../src-tauri/src/lib.rs")` (tylko tekst pliku);
- pośrednio: crate `civ-engine` (`rust-port/engine/src/**`, w tym `src/data/derived.rs`, a przez niego `rust-port/engine/data/**`) i crate `civ-view-model` (`rust-port/view-model/**`).

Wynik:
- **Zmienione** (w zakresie): `rust-port/engine/src/bridge.rs` (+6), `rust-port/engine/src/domain/playable.rs` (+45 / −3, hunki w `impl PlayableGame`), `rust-port/engine/src/domain/playable_movement.rs` (+4: pole `path` w `MarchSegmentOutcome::Moved`). Razem 3 pliki, 55 dodanych / 3 usunięte linie. Źródło: commit c634a196f „R-CLAUDE-R3D-RUCH-SCIEZKA-20261223” (2026-12-23 06:51:24 +0000).
- **Niezmienione**: `src-tauri/src/lib.rs`, `rust-port/engine/data/**`, `rust-port/view-model/**`, `rust-port/i18n/**` i katalog `locales/` (w zakresie run→baza brak zmian w tych ścieżkach; katalog `locales` nie jest czytany przez bridge_contract, sprawdzone grepem).
- **Zmienione, ale poza zakresem bridge_contract**: `src-tauri/src/gpu3d/*` (tylko tekst `lib.rs` jest czytany przez test, a nie moduły gpu3d) oraz `rust-port/engine/tests/p4_1h_move_q6.rs` (inny target testowy).
- Liczby z API compare są obcięte do 300 plików (158 commitów). Listę przefiltrowano lokalnie przez `git diff --name-status` na pełnym zakresie (429 plików, z czego większość to dokumentacja `dyspozycje/`).

## K4 — lokalnie na bazie

- Worktree na bazie d945c4d (HEAD 3259c7d23 różni się tylko o `00-dispatch.md`).
- Wersje: cargo 1.97.0 (c980f4866 2026-06-30), rustc **1.97.0** (2d8144b78 2026-07-07). Uwaga: CI używa rustc 1.100.1, więc K4 nie jest 1:1 z CI.
- Komenda: w `rust-port/engine` z `CARGO_TARGET_DIR=…/wt-ci-bridge-contract-b/.target CARGO_INCREMENTAL=0 CARGO_PROFILE_DEV_DEBUG=0 CARGO_PROFILE_TEST_DEBUG=0`, `cargo test --locked --test bridge_contract`.
- Wynik: `running 34 tests` → **`test result: ok. 34 passed; 0 failed; 0 ignored; 0 measured; 0 filtered out; finished in 53.38s`**. Wszystkie 34 testy `ok`.
- Czas (inne tematy działały równolegle na 4 rdzeniach, więc porównywać tylko w tych samych warunkach): real 4m29.181s, user 7m56.434s, sys 0m11.814s (kompilacja + test). Czas CI nie jest porównywalny z lokalnym.
- Log: `/tmp/claude-0/s/978716030049/scratchpad/k4-bridge-contract.log`.
- Prywatny `.target` usunięty po bramce.

## Bramki

- K4: zielona (34/34).
- `git diff --check d945c4d HEAD` (przed commitem tego raportu): czysto.
- Zakres zmian = allowlista (tylko katalog runs tematu).

## TESTY

- K1: 51204577778 — bridge_contract 34/34 ok na Linux (job 158155870633) i Windows (job 158155870167); przebieg conclusion failure z powodu innego testu.
- K4: lokalnie `bridge_contract` 34 passed, 0 failed (rustc 1.97.0).
- Bez innych testów.

## BLOKADY

- `gh` nie działa uwierzytelniony: zmienna `GH_TOKEN` zawiera nieważny token (`gh auth status`: „The token in GH_TOKEN is invalid”); bez tokena `gh` nie ma konfiguracji. Odczyt wykonano anonimowo przez REST API GitHub na publicznym repo (wyłącznie GET: runs, jobs, logs, compare). Nic nie zapisano w GitHubie.
- Różnica wersji rustc (lokalnie 1.97.0, CI 1.100.1) — zaznaczona w K4.
- Natywna aplikacja Tauri nie była uruchamiana (zgodnie z dispatchem).

## RUNDY

1/5. Ostatni werdykt: brak (runda pierwsza). Decyzja wymagana: nie.

## NASTĘPNY KROK

1. Evaluator r1 weryfikuje powyższe pomiary (zwłaszcza K1 logi jobów 158155870633 i 158155870167 oraz K2 hunki cc20afa96).
2. Osobny temat (poza tym tematem) dla przebiegu 51204577778: test `edge_tax_for_work_amount_bitexact` w `rust-port/engine/tests/p6_repin_d_work_tax_edge.rs:40` pada na obu platformach. Ten temat go nie rozstrzyga.

DEPLOY/PUSH: NIE WYKONANO

## Załącznik A — 34 testy bridge_contract (wynik `ok` na Linux i Windows w 51204577778; lokalnie `ok` na d945c4d)

catalog_source_with_missing_civilization_pool_is_an_explicit_error;
veteran_scaling_and_ai_difficulty_multiplier_match_web_vectors;
incomplete_catalog_source_is_an_explicit_error;
bridge_invokes_mock_adapter_and_emits_only_for_mutations;
clear_selection_clears_the_session_selection_for_good;
every_command_serializes_with_its_wire_kind_and_round_trips;
add_player_leaves_mock_state_untouched_when_the_game_rejects_it;
get_new_game_catalog_returns_rust_sources_without_mutating_or_emitting;
get_field_power_command_wire_shape_and_response;
get_new_game_catalog_returns_the_five_canonical_new_game_constants;
get_new_game_catalog_omits_absent_optional_world_inputs_on_the_wire;
invalid_request_is_rejected_before_the_adapter_runs;
get_tile_yield_command_wire_shape_and_response;
failed_create_keeps_the_previous_session_generation_and_state;
new_game_catalog_civ_availability_rejects_unpaired_inputs;
new_game_catalog_civ_matrix_profile_matches_canonical_builder_for_known_and_unknown_keys;
new_game_catalog_clamps_city_state_count_with_provider_default_and_remains_read_only;
new_game_catalog_query_returns_confirmed_city_state_menu_helpers;
new_game_catalog_response_is_light_without_map_tiles;
new_game_catalog_roster_queries_match_canonical_helpers_for_valid_inputs;
new_game_catalog_roster_queries_pass_unknown_map_label_to_canonical_helpers;
new_game_catalog_world_queries_delegate_unknown_labels_to_canonical_helpers;
new_game_catalog_world_queries_match_canonical_helpers_for_valid_inputs;
new_game_catalog_civ_availability_uses_only_start_epoch_list_and_matches_canonical_helper;
real_engine_adapter_maps_domain_state_and_rejections;
render_queries_through_real_adapter_answer_their_variant_without_events;
request_and_response_use_the_versioned_frontend_shape;
session_generation_distinguishes_identical_starts_and_binds_render_reads;
siege_battle_commands_have_a_fixed_wire_shape_and_old_responses_are_unchanged;
state_wire_has_no_map_tiles_but_tile_count_and_save_stays_full;
tauri_shell_wires_the_same_command_and_event_contract;
new_game_catalog_civ_availability_batch_equals_single_queries_in_one_call;
non_default_frontend_start_values_deserialize_into_the_rust_dto;
found_first_city_command_founds_capital_and_second_is_rejected
(prefiksy modułów pominięte tam, gdzie nazwa jest unikalna: `bridge::…` w logach CI.)
