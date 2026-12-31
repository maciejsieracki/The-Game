# 10-operator-r1 — R-CLAUDE-D5-CLIPPY-CHUNKS-20261231

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D5-CLIPPY-CHUNKS-20261231
GOAL: `as_chunks` zamiast `chunks_exact` o stałym rozmiarze i usunięty wyjątek `[lints]`; obraz i zachowanie bez zmian.
RUNDY: 1/10

## ZMIANY/COMMIT

- Baza: `da979c1a43641e9cb07902bf230dced276448bc8`, gałąź `claude-wip/d5-chunks`.
- Commit kodu: `0be343067c488ef49f15064ca8257c5990e13a78`. Ten raport jest w osobnym, następnym commicie.
- 59 plików: `rust-port/renderer` (src, tests, `Cargo.toml`), `src-tauri` (src, `Cargo.toml`). `Cargo.lock` i `gra/` bez zmian.
- Sekcje `[lints.clippy]` i `[lints.rust]` (`unknown_lints`) usunięte z obu `Cargo.toml`. Niczego innego nie wymagały.
- 140 miejsc przepisanych. 112 według maszynowej sugestii clippy, 28 ręcznie.
- Dopasowania typów (element to teraz `&[T; N]`, nie `&[T]`):
  - `gpu/draw.rs` `WordHash::bytes`: `let (chunks, rest) = v.as_chunks::<4>()`. Reszta nadal wchodzi do skrótu. To jedyne miejsce, które używało `remainder()`.
  - Porównania z `[u8; 4]`: `**p` (`gpu_fog_of_war`, `gpu_session_map`, `gpu_web_compare`), `*px` (`scene.rs`).
  - Domknięcia `sea`, `green` (`scene.rs`) i `differs` (`e2e_tests.rs`) przyjmują `&[u8; 4]`.
  - `siege_tests.rs`: `pixels` zwraca `Vec<[u8; 4]>` zamiast `Vec<Vec<u8>>` (służy tylko do porównań).
  - `jsmath_v8_parity.rs`: `f64::from_le_bytes(*b)`.
  - `gpu_web_compare.rs` / `session_move.rs`: `screen_box` bez zmiany sygnatury, wywołania podają `.as_slice()`.
- Zostaje jedno `chunks_exact(width)` w `tests/jsmath_v8_parity.rs`, bo rozmiar nie jest stały (clippy go nie zgłasza).
- W pozostałych miejscach reszta po `.0` jest odrzucana tak jak przy `chunks_exact`.

## K1 — miejsca przed zmianą (clippy 1.100.1, bez wyjątku)

| crate / cecha | `--lib` | `--all-targets` |
|---|---|---|
| renderer, domyślna | 23 | 49 |
| renderer, `gpu` | 29 | 95 |
| src-tauri, domyślna | 2 | 2 |
| src-tauri, `gpu3d` | 2 | 45 |

Zbiory się zawierają, więc razem jest 95 + 45 = 140 miejsc. Komentarz w `src-tauri/Cargo.toml` podawał 34 dla `gpu3d`; zmierzone 45.

Numery linii w bazie (ta sama linia może mieć dwa miejsca):

Renderer (ścieżki względem `rust-port/renderer`):
- `src/cities/overlay/badge_assets.rs` 509, 510; `src/geom/ops.rs` 101; `src/geom/polyhedron.rs` 26, 34, 42, 53, 70; `src/geom/shape.rs` 179
- `src/gpu/draw.rs` 417, 1067, 1746; `src/gpu/objects.rs` 123; `src/gpu/part_lod.rs` 46, 53 (te sześć miejsc jest w `--lib` tylko z cechą `gpu`)
- `src/labels/paint.rs` 45, 237 (x2), 388; `src/models/improvements/model.rs` 227, 312; `src/raster/atlas/upload.rs` 175; `src/raster/canvas.rs` 112
- `src/raster/image/jpeg.rs` 35; `src/raster/metric.rs` 34, 53 (x2); `src/raster/path.rs` 140; `src/raster/shadow.rs` 28, 39; `src/scene/graph.rs` 578; `src/session_map/mod.rs` 178
- `tests/atlas_mip.rs` 30 (x2), 262, 263, 264; `battle3d_siege_wall.rs` 410; `cityoverlay_web_parity.rs` 533, 534; `decor_web_parity.rs` 2029, 2031
- `tests/gpu_antialias.rs` 102, 140, 141; `gpu_battle.rs` 185, 376; `gpu_decor.rs` 280, 508; `gpu_fog_of_war.rs` 329; `gpu_rivers.rs` 258 (x2); `gpu_session_map.rs` 149
- `tests/gpu_sprites.rs` 180, 261, 271, 612; `gpu_units.rs` 342, 365, 442; `gpu_wonders.rs` 415
- `tests/gpu_web_compare.rs` 1079, 1195, 1207, 1361, 2123, 2798, 3481, 4554, 4818, 5558, 6000
- `tests/gpu_web_compare/battle.rs` 859; `models.rs` 536; `revolt.rs` 252; `session_move.rs` 603; `walls.rs` 223
- `tests/jsmath_v8_parity.rs` 28; `jsmath_wiring.rs` 471; `label_zoom_web.rs` 338, 494; `misc_web_parity.rs` 521, 989, 1255
- `tests/raster_unit.rs` 18, 139; `rivers_web_parity.rs` 457; `textmix_chromium.rs` 240, 350; `textmix_unify.rs` 218; `token_signs_web.rs` 173, 215, 614; `unit_core_trig.rs` 20; `web_compare_marks/mod.rs` 610

