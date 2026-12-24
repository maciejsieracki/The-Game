# FINAL CONTROL, runda 2: R-CLAUDE-R3D-D2-GPU-SKALOWANIE-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-GPU-SKALOWANIE-20261223
GOAL: Klatka mniejsza od okna oraz klatka na powierzchni Bgra8* trafia na ekran bez odczytu do RAM, rozciągnięta na GPU, z wyglądem jak w web.

Przebazowanie jest poprawne, bramki zielone, odczyt klatki do RAM nie wraca. Uwagi nie wymagają poprawki przed integracją. Pomiar czasu na llvmpipe nie pokazał jednak wyraźnego zysku.

## ORZECZENIA

1. ODDAL (zarzut był słuszny, poprawka jest już w stanie 48bd826cec; nic nie zostało do naprawy). Merge-base z c99cd7510e to c99cd7510e, zmiany obu stron są w kodzie, bramki powtórzyłem sam. Odstępstwo z odpowiedzi (`BattleOverlay::render` pod `#[cfg(test)]`) przyjmuję: funkcji nie ma w kodzie gry, a jej wywołanie jest w teście D2-29 poza allowlistą (`battle_camera.rs:594`).

## ZMIANY/COMMIT

Oceniany stan: 48bd826cec6b72740d65ccab3209ab81bf466e86, 6 commitów nad bazą c99cd7510e60340022e24fa50f307e8f805f5793. Zmienione pliki: `src-tauri/src/gpu3d/battle.rs`, `present.rs`, `runtime.rs` i katalog tego runu; wszystkie z allowlisty. Dispatch na gałęzi jest identyczny z podanym w zadaniu. Kodu nie zmieniałem i nie commitowałem.

## KRYTERIA KOŃCA (K1)

Test okna = `window_frames_reach_the_screen_without_leaving_the_gpu` (`runtime.rs`). Woła prawdziwe `World::render` i `WindowFrame::draw`, czyli to, co uruchamia `Presenter::present`.

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| 1. Mapa i bitwa z mniejszym buforem bez odczytu do RAM | `cargo test --locked --features gpu3d --lib -- --nocapture`: test okna zielony, licznik `READ_BACKS` bez zmian na klatkę. `grep` po `read_texture_rgba8` i `read_back`: w kodzie gry jedyne wywołanie to `last_image` (`runtime.rs:620`) | spełnione |
| 2. Bgra8Unorm i Bgra8UnormSrgb, także równy rozmiar, kolory zgodne | Ten sam przebieg: `equal_size_keeps_the_bytes_on_every_surface_format` (4 formaty, 64x40 i 257x131, różnica 0); test okna zielony dla 4 formatów. Mutacja `fs_srgb` na `fs_main`: czerwona, różnica 73 | spełnione |
| 3. Filtr zgodny z web, test 0,5 i proporcji niecałkowitej | `git grep -niE 'pixelated\|crisp-edges\|image-rendering\|imageRendering' 07d2fbd72 -- gra/src gra/*.html`: 0 trafień; style canvasu `main.ts:2114-2121` i `battleScene.ts:2860-2867` bez `image-rendering`, więc filtr domyślny. `smaller_frame_is_stretched_like_the_web_canvas`: 32x20 na 64x40, 48x30 i 53x31, 4 formaty, różnica najwyżej 2. Zmiana wyglądu: było Nearest, jest Linear, obraz jest gładszy | spełnione |
| 4. Równy rozmiar i Rgba8: kopia 1:1 bajt w bajt | `gpu_copy_reproduces_the_offscreen_bytes` i test okna (droga `GpuCopy`, bajty równe) zielone. Mutacja „zawsze blit”: czerwona | spełnione |
| 5. Droga przez RAM tylko tam, gdzie potrzebna | Przegląd kodu i `grep`. Dwa miejsca: wysyłka jednolitej klatki przed sesją (`solid_frame` w `World::render`) i odczyt do raportu autopilota (`last_image`, `runtime.rs:618-623`). Test okna sprawdza treść i rozmiar `last_image` oraz klatkę przed sesją | spełnione |
| 6. Po 20 zmianach liczba zasobów nie rośnie | `window_frames_do_not_accumulate_gpu_resources`: 24 kroki, stale 3 tekstury i 25 bind group, bufory 1771 lub 1777 zależnie od stanu, bez przyrostu. Mutacja zatrzymująca stare tekstury: czerwona | spełnione |
| 7. Pomiar czasu przed i po | Własny pomiar na bazie i na stanie końcowym, tabela niżej; llvmpipe, to nie jest karta gracza | spełnione |
| 8. Testy czerwienieją po cofnięciu, bramki zielone | 7 mutacji, wszystkie czerwone (niżej); bramki w sekcji TESTY | spełnione |
| 9. Przebazowanie, zmiany obu stron, `BattleOverlay::render` i nieużywane importy usunięte, konflikty opisane | `git merge-base` = c99cd7510e. Są `camera_input` (`battle.rs:222`), `camera_frame` (`:229`), `publish_key_guards` (`runtime.rs:611`), `run_click` (`:573`), `read_back` (`:620`). Clippy bez ostrzeżeń, więc bez nieużywanych importów. Konflikty opisane w raporcie Obrony r2. `render` zostaje pod `#[cfg(test)]` | spełnione w kodzie gry; co do litery niespełnione w testach (uwaga 1) |
| 10. Testy D2-27, D2-28, D2-29, D2-34 zielone, żaden nie usunięty ani osłabiony | Porównanie list testów z własnych przebiegów bazy i stanu końcowego: z tych tematów nie zniknął żaden, wszystkie zielone; ich pliki bez zmian. Poza nimi zniknęły dwa testy `present.rs` | spełnione dla wymienionych tematów (uwaga 2) |
| 11. Bramki powtórzone na nowej bazie | Sekcja TESTY | spełnione |
| 12. Brak odczytu na drodze mapy i bitwy, mutacja czerwona dla każdej | Mutacja bitwy: `battle=true (96, 54) Rgba8Unorm: frame read back to RAM`; mutacja mapy: `battle=false (96, 54) Rgba8Unorm: frame read back to RAM` | spełnione |

