STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-EKRAN-DPR-20261231
GOAL: Przy skalowaniu ekranu 1,25, 1,5 i 2 obraz portu ma te same rozmiary linii, etykiet i ikon co web i pilnuje tego stała kontrola.

# Evaluator, runda 1

Oceniany commit: `bb8e98296edfe372910adb0dad76d599731b11cc`, baza `311ac2a5c`. Mierzone we własnym świeżym worktree (usunięty po pracy).

## Werdykt

Kryteria końca są spełnione. Nie znalazłem wady wymagającej Obrony. Pięć uwag niżej nie blokuje.

GOAL jest spełniony dla renderera i jego kontroli. Aplikacja z oknem nadal ma rozmyte plakietki miast przy skali ekranu większej niż 1. To różnica w `src-tauri`, poza allowlistą, opisana przez Operatora. Potrzebuje osobnego tematu.

## ZMIANY/COMMIT

- Zakres diffu zgodny z allowlistą: `rust-renderer.yml`, `tests/gpu_web_compare.rs`, `tests/gpu_web_compare/hidpi.rs`, `tools/web_compare/{entry.ts, render-web.mjs, run.sh, README.md}` i `00-dispatch.md` (commit dispatchu). Bez zmian w `src/**`, `gra/`, `src-tauri`, `client`.
- Nowe sceny dopisane na końcu `SCENES`, `ROI_SCENES` i listy high. `compare.mjs` i progi bez zmian.
- `git diff --check`: rc 0. Ja nie commitowałem; mutacje cofnięte przez kopię pliku.

## TESTY (pomiary własne)

| Bramka | Wynik |
|---|---|
| run.sh, 3 sceny hidpi, medium i high | rc 0, 17 ROI na scenę |
| Rozmiary PNG web i Rust, obie jakości | 800x500, 960x600, 1280x800 |
| 74 dotychczasowe sceny, baza vs commit, medium i high | `rust.png` 74/74 i 74/74 identyczne, `scene.json` i `map.json` również |
| cargo test bez cech, `--test-threads=1` | 856 passed, 0 failed, 2 ignored |
| cargo test `--features gpu`, `REQUIRE_GPU=1` | 1003 passed, 0 failed, 3 ignored |
| clippy 1.100.1 `-D warnings` (bez cech i gpu), fmt --check | rc 0 |
| cargo +1.88 check `--features gpu --all-targets` | rc 0 |
| check-web-compare-high | rc 0, 77 / 77 |
| actionlint z shellcheck | rc 0 |
| check-new-code-en (`--base 311ac2a5c`) | 0 trafień |

- Nie uruchamiałem: pełnego `run.sh all` (77 scen z webem; 74 stare klatki porównałem bajtowo po stronie Rust), pozostałych bramek `bramki-przed-push` (obejrzałem tylko `--plan`), `src-tauri` i `client` (bez zmian w `src`).
- Tabela wyników Operatora (MAE, BAD%, SSIM, najgorszy ROI w 6 przebiegach) zgadza się z moimi pomiarami.
- Obejrzałem całe klatki web i Rust przy skali 2 (medium): zgodne.

### Negatywy

- `canvas`, `frame`, `no-lines` x 3 skale x 2 jakości: `run.sh` rc 1 w 18/18, `compare.mjs` na klatce negatywu również FAIL w 18/18.
- `canvas` wykłada tylko `name@7` i `name@12`. `no-lines` wykłada ROI linii. `frame` wykłada prawie wszystkie ROI.

### Mutacje kodu produkcyjnego (scena `hidpi_half`, medium)

| Mutacja | Wynik |
|---|---|
| `quality.rs`: skala ekranu zignorowana | czerwone (patrz uwaga 1) |
| `quality.rs`: limit `pixelRatioMax` podwojony | czerwone, tabela buforów |
| `raster/atlas/scale.rs`: skala plakietek = 1 | czerwone, płótna klatki i tabela |
| `raster/atlas/scale.rs`: bez limitu 3 na DPI | zielone (patrz uwaga 4) |

### Sprawdzenie samooszukiwania

- **Przesunięcie kamery `TARGET_DZ`.** Z `TARGET_DZ = 0` medium pada na tabliczkach (plate:101 SSIM 0,6237 przy 1,5 i 0,8805 przy 2), a high z tą samą geometrią przechodzi (0,979-0,995). Wyjaśnienie rasteryzatorem potwierdzone.
- **Trzymanie szerokości linii.** Bez niego high pada przy skali 2 (3 z 4 ROI linii, SSIM 0,78-0,87). Przy 1,25 i 1,5 wszystkie ROI linii przechodzą.
- **Czy kontrola wykryje grubsze linie w porcie.** Zasymulowałem na obrazie linie 2 px po stronie Rust (powielone o 1 px): wszystkie 4 ROI linii FAIL przy każdej skali i jakości.
- **Web (pin 07d2fbd72).** `scene.ts:1630`, `:3243`, `zoomLod.ts:117-120`, `cityMapStatChip.ts:147-185` zgadzają się z opisem. W `gra/src/render` nie znalazłem innego miejsca czytającego `devicePixelRatio`.
- **Okno.** `src-tauri/src/gpu3d/scene.rs:408` (`CityStatChips::new(None)`) i `:645-650` (`None`) potwierdzone w kodzie. Natywnej aplikacji nie uruchamiałem.

## Uwagi (nieblokujące)

1. `rust-port/renderer/tests/gpu_web_compare/hidpi.rs:469`. Gdy kod produkcyjny ignoruje skalę ekranu, test pada na asercji o krawędzi tabliczki ("a plate edge 0.0205 px from a pixel centre"), zanim dojdzie do porównania rozmiarów. Jest czerwony, ale komunikat wskazuje kamerę zamiast skali. Przy następnej zmianie tego pliku warto dodać do komunikatu rozmiar klatki i skalę.
2. Test danych liczy krok `floor(css * ratio)` własną funkcją testu (`hidpi.rs`, `buffer_size`). Produkcyjne `render_target_size` jest w `src-tauri` i nie jest porównywane z webem, więc drugiej różnicy okna (`clientWidth` całkowity) ta kontrola nie pilnuje. Temat o oknie powinien to objąć.
3. ROI linii w high tolerują linie o szerokości około 1,25-1,5 px (pomiar wyżej). Linie 2 px i brak linii są wykrywane. Port rysuje `LineList` 1 px.
4. Tabela kończy się na skali 3, więc limit 3 dla DPI plakietek (`BADGE_MAX_DPR`) nie jest tu ćwiczony. Skale z GOAL są pokryte.
5. `tools/web_compare/README.md`, sekcja "Display scale": "line ROIs fail (SSIM 0.78-0.91)". Zmierzone wartości padających ROI to 0,78-0,87 (0,91 przechodziłoby próg 0,90).

Zakresu `gl.lineWidth` D3D11 nie dało się zmierzyć (brak Windows). Operator słusznie oznaczył to jako założenie. Czas CI na runnerze nie jest zmierzony, podana jest tylko lokalna próbka i wcześniejsze przebiegi; limit joba to 45 minut.

BLOKADY: brak.
RUNDY: 1/10.
NASTĘPNY KROK: Final Control; osobny temat na dwie różnice w oknie `src-tauri`.
DEPLOY/PUSH: NIE WYKONANO.
