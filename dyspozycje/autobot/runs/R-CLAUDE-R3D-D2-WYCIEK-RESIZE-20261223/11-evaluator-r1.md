# Evaluator, runda 1: R-CLAUDE-R3D-D2-WYCIEK-RESIZE-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-WYCIEK-RESIZE-20261223
GOAL: bezpośredni pomiar dowodzi, że zmiana rozmiaru okna, skali DPI i zoomu nie powoduje wycieku zasobów GPU w oknie mapy ani bitwy; znaleziony wyciek jest naprawiony.

## Wynik

- Wycieku nie ma. Moje liczby z cykli 2 i 4 są takie jak w raporcie Operatora, a test wymaga równości cykli 2, 3 i 4 (na llvmpipe także co do bajta).
- Test wykrywa wycieki w `Blitter` i w rendererze.
- **Główne ograniczenie:** na tej gałęzi test nie widzi wycieku w samym `World::render`, bo woła jego kopię w pomocniku. Po scaleniu z D2-5 i nałożeniu `adaptacja-d2-5.patch` już go widzi (oba przypadki sprawdzone mutacją).
- Obrona nie jest potrzebna. Allowlista nie pozwala tu przebudować `World::render`, a luka znika przy integracji z D2-5.

## ZMIANY/COMMIT

Oceniany commit: `d72480c13d8a5d88c7e653042fda83944c06b830`, baza `a4176dd05f`. Nic nie zmieniłem ani nie commitowałem.

Zakres zgodny z allowlistą: nowy `resize_leak_tests.rs`, deklaracja modułu w `mod.rs` (2 linie: `#[cfg(test)]` i `mod`), pomocnik pod `cfg(test)` w `runtime.rs`, dispatch i łatka w katalogu runu. Kod produkcyjny bez zmian.

## Kryteria końca

| Nr | Ocena | Dowód |
|---|---|---|
| 1 | PRAWDA, z uwagą 1 | 20 zmian na sesji po założeniu miasta z wybraną jednostką; liczone wszystkie wymagane rodzaje zasobów i pamięć. Liczniki HAL wypisane jako niedostępne, z powodem |
| 2 | PRAWDA | 5 stanów x 4 cykle, porównanie z cyklem 2 bez tolerancji na liczby obiektów i alokacji |
| 3 | PRAWDA | mapa: rozmiary oraz DPI i zoom (5 poziomów LOD); bitwa: wszystko naraz |
| 4 | PRAWDA | obie drogi klatki wykonane, test sam sprawdza liczbę kopii i blitów; brak pomiaru `Presenter` opisany |
| 5 | PRAWDA | zatrzymany bufor: 1687 -> 1692; tekstura: 10 -> 15; widok: 6 -> 11 |
| 6 | PRAWDA | brak wycieku podany wprost, z tabelą liczb; w rendererze też go nie znalazłem |
| 7 | PRAWDA, z uwagą 2 | same nowe testy 45,13 s razem ze startem silnika; bramki zielone |

## TESTY

Własne worktree, llvmpipe (Vulkan), `REQUIRE_GPU=1`.

| Bramka | Wynik |
|---|---|
| `cargo test --features gpu3d --lib` | 148 zielonych, 0 czerwonych, 2 pominięte (`#[ignore]`); 104,92 s; brak wpisów SKIPPED |
| same nowe testy | 3 zielone; 45,13 s |
| test na żądanie `battle_over_a_drawn_map...` | zielony; 168,42 s |
| `clippy --features gpu3d --all-targets -- -D warnings` | kod 0 |
| `cargo fmt --check`, `git diff --check` | czyste |

### Mutacje kodu produkcyjnego (cofnięte z usunięciem worktree)

| Mutacja | Wynik |
|---|---|
| `Blitter::upload` nie zwalnia starej klatki | czerwone: mapa (textures 8 -> 11), bitwa (4 -> 6) |
| `draw.rs`: stare `PassTargets` zatrzymane | czerwone: mapa (textures 15 -> 25) |
| `draw.rs`: bufor uniform zatrzymany w `render_batches_cached_target` | czerwone: bitwa (buffers 6 -> 11) |
| `World::render`: tekstura klatki mapy zatrzymana, ta gałąź | **ZIELONE**, wyciek niewykryty |
| `World::render`: tekstura klatki zatrzymana, scalenie z D2-5 i łatka | czerwone: mapa (textures 10 -> 15), bitwa (7 -> 12) |

### Scalenia próbne

- D2-34 @ `c99cd7510e`, wip @ `4748059c5f` i lokalny wip @ `017eafde09`: bez konfliktu.
- D2-5 @ `264e711735`: konflikt w `battle.rs`. Ten sam daje sama baza, więc nie pochodzi z tego tematu.
- Po rozwiązaniu konfliktu według trzech kroków Operatora łatka nakłada się czysto. Pełny `--lib`: 151 zielonych, 0 czerwonych, 3 pominięte (`#[ignore]`).

### Sprawdzone twierdzenia Operatora

- Licznik `hal.textures`: w wgpu-hal 30.0.2 na Vulkanie `create_texture` nie dodaje, a `destroy_texture` odejmuje (`vulkan/device.rs:1251`). Potwierdzone w źródle.
- Odczyt web @ `07d2fbd72` (`onResize`, `applyZoomGpuSettings`) zgodny z `scene.ts`.
- Nie powtarzałem pomiaru PRZED ani przebiegu z włączoną cechą `counters`.

## Uwagi (bez Obrony)

1. **`runtime.rs:871` (`test_render_window`)** powtarza kroki `World::render`, zamiast je wołać. Przy integracji z D2-5 nałożenie `adaptacja-d2-5.patch` jest więc obowiązkowe: daje pomiar prawdziwego `World::render`, a bez niej test się nie skompiluje. Dopóki D2-5 nie wejdzie, zielony wynik nie chroni przed wyciekiem w `World::render`.
2. **Czas:** nowe testy uruchomione osobno trwają 45 s, a kryterium mówi o ok. 30 s. Pełny przebieg `--lib` wydłużył się według Operatora tylko o ok. 6 s, bo start silnika ponoszą też inne testy.
3. **Droga `Readback` w bitwie** jest w zwykłym przebiegu mierzona tylko dla stanów, w których bufor jest mniejszy od okna. Powierzchnia działająca wyłącznie przez `Readback` jest sprawdzana testem na żądanie.
4. **Do osobnego tematu: puste asercje** o teksturach w `runtime.rs:2401` i `:2458` (porównują 0 z 0 + 1). Poza allowlistą.
5. **Do osobnego tematu: pixel ratio po zmianie zoomu.** Rozmiar klatki jest liczony przed `set_zoom_lod`, więc pierwsza klatka po zmianie LOD ma stary pixel ratio. Potwierdzone czytaniem pętli w `runtime.rs`, natywnie niesprawdzone.

## NIE_ZMIERZONO

`Presenter` z prawdziwą powierzchnią i swap chain, sprzętowe GPU, DX12, Metal, GL, natywna aplikacja Tauri.

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Final Control
DEPLOY/PUSH: NIE WYKONANO
