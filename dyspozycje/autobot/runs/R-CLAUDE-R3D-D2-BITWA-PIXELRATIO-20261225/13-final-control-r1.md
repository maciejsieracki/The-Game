# Final Control, runda 1

STATUS: PASS
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-BITWA-PIXELRATIO-20261225
GOAL: bitwa w oknie 3D jest rysowana w rozdzielczości wynikającej ze skali ekranu, takiej samej niezależnie od oddalenia mapy, jak w web.
ZMIANY/COMMIT: oceniony stan `c020798db4cb735ee5cd241a5d81a65d0f1fadfe`; Final Control nic nie zmienił i nie commitował.

- Merge-base z bazą: `91b2673e4ff7cc18e6c0482a7f764774570fbb37`, zgodny z dispatchem.
- Zakres (`git diff --stat 91b2673e4 HEAD`): `gpu3d/{battle,resize_leak_tests,runtime,siege_tests}.rs`, `src-tauri/src/lib.rs` (tylko komentarz) i katalog runu. Wszystko w allowliście; `gra/` i `rust-port/` bez zmian.

## Orzeczenie o zarzutach

**1. NAPRAW, wykonane w stanie końcowym.** Zarzut był słuszny, a obie tezy odpowiedzi się potwierdzają:

- Web @ `07d2fbd72`, `battleScene.ts:3414`: `this.renderer.setPixelRatio(window.devicePixelRatio);`, bez limitu.
- Test ma skale `[1.0, 1.5, 2.0, 3.0_f64]` i `near = scale.min(2.0)`; bitwa oczekuje pełnego `scale`.
- Moja mutacja `get_or_insert(device_pixel_ratio.min(2.0))` w `battle.rs` daje test czerwony tylko przy skali 3: 160x96 zamiast 240x144.
- Bez mutacji test jest zielony, a całe `--lib` ma 324 zielone, 0 czerwonych, 12 pominiętych.

Nic więcej nie trzeba poprawiać.

## Kryteria końca

Dispatch nie ma dopisków z nowymi kryteriami. Pomiary na świeżym worktree stanu `c020798db`.

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| 1. Tabela pixel ratio | Odczyt `tabela-pixelratio.md`: jest mapa blisko i daleko, skala 1, 1,5 i 2 (dodatkowo 3), wszystkie wymagane chwile, web z plik:linia, port przed i po, stan. Kolumna „po” zgadza się z moim uruchomieniem testów B i S. Kolumna „przed” (skala 1-2, mapa daleko) zgadza się z mutacją, w której bitwa bierze pixel ratio mapy: 180x108, 120x72, 90x54. | spełnione |
| 2. Rozmiar bitwy równy oknu; powrót mapy; pierwsze klatki | Test B `a_battle_has_the_pixel_ratio…`: pierwsza klatka bitwy 240x144 w oknie 240x144 w 8 z 8 przypadków, a pierwsza klatka mapy po bitwie ma swój rozmiar (np. 90x54 i 240x144 przy skali 2). Test S `a_storm_over_a_distant_map…`: mapa 240x150, bitwa i ekran końca 480x300, inny rozmiar okna 450x360, mapa po bitwie 240x150. Po zmianie skali w trakcie bitwy 337x270 w oknie 450x360, bo web ustawia skalę raz (`:3414`), a potem woła tylko `setSize` (`:9296-9307`). | spełnione |
| 3. Kamera, kliknięcia, kółko, panele przy każdej skali | `cargo test --features gpu3d --lib`: zielone `mouse_moves_the_battle_camera_like_the_web` (dane dla skali 1, 1,5 i 2), testy paneli i testy szturmu. Przeliczanie myszy (`css_point`, `canvas_of`) korzysta z rozmiaru CSS okna, nie z rozmiaru bufora; `battle_camera.rs` bez zmian. | spełnione |
| 4. Bez zbędnych tekstur i wycieku | `turns_of_map_and_battle_free_gpu_resources`: przez 6 przejść identyczne liczniki (mapa 4 103 936 B, bitwa 4 263 936 B w buforach grupy 2; liczba obiektów stała). `battle_window_changes_free_gpu_resources` i `map_window_changes_free_gpu_resources` zielone. Diff nie dodaje żadnego przydziału; tekstura klatki bitwy powstaje przy każdym rysowaniu tak samo jak przed tematem (`render_battle_field_texture`, poza allowlistą). | spełnione |
| 5. Koszt klatki | `cargo test … perf_battle_frame_over_a_distant_map -- --ignored --nocapture`, llvmpipe (LLVM 20.1.2, Mesa 25.2.8, procesor), okno 1920x1080, mediana z 15, przed i po: skala 1: 3123 i 3512 ms; skala 1,5: 4436 i 6243 ms; skala 2: 5944 i 9732 ms. Budowa debug na wspólnej maszynie, więc liczą się tylko proporcje, i to w przybliżeniu. | spełnione |
| 6. Komentarze z pozycji 23 | Porównanie z kodem: `route_cmd` z `world_input_allowed`, `gpu3d_input` z `parse_input` i `accept_input`; opisy są zgodne. W `lib.rs` diff obejmuje tylko linie `///`. | spełnione |
| 7. Test na prawdziwej bitwie i pętli okna, czerwony po cofnięciu; bramki | 5 mutacji, wszystkie czerwone: limit 2,0; skala czytana co klatkę; pixel ratio mapy w bitwie (czerwone oba testy); spóźniony zoom mapy (czerwone oba); brak zapisu skali przy otwarciu. Test S idzie przez `handle_cmd`, `tick_frame` i `draw_window`, tę samą funkcję co `thread_main`, i czyta rozmiar tekstury. Żaden test ani asercja nie zostały usunięte. | spełnione |

