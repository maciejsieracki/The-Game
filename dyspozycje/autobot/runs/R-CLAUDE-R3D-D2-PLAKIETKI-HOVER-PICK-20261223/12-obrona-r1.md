# 12 · Obrona · runda 1

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-PLAKIETKI-HOVER-PICK-20261223
GOAL: Najechanie i klik na plakietkę miasta w oknie 3D trafia w to samo miasto i wywołuje ten sam skutek co w webie.

## Wynik

Doszedł test zwalniania tekstur plakietek, a tabela pokazuje teraz różnice w trafianiu dodatków żetonu jednostki. Kod produkcyjny się nie zmienił. Konflikt z D2-3 zostaje do rozwiązania przy integracji; podane rozwiązanie sprawdziłem na nowym commicie.

## Odpowiedzi na zarzuty

1. PRZYJMUJĘ — to stwierdzenie, że nic nie blokuje, więc nie ma czego naprawiać. Bramki po zmianach są zielone (niżej).
2. PRZYJMUJĘ — konflikt istnieje: `git merge-tree` z `be1bb4e2bf` daje jeden, w `World::hover_at` (`runtime.rs`). W gałęzi tematu go nie usuwam, bo scalanie należy do orkiestratora. Proponowane rozwiązanie sprawdziłem w osobnym, usuniętym już worktree na commicie `11a290744`: 119 zielonych, 0 czerwonych, 1 pominięty, `fmt` czysty. Kod do wstawienia w miejsce konfliktu:

   ```rust
   let hex = if scene.selected_unit().is_some() && self.move_anim.is_none() {
       map_target(scene, &camera, &rig.client_rect(), cx, cy)?
   ```

3. PRZYJMUJĘ — tabela poprawiona, a różnica okazała się szersza niż w zarzucie:
   - Tabliczka jednostki (paski ruchu i HP) jest w webie dzieckiem żetonu (`unitStatPlate.ts:862`), więc `pickUnitIdAt` też ją trafia. Port ją rysuje (`scene.rs:807`), ale nie trafia.
   - Znaczka „×N” (`units.ts:6302`) i ikon głodu lub braku złota (`:6368`) port w ogóle nie rysuje, trzyma tylko dane (`map_units/mod.rs:27-29`, `:467`).

   Oba przypadki mają własne wiersze w `tabela-plakietki.md`. Poprawka trafienia należy do renderera (`map_units/mod.rs:630`), poza allowlistą: kandydat dla D1.
4. PRZYJMUJĘ — dodany test `hover_textures_are_kept_until_the_next_sync_frees_them` (`plate_pick.rs`). Sprawdza, że najechanie zachowuje obie tekstury, a następne odświeżenie stanu zwalnia nieużywaną. Mutacja „nigdy nie zwalniaj” jest teraz czerwona („sync frees it”), mutacja „zawsze zwalniaj” też („expanded canvas added”).

## ZMIANY/COMMIT

Commit kodu i tabeli: `11a290744cd1baff1803b2caee4b6f9c6528cd8c`. Ten raport jest w następnym commicie.

- `src-tauri/src/gpu3d/plate_pick.rs`: nowy test.
- `src-tauri/src/gpu3d/scene.rs`: `badge_texture_keys`, funkcja tylko dla testów.
- `tabela-plakietki.md`: dwa nowe wiersze, doprecyzowany wiersz modelu jednostki, zaktualizowane numery linii `scene.rs`.

## TESTY

| Bramka | Przed | Po |
|---|---|---|
| `cargo test --features gpu3d --lib` | 107 zielonych, 1 pominięty (pomiar Evaluatora) | 108 zielonych, 0 czerwonych, 1 pominięty |
| `cargo clippy --features gpu3d --all-targets` | tylko znane `incompatible_msrv` | tylko znane `incompatible_msrv` (`engine/bridge.rs:34`) |
| `cargo fmt --check`, `git diff --check` | czyste | czyste |

Mutacje cofnąłem przez kopię pliku, katalog `.target` usunięty.

## BLOKADY

Brak technicznych. Uwagi:

1. Konflikt w `runtime.rs` trzeba rozwiązać przy integracji (odpowiedź 2).
2. Kandydaci dla D1: trafianie tabliczki jednostki; rysowanie i trafianie znaczka „×N” oraz ikon głodu i braku złota.
3. Plik `11-evaluator-r1.md` jest w worktree niezacommitowany; nie dodawałem go.
4. NIE_ZMIERZONO: natywne okno Tauri.

RUNDY: 1/5
NASTĘPNY KROK: Final Control
DEPLOY/PUSH: NIE WYKONANO
