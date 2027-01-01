# Tabela: test gpu3d bez adaptera, sposób pomijania PRZED i PO

Stan aktualny (runda 6, Obrona, po scaleniu wip `3406c5b98d`): 52 testy kończą się błędem przy `REQUIRE_GPU=1` bez adaptera (42 z grupy A, 10 z grupy B), 0 pozycji BRAK, 0 linii `SKIPPED`. Liczby z rund 1-5 i pomiar Operatora rundy 6 niżej są historyczne; aktualny pomiar w sekcji „Runda 6, Obrona” na końcu pliku.

Pomiar PRZED: `REQUIRE_GPU=1`, wymuszony brak adaptera (`WGPU_BACKEND=vulkan VK_ICD_FILENAMES=/nonexistent/icd.json`), baza `5173292df`, `cargo test --features gpu3d --lib gpu3d` (log: `log-…/before-forced-require.log`): 304 zdanych, 10 niezdanych, 14 ignorowanych. 39 testów przechodzi CICHO (linia `SKIPPED` na stderr, wynik `ok`).

Pomiar PO (runda 2): ten sam tryb, zmiana w worktree (log: `log-…/after-forced-require-r2.log`): 275 zdanych, 44 niezdanych, 14 ignorowanych, łącznie 333 uruchomione (+5 testów `gpu3d::test_gpu`). Bez `REQUIRE_GPU` (log: `log-…/after-forced-noreq-r2.log`): 319 zdanych, 0 niezdanych, 14 ignorowanych. 34 testy z grupy A kończą się błędem `GPU adapter required [...]`; 10 niezdanych z PRZED pozostaje niezdanych bez zmian (grupa B). Liczba cichych pominięć: 39 → 5; pozostałe 5 to testy siege w grupie BRAK (poniżej), czekające na D6.

Runda 2 (dopisek właściciela): `siege_tests.rs` wrócił do stanu z bazy `5173292df` (zajęty przez D6). Jego miejsce pomijania (`siege_tests.rs:521`, `Screen::new`) zostaje ciche do scalenia D2 z D6. Strażnik w `test_gpu.rs` ma nazwany wyjątek `UNMIGRATED_SITE` (dwie linie: `match GpuContext::new_headless() {` i `eprintln!` z `SKIPPED [siege battle picture]`), które muszą wystąpić dokładnie raz (test `unmigrated_site_occurs_once`); wyjątek omija tylko te dwie linie w obu strażnikach. Mutacja: zmiana tekstu miejsca w `siege_tests.rs` (plik przywrócony z kopii) daje czerwień `unmigrated_site_occurs_once` i `skips_go_through_the_one_helper` (log: `log-…/r2-mutant-exception.log`).

Runda 3 (dopisek właściciela, RUNDA 3/10): scalono wip `3b3a0c000a` (`git merge --no-ff`, bez rebase; commit scalenia `404cceddf3`). Strażnik czerwieniał 36 vs 35: nowy test wip `runtime.rs` `LodLoop::new` (D2-93) pisał własną linię `SKIPPED [gpu3d lod window]` przez `eprintln!`. Zmieniono to miejsce na `test_gpu::no_adapter("gpu3d lod window", &err)`; test `window_loop_drops_solids_and_shore_from_level_2_like_the_web` przy wymuszonym braku adaptera z `REQUIRE_GPU=1` kończy się błędem. Przegląd pozostałych miejsc pomijania wnoszonych przez wip: literalne `SKIPPED [` w `src-tauri/src/gpu3d` to tylko `runtime.rs` (LOD, naprawiony) i `siege_tests.rs:521` (nazwany wyjątek, bez zmian, plik nietknięty). Żadnych nowych `new_headless()` ani `request_adapter(` poza `no_adapter` (strażnik `every_adapter_request_is_a_skip_site_or_fails_loudly` przechodzi). `siege_tests.rs` nie zmieniony względem wip. Wiersz LOD dodano do grupy A (PRZED: ciche pominięcie w wip; PO: błąd), więc grupa A ma 35 błędów PO + 5 BRAK (siege). Log przy wymuszonym braku (`r3-forced-require.log`): 292 zdanych, 45 niezdanych, 14 ignorowanych, 351 uruchomionych; niezdane = 34 grupa A + 10 grupa B + LOD (45). Zero linii `SKIPPED` na stderr przy `REQUIRE_GPU=1`, pięć testów siege nadal przechodzi cicho (wyjątek). Bez `REQUIRE_GPU` (log: `r3-normal-a.log`, `r3-normal-b.log`; podział na dwa wywołania, bo jedno przekroczyło limit 900 s): wyniki w sekcji "Wynik rundy 3" poniżej.

