STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-SCENA-MIASTO-BUNT-20261230
GOAL: Znak buntu nad miastem wygląda na mapie portu jak w webie (położenie, zoom, zasłanianie) i pilnuje tego stała scena.

## Jak web buduje znak i co robi port (pin 07d2fbd72)

| cecha | web `gra/src/render/cities.ts` | port |
|---|---|---|
| tekstura | `:791-804`, canvas 64x64, `'48px serif'`, center/middle, `fillText('🔥', 32, 36)`, jedna wspólna | `src/cities/revolt/sprite.rs` `REVOLT_GLYPH`, `gpu/sprites.rs` `glyph_texture` (NoColorSpace, flipY, mipmapy) |
| materiał | `:821-825`, `transparent`, `depthTest: false`, reszta domyślna (`depthWrite: true`, `fog`, `sizeAttenuation`) | `sprite.rs` `revolt_material` |
| rozmiar i położenie | `:827-828`, skala (0.9, 0.9, 1), pozycja (0, 1.35, 0) w grupie miasta; skala grupy 1.38 (`:143`) | `REVOLT_SPRITE_SCALE` / `_POSITION` |
| zoom | dziecko grupy, `sizeAttenuation: true`, bez LOD dla znaku: maleje perspektywicznie | to samo, `SpriteDraw` |
| kolejność | `renderOrder` 0; tabliczka 12 (`cityMapStatChip.ts:1123`), pasma granic 6 (`rangeOverlay.ts:222`, `:791`) | to samo |
| życie | `_syncRevolt` `:815-831`, wywołania `:541`, `:586`, usuwanie `:551`, `:597-599`; `getRevolt` = `bunt \|\| revoltWarning` (`main.ts:2967-2970`) | `RevoltRenderer::sync`; okno: `src-tauri/src/gpu3d/scene.rs` `city_alert_batches` → `city_overlay_scene` |

## Znaleziona różnica (naprawiona)

WebGL przy wyłączonym teście głębi nie zapisuje głębi, choć materiał ma `depthWrite: true`. Potok
portu zapisywał ją (`compare: Always`, `depth_write_enabled` z materiału, `src/gpu/draw.rs:820-825`).
Przezroczysty czworokąt znaku wycinał więc prostokąt w pasmach granic rysowanych po nim; w webie pasma
leżą na płomieniu. Błąd dotyczył też okna aplikacji.

Poprawka: `src/cities/revolt/mod.rs:201`, w `city_overlay_scene` `material.depth_write &= material.depth_test`.
`RevoltSprite.material` nadal odwzorowuje parametry three (istniejący `cities_revolt_r6.rs` bez zmian).

Pomiar przed i po (pierwsza wersja ROI, cały czworokąt), medium; high daje ten sam obraz:

| ROI | przed: MAE / BAD% / SSIM | po |
|---|---|---|
| `revolt` revolt@13,10 | 8.43 / 14.10 / 0.9514 (FAIL) | 1.06 / 0.04 / 0.9954 |
| `revolt` revolt@14,7 | 7.90 / 8.17 / 0.9183 | 1.05 / 0.00 / 0.9942 |
| `revolt_far` revolt@14,7 | 9.27 / 11.81 / 0.9486 (FAIL) | 1.13 / 0.08 / 0.9951 |
| `revolt_far` revolt@20,7 | 9.39 / 12.94 / 0.8912 (FAIL) | 0.98 / 0.00 / 0.9982 |

Test danych przed poprawką: 3 z 4 zielone, `revolt_sprite_draw_state_matches_the_web` czerwony
(`effective depthWrite`: port true, web false). Po poprawce 4 z 4. Innych różnic nie znalazłem.

## ZMIANY/COMMIT

Commit `c0f34350aeb79dd0eea9a0e365f26899cd78dd18` (gałąź `claude-wip/d1-scena-miasto-bunt`, na `76fea0df8`).

- `rust-port/renderer/src/cities/revolt/mod.rs`: poprawka zapisu głębi.
- `rust-port/renderer/tests/gpu_web_compare/revolt.rs` (nowy): sceny `revolt` (kamera sceny `cities`)
  i `revolt_far` (kamera gry, dystans 24). Pięć miast, trzy z buntem i dwa bez, jedno na wzgórzu, z tabliczkami,
  obrysami i pasmami granic. O buncie decyduje silnik (`update_revolt_grace`), web dostaje te same id.
- `tests/gpu_web_compare.rs`: tylko podpięcie, sceny dopisane na końcu `SCENES`.
- `tools/web_compare/`: `engine_inputs` (rodzaj `revolt`), `entry.ts` (`getRevolt`, `getCiv`), `run.sh`
  (ROI_SCENES, na końcu), `README.md` (sekcja na końcu).
