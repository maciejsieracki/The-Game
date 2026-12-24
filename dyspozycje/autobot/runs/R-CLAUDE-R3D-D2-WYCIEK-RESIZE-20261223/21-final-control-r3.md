# FINAL CONTROL, RUNDA 3

STATUS: PASS
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-WYCIEK-RESIZE-20261223
GOAL: Bezpośredni pomiar dowodzi, że zmiana rozmiaru okna, skali DPI i zoomu nie powoduje wycieku zasobów GPU w oknie mapy ani bitwy; znaleziony wyciek jest naprawiony.

ZMIANY/COMMIT: oceniany stan 8ef5db82ac2c0335664fd1a8b4a02c4b5ff40012; merge-base z bazą = ee5e0c7d05aaef7749594999cb670ebe7e660b3b. Zakres zgodny z allowlistą: `src-tauri/src/gpu3d/{mod.rs,runtime.rs,resize_leak_tests.rs}` i katalog runu. Final Control nie zmienił kodu i nie commitował.

## Zarzuty

1. ODDAL (naprawione w 8ef5db82ac). `test_render_window` (`runtime.rs:987`) liczy rozmiar tymi samymi funkcjami co `thread_main` (`runtime.rs:1202-1208`) i woła `World::render`; `Screen` rysuje przez produkcyjne `WindowFrame::draw`. Pliku łatki nie ma. Dodany etap bez sceny jest potrzebny: moja mutacja `WindowFrame::upload` daje czerwony wynik tylko w nim.
2. ODDAL (naprawione). Własny pomiar na nowej bazie: cykle 2, 3 i 4 równe we wszystkich stanach, zatrzymany bufor, tekstura i widok wykryte.
3. ODDAL (naprawione). Kryteria 8-11 spełnione, bramki i próbne scalenia zielone. Kod produkcyjny bez zmian.

## Kryteria końca (pomiar własny, świeży worktree, llvmpipe, REQUIRE_GPU=1)

Polecenia cargo uruchomiono w `src-tauri` z `--features gpu3d`, pod blokadą i z limitem 1500 s.

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| 1. Co najmniej 20 zmian na prawdziwej scenie, wszystkie liczniki | `cargo test --lib map_window_changes`: sesja po założeniu miasta z wybraną jednostką, 6 serii po 20 zmian (120 odczytów), droga `World::render`. Liczone: bufory, tekstury, widoki, bind group, pipeline, shadery, samplery oraz bajty buforów i tekstur. Liczniki HAL wypisane jako niedostępne (cecha `counters` wyłączona) | spełnione |
| 2. Cykle 2, 3 i 4 równe | Porównanie logu skryptem: 30 z 30 stanów mapy identycznych, tolerancji brak. W bajtach odejmowane jest tylko wypełnienie wyrównania, ze wskazanym źródłem (gpu-allocator 0.28.0, `free_list_allocator/mod.rs:210-211`; sprawdzone) | spełnione |
| 3. Bitwa, DPI, zoom (LOD) | `battle_window_changes`: 5 z 5 stanów równych, 20 zmian rozmiaru, DPI i zoomu. Mapa: seria `SCALES` (DPI 1-3, 5 poziomów zoomu). Na żądanie `battle_over_a_drawn_map -- --ignored`: 10 z 10 stanów równych, 140,23 s | spełnione |
| 4. Obie drogi klatki | Mapa: GpuCopy i GpuBlit, z asercją na liczbę użyć każdej drogi. Bitwa: test stały używa kopii i blitu (mniejszy bufor); okno z samym blitem w teste na żądanie. Presenter: patrz NIE_ZMIERZONO niżej | spełnione |
| 5. Wykrywanie wycieku | `one_kept_resource`: buffers 1714 -> 1719; textures 10 -> 15; views 6 -> 11. Mutacje kodu produkcyjnego: `upload` z zatrzymaną teksturą: „solid GpuCopy sizes, change 10: textures 10 -> 15”; zatrzymany bind group w `WindowFrame::draw`: czerwona mapa (25 -> 28) i bitwa (2 -> 4) | spełnione |
| 6. Wyciek naprawiony albo jawnie brak | Wycieku nie ma, tabela liczb niżej. W rust-port nie ma czego zgłaszać | spełnione |
| 7. Czas ok. 30 s, bramki zielone | Osobne uruchomienia: mapa 26,56 s, bitwa 27,19 s, wykrywanie 18,47 s. Bramki: kryterium 11 | spełnione |
| 8. Treść łatki w kodzie, plik usunięty | `git diff ee5e0c7d05 8ef5db82ac` i odczyt kodu: pomocnik woła `world.render`, bez powtórzonych kroków; `git ls-files`: brak `adaptacja-d2-5.patch` | spełnione |
| 9. Kryteria 1-7 na nowej bazie | Wiersze 1-7 zmierzone na 8ef5db82ac | spełnione |
| 10. Kod produkcyjny bez zmian, testy nienaruszone | Diff `src-tauri` względem ee5e0c7d05: 0 usuniętych linii; dodane w `mod.rs` i `runtime.rs` wyłącznie pod `cfg(test)` | spełnione |
| 11. Bramki i próbne scalenia | `cargo test --lib`: 204 zielone, 0 czerwonych, 5 pominiętych (`#[ignore]`), 160,04 s. `clippy --all-targets -- -D warnings`: kod 0. `cargo fmt --check`: kod 0. `git diff --check`: kod 0. `git merge-tree`: kod 0 z D2-8 (3836255b9f i nowszy f09c07a620) oraz z D2-46 (b6c86b085f, zawiera 1ff092b31c) | spełnione |

