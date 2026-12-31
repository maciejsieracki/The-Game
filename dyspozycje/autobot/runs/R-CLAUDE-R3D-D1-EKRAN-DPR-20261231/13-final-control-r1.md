# FINAL CONTROL r1: R-CLAUDE-R3D-D1-EKRAN-DPR-20261231

STATUS: FAIL
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-EKRAN-DPR-20261231
GOAL: przy skalowaniu ekranu 1,25, 1,5 i 2 obraz portu ma te same rozmiary linii, etykiet i ikon co web i pilnuje tego stała kontrola.
ZMIANY/COMMIT: stan bb8e98296edfe372910adb0dad76d599731b11cc, baza i merge-base 311ac2a5ce2e6240a85ed876df369a7ec3831a3d. 8 plików, wszystkie w allowliście (yml, dispatch, tests/gpu_web_compare.rs, tests/gpu_web_compare/hidpi.rs, web_compare/{README.md, entry.ts, render-web.mjs, run.sh}). `src/**` bez zmian. FC nie zmieniał kodu i nie commitował.

Werdykt w skrócie: pomiary i kontrola działają, K1, K2 i K3 są spełnione, bajtowa identyczność z K5 też. K4 nie jest spełnione w stanie repo: różnica w oknie src-tauri istnieje i nie jest opisana. Poprawka jest tylko dokumentacyjna.

## Kryteria końca

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| K1: sceny porównane z webem przy 1,25, 1,5, 2 (medium i high, rc 0, progi bez zmian, ROI na linię, etykietę i ikonę) | `WEB_COMPARE_SCENES="hidpi_quarter hidpi_half hidpi_double" run.sh`: medium rc 0, high rc 0, po 17/17 ROI PASS. Klatki web.png i rust.png: 800x500, 960x600, 1280x800 (nagłówki PNG), obejrzane dla 1,25 (medium) i 2 (high). Masked MAE/SSIM: medium 0,14-0,18 / 0,9906-0,9937, high 0,36-0,51 / 0,9901-0,9917. compare.mjs nie jest w diffie. | spełnione |
| K2: test danych rozmiaru celu i płócien etykiet dla każdej skali, także z limitem pixelRatioMax | Każdy z 6 przebiegów: `hidpi web: 90 buffer sizes and 18 badge tables equal`, płótna klatki 218x60/205x60, 261x72/246x72, 348x96/328x96. Mutacja `zoom_pixel_ratio` (limit +1) w `src/gpu/quality.rs`: rc 1, `buffer dpr ... web 544x340 rust 640x400 ...`; cofnięta przez kopię pliku. | spełnione |
| K3: negatywy czerwone, skala zignorowana po stronie portu | `WEB_COMPARE_HIDPI=canvas, frame, no-lines` x 3 sceny x medium i high: 18/18 rc 1. canvas i frame: odrzuca porównanie rozmiarów na stronie (np. `drawing buffer web 1280x800 rust 640x400`). no-lines: 4 ROI linii FAIL (SSIM 0,07-0,78). ROI dla canvas i frame porównane ręcznie przez compare.mjs z dobrą klatką weba: canvas pada na name@7 i name@12 (SSIM 0,87-0,97), frame na 14-16 ROI. | spełnione |
| K4a: różnice naprawione w rendererze z pomiarem przed i po | `git diff 311ac2a5c bb8e98296 -- rust-port/renderer/src` pusty; sceny skal przechodzą na niezmienionym rendererze, więc nie było czego naprawiać. | spełnione (brak różnic w rendererze) |
| K4b: różnice w oknie src-tauri opisane z dokładnym miejscem | README ma tylko zdanie "The window (src-tauri/src/gpu3d) is not measured here: it sizes the drawing buffer itself and paints the badges itself" (README.md:2386-2387). Nie ma różnicy, pliku z linią ani skutku; commit też tego nie opisuje. Kod: `src-tauri/src/gpu3d/scene.rs:408` `CityStatChips::new(None)` i `:649` `city_badge_sprites(..., None, ...)`. | NIESPEŁNIONE |
| K5a: sceny przy skali 1 bajtowo identyczne z bazą | `run.sh` z `WEB_COMPARE_SCENES=all` na bazie (74/74 PASS) i na stanie (77/77 PASS), medium i high, `cmp`: rust.png 74/74 i web.png 74/74 identyczne w obu jakościach. | spełnione |
| K5b: czas CI podany | W stanie repo (commit, README, yml) czasu nie ma. Pomiar FC, 4 rdzenie współdzielone, po zbudowaniu: 3 nowe sceny 27 s medium i 35 s high, razem około 1 min. | pomiar jest; w repo brak (ustalenie 2) |

