STATUS: PASS-WITH-NOTES
DOMAIN: GAME (narzędzie porównawcze renderera 3D)
TEMAT: R-CLAUDE-R3D-WEB-COMPARE-SCENY-20261222
GOAL: sceny web_compare: miasta (plakietki), jednostki (paski), mgła wojny, duża mapa 168x120; MAE/BAD%/SSIM, zrzuty i diff w runs/<ID>/; progi bez zmian; CI obejmuje sceny w progu.
ZMIANY/COMMIT: oceniany 8f8be6819 (baza a308e2081). Diff = allowlista: rust-port/renderer/tests/gpu_web_compare.rs, tools/web_compare/{README.md,entry.ts,render-web.mjs,run.sh}, .github/workflows/rust-renderer.yml, dyspozycje/autobot/runs/<ID>/web_compare*/ . Brak zmian w gra/, src renderera, compare.mjs (progi nietknięte). Evaluator nie commitował.
TESTY (własny worktree eval-B-COMPARE-SCENY-20261222-r1, prywatny CARGO_TARGET_DIR, usunięty):
  run.sh WEB_COMPARE_SCENES="terrain rivers fog cities units large" rc=0, wyniki identyczne z raportem Operatora:
    terrain 0.85/0.72/0.9573, rivers 0.87/0.85/0.9477, fog 0.85/0.52/0.9698, cities 0.87/0.73/0.9571, units 0.86/0.73/0.9563, large 1.94/2.50/0.9640 — wszystkie PASS.
  git diff --check OK; YAML rust-renderer.yml parsuje się (yaml.safe_load).
  Zgodność wejścia: scene.json (cities/units/fog) generowany z tych samych danych co batche Rust; outline: Rust me=0 -> Player (objects.rs:218-221) + {1:War} = web getMapOutlineKind 0->player,1->war.
UWAGI (nie blokują):
  1. Sceny cities/units: obiekty < 0,3% kadru, więc metryki całej klatki ~ terrain — mała czułość bramki CI na regresję obiektów. Wycinek ROI (roi-*.png) policzony ręcznie, nie jest częścią run.sh/CI. Kandydat na temat następczy (ROI w compare dla scen obiektowych).
  2. Paski jednostek w Rust niewidoczne w 3/4 żetonów (brak MSAA, draw.rs:552) — udokumentowane jako ustalenie z przyczyną, zgodnie z dispatchem; do R3D-ANTYALIASING.
  3. Gdy cargo test zrobi SKIP (brak adaptera) run.sh skopiowałby rust.png poprzedniej sceny — CI łapie linię SKIPPED, więc bez skutku w CI.
BLOKADY: brak.
RUNDY: 1/5
NASTĘPNY KROK: Final Control.
DEPLOY/PUSH: NIE WYKONANO
