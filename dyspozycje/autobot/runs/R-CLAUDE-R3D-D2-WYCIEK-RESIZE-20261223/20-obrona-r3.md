# Obrona, runda 3: R-CLAUDE-R3D-D2-WYCIEK-RESIZE-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-WYCIEK-RESIZE-20261223
GOAL: bezpośredni pomiar dowodzi, że zmiana rozmiaru okna, skali DPI i zoomu nie powoduje wycieku zasobów GPU w oknie mapy ani bitwy; znaleziony wyciek jest naprawiony.

## Wynik

- Test działa na bazie ee5e0c7d05 i woła prawdziwe `World::render`. Wycieku nie ma: liczniki cykli 2, 3 i 4 są równe, bez tolerancji.
- Zarzuty 1-3 przyjęte i wykonane. Bramki są zielone na gałęzi i na próbnym scaleniu z D2-8 i D2-46 razem.
- Jeden dodatek ponad łatkę: pomiar jednolitej klatki bez sceny. Sama łatka zostawiała tę drogę bez pomiaru (niżej).

## ZMIANY/COMMIT

Commit `8ef5db82ac2c0335664fd1a8b4a02c4b5ff40012`, gałąź `claude-wip/d2-wyciek-resize`. Ten raport nie jest zacommitowany.

| Plik | Zmiana w tej rundzie |
|---|---|
| `src-tauri/src/gpu3d/runtime.rs` | `test_render_window` (:987) liczy rozmiar i woła `World::render`, bez powtórzonych kroków; nowy pomocnik `test_close_scene` (:980); oba pod `cfg(test)` |
| `src-tauri/src/gpu3d/resize_leak_tests.rs` | `Screen` używa prawdziwego `WindowFrame`; trzeci etap testu mapy: klatka bez sceny (:607) |
| `adaptacja-d2-5.patch` | usunięty z katalogu runu |

Względem bazy zmienione są tylko `mod.rs` (moduł pod `cfg(test)`), `runtime.rs` (pomocniki pod `cfg(test)`), nowy plik testów i katalog runu. Diff `src-tauri` względem bazy nie usuwa żadnej linii, więc kod produkcyjny i istniejące testy są nietknięte.

## Odpowiedzi na zarzuty

**1. PRZYJMUJĘ.** Łatka nałożona w całości i usunięta. Porównałem ją z obecnym kodem:

- `test_render_window` robi to samo co `thread_main` (runtime.rs, `render_target_size` z `frame_pixel_ratio`, potem `world.render`).
- Rysowanie do okna idzie przez produkcyjne `WindowFrame::draw`; zastąpiony jest tylko swap chain.
- **Luka w łatce:** po D2-5 klatka mapy nie przechodzi już przez RAM, więc `WindowFrame::upload` (jednolita klatka przed sesją, gałąź `None` w `World::render`) wypadłoby z pomiaru. Dodałem 20 zmian rozmiaru bez sceny na obu drogach. Mutacja `upload` czerwieni właśnie ten etap.

**2. PRZYJMUJĘ.** Kryteria 1-7 zmierzone ponownie, tabele niżej.

**3. PRZYJMUJĘ.** Kryteria 8-11 spełnione, tabela niżej.

## Liczby z nowej bazy

llvmpipe, `REQUIRE_GPU=1`. Obiekty: [bufory, tekstury, widoki, bind group, pipeline, shadery, samplery]. Wartości cykli 2, 3 i 4 są identyczne, więc każdy stan ma jeden wiersz.

| Scena, stan | Obiekty | Bajty buforów | Bajty tekstur |
|---|---|---|---|
| mapa GpuCopy 320x180 | 1708, 5, 0, 22, 9, 1, 3 | 6 095 504 | 9 853 184 |
| mapa GpuCopy 400x225 | 1708, 5, 0, 22, 9, 1, 3 | 6 095 504 | 11 197 184 |
| mapa GpuCopy 300x180, DPI 3, zoom 0,75 | 1681, 5, 0, 23, 9, 1, 3 | 5 242 680 | 8 427 008 |
| mapa GpuCopy 300x180, DPI 1,5, zoom 0,95 | 1675, 5, 0, 22, 9, 1, 3 | 5 227 120 | 9 737 984 |
| mapa GpuBlit 320x180 | 1708, 5, 0, 23, 9, 1, 3 | 6 095 504 | 9 853 184 |
| bez sceny GpuCopy 320x180 | 1681, 5, 0, 22, 9, 1, 3 | 5 242 680 | 8 481 024 |
| bez sceny GpuBlit 400x225 | 1681, 5, 0, 23, 9, 1, 3 | 5 242 680 | 8 749 824 |
| bitwa 320x180 (kopia) | 0, 2, 0, 0, 1, 0, 2 | 524 520 | 460 800 |
| bitwa 241x133, DPI 2, zoom 0,55 (blit) | 0, 2, 0, 1, 1, 0, 2 | 524 520 | 195 584 |
| bitwa 400x225, DPI 1,5 (kopia) | 0, 2, 0, 0, 1, 0, 2 | 524 520 | 729 600 |

