# 10-operator-r1 — R-CLAUDE-R3D-MIASTA-ROZMIAR-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: GAME (3D, renderer)
TEMAT: R-CLAUDE-R3D-MIASTA-ROZMIAR-20261223
GOAL: modele miast na mapie 3D zmieniają wygląd zależnie od populacji i ery jak w webie (pin 07d2fbd72); web_compare ma scenę `cities-size` z ROI na każde miasto.
ZMIANY/COMMIT: 722dcd0f81c3d9adfb4c4c4272f0c7c029d90d14 (gałąź claude-wip/r3d-miasta, worktree op-mr-wt)
- rust-port/renderer/src/models/cities/renderer.rs: `CityModelSet`, `CityVariant`, `city_level_for_population`, `city_variant` + test K1.
- rust-port/renderer/tests/gpu_web_compare.rs: scena `cities-size` (6 miast), getEra per właściciel, ROI tylko na batche `city:` (model), negatyw = błędny wariant 1. miasta.
- rust-port/renderer/tools/web_compare/entry.ts: `getEra` z `scene.json` `cityEra`.
- rust-port/renderer/tools/web_compare/run.sh: regex listy scen dopuszcza `-`; `cities-size` w ROI_SCENES.

## Krok 1 — web (pin 07d2fbd72)
- `render/cities.ts:517-518`: era = `getEra(ownerId) ?? 1`, level = `getLevel(id) ?? max(1,min(10,population ?? 1))`.
- `main.ts:2949-2959`: `getEra = empireEpochForOwner`, `getLevel = max(1,min(10,population))`.
- `render/cities.ts:229-250`: era ≥ 2 → `buildMiastoBraz` (era 3+ fallback brąz), inaczej `buildMiastoKamien`.
- `render/miasto-braz.ts:866-873`: `rzym` → zestaw rzymski, każda inna cywilizacja → grecki.
- `render/miasto-kamien.ts:584-595`: poziom = round+clamp 1..10; faza 1-3 male, 4-6 srednie, 7-10 duze (`MIASTO_BRAZ_LAYOUT.progi` miasto-braz.ts:882).
- Cywilizacja domyślna: `DEFAULT_CIV_MAP[owner % 8]` (cities.ts:258-267).

## Krok 2 — port
Port już miał tę regułę 1:1 (`build_settlement_model_for_style`, renderer.rs; kamien/braz 10 poziomów, ścieżka okna `view/cities.rs` bierze `era` z OwnerViewDto i `level` z CityViewDto). Brakowało: jawnej, testowanej funkcji doboru wariantu i sceny porównawczej. Brak brakujących danych w DTO (era i level są niesione) — kandydat D3: brak.
Uwaga: `SessionObjects::sync` (session_map/objects.rs:244) syncuje miasta z domyślnymi opcjami (era 1); używany tylko w testach (nie w oknie), więc scena re-syncuje `objects.cities` z getEra/getLevel.

## Pomiar PRZED
- Scena `cities-size` nie istniała (NIE_ZMIERZONO przed zmianą — brak sceny). Stan pozostałych scen wg dispatchu: medium 17/17, high 16/17 (animals).
- Pierwsza wersja sceny (ROI z plakietką) — negatyw NIE spadał pod próg (SSIM 0.9209 medium / 0.9189 high > 0.90): plakietka dominowała ROI. Poprawka: ROI tylko z batchy modelu `city:`.

## Pomiar PO (llvmpipe vs Chromium SwiftShader)
cities-size medium: FULL MAE 0.22 SSIM 0.9934; 6/6 ROI PASS (SSIM 0.9758–1.0000, MAE ≤ 1.84).
cities-size high: FULL MAE 0.84 SSIM 0.9819; 6/6 ROI PASS (SSIM 0.9546–0.9938, MAE ≤ 2.87).
Negatyw (WEB_COMPARE_DROP_OBJECT=1: miasto 1 era 2 poziom 10 zamiast era 1 poziom 1): medium ROI city@10,8 MAE 33.66 BAD% 46.74 SSIM 0.1446 → FAIL (rc=1); high MAE 33.31 SSIM 0.1625 → FAIL (rc=1).

## TESTY
- K1: `city_variant_follows_web_population_era_table` — ok (14 przypadków, plik:linia w komentarzu).
- K2: cities-size medium PASS, high PASS, negatyw czerwony w obu.
- K3: web_compare all medium: 18/18 PASS (17 dotychczasowych + cities-size). all high: 17/18 PASS, FAIL tylko animals (jak dziś).
- K4: `cargo test` bez gpu: 812 passed / 0 failed; `--features gpu`: 923 passed / 0 failed; `cargo fmt --check` OK; `cargo clippy --all-targets -D warnings` z i bez gpu OK; `git diff --check` OK.
- CARGO_TARGET_DIR usunięty po bramkach.

BLOKADY: brak.
UWAGI:
1. Krok CI high w `.github/workflows/rust-renderer.yml:177` ma jawną listę scen — `cities-size` nie dojdzie tam bez edycji `.github` (poza allowlistą). Krok medium (`WEB_COMPARE_SCENES: all`) podejmie scenę automatycznie. Kandydat dla D5/orkiestratora.
2. Nazwa z myślnikiem wymagała zmiany regexu w run.sh (`[a-z_-]`).
3. Wyniki PNG/metrics tylko w scratchpadzie (logi: scratchpad/mr/wc-*.log); nic nie skopiowano do runs/ (brak RUN_DIR).
RUNDY: 1/5
NASTĘPNY KROK: Evaluator.
DEPLOY/PUSH: NIE WYKONANO
