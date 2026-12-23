STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-MIASTA-ROZMIAR-20261223
GOAL: rozmiar i wariant modelu miasta jak w webie oraz scena cities-size w web_compare, scalone z bieżącym wip
ZMIANY/COMMIT: merge 15dba0b129dd857dd026d210b7d08c5545939266 (rodzice 14f7b0f50 FC r4 + wip 8367eca48), gałąź claude-wip/r3d-miasta.
  Konflikty rozwiązane z zachowaniem scen obu stron:
  - rust-port/renderer/tests/gpu_web_compare.rs: SCENES = lista wip (clouds_low, clouds_medium, fog_edge, units_era*, wonders*) + cities-size; import CityRenderOptions zachowany.
  - rust-port/renderer/tools/web_compare/run.sh: ROI_SCENES = wip + cities-size.
  - .github/workflows/rust-renderer.yml: krok high z D1-21 (llvmpipe), lista 24 scen wip + cities-size = 25, komentarz zaktualizowany.
TESTY:
  - cargo fmt --check: czyste; cargo test (bez gpu): 819 pass / 0 fail; cargo test --features gpu: 936 pass / 0 fail; clippy --all-targets --features gpu -D warnings: czyste; git diff --check: czyste.
  - web_compare medium: cities-size, clouds_low, clouds_medium, fog_edge, units_era — 5/5 PASS (frame, ROI, reference SwiftShader).
  - web_compare high (llvmpipe, MSAA 4x): cities-size, fog_edge, units_era — 3/3 PASS.
  - negatyw cities-size (WEB_COMPARE_DROP_OBJECT=1): roi=FAIL, exit 1 — poprawnie czerwony.
BLOKADY: brak.
UWAGI: clouds_low i clouds_medium w high nie da się uruchomić: scena wymusza quality Low (samples=0), a referencja high wymaga llvmpipe z 4 próbkami → "web reference is not llvmpipe: WebGL samples = 0, expected 4". Tak samo na wip (te sceny nie są na liście high w rust-renderer.yml) — zachowanie wip, nie regresja tematu. Komentarz wip "today every scene of run.sh --list-scenes" przy liście high jest nieścisły (fog_edge, clouds_low/medium poza listą) — pozostawiony bez zmian, ostatnia runda bez nowych zmian.
RUNDY: 5/5 (Obrona r1 tej rundy)
NASTĘPNY KROK: Final Control
DEPLOY/PUSH: NIE WYKONANO