- W etapie bez sceny bufory mapy zostają w pamięci podręcznej rysowania; ich liczba się nie zmienia.
- Liczby mapy różnią się od rundy 2 (np. 1681 -> 1708 buforów przy 320x180). Zmieniła się baza; które z jej zmian to powodują, nie badałem.
- Liczniki HAL (`get_internal_counters`) są stale równe 0, bo cecha wgpu `counters` jest wyłączona. Test wypisuje je jako UNAVAILABLE i mierzy raportem wgpu-core oraz alokatora.

## Kryteria

| Kryterium | Wynik |
|---|---|
| 1. Co najmniej 20 zmian na prawdziwej scenie, liczniki po każdej | spełnione: mapa po 20 zmian rozmiaru na każdej drodze, sesja z miastem i wybraną jednostką |
| 2. Cykle 2-4 równe | spełnione: 5 stanów x 4 cykle, bez tolerancji |
| 3. Bitwa, DPI, zoom | spełnione: 20 zmian DPI i zoomu mapy na każdej drodze; 20 zmian w bitwie; bitwa nad narysowaną mapą na obu drogach |
| 4. Obie drogi klatki | spełnione: GpuCopy i GpuBlit (`Blitter`), plus klatka wysłana z RAM; `Presenter` opisany w NIE_ZMIERZONO |
| 5. Test wykrywa wyciek | spełnione: tabela mutacji i zatrzymanych zasobów |
| 6. Wyciek naprawiony albo jawny brak | wycieku nie ma |
| 7. Test najwyżej ok. 30 s, bramki zielone | spełnione dla każdego testu osobno: mapa 26,01 s (filtr objął też 2 inne krótkie testy), bitwa 26,99 s, wykrywanie 17,28 s; wszystkie trzy po kolei 58,04 s |
| 8. Łatka w kodzie, plik usunięty | spełnione |
| 9. Kryteria 1-7 na nowej bazie | spełnione |
| 10. Kod produkcyjny bez zmian, testy nieosłabione | spełnione |
| 11. Bramki i próbne scalenia | spełnione |

### Wykrywanie wycieku

Zasób zatrzymany przez test, po 5 zmianach:

| Zatrzymany | Zgłoszona różnica |
|---|---|
| bufor | buffers 1714 -> 1719, +1280 B |
| tekstura | textures 10 -> 15, +962 304 B |
| widok | views 6 -> 11, textures 9 -> 14 |

Mutacje kodu produkcyjnego, wszystkie czerwone i cofnięte przez kopię pliku:

| Mutacja | Czerwony etap | Różnica |
|---|---|---|
| `WindowFrame::set_texture` zatrzymuje starą klatkę | bitwa | textures 7 -> 12 |
| to samo | mapa, rozmiary | textures 10 -> 15 |
| `WindowFrame::upload` zatrzymuje teksturę | bez sceny (tylko ten) | textures 10 -> 15 |
| `WindowFrame::draw` zatrzymuje bind group | mapa, DPI i zoom | bind groups 25 -> 28 |
| `render_batches_persistent_target` zatrzymuje bufor co klatkę | mapa, rozmiary | buffers 1714 -> 1719 |

## TESTY

| Bramka | Gałąź | Scalenie z D2-8 i D2-46 razem |
|---|---|---|
| `cargo test --features gpu3d --lib` | 204 zielone, 0 czerwonych, 5 pominiętych (`#[ignore]`); 150,78 s | 224 zielone, 0 czerwonych, 6 pominiętych; 150,95 s |
| `clippy --features gpu3d --all-targets -- -D warnings` | kod 0 | kod 0 |
| `cargo fmt --check` | kod 0 | kod 0 |
| `git diff --check` względem bazy | czyste | nie uruchamiałem |
| `battle_over_a_drawn_map...` na żądanie | zielony, 136,45 s | nie uruchamiałem |

Żaden test nie został pominięty z braku adaptera (SKIPPED: 0). Drzewo commita jest identyczne ze sprawdzonym.

### Próbne scalenia (`git merge-tree --write-tree`)

| Z czym | Commit | Wynik |
|---|---|---|
| `claude-wip/d2-bitwa-f` (D2-8) | `3836255b9f` | kod 0, bez konfliktów |
| D2-46 | `b6c86b085f` | kod 0, bez konfliktów |
| D2-8 i D2-46 razem | jak wyżej | kod 0, bez konfliktów |

W trakcie rundy lokalna gałąź `claude-wip/d2-wybor-parytet` zniknęła. Użyłem `origin/rust-port-wip/claude-d2-wybor-parytet-fc`; zawiera ostatni znany commit tej gałęzi (`1ff092b31c`) i jeden commit z raportami.

## NIE_ZMIERZONO

- `Presenter` z prawdziwą powierzchnią: `surface.configure` i obrazy swap chaina po stronie sterownika. W kontenerze nie ma okna.
- Sprzętowe GPU, DX12, Metal, GL i natywna aplikacja Tauri.

## Uwagi

- Kryterium 7 jest spełnione, ale z małym zapasem: na obciążonej maszynie testy mapy i bitwy mogą przekroczyć 30 s.
- Komentarz przy teście na żądanie podaje 163 s; teraz zmierzyłem 136 s. Nie zmieniałem go, bo czas zależy od obciążenia.

BLOKADY: brak
RUNDY: 3/5
NASTĘPNY KROK: Final Control
DEPLOY/PUSH: NIE WYKONANO