src-tauri (ścieżki względem `src-tauri/src`):
- `gpu3d/build_ghost.rs` 719, 987 (x2); `gpu3d/e2e_tests.rs` 365, 387, 388; `gpu3d/map_ui_tests.rs` 294 (x2); `gpu3d/plate_pick.rs` 679
- `gpu3d/present.rs` 593, 835, 911; `gpu3d/recovery.rs` 512; `gpu3d/runtime.rs` 3687; `gpu3d/siege_tests.rs` 595
- `gpu3d/scene.rs` 1834, 1930, 2095, 2096, 2225, 2226, 2366, 2367, 2424, 2477, 2478, 2616, 2617, 2766, 2767, 2967, 2968, 3118, 3286, 3287, 3771, 3772, 4715 (x2), 5100 (x2), 5476 (x2)
- `render_payload.rs` 286, 403 (jedyne 2 w buildzie domyślnym)

## TESTY

Środowisko: Mesa lavapipe (llvmpipe, Vulkan), `CARGO_INCREMENTAL=0`, debuginfo wyłączone, `strip` włączony (tylko zmienne środowiskowe), prywatny `CARGO_TARGET_DIR`, usuwany po bramkach. "Przed" liczone na czystym eksporcie bazy (`git archive`).

Testy `cargo +1.100.1 test --locked` (przed = po, te same nazwy testów w każdej binarce):

| zestaw | passed | failed | ignored |
|---|---|---|---|
| renderer, `--all-targets` | 866 | 0 | 2 |
| renderer, `--all-targets --features gpu`, `--test-threads=1` | 1015 | 0 | 3 |
| src-tauri, domyślna | 85 | 0 | 0 |
| src-tauri, `--features gpu3d`, `REQUIRE_GPU=1`, `--test-threads=1` | 399 | 0 | 14 |

W logach GPU nie ma ani jednego `SKIPPED`; sonda i e2e nazywają adapter llvmpipe.

K3, obraz: eksport klatek testem `web_compare_scene_exports_rust_frame_and_map` dla wszystkich 87 scen z `run.sh --list-scenes`, w jakościach medium, high i low. To 261 renderów przed i 261 po, wszystkie `rc=0`. Lista SHA-256 wszystkich plików wynikowych (339 PNG, w tym `rust_lit` / `rust_dark`, oraz `map.json` i `scene.json`) jest identyczna bajt w bajt (`cmp`). Strony webowej (`run.sh` z Chromium) nie uruchamiałem: web się nie zmienił, a klatki Rust są identyczne.

K3, MSRV (`cargo +1.88.0`, wszystko `rc=0`):
- renderer: `test --locked --all-targets --features gpu --no-run` oraz `check --locked --all-targets`;
- src-tauri: `check --locked --all-targets`, z `--features gpu3d` i bez.

K4:
- `cargo +1.100.1 clippy --locked ... -- -D warnings`: 8 konfiguracji z tabeli K1, 0 ostrzeżeń.
- `cargo +1.100.1 fmt --all -- --check` (renderer, src-tauri): zielone.
- `check-new-code-en.mjs --mode error --base da979c1a43...`: 0 trafień.
- `git diff --check da979c1a43..HEAD`: zielone.
- `node tools/bramki-przed-push.mjs --base da979c1a43...`: 14 szybkich bramek zielonych, w tym strażniki cargo-locked, MSRV, wersje w locku, pokrycie lintów, web-compare oraz `frontend-v2-szybkie` i `harness:newgame-rust-path` po `npm ci` (potem `node_modules` usunięte).
- Długie bramki skryptu (`--pelne`) nie były uruchamiane przez skrypt. Renderer i src-tauri (clippy, testy) sprawdziłem ręcznie jak wyżej. `client-*`, `bridge-contract-cjs`, `frontend-v2-testy-node` i `web-compare-lokalnie` nie były uruchomione.

## UWAGI

1. Domyślny clippy kontenera (stable 1.97) z `-D warnings` daje w rendererze jeden błąd `needless_range_loop` w `tests/cities_revolt_web.rs:230`. Ten plik nie jest zmieniony w tym temacie i leży poza listą miejsc. CI używa 1.100.1, gdzie jest zielono. src-tauri na 1.97 jest zielone. Sprawdzone z `--keep-going`: innych błędów ani `unknown_lints` nie ma.
2. Pierwszy przebieg bazowy testów `gpu3d` został przerwany sygnałem SIGTERM (`rc=143`) w trakcie `siege_tests`, bez żadnego FAILED. Przyczyny nie ustaliłem. Powtórka w osobnej sesji procesu przeszła w całości i to ona jest w tabeli.
3. Buildu na Windows nie sprawdzałem lokalnie. W źródłach nie zostało żadne `chunks_exact` o stałym rozmiarze, także pod `cfg(windows)`.

BLOKADY: brak
NASTĘPNY KROK: Evaluator
DEPLOY/PUSH: NIE WYKONANO
