# OPERATOR, runda 1: R-CLAUDE-R3D-D2-GPU-SKALOWANIE-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-GPU-SKALOWANIE-20261223
GOAL: Klatka mniejsza od okna oraz klatka na powierzchni Bgra8* trafia na ekran bez odczytu do RAM, rozciągnięta na GPU, z wyglądem jak w web.

## ZMIANY/COMMIT

Commit `62ca49d9c29b231bddee3490d02721cc1789494d` (gałąź lokalna `claude-wip/d2-gpu-skalowanie`, rodzic `3df9dbab66`). Trzy pliki, wszystkie z allowlisty, w `src-tauri/src/gpu3d/`:

- `present.rs`
  - Nowy `WindowFrame`: klatka okna bez samej powierzchni, więc testy rysują ją do tekstury o formacie okna. `Presenter::present` tylko pobiera teksturę okna i woła `WindowFrame::draw`.
  - `PresentPath` ma teraz `GpuCopy` (kopia 1:1) i `GpuBlit` (rysowanie na GPU). `Readback` usunięty.
  - `Blitter` rysuje wprost teksturę renderera. Równy rozmiar: Nearest; inny rozmiar: Linear. Dla powierzchni `*Srgb` nowy `fs_srgb` dekoduje bajty po filtrowaniu, a karta koduje je z powrotem.
  - `read_back`: jedyne miejsce odczytu GPU do RAM w kodzie okna, z licznikiem w testach.
- `runtime.rs`: `World::render` przyjmuje `&mut WindowFrame` i zawsze oddaje teksturę; gałąź `gpu_copy` / odczyt usunięta. `last_image` woła `read_back`. Reszta zmian to testy.
- `battle.rs`: usunięte `BattleOverlay::render` (bitwa przez RAM), bo nic go już nie używa. Zostaje `render_texture`.

`rust-port/renderer` bez zmian. Tekstury mapy i bitwy mają już `TEXTURE_BINDING | COPY_SRC` (`gpu/draw.rs:1419-1421` i `:2000-2002`), więc BLOCK nie był potrzebny.

Raport nie jest w commicie (niezacommitowany plik w worktree, do dołączenia przez orkiestratora).

## FILTR WEB (kryterium 3)

- Styl canvas bez `image-rendering`: mapa `gra/src/main.ts:2114-2121`, bitwa `gra/src/battle/battleScene.ts:2860-2867` i `gra/src/battle/manualBattle.ts:552-553`. `git grep image-rendering 07d2fbd72 -- gra` i `imageRendering` w `gra/src`: brak trafień.
- Kontekst mapy: `gra/src/render/scene.ts:1625`; `setPixelRatio` `:1630` i `:3243`; `setSize(..., false)` `:3113`, czyli przeglądarka rozciąga canvas do CSS 100% x 100%. Obowiązuje filtr domyślny (`auto`).
- Sprawdzone w Chromium z kontenera (canvas WebGL2 4x4 o stylu jak w grze, SwiftShader): `getComputedStyle` = `auto`, a zrzut to filtr dwuliniowy na bajtach sRGB, bez przejścia na wartości liniowe. Przykład x2, piksele 0,255,0,255 w kanale R: Chrome `0 63 191 191 63 63 191 255`, wzór dwuliniowy `0 64 191 191 64 64 191 255`. Przy 1,5 i 3 różnice do 11 na kanał wynikają z grubszych wag SwiftShadera. Innych przeglądarek nie sprawdzałem.
- **Zmiana wyglądu:** dotąd okno 3D rozciągało mniejszą klatkę filtrem Nearest (widoczne kwadraty pikseli). Teraz jest dwuliniowo, czyli gładko jak w web. Dotyczy tylko klatki mniejszej od okna.

## KRYTERIA

