# Operator, runda 1/10 — R-CLAUDE-R3D-D1-CI-MAP-FLAT-20261230

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-CI-MAP-FLAT-20261230
GOAL: krok web compare w CI zielony, a ROI nadal wykrywa brak lub zły model złoża.
RUNDY: 1/10

## ZMIANY/COMMIT

Commit `7858043d49e6c824bc71cd7983395f231f18bee5`, gałąź `claude-wip/d1-ci-map-flat` (na `e3a8b33bd`, baza `93d08ccf9`).

- `rust-port/renderer/tests/gpu_web_compare/catalog.rs`: w `map_flat` znacznik soli na heksie (16,7) stoi na równinie zamiast na łące (`metal(Laka, "sol")` -> `metal(Rownina, "sol")`, komentarz po angielsku).
- `rust-port/renderer/tools/web_compare/README.md`: akapit o nakładaniu pryzmów i dwa zaktualizowane wiersze tabeli (`farma@15,8`, `zloze_sol@16,7`).

Progi, prostokąty ROI, kamera, renderer (`src`), workflow i referencja bez zmian.

## Mechanizm

1. `map_flat` nie było w zielonym `e1ca97523` (run 52791791103): lista scen w logu tego runu kończy się na `battle_field_near`. Scenę dodał D1-43+45, więc w CI nigdy nie była zielona.
2. Odtworzenie CI lokalnie: kontener `ubuntu:26.04`, paczki z archiwum w wariancie amd64v3 jak w CI (`mesa-vulkan-drivers 26.2.4-1ubuntu1~26.04.1`, `libllvm22 22.1.2`). Test z lavapipe z kontenera dał wszystkie linie `MASKED` i `ROI` sceny `map_flat` identyczne z logiem CI (job 163469898664, run 52810260896), do 4 miejsc SSIM.
3. Różni się klatka Rust, nie referencja. `zloze_sol@16,7#1` [367,185 20x22] ma między Mesa 25.2.8 a 26.2.4 dokładnie 1 inny piksel, (367,185):

| klatka | kolor | SSIM okna 1 | SSIM ROI |
|---|---|---|---|
| web | [110,157,55] (równina) | — | — |
| Rust, Mesa 25.2.8 | [110,157,55] | 1.0000 | 0.9973 |
| Rust, Mesa 26.2.4 (= CI) | [46,106,22] (łąka) | 0.5729 | 0.8906 |

Pozostałe trzy okna: 1.0, 1.0, 0.9894 w obu.

4. Przyczyna: web rysuje pryzmy z promieniem `R * 1.008` (`gra/src/render/scene.ts:1778`, pin `07d2fbd72`), a płaski ląd ma jedną wysokość. Sąsiednie heksy mają więc pas współpłaszczyznowych ścian i z-fighting. Rzut kamery: w wierszu y=185.5 pas heksów (16,6) równina i (16,7) łąka obejmuje x od 365.96 do 367.64, środek piksela 367.5 leży w środku.
5. Dowód na całą klatkę: 323 z 323 pikseli różniących się o ponad 48 między Mesa 25.2.8 a 26.2.4 leży w takich pasach (dwa pryzmy o różnym terenie, y=0.46). Pasy to 0.60% klatki.

Odrzucone rozwiązania: zmiana renderera (port kopiuje nakładanie z weba, reguła „web rozstrzyga”), zmiana ROI lub progu (wymagałaby DECISION_REQUIRED).

## TESTY

### Kryterium 2: przed i po (`map_flat`, medium, środowisko CI)

| ROI | przed (= CI) | po |
|---|---|---|
| zloze_sol@16,7#0 | 0.9599 | 0.9948 |
| zloze_sol@16,7#1 | 0.8906 FAIL | 0.9947 |
| zloze_sol@16,7#2 | 0.9230 | 0.9728 |
| zloze_sol@16,7#3 | 0.9949 | 0.9964 |
| zloze_sol@16,7#4 | 0.9110 | 0.9372 |
| farma@15,8 | 0.9889 | 0.9573 |

Żaden ROI `zloze_sol@16,7` nie ma już pikseli w pasie dwóch kolorów.

### Kryterium 3: negatywy (ROI soli, wszystkie czerwone, rc 1)

| negatyw | medium (CI), SSIM #0-#4 | high (CI), SSIM #0-#4 |
|---|---|---|
| brak (`DROP_LABEL`) | 0.32-0.63 | 0.35-0.66 |
| podmiana na zloto | 0.08-0.49 | 0.13-0.53 |
| podmiana na cyna | 0.15-0.40 | 0.19-0.42 |
| podmiana na miedz | 0.15-0.63 | 0.23-0.65 |
| podmiana na zelazo | 0.04-0.39 | 0.09-0.40 |

Brak `farma@15,8` też czerwony: medium 0.6181, high 0.6333 (CI); 0.5978 i 0.6392 (lokalnie).

### Kryterium 4: `run.sh`, wszystkie 66 scen

