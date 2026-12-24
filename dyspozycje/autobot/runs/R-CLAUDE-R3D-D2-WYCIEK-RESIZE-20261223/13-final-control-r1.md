# FINAL CONTROL r1: R-CLAUDE-R3D-D2-WYCIEK-RESIZE-20261223

STATUS: FAIL
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-WYCIEK-RESIZE-20261223
GOAL: Bezpośredni pomiar dowodzi, że zmiana rozmiaru okna, skali DPI i zoomu nie powoduje wycieku zasobów GPU w oknie mapy ani bitwy; znaleziony wyciek jest naprawiony.

## Werdykt

Pomiar wycieku działa i wycieku nie pokazuje: kryteria 1-6 są spełnione. Nie jest spełnione kryterium 7. Test bitwy trwa ok. 43 s przy limicie ok. 30 s, w siedmiu pomiarach na siedem, także przy obciążeniu 1,2-1,4 na 4 rdzeniach. To jedyny powód FAIL.

## ZMIANY/COMMIT

- Stan: d72480c13d8a5d88c7e653042fda83944c06b830. Merge-base z bazą: a4176dd05fc95f63d21c14c9adee59cbde8c475c, zgodny z dispatchem.
- Względem dispatchu (355cea8ed) zmienione 4 pliki: `src-tauri/src/gpu3d/resize_leak_tests.rs` (nowy), `gpu3d/mod.rs` (deklaracja modułu pod `cfg(test)`), `gpu3d/runtime.rs` (sam pomocnik `test_render_window` pod `cfg(test)`), `adaptacja-d2-5.patch` w katalogu runu. Zakres = allowlista. Kod produkcyjny bez zmian.
- FC nie zmieniał kodu i nie commitował.

## Zarzuty

Brak zarzutów, więc brak orzeczeń NAPRAW / ODDAL / DO DECYZJI CZŁOWIEKA. Ustalenie niżej pochodzi z własnego pomiaru FC.

## Kryteria końca

Pomiary: świeży worktree na d72480c13, `REQUIRE_GPU=1`, llvmpipe (LLVM 20.1.2), `cargo test --features gpu3d --lib`.

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| 1. Co najmniej 20 zmian na prawdziwej scenie, liczniki po każdej | `resize_leak -- --test-threads=1`: 5 stanów x 4 cykle = 20 zmian na serię; sesja po FoundFirstCity z wybraną jednostką. Wartości niezerowe, np. mapa 320x180: 1681 buforów, 5 tekstur, 22 bind group, 9 pipeline, 5242680 B buforów, 9853184 B tekstur. Widoki w spoczynku 0; sonda w teście potwierdza, że licznik widzi +1. Liczniki hal wypisane jako UNAVAILABLE z powodem (cecha `counters` wyłączona, potwierdzone w Cargo.toml i `wgpu-types/src/counters.rs`). Droga równoważna: `test_render_window` porównany z `World::render` (runtime.rs:453-539), te same kroki dla sceny z kamerą. | spełnione |
| 2. Cykle 2, 3, 4 równe | Ten sam przebieg: liczby c3 i c4 równe c2 dla każdego stanu, bez tolerancji. Odejmowane jest tylko wyrównanie alokatora, ze wskazanym źródłem (gpu-allocator 0.28.0, `free_list_allocator/mod.rs:210-211`), sprawdzonym w kodzie. | spełnione |
| 3. Bitwa oraz DPI i zoom (LOD) | Mapa: seria `scales` (DPI 1-3, pięć zoomów), równe. Bitwa: seria MIXED, równe. Bitwa nad narysowaną mapą (`battle_over... --ignored`): 1 passed, 162,41 s, obie drogi równe. | spełnione |
| 4. Obie drogi klatki; Presenter NIE_ZMIERZONO | Mapa: GpuCopy i Readback. Bitwa w zwykłym teście: kopia i Blitter w jednej serii (asercje `copies > 0` i `blits > 0`). Presenter z prawdziwą powierzchnią: NIE_ZMIERZONO, opisane w nagłówku pliku testu. Bez pomiaru zostaje swap chain: `configure`, pobranie i oddanie klatki powierzchni. | spełnione |
| 5. Wykrywa zatrzymany bufor i teksturę | `one_kept_resource_per_change_is_a_leak`: bufor 1687 -> 1692, tekstura 10 -> 15, widok 6 -> 11. Własna mutacja FC w kodzie produkcyjnym (`Blitter::upload` zatrzymuje starą teksturę): test mapy czerwony, "textures 8 -> 11, texture allocations 29 -> 32". Mutacja cofnięta przez kopię pliku. | spełnione |
| 6. Wyciek naprawiony albo jawny brak wycieku z tabelą | Własny pomiar FC: brak wycieku na wszystkich seriach (tabela niżej). Raportów etapów FC nie czytał zgodnie z poleceniem, więc ich treści nie potwierdza. | spełnione na podstawie pomiaru FC |
| 7a. Test najwyżej ok. 30 s na llvmpipe | Każdy test osobno: mapa 24,89 s; wykrywanie 18,23 s; bitwa 43,01 s, a w sześciu powtórzeniach 43,95 / 42,99 / 42,92 / 43,66 / 43,47 / 42,78 s. Wszystkie testy pliku równolegle 43,58 s, szeregowo 70,00 s. Po scaleniu z D2-5: 45,26 s. | **niespełnione** |
| 7b. Bramki zielone | `cargo test --features gpu3d --lib`: 148 passed, 0 failed, 2 ignored, 102,13 s, bez SKIPPED. `cargo clippy --features gpu3d --all-targets -- -D warnings`: 0. `cargo fmt --check`: 0. `git diff --check`: 0. | spełnione |