Pomocnik: `src-tauri/src/gpu3d/test_gpu.rs`, funkcja `no_adapter(what, err)`. Bez `REQUIRE_GPU=1`: wiersz `SKIPPED [what]: no GPU adapter (err)` na prawdziwym stderr (przed zmianą część linii szła przez `eprintln!`, którego libtest nie pokazuje dla testu zdanego, więc CI nie widziało pominięcia). Z `REQUIRE_GPU=1`: panika `GPU adapter required [what]`.

## Grupa A: pominięcie CICHE przed (39 testów w pierwotnym pomiarze, plus LOD i 2 testy napisu oblężenia z wip): 42 błąd PO, 0 BRAK

| Test | Plik:linia PRZED | PRZED przy REQUIRE_GPU=1 | PO |
|---|---|---|---|
| runtime::tests::window_loop_drops_solids_and_shore_from_level_2_like_the_web (helper `LodLoop::new`, wprowadzony przez wip D2-93) | runtime.rs:2633 | nie było w bazie; w wip: `SKIPPED` (eprintln), ok | błąd (`no_adapter`, runda 3) |
| siege_label_tests::window_redraw_places_the_label_by_css_pixels_at_any_pixel_ratio (wprowadzony przez wip D2-94) | siege_label_tests.rs:359 | nie było w bazie; w wip: `SKIPPED` (eprintln), ok | błąd (`no_adapter`, runda 6) |
| siege_label_tests::window_picture_shows_the_siege_label_near_and_far (wprowadzony przez wip D2-94) | siege_label_tests.rs:439 | nie było w bazie; w wip: `SKIPPED` (eprintln), ok | błąd (`no_adapter`, runda 6) |
| scene::tests::session_renders_offscreen_when_a_gpu_exists | scene.rs:1817 | ok (SKIPPED) | błąd |
| scene::tests::window_frame_hides_unknown_relief_and_shows_known_land | scene.rs:1908 | ok (SKIPPED) | błąd |
| scene::tests::window_labels_plates_and_city_badges_follow_fog_and_camera | scene.rs:2074 | ok (SKIPPED) | błąd |
| scene::tests::window_rivers_follow_fog_reveal_keys_and_zoom_lod | scene.rs:2179 | ok (SKIPPED) | błąd |
| scene::tests::quality_presets_drive_window_effects | scene.rs:2287 | ok (SKIPPED) | błąd |
| scene::tests::window_draws_city_models_of_the_live_session | scene.rs:2446 | ok (SKIPPED) | błąd |
| scene::tests::window_draws_revolt_and_siege_icons_over_the_city | scene.rs:2596 | ok (SKIPPED) | błąd |
| scene::tests::window_frame_shows_selection_reachable_range_and_route | scene.rs:2737 | ok (SKIPPED) | błąd |
| scene::tests::window_route_turn_labels_hover_pick_and_clear_selection | scene.rs:2947 | ok (SKIPPED) | błąd |
| scene::tests::window_start_view_focuses_the_start_circle_like_the_web | scene.rs:3108 | ok (SKIPPED) | błąd |
| scene::tests::window_draws_territory_borders_of_the_live_session | scene.rs:3254 | ok (SKIPPED) | błąd |
| scene::tests::window_frame_shows_the_map_objects | scene.rs:3734 | ok (SKIPPED) | błąd |
| scene::tests::window_frame_shows_the_decor_and_wonders | scene.rs:4685 | ok (SKIPPED) | błąd |
| scene::tests::window_frame_shows_the_map_overlays | scene.rs:5073 | ok (SKIPPED) | błąd |
| scene::tests::window_unit_ring_follows_a_change_of_relation | scene.rs:5457 | ok (SKIPPED) | błąd |
| present::tests::equal_size_keeps_the_bytes_on_every_surface_format | present.rs:796 | ok (SKIPPED) | błąd |
| present::tests::gpu_copy_reproduces_the_offscreen_bytes | present.rs:696 | ok (SKIPPED) | błąd |
| present::tests::next_frame_replaces_the_shown_one | present.rs:826 | ok (SKIPPED) | błąd |
| present::tests::smaller_frame_is_stretched_like_the_web_canvas | present.rs:903 | ok (SKIPPED) | błąd |
| runtime::tests::large_map_draw_list_is_cached_and_frames_match | runtime.rs:2657 | ok (SKIPPED) | błąd |
| runtime::tests::window_gpu_cache_uploads_only_changed_batches | runtime.rs:2980 | ok (SKIPPED) | błąd |
| runtime::tests::targets_follow_resizes_without_accumulating | runtime.rs:3474 | ok (SKIPPED) | błąd |
| runtime::tests::session_pixel_ratio_follows_scale_and_zoom_without_leaking_targets | runtime.rs:3578 | ok (SKIPPED) | błąd |
| runtime::tests::window_frames_reach_the_screen_without_leaving_the_gpu | runtime.rs:3628 | ok (SKIPPED) | błąd |
| runtime::tests::window_frames_do_not_accumulate_gpu_resources | runtime.rs:3733 | ok (SKIPPED) | błąd |
| battle_camera::tests::moved_camera_changes_the_battle_picture | battle_camera.rs:1396 | ok (SKIPPED) | błąd |
| battle_camera::tests::bars_of_every_drawn_frame_face_the_camera_like_the_web | battle_camera.rs:1508 | ok (SKIPPED) | błąd |
| battle_camera::tests::the_first_picture_after_a_move_has_the_turned_bars | battle_camera.rs:1597 | ok (SKIPPED) | błąd |
| plate_pick::tests::every_painted_badge_pixel_is_a_hit | plate_pick.rs:505 | ok (SKIPPED) | błąd |
| map_ui_tests::the_state_of_main_changes_the_picture (helper `Gpu::new`) | map_ui_tests.rs:280 | ok (SKIPPED) | błąd |
| build_ghost::tests::the_messages_of_main_reach_the_picture (helper `headless`) | build_ghost.rs:967 | ok (SKIPPED) | błąd |
| build_ghost::tests::window_picture_shows_the_build_mode (helper `headless`) | build_ghost.rs:967 | ok (SKIPPED) | błąd |
| build_ghost::tests::window_picture_shows_the_city_ghosts (helper `headless`) | build_ghost.rs:967 | ok (SKIPPED) | błąd |
| build_ghost::tests::window_picture_shows_the_siege_pulse (helper `headless`) | build_ghost.rs:967 | ok (SKIPPED) | błąd |
| siege_tests::a_storm_over_a_distant_map_is_drawn_at_the_scale_of_the_screen (helper `Screen::new`) | siege_tests.rs:521 | ok (SKIPPED) | błąd (`no_adapter`, runda 6 Obrona) |
| siege_tests::bars_face_the_camera_through_a_whole_storm (helper `Screen::new`) | siege_tests.rs:521 | ok (SKIPPED) | błąd (`no_adapter`, runda 6 Obrona) |
| siege_tests::storm_with_a_catapult_runs_from_the_start_to_the_map (helper `Screen::new`) | siege_tests.rs:521 | ok (SKIPPED) | błąd (`no_adapter`, runda 6 Obrona) |
| siege_tests::storm_with_a_ram_and_towers_runs_from_the_start_to_the_map (helper `Screen::new`) | siege_tests.rs:521 | ok (SKIPPED) | błąd (`no_adapter`, runda 6 Obrona) |
| siege_tests::the_city_panel_over_a_storm_changes_only_the_map_under_it (helper `Screen::new`) | siege_tests.rs:521 | ok (SKIPPED) | błąd (`no_adapter`, runda 6 Obrona) |

