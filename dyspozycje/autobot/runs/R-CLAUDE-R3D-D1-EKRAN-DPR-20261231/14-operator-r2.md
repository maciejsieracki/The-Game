STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-EKRAN-DPR-20261231
GOAL: Przy skalowaniu ekranu 1,25, 1,5 i 2 obraz portu ma te same rozmiary linii, etykiet i ikon co web i pilnuje tego stała kontrola.

# Operator, runda 2

## Wynik w skrócie

Trzy ustalenia Final Control z rundy 1 są poprawione. Zmiana to dokumentacja i komentarz (2 pliki). `src-tauri`, `src` renderera, testy, progi i workflow bez zmian.

GOAL jest spełniony w rendererze i jego kontroli. Okno aplikacji nadal ma rozmyte plakietki miast przy skali ekranu powyżej 1 i wymaga osobnego tematu.

## Różnica w oknie src-tauri (ustalenie 1)

Okno maluje płótna plakietek miast w skali 1 przy każdej skali ekranu.

- `src-tauri/src/gpu3d/scene.rs:408`: `CityStatChips::new(None)` (rozmiary płócien).
- `src-tauri/src/gpu3d/scene.rs:649`: `None` jako skala w `city_badge_sprites` (malowanie).
- `src-tauri/src/gpu3d/scene.rs:1547`: to samo `None` w `exported_labels`. Ta funkcja jest tylko testowa (`#[cfg(test)]`), więc testy okna porównujące ją z `label_batches` różnicy nie widzą.

`None` znaczy skalę 1 (`rust-port/renderer/src/raster/atlas/scale.rs:35-44`). Web mnoży przez `devicePixelRatio` przycięte do 1..3 (`gra/src/render/cityMapStatChip.ts:149-152`, `:183-185`, pin 07d2fbd72).

Płótna dwóch plakietek sceny `hidpi_*` przy LOD 0:

| Skala ekranu | Okno | Web |
|---|---|---|
| 1,25 | 174x48, 164x48 | 218x60, 205x60 |
| 1,5 | 174x48, 164x48 | 261x72, 246x72 |
| 2 | 174x48, 164x48 | 348x96, 328x96 |

Skutek: plakietka zajmuje to samo miejsce na ekranie, ale jej raster jest powiększany, więc nazwy i liczby są rozmyte. To stan negatywu `WEB_COMPARE_HIDPI=canvas`, który pada na ROI nazw.

Naprawa wymaga osobnego tematu (`src-tauri` poza allowlistą):

- przekazać skalę z `WindowInput::ScaleFactor` (`rig.scale()`) do obu wywołań i do `exported_labels`;
- po zmianie skali (`gpu3d/mod.rs:893`) podać ją chipom: `CityStatChips` trzyma wartość z `new` i nie ma metody zmiany (`cities/sync/stat_chips.rs:137`);
- sprawdzić unieważnianie `badge_textures` i rozmiarów tekstur w chipach: oba są kluczowane przez `city_map_badge_key`, który nie zawiera skali (`raster/atlas/keys.rs:181`). Sama zmiana skali zostawi stare płótna. Klucz weba też nie ma skali (`cityMapStatChip.ts:962-1012`), a `git grep matchMedia` w `gra/src` na pinie nie pokazał nasłuchu zmiany `devicePixelRatio`. Temat o oknie rozstrzyga to według reguły "web rozstrzyga".

Druga różnica, wniosek z kodu, niezmierzony: `render_target_size` (`gpu3d/runtime.rs:285-303`) liczy `floor(fizyczne / skala * ratio)`, a web zaczyna od całkowitego `canvas.clientWidth` (`scene.ts:1616-1620`). Dla 1283 px przy 1,25 port daje 1283, web prawdopodobnie 1282. `checkHidpi` nie obejmuje tej funkcji (`hidpi.rs` liczy własne `buffer_size`).

## Czas CI (ustalenie 2)

Dopisany w README web_compare przy opisie `hidpi_*`: trzy sceny dodają około 27 s do kroku medium i około 35 s do kroku high, razem około 1 min (pomiar Final Control, 4 rdzenie współdzielone, crate już zbudowany). Mój pomiar w rundzie 1 dał 32 s i 42 s. Na runnerze CI czas nie jest zmierzony i README to mówi.

## Komentarz run.sh (ustalenie 3)

`run.sh` mówi teraz, że przy `canvas` i `frame` render weba kończy się błędem i `compare.mjs` przez `run.sh` nie startuje, a ROI padają przy ręcznym porównaniu z dobrą klatką weba. Zgodne z kodem (`continue` po błędzie `render-web.mjs`).

## Poza ustaleniami FC

W tej samej sekcji README poprawiłem "SSIM 0.78-0.91" na "0.78-0.87" (uwaga 5 Evaluatora: 0,91 przeszłoby próg 0,90).

## ZMIANY/COMMIT

Commit `5d6d6f5c666d1040298b2a57d15b066568512f87` na `claude-wip/d1-ekran-dpr`, na `bb8e98296`.

- `rust-port/renderer/tools/web_compare/README.md`
- `rust-port/renderer/tools/web_compare/run.sh` (tylko komentarz)

Raporty `NN-*.md` zostają nieśledzone, zgodnie z dispatchem.

## TESTY

| Kontrola | Wynik |
|---|---|
| `bash -n run.sh` | rc 0 |
| `run.sh --list-scenes` / `--list-roi-scenes` | 77 / 74 |
| `check-web-compare-high.mjs` | rc 0, 77 / 77 |
| `check-new-code-en.mjs --base 311ac2a5c` | 0 trafień |
| `git diff --check 311ac2a5c` | rc 0 |
| `bramki-przed-push.mjs` (szybkie) | 13 zielonych, 0 czerwonych, wynik ogólny NIEPELNY |

- Nie sprawdzone w tym przebiegu: `actionlint` (brak narzędzia w tym środowisku; yml w tej rundzie bez zmian) i bramki `frontend-v2` (brak `node_modules`; temat nie zmienia frontendu).
- Nie uruchamiałem cargo, `run.sh` ze scenami ani testów `src-tauri` i `client`: w tej rundzie nie zmienił się żaden plik Rust ani kod skryptu.
- Liczb w tabeli plakietek nie mierzyłem ponownie. Wartości weba zmierzono w rundzie 1 (`checkHidpi`), wartości okna wynikają z kodu (skala 1) i zgadzają się z negatywem `canvas` z rundy 1. Natywnej aplikacji nie uruchamiałem.

BLOKADY: brak.
RUNDY: 2/10.
NASTĘPNY KROK: Evaluator, potem Final Control; osobny temat na różnice w oknie `src-tauri`.
DEPLOY/PUSH: NIE WYKONANO.
