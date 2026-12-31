# Final Control, runda 2: R-CLAUDE-R3D-D2-BITWA-PIXELRATIO-20261225

STATUS: PASS-WITH-NOTES (wymagana jeszcze jedna runda: ponowne scalenie z wip)
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-BITWA-PIXELRATIO-20261225
GOAL: bitwa w oknie 3D rysowana w rozdzielczości wynikającej ze skali ekranu, niezależnie od oddalenia mapy, jak w web (pin 07d2fbd72).
ZMIANY/COMMIT: oceniony stan 2ab80ef44b112b336d543da01f832abf0cf1232a (gałąź claude-wip/d2-pixelratio). Scalenie 507cc9f2af (rodzice a1e7be99aa i 5f18d6efd7), potem sam raport Obrony. Kodu nie zmieniałem i nie commitowałem. Ten raport jest niezatwierdzonym plikiem w d2-92.

## Orzeczenie per zarzut

1. **NAPRAW.** Scalenie rundy 2 zostało wykonane poprawnie i tezy odpowiedzi są prawdziwe dla stanu z chwili scalenia. W czasie tej kontroli wip na origin przesunął się jednak do 16de03b37d (weszły D2-24+25+87 i D2-18+86). Kryterium dopisku "git merge-tree z wip bez konfliktu" nie jest już spełnione: konflikty są w `src-tauri/src/gpu3d/runtime.rs` i `siege_tests.rs`. Nie jest to błąd wykonawcy ani fałszywa teza, ale gałęzi nie da się teraz zintegrować bez ręcznego rozstrzygania w kodzie produkcyjnym.

## Weryfikacja tez

| Teza | Sprawdzenie | Wynik |
|---|---|---|
| samo scalenie, --no-ff, bez przebazowania | `git log -1 --format=%p 507cc9f2af`: a1e7be99aa 5f18d6efd7; commity f95c9caefc, a710d97918, df47c49bce, 39810de385, c020798db4, a1e7be99aa są przodkami HEAD | prawda |
| scalono aktualny wtedy lokalny origin wip | reflog: 5f18d6efd7 od 11:03, następna zmiana 11:33; scalenie o 11:26 | prawda |
| konflikt tylko w imporcie siege_tests.rs, obie strony zachowane | `git show --remerge-diff 507cc9f2af`: jeden hunk, `publish_guards` i `test_render_window` | prawda |
| 2ab80ef44b dodaje tylko raport | `git diff --stat 507cc9f2af 2ab80ef44b`: 1 plik (16-obrona-r2.md) | prawda |
| 367 / 0 / 12 | patrz K7 | prawda |
| clippy z gpu3d i bez: 0 | patrz K7 | prawda |
| bridge_contract 66 | patrz K7 | prawda |
| check-new-code-en 0 | baza 91b2673e4f i 5f18d6efd7: 0 trafień, kod 0 | prawda |
| bramki-przed-push kod 0 | kod 0; szybkie zielone, długie i tylko-CI NIE URUCHOMIONO | prawda (w tym zakresie) |
| merge-tree bez konfliktu, także z 6c6a2c26c2 | 5f18d6efd7, 6c6a2c26c2, aeb0006e22: rc=0; 16de03b37d: rc=1 | prawda wtedy, dziś nieaktualne |

Merge-base: z bazą tematu 91b2673e4ff7cc18e6c0482a7f764774570fbb37, ze scalonym wip 5f18d6efd7. Zakres `git diff 5f18d6efd7..2ab80ef44b`: battle.rs, resize_leak_tests.rs, runtime.rs, siege_tests.rs, lib.rs (tylko komentarz) oraz katalog runu. Wszystko w allowliście.

## Kryteria końca (świeży worktree na 2ab80ef44b, toolchain 1.100.1)