Wiersze z helperami wskazują miejsce wywołania pomocnika (`Gpu::new`, `headless`, `Screen::new`), z którego test korzysta.

## Grupa A2: test ignorowany (`#[ignore]`, uruchamiany na żądanie)

| Test | Plik:linia PRZED | PRZED | PO |
|---|---|---|---|
| runtime::tests::perf_large_map_frame_times | runtime.rs:3252 | SKIPPED, ok (przy `--ignored`) | błąd przy REQUIRE_GPU=1, SKIPPED bez niego (ten sam pomocnik; nie uruchamiano z `--ignored`, bo to pomiar) |

## Grupa B: już PRZED błąd przy REQUIRE_GPU=1 (zachowanie bez zmian, ta sama ścieżka pomocnika lub panika)

| Test | Plik:linia PRZED | PRZED | PO |
|---|---|---|---|
| e2e_tests::new_game_move_end_turn_frames | e2e_tests.rs:414 | błąd (panika) | błąd (`no_adapter` z REQUIRE_GPU=1) |
| recovery::tests::a_failure_closes_the_battle_and_tells_main | recovery.rs:296 (`open_headless`) | błąd (panika) | błąd |
| recovery::tests::battle_comes_back_on_a_new_device_where_it_was | recovery.rs:296 | błąd (panika) | błąd |
| recovery::tests::errors_of_the_device_do_not_panic_and_end_it | recovery.rs:296 | błąd (panika) | błąd |
| recovery::tests::map_comes_back_on_a_new_device | recovery.rs:296 | błąd (panika) | błąd |
| resize_leak_tests::a_battle_has_the_pixel_ratio_of_the_screen_and_the_map_its_own | resize_leak_tests.rs:215 | błąd (assert) | błąd |
| resize_leak_tests::battle_window_changes_free_gpu_resources | resize_leak_tests.rs:215 | błąd (assert) | błąd |
| resize_leak_tests::map_window_changes_free_gpu_resources | resize_leak_tests.rs:215 | błąd (assert) | błąd |
| resize_leak_tests::one_kept_resource_per_change_is_a_leak | resize_leak_tests.rs:215 | błąd (assert) | błąd |
| resize_leak_tests::turns_of_map_and_battle_free_gpu_resources | resize_leak_tests.rs:215 | błąd (assert) | błąd |