Niemierzalne: czas joba na runnerze CI (gałąź niewypchnięta). Okna Tauri nie uruchamiałem (zakaz); ustalenie o oknie wynika z kodu.

## Zarzuty
Brak zarzutów i odpowiedzi w tej rundzie, więc nie ma czego rozstrzygać numerami.

## Ustalenia FC (do naprawy)

1. K4: różnica w oknie nie jest opisana. `badge_pixel_ratio(None) = 1` (`rust-port/renderer/src/raster/atlas/scale.rs:31-44`), więc okno maluje płótna plakietek miast w skali 1 przy każdej skali ekranu. Web mnoży przez `devicePixelRatio` przycięte do 1..3 (`gra/src/render/cityMapStatChip.ts:149-152`, `:183-185`, pin 07d2fbd72). Przy LOD 0 to 174x48 i 164x48 zamiast 218x60/205x60 (1,25), 261x72/246x72 (1,5) i 348x96/328x96 (2), czyli dokładnie stan negatywu `canvas`, który pada na ROI nazw. Poprawka: w `rust-port/renderer/tools/web_compare/README.md:2386-2387` opisać tę różnicę z miejscami `src-tauri/src/gpu3d/scene.rs:408` i `:649` (ta sama wartość `None` także w `exported_labels`, ok. `:1547`), rozmiarami i tym, że naprawa w src-tauri wymaga osobnego tematu (skala z `WindowInput::ScaleFactor` do obu wywołań; przy naprawie sprawdzić unieważnianie `badge_textures` po zmianie skali). To samo wpisać w raporcie tematu. src-tauri nie zmieniać.
2. K5: dopisać czas CI (przyrost trzech scen) w README obok opisu `hidpi_*` albo w komentarzu `rust-renderer.yml`.
3. Drobne: `run.sh:80-83` mówi, że `canvas` i `frame` padają na porównaniu rozmiarów i na ROI compare.mjs. Przez `run.sh` compare.mjs wtedy nie startuje (render weba kończy się błędem, `continue`). Doprecyzować, że ROI padają przy ręcznym porównaniu z dobrą klatką weba.

## Sprawdzone bez uwag
- Szerokość linii trzymana na 1 px w stronie weba: `tauri.conf.json` ma `targets: ["msi","nsis"]`, a three.js prosi o `lineWidth(pixelRatio)` (log 1,25, 1,5, 2). Zakres 1..1 dla D3D11 to znana własność ANGLE, nie mierzyłem jej na Windows. Progi bez zmian.
- Przesunięcie kamery `TARGET_DZ` z asercją odległości krawędzi od środka piksela: zapas 0,139, 0,067, 0,059 px przy progu 0,05.
- Nowe sceny dopisane na końcu list SCENES, ROI_SCENES i kroku high.

## TESTY
- `cargo fmt --check` (stable i 1.100.1): OK.
- `cargo +1.100.1 clippy --locked --all-targets -- -D warnings`, bez cech i z `gpu`: rc 0.
- `cargo +1.88 check --locked --all-targets --features gpu`: rc 0.
- `actionlint`: rc 0. `node tools/check-web-compare-high.mjs`: rc 0 (77/77).
- `check-new-code-en.mjs --base 311ac2a5c`: 0 trafień. `git diff --check`: rc 0.
- Nie uruchamiałem pełnego `cargo test` crate'a ani testów src-tauri i client (`src/**` bez zmian).

BLOKADY: brak.
RUNDY: 1/10.
NASTĘPNY KROK: Obrona (runda 2): ustalenia 1-3, sama dokumentacja i komentarz; potem ponowna kontrola.
DEPLOY/PUSH: NIE WYKONANO.

Worktree FC i katalogi budowania usunięte.