| środowisko | medium | high |
|---|---|---|
| jak CI (Mesa 26.2.4, wgpu i Chromium w kontenerze) | rc 0 | rc 0 |
| lokalne (Mesa 25.2.8) | rc 0 | rc 0 |

Marginesy po zmianie (SSIM minus 0.90, środowisko CI):

- `zloze_sol@16,7#1`: medium 0.9947 (0.095), high 0.9850 (0.085).
- Najsłabszy ROI soli: medium #4 0.9372 (0.037), high #2 0.9656 (0.066).
- Inne ROI złóż, medium: `zloze_konie@14,8` 0.9554, `zloze_konia@17,7` 0.9634, `zloze_gliny@17,5#2` (map_mountains) 0.9731.
- Inne ROI złóż, high (te same wartości przed zmianą): `zloze_zelazo@15,7#1` 0.9149, `zloze_rudy@14,6#0` 0.9156, `zloze_sol@16,5#1` (map_forest) 0.9226.

Pozostałe klatki względem logu CI sprzed zmiany (1015 wpisów medium, 1045 high, żadnego nie brakuje):

- high: różnią się tylko 7 wpisów `map_flat` i 2 `token_signs` (o 0.0001).
- medium: różni się 140 wpisów. Poza 7 wpisami `map_flat` to etykiety, miasta, żetony i jednostki, najwięcej o 0.0070 SSIM (`token_signs`). Zmiana dotyka tylko `FLAT_ITEMS`, więc to różnica środowiska odtworzenia (lokalnie Chromium 159, w CI 149; inny zestaw czcionek), nie skutek zmiany. Renderer między `fa4c965b5` a bazą jest bez zmian.
- `farma@15,8` straciła zapas (teraz sięga pasa dwóch kolorów). Najgorszy przypadek, wszystkie 22 piksele pasa odwrócone względem weba: SSIM 0.9321, nadal PASS.

### Bramki

| bramka | wynik |
|---|---|
| `cargo test --all-targets` (renderer) | rc 0; 854 passed, 0 failed, 2 ignored |
| `cargo test --features gpu -- --test-threads=1` | rc 0; 999 passed, 0 failed, 3 ignored, 0 SKIPPED |
| `clippy -D warnings` 1.100.1, bez cech i z `gpu` | rc 0, rc 0 |
| `cargo fmt --check` | rc 0 |
| `cargo +1.88 check --all-targets --features gpu` | rc 0 |
| `node tools/check-web-compare-high.mjs` | rc 0 (66/66) |
| `node tools/bramki-przed-push.mjs` (szybkie, po commicie) | zielone: git-diff-check, i18n-kod-en, web-compare-lokalnie-testy |
| `git diff --check 93d08ccf9 HEAD` | rc 0 |

Pominięte: `src-tauri --features gpu3d` i `rust-port/client` (dispatch wymaga ich po zmianie `src`, a `src` bez zmian); `actionlint` (nie ma go w kontenerze, workflow bez zmian); `check-reference.sh` (bez zmian, zrobi CI).

### Kryterium 5: ryzyko środowiska CI

- Sprawdzone na tych samych wersjach Mesa i LLVM; przed zmianą odtworzone liczby były identyczne z CI, po zmianie ten sam zestaw przechodzi.
- Artefaktów (PNG) z CI nie dało się pobrać: host blob artefaktów jest zablokowany przez proxy sesji. Klatki CI zastępuje odtworzenie zgodne liczbowo z logiem, nie oryginalne pliki.
- Runner może dostać nowszą Mesę. ROI soli nie ma pikseli w pasach dwóch kolorów, więc z-fighting terenu go nie dotyczy; inne ROI mogą takie piksele mieć.
- Zielonego CI nie twierdzę; potwierdzi je dopiero wypchnięcie `-fc`.

## Uwagi

1. Pokrycie: znacznik soli na łące nie jest już oceniany (model ten sam, inne tylko tło). Sól w grze może leżeć na każdym suchym lądzie przy wybrzeżu (`gra/src/map/gen-helpers.ts:12168`).
2. Ryzyko poza zakresem: cienkie zapasy bez związku ze zmianą, np. `owner_colors ring@5#left` 0.9065 i `battle_field tile-ford` 0.9123 (CI, medium), `borders border0@11,8>11,9` 0.9028 (lokalnie, medium). Ta ostatnia grupa może kiedyś czerwienić po zmianie Mesy; przyczyn nie badałem.
3. Środowisko: uruchomiłem własny `dockerd`; kontener, obraz i demon są już usunięte lub zatrzymane, `.target` skasowany.

## Dowody (katalog roboczy sesji, nietrwały)

`/tmp/claude-0/s/218333677448/scratchpad/tmp-ciflat/`: `logs/` (logi CI), `frames/` (klatki przed i po w obu środowiskach), `all-*.log`, `meas/`, `g-*.log`, skrypty `ci-runner.sh`, `shim/node`, `strip.py`, `win.py`, `worst.py`, `cmp.py`.

## BLOKADY

Brak.

## NASTĘPNY KROK

Evaluator. Zielone CI potwierdza się po wypchnięciu `-fc`.

DEPLOY/PUSH: NIE WYKONANO