Uwaga: `recovery.rs` i `resize_leak_tests.rs` mają własne pomocniki (`open_headless`, `Gpu::new`); po zmianie wywołują `no_adapter`, a w trybie REQUIRE_GPU=1 panikują przez nie. Komunikat błędu jest ujednolicony.

## Grupa C: poza zakresem (panika bez pomijania, nie zmieniono)

| Miejsce | Powód |
|---|---|
| runtime.rs:3826 `perf_window_frame_handoff`, resize_leak_tests.rs:739 `perf_battle_frame_over_a_distant_map` (`expect("adapter")`) | Testy ignorowane; bez adaptera zawsze panikują, nie pomijają. |
| runtime.rs:188 `init_gpu` oraz mod.rs:775 | Kod produkcyjny, nie test. |

## Zgodność z konwencją rust-port

`rust-port/renderer/tests/gpu_probe.rs` pomija test wyłącznie przy `RequestAdapterError::NotFound`, a każdy inny błąd kończy się niepowodzeniem; zmiennej `REQUIRE_GPU` nie czyta żaden plik `.rs` w `rust-port/`. Konwencja `REQUIRE_GPU` istnieje tylko w `src-tauri/src/gpu3d` (e2e, recovery, resize_leak) i w `.github/workflows/tauri-gpu3d.yml`. Zmiana dotyczy tylko `src-tauri/src/gpu3d`, zgodnie z allowlistą.

## Dowody mutacji (tryb sprawdzający)

1. Usunięty warunek paniki w `no_adapter_line` (`if false && require`): `require_gpu_turns_a_missing_adapter_into_a_failure` pada. Plik przywrócony z kopii.
2. Jedno wywołanie `no_adapter` w `present.rs:826` zamienione z powrotem na `eprintln!("SKIPPED …")`: `skips_go_through_the_one_helper` pada z lokalizacją `present.rs:826`. Plik przywrócony z kopii.

## Wynik rundy 3 (stan historyczny: po scaleniu i poprawce LOD, przed commitem 2b0ce64852)

Liczby poniżej są aktualne dla stanu rundy 3 i nie odpowiadają już HEAD; aktualny pomiar jest w sekcji „Stan na HEAD ab44fbcf3c” na końcu pliku.