### Liczby cykl 2 i cykl 4 (drugi i czwarty przebieg tego samego stanu)

| Seria, stan | c2: bufory / tekstury / bind group / bajty tekstur | c4 |
|---|---|---|
| mapa GpuCopy 400x225 | 1681 / 5 / 22 / 11197184 | identyczne |
| mapa Readback 400x225 | 1681 / 5 / 23 / 11197184 | identyczne |
| mapa GpuCopy DPI 1,5, zoom 0,95 | 1675 / 6 / 23 / 9796864 | identyczne |
| bitwa GpuCopy 400x225 DPI 1,5 | 0 / 3 / 1 / 768000 | identyczne |
| bitwa nad mapą GpuCopy 400x225 DPI 1,5 | 1681 / 6 / 23 / 10160384 | identyczne |
| bitwa nad mapą Readback 400x225 DPI 1,5 | 1681 / 5 / 23 / 10121984 | identyczne |

## Izolacja

- `git merge-tree` z claude-wip/d2-gpu-skalowanie (48bd826ce) i claude-wip/d2-miasto-jednostka (113986667): bez konfliktów tekstowych. Osobnej lokalnej gałęzi D2-34 nie ma; druga z wymienionych gałęzi zawiera jej raporty.
- Scalenie z D2-5 z nałożoną `adaptacja-d2-5.patch`: łatka wchodzi czysto (przesunięcie 77 linii), testy 3 passed, 1 ignored.

## Ustalenia do naprawy

1. `src-tauri/src/gpu3d/resize_leak_tests.rs`, test `battle_window_changes_free_gpu_resources` (`battle_changes`, seria `MIXED`): trwa ok. 43 s przy limicie ok. 30 s z kryterium 7. Skrócić do najwyżej ok. 30 s bez osłabiania pomiaru: nadal co najmniej 20 zmian, 4 cykle, obie drogi klatki, równość cykli 2-4 i zmiany zoomu. Najpierw zmierzyć, na co idzie czas (wspólne założenie sesji, ponowne otwieranie bitwy w każdym kroku `Window::show`, wysyłanie siatek bitwy), i podać czas przed i po. Jeśli skrócenie bez utraty pokrycia jest niemożliwe, zgłosić to orkiestratorowi z liczbami; zmiana limitu wymaga zmiany dispatchu, nie samego komentarza w kodzie.

## Uwagi bez wymaganej poprawki

- Bitwa nad narysowaną mapą jest `#[ignore]` (162 s), więc zwykła bramka jej nie pilnuje. FC uruchomił ją ręcznie: zielona.
- `test_render_window` powtarza kroki `World::render`, więc przyszła zmiana samego `World::render` może ominąć test. Łatka dla D2-5 usuwa to powtórzenie; trzeba ją nałożyć przy integracji z D2-5.

TESTY: jak w tabeli; wszystkie zielone, kryterium czasu przekroczone.
BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: runda 2, poprawka ustalenia 1, potem Evaluator i Final Control.
DEPLOY/PUSH: NIE WYKONANO

Worktree FC i `.target` usunięte.
