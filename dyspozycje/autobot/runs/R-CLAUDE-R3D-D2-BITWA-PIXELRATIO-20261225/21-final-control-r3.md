# Final Control, runda 3/5

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-BITWA-PIXELRATIO-20261225
GOAL: bitwa w oknie 3D rysowana w rozdzielczości ze skali ekranu, niezależnie od oddalenia mapy, jak w web (pin 07d2fbd72).

## Zarzuty

Brak zarzutów, więc nie ma czego oznaczać NAPRAW / ODDAL / DO DECYZJI CZŁOWIEKA.

## ZMIANY/COMMIT

- Stan oceniany: `e85cabe35787f00acc9f940c73e7a7913958f6ca`, świeży worktree `fc-ITWA-PIXELRATIO-20261225-r3` (usunięty po kontroli).
- Merge-base z wip: `16de03b37d`. Baza tematu `91b2673e4f` jest przodkiem.
- Zakres względem merge-base: `battle.rs`, `resize_leak_tests.rs`, `runtime.rs`, `siege_tests.rs` (wszystkie w `src-tauri/src/gpu3d/`), `src-tauri/src/lib.rs` (tylko linie `///`) i `runs/<ID>/**`. Całość mieści się w allowliście.
- Kodu nie poprawiałem i nie commitowałem. Zmiany tymczasowe (mutacje, sondy) cofnięte kopią pliku.

## Web (git show na pinie)

- `battle/battleScene.ts:3414`: `setPixelRatio(window.devicePixelRatio)` w konstruktorze, bez limitu.
- `:9296-9307`: `_syncRendererSize` woła tylko `setSize`.
- `main.ts:44285-44289`: `setZoomLod` po kamerze mapy.
- `render/scene.ts:1630`, `:3243` i `render/zoomLod.ts:117-120`: reguła mapy.

## Kryteria końca

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| K1 tabela-pixelratio.md | Przeczytana. Wartości "po" zgodne z wynikiem testów matrycy i szturmu. Wartości "przed" dla szturmu odtworzone mutacjami 1 i 3 (240x150, 225x180, 168x135, 480x300 przed bitwą). | spełnione (uwaga 1) |
| K2 rozmiar w bitwie = okno w px fizycznych, po bitwie reguła mapy, pierwsze klatki właściwe | Tymczasowa sonda na prawdziwym szturmie w pętli okna: skale 1, 1,5, 2 × mapa blisko i daleko × przed, pierwsza klatka, w bitwie, zmiana rozmiaru, zmiana skali, ekran końca, po bitwie. 42 pomiary, 0 błędnych. Po zmianie skali w bitwie zostaje ratio z otwarcia, jak w web. | spełnione |
| K3 kamera, kliknięcia, kółko, panele bez zmian | Diff nie rusza `camera.rs`, `battle_camera.rs` ani kodu paneli. Wejście i panele liczą się w px CSS z `rig.client_rect()`, niezależnie od bufora. `gpu3d --lib`: 384 passed, 0 failed. Osobnego testu kliknięć dla trzech skal nie dodawałem. | spełnione |
| K4 brak przydziałów co klatkę i wycieku | `battle_window_changes_free_gpu_resources` (w `--lib`), `turns_of_map_and_battle_free_gpu_resources` i `battle_over_a_drawn_map_changes_free_gpu_resources` (`--ignored`): zielone. `frame_size` przypisuje tylko dwa pola sceny. | spełnione |
| K5 koszt klatki przed i po, z nazwą maszyny | Maszyna: llvmpipe (LLVM 20.1.2), Mesa 25.2.8, Intel Xeon 2.30 GHz, 4 rdzenie. `cargo test --release ... -- --ignored perf_battle_frame_over_a_distant_map`, okno 1920x1080, mediany przed/po: skala 1: 475,8 / 498,0 ms; 1,5: 493,2 / 501,3 ms; 2: 463,7 / 489,7 ms. | spełnione (uwaga 2) |
| K6 komentarze z poz. 23, w lib.rs tylko komentarze | `git diff 16de03b37d HEAD -- src-tauri/src/lib.rs`: same linie `///`. Treść zgodna z `parse_input` i gałęziami `from_payload` w `accept_input`. Komentarz `route_cmd` zgodny z kodem `route_cmd`, `world_input_allowed`, `handle_cmd` i `map_input`. | spełnione |
| K7 test na prawdziwej bitwie i pętli okna, czerwienieje po cofnięciu; testy nieosłabione; bramki zielone | Mutacja 1 (bitwa z regułą mapy): 2/2 czerwone. Mutacja 2 (ratio nieutrwalone): test szturmu czerwony. Mutacja 3 (bez odświeżenia zoomu w `frame_size`): 2/2 czerwone. Nazwy testów wobec wip `16de03b37d`: 0 usuniętych, 4 dodane. | spełnione |
| R2 scalenie: obie strony, merge-tree czysty | Test obecny w stanie rundy 2, a nieobecny teraz (`only_a_march_of_the_same_unit_and_turn_focuses`), usunął na wip temat D2-24+25+87 (`75fbf96e43`), nie ten. `git merge-tree --write-tree` z aktualnym wip `abef54c152`: rc 0. | spełnione |
| R2 bramki | Wyniki w sekcji TESTY. | spełnione |

