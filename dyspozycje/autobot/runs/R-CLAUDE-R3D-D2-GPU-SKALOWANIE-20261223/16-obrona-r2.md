# OBRONA, runda 2: R-CLAUDE-R3D-D2-GPU-SKALOWANIE-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-GPU-SKALOWANIE-20261223
GOAL: Klatka mniejsza od okna oraz klatka na powierzchni Bgra8* trafia na ekran bez odczytu do RAM, rozciągnięta na GPU, z wyglądem jak w web.

Gałąź przebazowana, bramki zielone. Do oceny Final Control: `BattleOverlay::render` jest usunięte z kodu gry, ale zostaje w testach, bo woła je test z D2-29 leżący poza allowlistą (sekcja „Odstępstwo”).

## ODPOWIEDZI NA ZARZUTY

1. PRZYJMUJĘ. `git rebase c99cd7510e60340022e24fa50f307e8f805f5793` wykonany, `git merge-base HEAD c99cd7510` = `c99cd7510e60340022e24fa50f307e8f805f5793`. Trzy konflikty tekstowe i jeden błąd kompilacji testów rozwiązane, zmiany obu stron zostały. Kryteria 9-12 i wyniki bramek niżej.

## ZMIANY/COMMIT

Kod: `9ffecbb42e7ce076aa3abe212b49a30bb16b0fe8` na bazie `c99cd7510e`. Raport jest w osobnym commicie po nim.

`git range-diff`: z czterech przeniesionych commitów trzy są identyczne. W commicie z kodem (`62ca49d9c2`, teraz `4242f51a66`) różni się tylko otoczenie zmian. Doszedł commit `9ffecbb42e` (tylko `battle.rs`, funkcja testowa). Pliki zmienione względem bazy: `present.rs`, `runtime.rs`, `battle.rs` i katalog tego runu, wszystkie z allowlisty.

### Konflikty

| Miejsce | Strona bazy | Ten temat | Rozwiązanie |
|---|---|---|---|
| `battle.rs`, importy | D2-29 dodało `Canvas` | usunięte `render_battle_field`, `RgbaImage` | `Canvas` zostaje, dwa nieużywane importy usunięte |
| `battle.rs`, przed `render_texture` | D2-29 dodało `camera_input`, `camera_frame` obok starego `render` | usunięty `render` | obie funkcje kamery zostają (`:222`, `:229`), `render` przez RAM usunięty |
| `runtime.rs`, przed `last_image` | D2-28 dodało `publish_key_guards` | nowy komentarz i `read_back` | zostaje jedno i drugie (`:611`, `:620`) |
| `battle_camera.rs:594`, bez konfliktu w git | test D2-29 `moved_camera_changes_the_battle_picture` woła `BattleOverlay::render` | funkcji już nie ma | błąd E0599 przy kompilacji testów; opis niżej |

Obsługa kliku z D2-34 (`run_click`, `runtime.rs:573`) scaliła się bez konfliktu.

### Odstępstwo od kryterium 9: `render` tylko w testach

Kryterium 9 każe usunąć `BattleOverlay::render`, kryterium 10 zakazuje usuwania i osłabiania testów, a jedyny test, który tej funkcji używa, jest w pliku spoza allowlisty. Nie zmieniałem `battle_camera.rs`. W `battle.rs:237-238` jest `#[cfg(test)] render`: bierze teksturę z `render_texture` i odczytuje ją przez `read_back`.

- W kodzie gry tej funkcji nie ma, więc okno nie może z niej skorzystać.
- Test D2-29 jest bez zmian i sprawdza teraz teksturę, którą okno naprawdę pokazuje.
- Pełne usunięcie wymaga rozszerzenia allowlisty o `battle_camera.rs` i zmiany jednego wywołania w teście.

## KRYTERIA RUNDY 2

| Nr | Wynik | Dowód |
|---|---|---|
| 9 | PRAWDA dla kodu gry, z odstępstwem w testach | Tabela konfliktów i sekcja wyżej |
| 10 | PRAWDA dla D2-27, D2-28, D2-29 i D2-34 | Pełny zestaw zielony, w tym `battle_camera`, `window_keys` i `map_click` (13). Pliki tych tematów z testami bez zmian. Front: 310 passed. Zastrzeżenie: uwaga 1 |
| 11 | PRAWDA | Sekcja TESTY |
| 12 | PRAWDA | Dwie mutacje, osobno dla bitwy i mapy, obie czerwone |

## TESTY

- `cargo test --locked --features gpu3d --lib -- --nocapture`, bez filtra: 164 passed, 0 failed, 2 ignored (pomiary na żądanie), 0 wpisów SKIPPED; karta llvmpipe, więc testy GPU się wykonały. Baza według raportu Final Control D2-34: 161 passed, 1 ignored; nie powtarzałem jej. Różnica się zgadza: 5 nowych testów, 2 usunięte, 1 nowy pomiar.
- `cargo clippy --locked --all-targets` z cechą gpu3d i bez niej: kod 0, 0 ostrzeżeń.
- `cargo fmt --check`: 0. `git diff --check` od bazy: czysto.
- Front: `node --test` 310 passed, 0 failed; `npx tsc --noEmit`: 0.
- Pierwszy przebieg po samym rebase był czerwony (E0599 wyżej); wyniki powyżej są z kodu commita `9ffecbb42e`.

Mutacje w `World::render`, test `window_frames_reach_the_screen_without_leaving_the_gpu` (cofnięte przez kopię pliku, zgodność sprawdzona `cmp`):

| Mutacja | Wynik |
|---|---|
| bitwa przez odczyt i ponowną wysyłkę | czerwony: `battle=true (96, 54) Rgba8Unorm: frame read back to RAM` |
| mapa przez odczyt i ponowną wysyłkę | czerwony: `battle=false (96, 54) Rgba8Unorm: frame read back to RAM` |

Katalog `.target` usunięty. Pomiaru czasu (kryterium 7) nie powtarzałem.

## UWAGI

1. Commit z kodem z rundy 1 usunął dwa testy z `present.rs`, a raporty rundy 1 tego nie podały. `upload_format_matches_the_surface_encoding` sprawdzał usuniętą funkcję `upload_format`. `blit_reproduces_the_uploaded_bytes` (Rgba8Unorm i Rgba8UnormSrgb, tolerancja 1) zastępuje `equal_size_keeps_the_bytes_on_every_surface_format` (cztery formaty, różnica 0). Nie są to testy D2-27, D2-28, D2-29 ani D2-34, ale kryterium 10 mówi „żaden test nie usunięty”, więc Final Control powinien to ocenić.
2. Na commitach od `4242f51a66` do `097bf7384d` testy z cechą gpu3d się nie kompilują; naprawia to dopiero `9ffecbb42e`. Ma to znaczenie przy `git bisect`.
3. Natywne okno, pełny autopilot i karta gracza: NIE_ZMIERZONO, jak w rundzie 1.

BLOKADY: brak
RUNDY: 2/5
NASTĘPNY KROK: Final Control
DEPLOY/PUSH: NIE WYKONANO