- Wymuszony brak adaptera, `REQUIRE_GPU=1` (`r3-forced-require.log`): 292 zdanych, 45 niezdanych, 14 ignorowanych (351). Niezdane = 34 grupa A + LOD (runda 3) + 10 grupa B. Zero linii `SKIPPED` na stderr; pięć testów siege przechodzi cicho przez nazwany wyjątek `UNMIGRATED_SITE` (grupa BRAK).
- Normalnie, bez `REQUIRE_GPU` (podział na dwa wywołania, bo jedno przekroczyło limit 900 s): `r3-normal-a.log` 284 zdanych, 0 niezdanych, 10 ignorowanych; `r3-normal-b.log` (filtr `gpu3d::siege_tests`) 53 zdanych, 0 niezdanych, 4 ignorowane. Razem 337 zdanych, 14 ignorowanych.
- Strażnicy `test_gpu`: `every_adapter_request_is_a_skip_site_or_fails_loudly`, `require_gpu_turns_a_missing_adapter_into_a_failure`, `skips_go_through_the_one_helper`, `unmigrated_site_occurs_once`, `without_require_gpu_a_missing_adapter_is_a_skip_line` zielone w obu trybach.
- `cargo fmt --check`, `cargo clippy --locked --features gpu3d --all-targets -- -D warnings`, `cargo clippy --locked --all-targets -- -D warnings`: rc 0 (`r3-gate-*.log`).
- `git diff --check` rc 0; `tools/i18n/check-new-code-en.mjs --base 3b3a0c000… --head HEAD`: 0 trafień.
- `tools/bramki-przed-push.mjs --base 3b3a0c000…`: szybkie bramki zielone, exit 0; dlugie gpu3d-lokalnie i src-tauri-clippy zastąpione powyższymi przebiegami, `--pelne` nie uruchamiano (ten tryb uruchamia cargo bez blokady).
- Testy node frontend-v2 (lista z `frontend-v2-testy-node`, `r3-frontend-node.log`): rc 0, check-frontend-ci-paths ok.

## Stan na HEAD ab44fbcf3c (runda 5; korekta ustalenia 1 z Final Control rundy 4)

Pomiar wykonany przez Final Control rundy 4 na `ab44fbcf3c7edb3186ce72f06c168ecbd4454568` (= HEAD gałęzi `claude-wip/d2-adapter-r3`, drzewo src-tauri czyste); zapis: `runs/…/25-final-control-r4.md`. Różnica względem rundy 3 wynika z commita `2b0ce64852`, który dodał jeden test strażnika (`stray_request_next_to_a_call_is_caught_by_the_count`, zdany) i przeniósł strażnika `every_adapter_request_is_a_skip_site_or_fails_loudly` do funkcji `adapter_site_offenders`. Zmiana nie dotyka ścieżek runtime, więc liczby niezdanych testów nie zmieniły się.

- Wymuszony brak adaptera, `REQUIRE_GPU=1` (`WGPU_BACKEND=vulkan VK_ICD_FILENAMES=/nonexistent/icd.json`, `cargo test --features gpu3d --lib gpu3d::`): 293 zdanych, 45 niezdanych, 14 ignorowanych (352 uruchomione). Wszystkie 45 niezdanych to panika `GPU adapter required [...]`; zero linii `SKIPPED` na stderr. Poprzednio (runda 3) podano 292/45/14 (351).
- Wymuszony brak adaptera, bez `REQUIRE_GPU`: 338 zdanych, 0 niezdanych, 14 ignorowanych; 45 linii `SKIPPED [...]: no GPU adapter (...)` na stderr. Poprzednio podano 337 zdanych.
- Normalnie (`cargo test --features gpu3d --lib gpu3d::`): 338 zdanych, 0 niezdanych, 14 ignorowanych.
- Strażnicy `test_gpu` (7 testów, wszystkie zielone w obu trybach, `cargo test --features gpu3d --lib gpu3d::test_gpu`: 7 passed):
  1. `require_gpu_turns_a_missing_adapter_into_a_failure`
  2. `without_require_gpu_a_missing_adapter_is_a_skip_line`
  3. `unmigrated_site_occurs_once` (nazwany wyjątek `UNMIGRATED_SITE`, `siege_tests.rs:521`)
  4. `skips_go_through_the_one_helper`
  5. `loud_sites_occur_once` (dodany w `c2df01029c`)
  6. `every_adapter_request_is_a_skip_site_or_fails_loudly`
  7. `stray_request_next_to_a_call_is_caught_by_the_count` (dodany w `2b0ce64852`)