Scalenie z obiema gałęziami razem (f09c07a620 i b6c86b085f): `--lib` 224 zielone, 0 czerwonych, 6 pominiętych; clippy i fmt kod 0.

### Tabela liczb (wartości identyczne w cyklach 2, 3 i 4)

Obiekty: [bufory, tekstury, widoki, bind group, pipeline, shadery, samplery].

| Stan | Obiekty | Bajty buforów | Bajty tekstur |
|---|---|---|---|
| mapa GpuCopy 320x180 | [1708, 5, 0, 22, 9, 1, 3] | 6 095 504 | 9 853 184 |
| mapa GpuBlit 320x180 | [1708, 5, 0, 23, 9, 1, 3] | 6 095 504 | 9 853 184 |
| mapa GpuCopy 300x180, DPI 3, zoom 0,75 | [1681, 5, 0, 23, 9, 1, 3] | 5 242 680 | 8 427 008 |
| bez sceny GpuCopy 320x180 | [1681, 5, 0, 22, 9, 1, 3] | 5 242 680 | 8 481 024 |
| bitwa GpuCopy 320x180 | [0, 2, 0, 0, 1, 0, 2] | 524 520 | 460 800 |

Zera w kolumnie widoków i buforów bitwy nie są martwym licznikiem: test na końcu każdej serii tworzy bufor i widok i sprawdza, że oba liczniki rosną o 1.

### Kryteria niemierzalne

Żadne kryterium końca nie zostało bez pomiaru. NIE_ZMIERZONO, zgodnie z kryterium 4: `Presenter` z prawdziwą powierzchnią, bo w kontenerze nie ma okna. Bez pomiaru zostają `surface.configure`, pobieranie i oddawanie tekstur łańcucha wymiany oraz pamięć sterownika na sprzętowej karcie.

TESTY: jak w tabeli. Mutacje cofnięte z kopii pliku, worktree kontrolne i `.target` usunięte.
BLOKADY: brak.
RUNDY: 3/5
NASTĘPNY KROK: integracja przez orkiestratora.
DEPLOY/PUSH: NIE WYKONANO