Maszyna: "vm", Intel Xeon 2,30 GHz, 4 rdzenie, adapter llvmpipe (LLVM 20.1.2, Mesa 25.2.8), jądro 6.18.44.

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| K1 tabela-pixelratio.md: mapa blisko/daleko x skala x chwile, web, port przed/po, stan | przeczytany plik; wartości "po" odtworzone testami `a_battle_has_the_pixel_ratio...` (24 wiersze matrycy, skale 1, 1,5, 2, 3) i `a_storm_over_a_distant_map...` (8 wierszy); linie web `battleScene.ts:3414`, `:9296-9307`, `zoomLod.ts` `effectivePixelRatio` potwierdzone przez git show | spełnione, z uwagą U1 |
| K2 bitwa w pikselach fizycznych niezależnie od zoomu, po bitwie reguła mapy, pierwsza klatka właściwa | oba testy z `--nocapture`: matryca zgodna (np. skala 2, mapa daleko: 90x54, 240x144, 240x144), szturm 480x300 od pierwszej klatki; przy zmianie skali w bitwie 337x270, jak w web (skala zostaje z otwarcia) | spełnione |
| K3 kamera, klik, kółko, panele bez zmian przy każdej skali | `cargo test --features gpu3d --lib`: testy battle_camera (mysz, klawisze, zoom, resize i DPI), click_under_a_battle, panel_window zielone; `LoopStats.render_size` jest tylko zapisywany, `render_texture` używa rozmiaru tylko do rysowania | spełnione |
| K4 brak przydziału co klatkę i wycieku po wielu przejściach | `turns_of_map_and_battle_free_gpu_resources`: 6 tur, liczniki identyczne; `battle_over_a_drawn_map_changes... -- --ignored`: 1 passed (146 s) po zmianie `Window::show` | spełnione |
| K5 koszt klatki bitwy przy oddalonej mapie przed/po, z maszyną | `perf_battle_frame_over_a_distant_map -- --ignored`, mediany przed -> po dla 1920x1080: skala 1: 2519 -> 1350 ms; 1,5: 3751 -> 1378; 2: 2789 -> 1336. Odwrócona kolejność pomiaru (tymczasowo, przywrócone): 1941 -> 1245; 2425 -> 1241; 3754 -> 1258 | spełnione (zmierzone i podane tutaj), z uwagą U2 |
| K6 komentarze z pozycji 23 faktyczne; w lib.rs tylko komentarze | `git diff 5f18d6efd7 HEAD -- src-tauri/src/lib.rs`: wyłącznie `///`; treść zgodna z `parse_input` i `accept_input` (mod.rs); komentarz `route_cmd` zgodny z ciałem i `handle_cmd` | spełnione |
| K7a test na prawdziwej bitwie i pętli okna, czerwienieje po cofnięciu | 5 mutacji, każda czerwona (kod 101): proporcja mapy zamiast bitwy (2 testy), skala na żywo, limit 2, brak pobrania skali przy otwarciu, stary zoom mapy (2 testy); po cofnięciu `git status` czysty | spełnione |
| K7b testy nie usunięte ani nie osłabione | porównanie nazw `#[test]` z 91b2673e4f, a1e7be99aa, 5f18d6efd7: zero brakujących; jedyny nowy `#[ignore]` to pomiar; ręczna zmiana w scaleniu to tylko importy | spełnione |
| K7c bramki zielone | gpu3d --lib: 367 passed, 0 failed, 12 ignored; clippy --all-targets -D warnings z gpu3d i bez: kod 0; `cargo fmt --check`: 0; `git diff --check` (91b2673e4f, 5f18d6efd7): 0; bridge_contract: 66 passed | spełnione |
| R2a scalenie --no-ff aktualnego wtedy wip, commity nieprzepisane | patrz tabela tez | spełnione |
| R2b w konflikcie obie strony | patrz tabela tez | spełnione |
| R2c jeśli na wip jest D2-24+25+87, zachowane jego zmiany w runtime.rs | w chwili scalenia nie było go na origin wip; dziś jest (16de03b37d) i nie jest scalony | niespełnione względem dzisiejszego wip (nie dało się w chwili scalenia) |
| R2d kryteria rundy 1 i testy obu stron zielone na scalonym drzewie | K1-K7 wyżej, na drzewie z 5f18d6efd7 | spełnione |
| R2e git merge-tree z wip bez konfliktu | `git merge-tree --write-tree 2ab80ef44b 16de03b37d`: rc=1, runtime.rs i siege_tests.rs | **niespełnione** |
| R2f bramki-przed-push kod 0 | kod 0 (baza 5f18d6efd) | spełnione |
| R2g gpu3d --lib, clippy, bridge_contract, KOD-EN | jak K7c, KOD-EN 0 trafień | spełnione |
| stopka bez nazwy modelu | `git log 91b2673e4f..HEAD --first-parent`: "Co-Authored-By: Claude" | spełnione |

Nie da się zmierzyć: prawdziwy ekran o skali 2 i przenoszenie okna między monitorami (NIE_ZMIERZONO, zgodnie z dispatchem, brak sprzętu i zakaz uruchamiania aplikacji natywnej).

## Uwagi (nie wymagają poprawki same w sobie)

- U1: tabela ma chwile "w bitwie", "ekran końca" i "zmiana w bitwie" tylko dla mapy daleko przy skali 1,5, nie dla każdej komórki. Plik to mówi i podaje powód (rozmiar bitwy po zmianie nie zależy od mapy).
- U2: na llvmpipe mniejszy bufor wychodzi wolniej niż 1920x1080, z dużym rozrzutem, w obu kolejnościach. Liczby nie opisują kosztu na prawdziwej karcie. Wynika z nich tylko, że na tej maszynie nowy rozmiar nie jest droższy. Na GPU: NIE_ZMIERZONO.
- U3: próbne scalenie z `origin/rust-port-wip/claude-d2-nastepna-armia-fc` i `claude-wip/d2-awaria-gpu` dawało konflikty już wcześniej; oba tematy są teraz na wip.

## TESTY
Jak w tabeli. Logi: /tmp/claude-0/s/463370339795/scratchpad/log-R-CLAUDE-R3D-D2-BITWA-PIXELRATIO-20261225/fc-r2/

## BLOKADY
Brak blokad środowiskowych. Jedyna przeszkoda w integracji: konflikt z obecnym wip.

## RUNDY
2/5.

## NASTĘPNY KROK
Runda 3, samo scalenie z aktualnym wip (w chwili kontroli 16de03b37d), bez przebazowania:

1. runtime.rs, `tick_frame`, w `if world.battle.is_open()`: zachować obie strony: `world.battle.pixel_ratio(rig.scale());` z komentarzem i `world.arrival.set_marching(None);`.
2. runtime.rs, `thread_main`: `match world.draw_window(ctx, window, presenter.frame_mut(), &rig) { Ok(target) => {` (na wip `ctx` jest już referencją); nie przywracać `let target = render_target_size(...)`.
3. siege_tests.rs: suma obu list importów (`test_render_window` oraz `send_arrived`, `test_move_anim`).
4. Ponowić bramki: gpu3d --lib, clippy x2, fmt, diff --check, bridge_contract, KOD-EN, bramki-przed-push, merge-tree z aktualnym wip.

DEPLOY/PUSH: NIE WYKONANO