Niezmierzone, zgodnie z dispatchem: prawdziwy ekran o skali 2 i przenoszenie okna między monitorami (zakaz uruchamiania natywnej aplikacji).

## TESTY

Rust 1.100.1, polecenia cargo pod wspólną blokadą.

| Bramka | Wynik |
|---|---|
| `cargo test --features gpu3d --lib` | 324 zielone, 0 czerwonych, 12 pominiętych |
| `cargo clippy --all-targets -- -D warnings`, z cechą gpu3d i bez niej | kod 0, kod 0 |
| `cargo fmt --check`, `git diff --check` | kod 0, kod 0 |
| `rust-port/engine`: `cargo test --test bridge_contract` | 66 zielonych |
| `check-new-code-en.mjs --base 91b2673e4 --head HEAD` | kod 0, 0 trafień |
| `node tools/bramki-przed-push.mjs` | najpierw kod 2 (brak `node_modules`); po podpięciu katalogu kod 0, szybkie bramki zielone |

Nie uruchomiono: bramek długich i tylko-CI z `bramki-przed-push` poza clippy, które wykonałem osobno, oraz testu `battle_over_a_drawn_map_changes_free_gpu_resources` (pominięty domyślnie już przed tematem).

BLOKADY: brak. Informacja dla integracji (`git merge-tree` ze stanem `c020798db`), nie jest to wada tematu:

- `origin/rust-port-wip/civ3-claude-20261220` (`975ac6912f`, zawiera już D2-52B+41): konflikt tylko w liście importów `siege_tests.rs`; trzeba zostawić `publish_guards` i `test_render_window`.
- `claude-wip/d2-nastepna-armia` (`c598ba6e6a`): konflikt w `runtime.rs` i `siege_tests.rs`.
- `claude-wip/d2-awaria-gpu` (`52a9a2a1c2`): konflikt w `runtime.rs`.

Po scaleniu trzeba powtórzyć `cargo test --features gpu3d --lib`.

RUNDY: 1/5
NASTĘPNY KROK: push na `rust-port-wip/claude-d2-pixelratio-fc` i integracja orkiestratora.
DEPLOY/PUSH: NIE WYKONANO
