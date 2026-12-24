# Operator, runda 1: R-CLAUDE-R3D-D2-WYCIEK-RESIZE-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-WYCIEK-RESIZE-20261223
GOAL: bezpośredni pomiar dowodzi, że zmiana rozmiaru okna, skali DPI i zoomu nie powoduje wycieku zasobów GPU w oknie mapy ani bitwy; znaleziony wyciek jest naprawiony.

## Wynik

- **Wycieku nie ma.** Od cyklu 2 do 4 liczby żywych zasobów są równe w każdym z 25 stanów okna, bez tolerancji. Kod produkcyjny się nie zmienił.
- **Dwa dotychczasowe testy „bez wycieku” niczego nie mierzą.** `runtime.rs:2401` i `:2458` czytają `hal.textures`, który w tej konfiguracji zawsze daje 0. Szczegóły w uwadze 1.
- **Prawdziwy `Presenter` i `World::render` nie są tu wywołane** (brak powierzchni okna). Test powtarza kroki `World::render` w pomocniku. Na próbnym scaleniu z D2-5 ten sam test woła już prawdziwe `World::render` i też jest zielony.

## ZMIANY/COMMIT

Commit `d72480c13d8a5d88c7e653042fda83944c06b830`, gałąź `claude-wip/d2-wyciek-resize`. Ten raport nie jest zacommitowany.

| Plik | Zmiana |
|---|---|
| `src-tauri/src/gpu3d/resize_leak_tests.rs` | nowy: 3 testy w zwykłym przebiegu i 1 na żądanie (`#[ignore]`) |
| `src-tauri/src/gpu3d/mod.rs` | deklaracja modułu pod `cfg(test)` |
| `src-tauri/src/gpu3d/runtime.rs` | pomocnik `test_render_window` pod `cfg(test)` |
| `dyspozycje/.../adaptacja-d2-5.patch` | dostosowanie testu do gałęzi D2-5 |

## Które liczniki działają

| Źródło | Stan | Użycie |
|---|---|---|
| `Device::get_internal_counters()` (HalCounters) | NIEDOSTĘPNE: cecha `counters` crate'a `wgpu` jest wyłączona, wszystkie pola to 0 | wypisywane i porównywane, zaczną działać po włączeniu cechy |
| `HalCounters.textures` | ZEPSUTY w wgpu-hal 30.0.2 także z włączoną cechą: `destroy_texture` odejmuje (`vulkan/device.rs:1251`), `create_texture` nie dodaje; odczyty ujemne, np. -21, potem -41 | pominięty |
| `Instance::generate_report()` | działa | bufory, tekstury, widoki, bind group, pipeline, shadery, samplery |
| `Device::generate_allocator_report()` | działa na Vulkanie | liczba alokacji i bajty, osobno bufory i tekstury |

Przed każdym odczytem test wysyła zaległe operacje i dwa razy wykonuje `poll` z oczekiwaniem.

**Kontrola krzyżowa.** W osobnym worktree włączyłem cechę `counters` (niezacommitowane). Wszystkie 4 testy były zielone, a `hal.buffer_memory` i `hal.texture_memory` zgadzały się co do bajta z liczbami z alokatora (np. 5242680 i 11197184).

**Bajty bez wyrównania.** Alokator dolicza do rozmiaru wyrównanie (gpu-allocator 0.28.0, `free_list_allocator/mod.rs:210-211`), a wolne miejsce wybiera w losowej kolejności `HashSet` (`:188`). Surowe sumy różniły się przez to o kilkadziesiąt bajtów. Test odejmuje wyrównanie, więc tolerancja nie jest potrzebna. Rozmiar 64 B jest dobrany dla llvmpipe; na sprzętowym GPU bajty są tylko wypisywane, a porównywane są liczby obiektów i alokacji.

## Co tworzy zmiana rozmiaru

- **Mapa:** nowa tekstura koloru co klatkę. Głębia i MSAA są wymieniane przy zmianie rozmiaru (`PassTargets` w `draw.rs`). Bufory siatek zostają w `GpuFrameCache`.
- **Bitwa:** wszystko powstaje od nowa co klatkę i niczego nie zostawia.
- **Droga zapasowa:** `Blitter` wymienia teksturę i bind group.
- **Web @ 07d2fbd72:** `onResize` (`scene.ts:3105-3114`) ustawia proporcje kamery i `renderer.setSize(w, h, false)`, a przy zerowym rozmiarze wychodzi. Zmiana zoomu ustawia `setPixelRatio` (`:3243`).

## Pomiar PO

Sesja domyślna 168x120 po założeniu miasta, z wybraną jednostką, jakość `High` (z MSAA). 5 stanów x 4 cykle. Cykl 1 wypełnia pamięci podręczne, cykle 3 i 4 są porównywane z cyklem 2.

Kolumna „obiekty”: bufory / tekstury / widoki / bind group / pipeline / shadery / samplery. Kolumna „pamięć”: liczba alokacji i bajty.

