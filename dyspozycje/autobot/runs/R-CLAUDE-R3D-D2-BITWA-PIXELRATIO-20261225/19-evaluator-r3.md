# Evaluator, runda 3: R-CLAUDE-R3D-D2-BITWA-PIXELRATIO-20261225

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-BITWA-PIXELRATIO-20261225 (D2-92 i D2-23)
GOAL: bitwa w oknie 3D jest rysowana w rozdzielczości wynikającej ze skali ekranu, takiej samej niezależnie od oddalenia mapy, jak w web (pin 07d2fbd72).
ZMIANY/COMMIT: oceniony `e85cabe35787f00acc9f940c73e7a7913958f6ca` (scalenie `270728ced7`, rodzice `2ab80ef44b` i `16de03b37d`, potem same raporty). Kodu nie poprawiałem i nie commitowałem.

Nie znalazłem wady w zakresie tematu.

## Zakres i scalenie

- `git diff 16de03b37d e85cabe357`: `gpu3d/{battle,resize_leak_tests,runtime,siege_tests}.rs`, `lib.rs` (tylko `///`) i katalog runu. Wszystko w allowliście; `gra/` i `rust-port/` bez zmian tematu. Cały diff kodu przeczytany.
- `git show --remerge-diff 270728ced7`: tylko trzy miejsca (dwa w `runtime.rs`, lista importów w `siege_tests.rs`), obie strony zachowane zgodnie z Final Control rundy 2. `git diff 270728ced7 HEAD`: tylko `17-final-control-r2.md` i `18-operator-r3.md`.
- Testy po nazwach: względem `16de03b37d` nie brakuje żadnego. Względem `2ab80ef44b` i bazy brakuje tylko `only_a_march_of_the_same_unit_and_turn_focuses`; usunął go wip razem z `MarchPoint` (diff `camera.rs` między bazą a `16de03b37d`). `#[test]`: 357 na wip, 361 po scaleniu; `#[ignore]`: 11 i 12 (pomiar tematu).
- Stopki commitów tematu: bez nazwy modelu.
- Web przez `git show`: `battleScene.ts:3414` (`setPixelRatio(window.devicePixelRatio)`), `:9296-9307` (tylko `setSize`), `scene.ts:1630` i `:3243`, `zoomLod.ts` `effectivePixelRatio`, `main.ts` `setZoomLod` po `camCtrl.update()`. Zgodne z opisami.
- Komentarze z pozycji 23 porównane z `accept_input`, `parse_input`, `route_cmd` i `world_input_allowed` na scalonym drzewie: zgodne.
- Nowy kod z wip: `recovery.rs` (`drop_gpu`) nie rusza zapamiętanej skali bitwy. `set_zoom_flags` w `frame_size` zmienia tylko flagi klatki i nie gasi przebudowy LOD w `set_zoom_lod` (porównanie idzie z `World::zoom`).

## Kryteria końca (świeży worktree na e85cabe357, Rust 1.100.1)

Maszyna: "vm", Intel Xeon 2,30 GHz, 4 rdzenie, llvmpipe (LLVM 20.1.2, Mesa 25.2.8), jądro 6.18.44.

| Kryterium | Pomiar | Wynik |
|---|---|---|
| 1. Tabela | `tabela-pixelratio.md` przeczytana; kolumna "po" zgodna z moim przebiegiem `--nocapture` (8 wierszy matrycy przy 4 skalach i 8 chwil szturmu) | spełnione |
| 2. Bitwa w pikselach fizycznych, mapa wraca do swojej reguły, pierwsze klatki | np. skala 2, mapa daleko: 90x54, 240x144, 240x144; szturm: 240x150, 480x300 od pierwszej klatki, po zmianie skali w bitwie 337x270 (jak web), po bitwie 240x150 | spełnione |
| 3. Kamera, kliknięcia, kółko, panele | całe `--lib` zielone, w tym `mouse_moves_the_battle_camera_like_the_web` i testy paneli; rozmiar CSS i `canvas_of` bez zmian | spełnione (wygląd w działającej aplikacji NIE_ZMIERZONO) |
| 4. Bez przydziału co klatkę i wycieku | 6 tur mapa-bitwa: identyczne liczniki (mapa 4 103 936 B, bitwa 4 263 936 B); `battle_over_a_drawn_map_changes_free_gpu_resources -- --ignored`: 1 passed (158 s) | spełnione |
| 5. Koszt klatki | zmierzony ponownie na scalonym drzewie, tabela niżej | spełnione |
| 6. Komentarze; w lib.rs tylko komentarze | diff `lib.rs` to same linie `///` | spełnione |
| 7. Test na prawdziwej bitwie, czerwony po cofnięciu | 5 mutacji na scalonym drzewie, każda rc=101; po cofnięciu `git status` czysty | spełnione, uwaga U1 |