- `tests/cities_revolt_web.rs` i `tests/fixtures/cities_revolt/{gen_sprite.ts,gen_sprite.mjs,sprite_vectors.json}`:
  test danych; wartości zebrane z uruchomionego `CityRenderer.sync` pinu, nic nie przepisane ręcznie.
- `.github/workflows/rust-renderer.yml`: `revolt revolt_far` na końcu listy high, 71 → 73, opis.
- `src/view/cities.rs` i `src/gpu` bez zmian.

## TESTY

Sceny: po dwa ROI na miasto na pikselach glifu, nad tabliczką (`revolt@`/`calm@`) i pod nią (`cover@`).

| scena | medium: ramka MAE / SSIM; najgorszy ROI SSIM | high |
|---|---|---|
| `revolt` | 0.27 / 0.9915; 0.9866 | 0.59 / 0.9908; 0.9913 |
| `revolt_far` | 0.21 / 0.9944; 0.9879 | 0.55 / 0.9913; 0.9873 |

Negatywy (tylko klatka Rust, `WEB_COMPARE_REVOLT=`), czerwone w obu scenach i obu jakościach; liczba
czerwonych ROI z 10 w `revolt` / `revolt_far`:

| negatyw | ROI | najniższy SSIM (medium) |
|---|---|---|
| `none` (brak znaku) | 3 / 3 | 0.29 |
| `WEB_COMPARE_DROP_OBJECT=1` (pierwszy znak) | 1 / 1 | 0.32 |
| `wrong-city` | 5 / 5 | 0.29 |
| `shift` (0.2 jednostki niżej) | 3 / 3 | 0.42 |
| `scale` (0.75) | 3 / 3 | 0.55 |
| `on-top` (znak na tabliczce) | 5 / 5 | 0.26 |
| `depth-write` (dawny błąd portu) | 3 / 2 | 0.80 |

Klatki obu stron obejrzałem przed i po oraz dla `on-top`.

Bramki (kod wyjścia 0):
- `rust-port/renderer`: `fmt --check`; `clippy -D warnings` bez cech i z `gpu`; `cargo test` 861/0;
  `cargo test --features gpu --test-threads=1` 1006/0, bez SKIPPED; `cargo +1.88 check --features gpu`.
  Clippy za pierwszym razem czerwony (`needless_range_loop` w nowym teście), po poprawce zielony;
  po niej ponownie uruchomiony nowy test (4/0 z `gpu`, 3/0 bez).
- `run.sh all` medium i high: 73 scen, wszystkie w progach.
- 71 dotychczasowych scen: `rust.png` identyczne bajtowo z bazą, medium i high (71/0 różnic w obu).
- `engine_inputs`: fmt, clippy. `src-tauri --features gpu3d`: clippy, `test --lib` 364/0 (11 ignored).
  `rust-port/client cargo test` 224/0.
- `actionlint`, `check-web-compare-high.mjs` (73/73), `git diff --check`, `gen_sprite.mjs --check`.
- `bramki-przed-push.mjs`: wszystkie szybkie zielone, także `i18n-kod-en` i obie frontend-v2
  (po `npm ci` w tym worktree; `node_modules` potem usunięte). Długich i tylko-CI nie uruchamiałem (`--pelne`).

## Uwagi

1. „Złe zasłanianie” nie ma negatywu z włączonym testem głębi: w tych scenach nic nie stoi przed glifem,
   więc metryki klatki się nie zmieniły (sprawdzone uruchomieniem). Z 16 zmierzonych modeli cudów najwyższy
   sięga 1.25 jednostki; gór nie mierzyłem. Zastępują go `on-top` i `depth-write`, a `depthTest: false`
   trzyma test danych.
2. Poza tematem, niezmierzone: `src/cities/overlay/mod.rs:140` (`SpriteMaterial::overlay`, tabliczka miasta)
   też ma `depth_test: false` i `depth_write: true`, więc port zapisuje głębię tabliczki. Dotyczy to tylko
   obiektów rysowanych po `renderOrder` 12 z testem głębi. Ogólne miejsce poprawki dla wszystkich takich
   materiałów: `src/gpu/draw.rs:820` (`depth_write && depth_test`), poza allowlistą.
3. Migracyjny bunt (`bunt`) jest zdarzeniem losowym pętli tury; scena bierze stan `revoltWarning`.
   Dla renderera to ta sama wartość `revolt` w DTO.

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Evaluator
DEPLOY/PUSH: NIE WYKONANO