| Nr | Wynik | Dowód |
|---|---|---|
| 1 | PRAWDA | `window_frames_reach_the_screen_without_leaving_the_gpu`: prawdziwe `World::render` + `WindowFrame::draw`, mapa i bitwa, licznik odczytów bez zmian, brak obrazu w RAM, rysowana tekstura jest tą samą, którą wypełnił renderer |
| 2 | PRAWDA | Ten sam test dla czterech formatów, także przy równym rozmiarze. `equal_size_keeps_the_bytes_on_every_surface_format`: różnica 0 dla 64x40 i 257x131. Stara droga zmierzona przed zmianą też dawała 0 w czterech formatach (64x40 i 1921x1081) |
| 3 | PRAWDA | Sekcja wyżej. `smaller_frame_is_stretched_like_the_web_canvas`: 0,5, 2/3 i 32x20 do 53x31, cztery formaty, najwyżej 2/255 od wzoru dwuliniowego |
| 4 | PRAWDA | Droga `GpuCopy`, bajty równe w `gpu_copy_reproduces_the_offscreen_bytes` i w teście pętli |
| 5 | PRAWDA | Lista niżej. `last_image` sprawdzone po każdej klatce testu pętli. Autopilota jako całości nie uruchamiałem (wymaga okna) |
| 6 | PRAWDA | `window_frames_do_not_accumulate_gpu_resources`: 24 kroki (4 rozgrzewki + 20 zmian), rozmiar, skala DPI i zoom z różnymi poziomami LOD. Żywe tekstury 3, bufory 1771 lub 1777 zależnie od zoomu, bind group 25, bez wzrostu |
| 7 | PRAWDA | Tabela niżej |
| 8 | PRAWDA | Sześć mutacji, każda czerwona; bramki zielone |

Miejsca, gdzie klatka nadal przechodzi przez RAM:
1. `World::render`, gałąź bez sceny: jednolite tło sprzed sesji, wysyłka RAM do GPU (`WindowFrame::upload`).
2. `World::last_image` → `read_back`: zrzut na koniec autopilota, jeden raz, nie na klatkę.

## POMIAR

Karta: llvmpipe (Mesa 25.2.8, LLVM 20.1.2, Vulkan, `device_type=Cpu`), profil release. **To nie jest karta gracza.** GPU i RAM to tu ta sama pamięć, więc koszt przesyłania przez magistralę jest niewidoczny; wyniku nie wolno przenosić na prawdziwą kartę.

Okno 1920x1080, skala 1,5, pixel ratio 0,75 daje bufor 960x540. Mediana, ms, do zakończenia pracy GPU. „Kontrola” to stara droga z samym filtrem zmienionym na Linear. Trzy serie jedna po drugiej, ten sam test (`perf_window_frame_handoff`, `#[ignore]`). W kopii kodu sprzed zmiany (osobny worktree, usunięty) `Presenter` dostał konstruktor bez powierzchni.

| Powierzchnia, bufor | Co | PRZED | Kontrola | PO |
|---|---|---|---|---|
| Rgba8UnormSrgb 960x540 | mapa: render + oddanie | 31,68 | 31,44 | 32,56 |
| Rgba8UnormSrgb 960x540 | bitwa: render + oddanie | 758,40 | 734,02 | 735,07 |
| Rgba8UnormSrgb 960x540 | samo oddanie | 4,63 | 6,11 | 6,04 |
| Bgra8UnormSrgb 960x540 | mapa: render + oddanie | 32,95 | 32,88 | 33,38 |
| Bgra8UnormSrgb 960x540 | bitwa: render + oddanie | 787,32 | 731,51 | 732,14 |
| Bgra8UnormSrgb 960x540 | samo oddanie | 4,83 | 5,85 | 5,87 |
| Bgra8Unorm 960x540 | mapa: render + oddanie | 31,62 | 31,10 | 29,12 |
| Bgra8Unorm 960x540 | bitwa: render + oddanie | 762,90 | 852,00 | 728,33 |
| Bgra8Unorm 960x540 | samo oddanie | 3,88 | 4,45 | 3,44 |
| Bgra8UnormSrgb 1920x1080 | mapa: render + oddanie | 37,02 | 38,15 | 34,89 |
| Bgra8UnormSrgb 1920x1080 | bitwa: render + oddanie | 626,15 | 658,50 | 593,17 |
| Bgra8UnormSrgb 1920x1080 | samo oddanie | 8,22 | 9,72 | 6,35 |