Kryterium niemierzalne tutaj: prawdziwy ekran o skali 2, przenoszenie okna między monitorami i natywna aplikacja: NIE_ZMIERZONO (bez ekranu; dispatch zakazuje uruchamiania aplikacji).

## TESTY (RUSTUP_TOOLCHAIN=1.100.1)

- `cargo test --locked --features gpu3d --lib`: 384 passed, 0 failed, 12 ignored.
- `cargo clippy --locked --all-targets -- -D warnings`, z `--features gpu3d` i bez: kod 0.
- `cargo fmt --check`, `git diff --check`: kod 0.
- `rust-port/engine`, `cargo test --locked --test bridge_contract`: kod 0.
- `check-new-code-en.mjs` z `--base 91b2673e4f` i `--base 16de03b37d`: 0 trafień.
- `node tools/bramki-przed-push.mjs`: kod 0. Narzędzie nie uruchomiło `frontend-v2-testy-node`, `bridge-contract-cjs` ani części tylko-CI; `src-tauri` clippy uruchomiłem osobno.
- Drzewo próbnego scalenia z wip `abef54c152` (tymczasowy commit bez gałęzi), `cargo test --release --features gpu3d --lib`: 396 passed, 0 failed, 14 ignored.

## Uwagi (bez poprawki przed integracją)

1. W `tabela-pixelratio.md` komórki "w bitwie", "ekran końca" i "zmiana skali lub rozmiaru" są zmierzone tylko dla skali 1,5 i mapy daleko. Pozostałe zmierzyłem sondą (K2) i są poprawne.
2. `perf_battle_frame_over_a_distant_map` w buildzie debug daje mylące liczby. U mnie mniejszy bufor "przed" wyszedł 2,4-4,1 s, a pełny "po" około 1,4 s, z dużym rozrzutem przy tym samym rozmiarze. Wiarygodne są liczby z `--release` z tabeli K5: koszt po zmianie jest o 2-6% wyższy. Liczb z debug nie należy cytować jako kosztu przed i po.
3. Tabela wymienia różnicę poza zakresem: web ma w bitwie zawsze `antialias: true`, a port bierze go z jakości mapy. Orkiestrator powinien sprawdzić, czy jest na to osobna pozycja.
4. Wip przesunął się po scaleniu rundy 3 (m.in. D1-26 i D2-52C w `runtime.rs` i `siege_tests.rs`). Scalenie tekstowe jest czyste, a testy drzewa próbnego zielone. D2-52B+41, D2-24+25+87 i D2-18+86 są już w wip.

## BLOKADY

Brak.

## RUNDY

3/5.

## NASTĘPNY KROK

Push na `rust-port-wip/claude-d2-pixelratio-fc` i integracja przez orkiestratora.

## DEPLOY/PUSH

NIE WYKONANO.