Mutacje (uruchamiane 4 testy): proporcja mapy zamiast bitwy (2 czerwone); skala czytana co klatkę (2); limit 2 (1, test matrycy); brak pobrania skali w `tick_frame` (1, szturm); mapa bez nowego zoomu w `frame_size` (2).

Koszt klatki bitwy przy oddalonej mapie, okno 1920x1080, mediana z 15, budowa testowa bez optymalizacji na wspólnej maszynie:

| Skala | Przed | Po |
|---|---|---|
| 1 | 1440x810: 2687 ms | 1920x1080: 1395 ms |
| 1,5 | 960x540: 4934 ms | 1920x1080: 1370 ms |
| 2 | 720x405: 4714 ms | 1920x1080: 1455 ms |

## Bramki

| Bramka | Wynik |
|---|---|
| `cargo test --features gpu3d --lib` (bez filtra) | 384 zielone, 0 czerwonych, 12 pominiętych |
| `cargo clippy --all-targets -- -D warnings`, z gpu3d i bez | kod 0, kod 0 |
| `cargo fmt --check`; `git diff --check` (od `16de03b37d`, i `src-tauri` od `91b2673e4f`) | kod 0 |
| `rust-port/engine`: `cargo test --test bridge_contract` | 66 zielonych |
| `check-new-code-en.mjs` (baza `91b2673e4f` i `16de03b37d`) | kod 0, 0 trafień |
| `node tools/bramki-przed-push.mjs` (baza `16de03b37`) | kod 0; czerwone i niesprawdzone: brak; długie i tylko-CI NIE URUCHOMIONO |

Liczby zgadzają się z raportem Operatora rundy 3.

## Próbne scalenie z nowszym wip

Wip na origin przesuwał się w trakcie oceny.

| wip | merge-tree | Próbne `git merge --no-commit` (potem `--abort`) |
|---|---|---|
| `cb30b3124d` (D2-52 węzeł C) | rc=0 | gpu3d --lib 391 / 0 / 13; clippy z gpu3d: 0 |
| `a4d16473a0` (dodatkowo D1-26, `runtime.rs` i `scene.rs`) | rc=0 | gpu3d --lib 396 / 0 / 14; clippy z gpu3d: 0; testy tematu zielone |
| `e7d9bbd981` | rc=0 | nie powtarzałem: od `a4d16473a0` bez zmian w `src-tauri`, `rust-port`, `tools`, `.github` |

## Uwagi (nie wymagają rundy Obrony)

- U1: zmiany samej linii `draw_window` w `thread_main` nie łapie żaden test, bo pętla wymaga prawdziwej powierzchni okna; testy idą przez `test_render_window`, które woła tę samą `World::draw_window`. Linię sprawdziłem w diffie i w remerge-diff. Operator to zgłosił.
- U2: na llvmpipe mniejszy bufor wychodzi wolniej niż 1920x1080 (tak samo w pomiarze Final Control rundy 2), więc liczby nie opisują kosztu na prawdziwej karcie.
- NIE_ZMIERZONO: prawdziwy ekran o skali 2, przenoszenie okna między monitorami, natywna aplikacja, koszt na GPU.

TESTY: jak wyżej. Logi: `/tmp/claude-0/s/463370339795/scratchpad/log-R-CLAUDE-R3D-D2-BITWA-PIXELRATIO-20261225/ev-r3/`. Własny worktree i `.target` usunięte.
BLOKADY: brak
RUNDY: 3/5
NASTĘPNY KROK: Final Control rundy 3, potem push na `rust-port-wip/claude-d2-pixelratio-fc` i integracja orkiestratora.
DEPLOY/PUSH: NIE WYKONANO