### Mapa, 20 zmian rozmiaru (DPI 1)

| Okno | Obiekty, kopia GPU | Obiekty, droga zapasowa | Bufory | Tekstury | Cykle 2=3=4 |
|---|---|---|---|---|---|
| 320x180 | 1681/5/0/22/9/1/2 | 1681/5/0/23/9/1/2 | 1684; 5242680 | 26; 9853184 | TAK |
| 200x200 | jw. | jw. | jw. | 26; 9213184 | TAK |
| 241x133 | jw. | jw. | jw. | 26; 8941824 | TAK |
| 96x160 | jw. | jw. | jw. | 26; 8163584 | TAK |
| 400x225 | jw. | jw. | jw. | 26; 11197184 | TAK |

### Mapa, 20 zmian DPI i zoomu (okno 300x180, wszystkie 5 poziomów LOD)

| DPI, zoom | Kopia GPU, obiekty | Kopia GPU, tekstury | Droga zapasowa, obiekty | Droga zapasowa, tekstury | Cykle 2=3=4 |
|---|---|---|---|---|---|
| 1; 0,1 | 1681/6/0/23/9/1/2 | 27; 9796864 | 1681/5/0/23/9/1/2 | 26; 9737984 | TAK |
| 1,5; 0,95 | 1675/6/0/23/9/1/2 | 27; 9796864 | 1675/5/0/23/9/1/2 | 26; 9737984 | TAK |
| 2; 0,3 | 1681/5/0/23/9/1/2 | 26; 8042240 | 1681/5/0/23/9/1/2 | 26; 8042240 | TAK |
| 3; 0,75 | 1681/5/0/23/9/1/2 | 26; 8427008 | 1681/5/0/23/9/1/2 | 26; 8427008 | TAK |
| 2; 0,55 | 1681/5/0/23/9/1/2 | 26; 8297984 | 1681/5/0/23/9/1/2 | 26; 8297984 | TAK |

Bufory: 1684 alokacje i 5242680 B, a przy zoomie 0,95 (inny LOD) 1678 i 5227120 B.

### Otwarta bitwa, 20 zmian rozmiaru, DPI i zoomu naraz

Powierzchnia dopuszcza kopię, więc test przechodzi obiema gałęziami klatki: trzy stany przez kopię, dwa przez odczyt i `Blitter`.

| Okno, DPI, zoom | Obiekty | Bufory | Tekstury | Cykle 2=3=4 |
|---|---|---|---|---|
| 320x180; 1; 0,1 | 0/3/0/1/1/0/1 | 3; 524520 | 3; 499200 | TAK |
| 200x200; 1,5; 0,3 | 0/3/0/1/1/0/1 | jw. | 3; 371200 | TAK |
| 241x133; 2; 0,55 | 0/2/0/1/1/0/1 | jw. | 2; 195584 | TAK |
| 96x160; 1; 0,95 | 0/2/0/1/1/0/1 | jw. | 2; 99840 | TAK |
| 400x225; 1,5; 0,1 | 0/3/0/1/1/0/1 | jw. | 3; 768000 | TAK |

- Zoom świata nie zmienia się pod otwartą bitwą, więc test otwiera ją ponownie na każdym poziomie LOD.
- Zero buforów jest prawdziwe: bitwa niczego nie trzyma między klatkami. Zero widoków też: trzymają je bind group wewnątrz wgpu. Na końcu każdego przebiegu test dokłada jeden bufor i jeden widok i sprawdza, że oba liczniki wzrosły o 1.
- Test na żądanie powtarza bitwę nad narysowaną mapą (1681 buforów w pamięci) na obu powierzchniach: zielony, 163 s.

## Czy test wykrywa wyciek

Celowe zatrzymanie jednego zasobu na zmianę (stały test `one_kept_resource_per_change_is_a_leak`):

| Zatrzymane | Zgłoszona różnica między cyklem 2 i 3 |
|---|---|
| bufor 256 B | buffers 1687 -> 1692, alokacje 1690 -> 1695, bajty 5244216 -> 5245496 |
| tekstura | textures 10 -> 15, alokacje 31 -> 36, bajty 5239040 -> 6201344 |
| widok | views 6 -> 11, textures 9 -> 14 |

Mutacje kodu produkcyjnego w osobnym worktree (cofnięte), każda dała czerwony wynik:

| Mutacja | Czerwone |
|---|---|
| `Blitter::upload` nie zwalnia starej klatki | mapa (textures 8 -> 11) i bitwa (4 -> 6) |
| `draw.rs`: stare `PassTargets` nie są zwalniane | mapa (textures 15 -> 25) |
| `draw.rs`: bufor uniform bitwy zatrzymany | bitwa (buffers 6 -> 11) |

## TESTY