- Rozciąganie na powierzchni `*Srgb` jest na llvmpipe **wolniejsze** o 1,0-1,4 ms (samo oddanie). Kontrola wskazuje filtr dwuliniowy: stara droga z tym filtrem kosztuje tyle samo co nowa.
- Bgra8 przy równym rozmiarze: oddanie szybsze o około 1,9 ms. Bgra8Unorm przy rozciąganiu: szybsze o około 0,4 ms.
- Czasy całej klatki, zwłaszcza bitwy, różnią się między seriami o kilka do kilkunastu procent, więc nie dowodzą zysku ani straty.
- Zysk na karcie gracza: NIE_ZMIERZONO.

## TESTY

- PRZED: `cargo test --features gpu3d --lib gpu3d`: 110 passed, 0 failed, 1 ignored, 0 SKIPPED.
- PO, bez filtra: 135 passed, 0 failed, 2 ignored (oba to pomiary na żądanie).
- Osobny przebieg z `--nocapture`: ten sam wynik, 0 wpisów SKIPPED, więc testy GPU się wykonały (llvmpipe).
- `cargo clippy --features gpu3d --all-targets`: kod 0, 0 ostrzeżeń w `civ-desktop`. `cargo fmt --check`: 0. `git diff --check`: czysto.

Mutacje (cofane przez kopię pliku):

| Mutacja | Czerwony test |
|---|---|
| mapa znów przez odczyt i wysyłkę | test pętli: „frame read back to RAM” |
| bitwa znów przez odczyt i wysyłkę | test pętli, `battle=true` |
| Linear → Nearest | `smaller_frame_is_stretched_like_the_web_canvas` |
| bez dekodowania sRGB | trzy testy, różnica do 73/255 |
| wyciek poprzedniej klatki | test zasobów, tekstury i bind group +1 na krok |
| kopia zamiast rozciągania | `smaller_frame_is_stretched_like_the_web_canvas` i test pętli |

## UWAGI

1. **Istniejące testy wycieku tekstur niczego nie sprawdzają.** `targets_follow_resizes_without_accumulating` i `session_pixel_ratio_follows_scale_and_zoom_without_leaking_targets` czytają `get_internal_counters()`, a cecha `counters` wgpu nie jest włączona, więc licznik zawsze zwraca 0. Ich część o liczbie tekstur przechodzi zawsze. Nowy test używa `Instance::generate_report()` i sprawdza, że liczby są niezerowe. Starych testów nie ruszałem; pasuje do D2-6 WYCIEK-RESIZE.
2. Licznik odczytów obejmuje `read_back`. Ktoś, kto w `World::render` wywoła wprost `read_texture_rgba8` i zignoruje wynik, nie zostanie nim złapany.
3. Test zasobów liczy obiekty trzymane przez kod (rejestr wgpu-core), nie bajty pamięci karty.
4. Nieprzetestowane bez okna: pobranie i pokazanie tekstury powierzchni w `Presenter::present` oraz `thread_main`.
5. Gdy render po zmianie rozmiaru się nie uda, ostatnia klatka jest teraz rozciągana na nowe okno; wcześniej przy `GpuCopy` kopiowany był tylko jej róg.
6. Komentarz w `e2e_tests.rs:10-14` („Not reachable without a native surface: `World::render`”) jest nieaktualny; plik poza allowlistą.

## PRÓBNE SCALENIE (git merge-tree)

- `claude-wip/d2-kamera-bitwy`: gałąź usunięta w trakcie pracy, temat scalony (`e3130caf23`). Sprawdzony jej ostatni commit `55e340ae76`: konflikt tylko w `battle.rs`, dwa miejsca (importy; sąsiedztwo usuniętego `render`).
- `claude-wip/d2-klik-lewy` (`8fa1194c3c`) i `claude-wip/d2-klawisze-skoku` (`b49d0899b6`): te same dwa miejsca w `battle.rs`, bo obie zawierają już D2-29, oraz jedno w `runtime.rs` (komentarz `last_image` obok nowego `publish_key_guards`).
- Rozwiązanie: zachować `camera_input`, `camera_frame`, `publish_key_guards` i import `Canvas`; usunąć `BattleOverlay::render` oraz importy `render_battle_field` i `RgbaImage`. Scalenia nie wykonałem ani nie testowałem.

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Evaluator
DEPLOY/PUSH: NIE WYKONANO
