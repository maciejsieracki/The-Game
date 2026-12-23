# 10-operator-r1 — R-CLAUDE-R3D-WYBRZEZE-PIANA-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: GAME (3D, renderer)
TEMAT: R-CLAUDE-R3D-WYBRZEZE-PIANA-20261223
GOAL: kształt i kolor wybrzeży i płycizn na mapie 3D jak w webie (pin 07d2fbd72), medium i high.

## 1. Web (pin 07d2fbd72)
- Geometrie brzegu: `gra/src/render/mapRenderStyle.ts:1490-1517` (getCoastSharedGeometries; stripH 0.028 lite / 0.038 full; pool cyl 0.91/0.93R×1.15·stripH, waterEdge box 1.04R×stripH×0.50R, lagoon 0.86/0.88R×1.35·stripH, tongue 0.78R×1.25·stripH×1.22R, landSand 1.02R×(0.010|0.013)R×0.30R).
- Woda Wybrzeża: `:1524-1609` collectRobloxCoastWaterInst (pool y=sea+stripH·0.55; paski krawędzi przy sąsiedzie Morze na apothem+depth·0.42, y=sea+stripH·0.52+0.014; delta: lagoon +0.58·stripH+0.012, tongue apothem+1.22R·0.44; ujścia rzek bez paska).
- Piasek lądu: `:1614-1654` collectRobloxLandCoastSandInst (apothem−0.30R·0.52, y=top+0.002+stripH·0.5); coastalDrop 0.045R `scene.ts:2256-2260`.
- Materiały: `:1441-1457` MeshLambert flatShading, kolor TERRAIN_ROBLOX[PlytkieMorze]=0x82c8e0 (`:519`), COAST_SAND_ROBLOX=0xe8d4a0 (`:513`).
- Flush: `scene.ts:2749-2790` renderOrder 0/1/1/1/3, receiveShadow, kolor instancji biały.
- Piana: w pinie NIE MA pasa piany/fali na brzegu — jedyna „piana” to fala dziobowa galery (`galera-model.ts:42,165`). `waterEdgeDelta` jest tworzona, ale nieużywana we flushu (`:1511` vs `scene.ts:2787`).

## 2. Porównanie z Rust
`rust-port/renderer/src/terrain/coast.rs` + `terrain/mod.rs:530-625` — wszystkie powyższe wartości, warunki (lite = robloxLite), kolory, renderOrder i pozycje są już 1:1. Różnic do usunięcia w kodzie renderera nie znaleziono; zmiany kodu produkcyjnego: brak.

## 3. Zmiany (commit)
- `rust-port/renderer/src/terrain/coast.rs`: moduł testów (K1) — 5 testów z wartościami webu (plik:linia w komentarzach): kolory/renderOrder, geometrie lite/full, pool+paski krawędzi (+lite, +ujście), delta lagoon/tongue, pas piasku lite/full.
- `rust-port/renderer/tests/gpu_web_compare.rs`: nowa scena `shore` NA KOŃCU SCENES (3 heksy PlytkieMorze z sąsiadem Morze i lądem, ROI = hex box ×1.25), negatyw = woda płycizny w kolorze głębokiego morza.
- `rust-port/renderer/tools/web_compare/run.sh`: `shore` NA KOŃCU ROI_SCENES.
- `rust-port/renderer/tools/web_compare/README.md`: sekcja Shore scene z pomiarami.
- `dyspozycje/autobot/runs/R-CLAUDE-R3D-WYBRZEZE-PIANA-20261223/web_compare/`: metrics.json wszystkich scen medium/high + PNG scen shore/coast i negatywów.

## 4. Pomiar PRZED / PO
Kod renderera bez zmian → obraz PRZED = PO (scena `shore` mierzy stan istniejący). Pomiar (llvmpipe vs Chromium SwiftShader, 640×400, masked ROI):
| | ROI MAE | ROI BAD% | ROI SSIM min | wynik |
|---|---|---|---|---|
| shore medium | 0.12–0.21 | ≤0.29 | 0.9890 | PASS |
| shore high | 1.07–1.13 | ≤0.14 | 0.9826 | PASS |
| negatyw medium | 25.48–26.18 | — | max 0.8638 | FAIL (oczekiwany) |
| negatyw high | 25.82–26.66 | — | max 0.8550 | FAIL (oczekiwany) |
| coast medium / high | — | — | 3/3 ROI PASS | PASS |

## TESTY
- K1: `cargo test --lib terrain::coast` 5/5 ok.
- K2: shore medium + high PASS, negatyw czerwony w obu (exit 1, wszystkie 3 ROI FAIL).
- K3: `run.sh` all medium: 26/26 scen PASS (exit 0); all high: wszystkie poza znanym `animals` (ROI animal@10,8 SSIM 0.8597, jak w R3D-WEB-COMPARE-ANIMALS-HIGH).
- K4: `cargo test --no-fail-fast` (bez gpu) 0 failed; `cargo test --no-fail-fast --features gpu` 120 binarek, 937 passed, 0 failed; `cargo fmt --check` OK; `cargo clippy --all-targets [--features gpu] -- -D warnings` czyste; `git diff --check` czyste. (Po drodze test jsmath_wiring wychwycił `.hypot` w testach — zamienione na sqrt.)

## BLOKADY
brak. Uwaga: „piana” z tytułu nie istnieje w pinie — nie dodano (zakaz wymyślania zasad spoza webu).

RUNDY: 1/5
NASTĘPNY KROK: Evaluator
DEPLOY/PUSH: NIE WYKONANO