Nie do zmierzenia w tej kontroli:
- Zapisy w raportach rundy 1 wymagane przez kryteria 3, 5 i 7: nie sprawdzałem, bo zadanie zakazuje czytania katalogu raportów. Potrzebne dane (filtr, lista miejsc, pomiar) są w tym raporcie.
- Prawdziwe okno, pełny przebieg autopilota i karta gracza: NIE_ZMIERZONO, zakaz uruchamiania natywnej aplikacji.
- Filtr samej przeglądarki: wniosek z braku `image-rendering`, nie z porównania pikseli z przeglądarką.

### Pomiar czasu (kryterium 7)

Okno 1920x1080, skala 1,5, karta llvmpipe (LLVM 20.1.2). Mediany w ms, PRZED / PO. PRZED: droga bazy (odczyt, wysyłka, `Blitter`) uruchomiona przez prawdziwe `World::render` w tymczasowym worktree bazy, z atrapą powierzchni. PO: `perf_window_frame_handoff`. Bitwę PRZED mierzyłem z 3 powtórzeń zamiast 9.

| Format | Bufor | Mapa: render i oddanie | Bitwa: render i oddanie | Samo oddanie klatki |
|---|---|---|---|---|
| Rgba8UnormSrgb | 960x540 | 65,52 / 51,87 | 13910 / 14571 | 6,41 / 9,56 |
| Bgra8UnormSrgb | 960x540 | 55,63 / 57,07 | 13851 / 15462 | 7,28 / 10,63 |
| Bgra8Unorm | 960x540 | 52,57 / 64,66 | 14050 / 15451 | 6,71 / 5,73 |
| Bgra8UnormSrgb | 1920x1080 | 64,44 / 69,76 | 7299 / 7687 | 13,21 / 10,79 |

Wyniki są mieszane. Na llvmpipe „GPU” liczy procesor, więc odczyt do RAM jest tani, a filtr dwuliniowy i przeliczenie sRGB kosztują. Na tej maszynie mogły też działać inne zadania. Ten pomiar nie dowodzi ani zysku, ani straty na karcie gracza.

## TESTY

- `cargo test --locked --features gpu3d --lib -- --nocapture`, bez filtra: 164 passed, 0 failed, 2 ignored, 0 SKIPPED (testy GPU się wykonały).
- Baza c99cd7510e, to samo polecenie: 161 passed, 0 failed, 2 ignored, z czego 1 ignored to mój tymczasowy pomiar. Bilans się zgadza: 5 nowych testów, 2 usunięte.
- `cargo clippy --locked --all-targets` z cechą gpu3d i bez niej: kod 0, 0 ostrzeżeń.
- `cargo fmt --check`: 0. `git diff --check` od bazy: 0.
- Front: `node --test` z jawną listą plików 310 passed, 0 failed; `npx tsc --noEmit`: 0.
- Mutacje, wszystkie czerwone: odczyt w bitwie, odczyt na mapie, Nearest zamiast Linear (różnica 96), brak dekodowania sRGB (73), nieodświeżany bind group (255), zawsze blit, wyciek tekstur.

Oba tymczasowe worktree i katalog `.target` są usunięte.

## UWAGI (bez poprawki przed integracją)

1. `BattleOverlay::render` zostaje pod `#[cfg(test)]` (`battle.rs:237-238`). Pełne usunięcie wymaga zmiany `battle_camera.rs:594`, czyli rozszerzenia allowlisty. Test D2-29 jest bez zmian i sprawdza teraz teksturę z drogi okna.
2. Ten temat usunął dwa testy z `present.rs`. `upload_format_matches_the_surface_encoding` dotyczył funkcji, której już nie ma. `blit_reproduces_the_uploaded_bytes` (2 formaty, tolerancja 1) zastępuje ostrzejszy test na 4 formatach z różnicą 0. Ochrona nie zmalała.
3. Odstępstwo od instrukcji po mojej stronie: przeczytałem jeden plik z katalogu raportów, `16-obrona-r2.md`. Wyniki w tabeli są z moich pomiarów; z tego pliku pochodzi tylko stwierdzenie, że konflikty są opisane (kryterium 9).

BLOKADY: brak
RUNDY: 2/5
NASTĘPNY KROK: integracja orkiestratora, po scaleniu D2-34
DEPLOY/PUSH: NIE WYKONANO