| Bramka | PRZED | PO |
|---|---|---|
| `cargo test --features gpu3d --lib` (REQUIRE_GPU=1) | 145 zielonych, 0 czerwonych, 1 pominięty; 102,47 s | 148 zielonych, 0 czerwonych, 2 pominięte; 108,80 s |
| test na żądanie `battle_over_a_drawn_map...` | brak | 1 zielony; 163,10 s |
| `clippy --features gpu3d --all-targets` | nie mierzono | kod 0, bez ostrzeżeń |
| `cargo fmt --check`, kontrola białych znaków commita | nie mierzono | czyste |

Po tych bramkach zmieniłem w teście tylko jeden komentarz (czas testu na żądanie) i format łatki; fmt sprawdziłem ponownie. Adapter: llvmpipe (Vulkan). Żaden nowy test nie był SKIPPED.

**Czas.** Test bitwy trwa ok. 27 s, mapy ok. 7 s, wykrywania ok. 2 s, plus jednorazowe ok. 16 s startu silnika na proces. Same nowe testy puszczone równolegle to ok. 43 s, więc ponad 30 s; w pełnym przebiegu przybyło 6 s, bo start silnika i tak ponoszą inne testy. Jedna klatka bitwy wysyła na nowo ok. 10 800 siatek i zajmuje ok. sekundy. Urządzenie testu używa `MemoryHints::MemoryUsage` (okno: ustawienie domyślne), co skraca bitwę do 5 razy; z ustawieniem domyślnym liczby też były równe.

## Scalenie próbne (git merge-tree)

| Z czym | Wynik |
|---|---|
| D2-5 `claude-wip/d2-gpu-skalowanie` @ 264e711735 | konflikt w `battle.rs`. Nie pochodzi z tego tematu: ten sam daje sama baza a4176dd05f |
| D2-34 `claude-d2-klik-lewy-fc` @ c99cd7510e | bez konfliktu |
| wip @ 4748059c5f | bez konfliktu |

**Nowy test na scaleniu z D2-5: 3 zielone, 1 pominięty (na żądanie).** Przy integracji z D2-5 potrzebne są trzy rzeczy:

1. `battle.rs`: zostawić `camera_input` i `camera_frame` z wip, a usunąć `render()` jak w D2-5.
2. `battle_camera.rs:594` (test spoza tego tematu) woła usunięte `render()`; zamienić na `render_texture` i `read_back`.
3. Nałożyć `adaptacja-d2-5.patch` (`git apply`). Bez niej test się nie skompiluje, bo D2-5 usuwa `Presenter::upload` i `PresentPath::Readback`.

D2-5 ma własny, węższy test tego rodzaju (`window_frames_do_not_accumulate_gpu_resources`: mapa, bez bitwy i bez pamięci).

## Uwagi

1. **Puste testy.** `targets_follow_resizes_without_accumulating` i `session_pixel_ratio_follows_scale_and_zoom_without_leaking_targets` porównują 0 z 0 + 1. Włączenie cechy `counters` ich nie naprawi, bo licznik tylko maleje. Pozostałe asercje w tych testach (rozmiary, pixel ratio) działają. Nie ruszałem ich, bo allowlista tego nie obejmuje; proponuję usunąć z nich część o teksturach.
2. **Jedna klatka zostaje w `Blitter`.** Gdy okno wraca z drogi zapasowej na kopię GPU, `Presenter::set_texture` (`present.rs:382`) nie zwalnia ostatniej klatki `Blittera`: zostaje 1 tekstura i 1 bind group (tu 58880 B, najwyżej rozmiar okna). To nie narasta, więc nie jest wyciekiem. D2-5 to usuwa: na scaleniu liczba wraca z 6 do 5.
3. **Zoom i pixel ratio, poza tematem.** Pętla liczy rozmiar klatki (`runtime.rs:1109`) przed `set_zoom_lod` wewnątrz `World::render`. Pierwsza klatka po zmianie LOD ma więc jeszcze poprzedni pixel ratio; web zmienia go od razu (`scene.ts:3243`). Wynika to z kolejności w kodzie i z liczb testu, natywnie niesprawdzone. Do osobnego tematu.
4. **Renderer (D1):** wycieku nie znalazłem. Bitwa wysyła wszystkie siatki od nowa co klatkę (`render_batches_cached_target`, `draw.rs:1396`); to koszt, nie wyciek.

## NIE_ZMIERZONO

- `Presenter` z prawdziwą powierzchnią: `surface.configure`, wymiana obrazów swap chain, zwalnianie ich po zmianie rozmiaru, stany `Outdated` i `Lost`. Zastępuje go tekstura o rozmiarze okna wymieniana przy zmianie.
- Prawdziwe `World::render` na tej gałęzi: pomocnik powtarza jego kroki i może się z nim rozejść. Po integracji z D2-5 i nałożeniu łatki znika.
- Sprzętowe GPU, DX12, Metal i GL; natywna aplikacja Tauri.

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Evaluator
DEPLOY/PUSH: NIE WYKONANO