Poprzednia lista w sekcji „Wynik rundy 3” wymieniała 5 strażników; brakujące to pozycje 5 i 7.

## Runda 6: scalenie z partią 9 (`2aed559019`), commit kodu `aa2e7281c1`

Po scaleniu (`git merge --no-ff`, bez konfliktów) dwa nowe miejsca pomijania w `siege_label_tests.rs` (D2-94) pisały własną linię przez `eprintln!`. Oba wywołują teraz `test_gpu::no_adapter`; gałąź `Err(other) => panic!` bez zmian. Innych nowych miejsc pomijania z wip nie ma (`grep` po `SKIPPED [`, `new_headless()`, `request_adapter(` w `src-tauri/src/gpu3d`).

D6 53+54 nie jest w `2aed559019` (`253fc75b49` nie jest przodkiem), więc nazwany wyjątek `UNMIGRATED_SITE` zostaje, a `siege_tests.rs` jest identyczny z wersją z `2aed559019`.

| Przebieg `cargo test --features gpu3d --lib` (toolchain 1.100.1) | Wynik |
|---|---|
| `gpu3d::`, wymuszony brak adaptera, `REQUIRE_GPU=1` | 314 zdanych, 47 niezdanych, 14 ignorowanych; 47 paniki `GPU adapter required [...]`, 0 linii `SKIPPED` |
| `gpu3d::`, wymuszony brak adaptera, bez `REQUIRE_GPU` | 361 zdanych, 0 niezdanych, 14 ignorowanych; 47 linii `SKIPPED [...]: no GPU adapter` |
| `gpu3d::` bez `siege_tests`, normalnie | 308 zdanych, 0 niezdanych, 10 ignorowanych |
| `gpu3d::siege_tests`, normalnie | 53 zdanych, 0 niezdanych, 4 ignorowane |
| poza `gpu3d::`, normalnie | 92 zdanych, 0 niezdanych |

Mutacja: przywrócenie `eprintln!` w `siege_label_tests.rs:359` daje czerwień `skips_go_through_the_one_helper` i `every_adapter_request_is_a_skip_site_or_fails_loudly` (5 pozostałych zielonych); plik przywrócony z kopii.

## Runda 6, Obrona: scalenie z wip `3406c5b98d`, siege_tests przez test_gpu::no_adapter (commit kodu `0f48cabde0`)

D6 53+54 (`253fc75b49`) jest na wip, więc nazwany wyjątek z rund 2-6 nie obowiązuje. `siege_tests.rs` (`Screen::new`) wywołuje `test_gpu::no_adapter("siege battle picture", &err)`; z `test_gpu.rs` usunięto `UNMIGRATED_SITE`, `is_unmigrated_site` i test `unmigrated_site_occurs_once`. Strażników jest 6. Wzmianki o wyjątku w sekcjach rund 2-6 wyżej są historyczne.

Nowa baza zakresu: `3406c5b98de983cde91e56c3348deadf94f8b7ef`.

| Przebieg `cargo test --locked --features gpu3d --lib` (toolchain 1.100.1) | Wynik |
|---|---|
| `gpu3d::`, wymuszony brak adaptera, `REQUIRE_GPU=1` | 319 zdanych, 52 niezdane, 14 ignorowanych; 52 paniki `GPU adapter required [...]`, 0 linii `SKIPPED` |
| `gpu3d::`, wymuszony brak adaptera, bez `REQUIRE_GPU` | 371 zdanych, 0 niezdanych, 14 ignorowanych; 52 linie `SKIPPED [...]: no GPU adapter` (w tym 5 `siege battle picture`) |
| całość bez `siege_tests`, normalnie | 408 zdanych (316 z gpu3d i 92 spoza), 0 niezdanych, 10 ignorowanych |
| `gpu3d::siege_tests`, normalnie | 55 zdanych, 0 niezdanych, 4 ignorowane |

Mutacja: przywrócenie `eprintln!` w `siege_tests.rs` daje czerwień `skips_go_through_the_one_helper` i `every_adapter_request_is_a_skip_site_or_fails_loudly` (4 pozostałe zielone); plik przywrócony z kopii.
