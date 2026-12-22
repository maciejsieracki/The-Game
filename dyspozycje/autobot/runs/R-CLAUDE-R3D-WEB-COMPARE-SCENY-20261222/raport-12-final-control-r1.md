STATUS: PASS-WITH-NOTES
DOMAIN: GAME (narzędzie porównawcze renderera 3D)
TEMAT: R-CLAUDE-R3D-WEB-COMPARE-SCENY-20261222
GOAL: sceny web_compare: miasta (plakietki), jednostki (paski), mgła wojny, duża mapa 168x120; MAE/BAD%/SSIM, zrzuty i diff w runs/<ID>/; progi bez zmian; CI obejmuje sceny w progu.
ZMIANY/COMMIT: weryfikowany 8f8be68190b8 (claude-wip/r3d-wcs). merge-base: a308e2081 jest przodkiem (OK). Diff 48 plików, +654/-57, wyłącznie allowlista (tools/web_compare/*, tests/gpu_web_compare.rs, rust-renderer.yml, runs/<ID>/). compare.mjs bez zmian (progi MAE<=8, BAD%<=12, SSIM>=0.9 nietknięte). FC nie commitował.
TESTY (świeży worktree fc-B-COMPARE-SCENY-20261222-r1, prywatny CARGO_TARGET_DIR/WORK, usunięte):
  run.sh WEB_COMPARE_SCENES="terrain rivers fog cities units large" rc=0 (masked):
    terrain 0.85/0.72/0.9573, rivers 0.87/0.85/0.9477, fog 0.85/0.52/0.9698, cities 0.87/0.73/0.9571, units 0.86/0.73/0.9563, large 1.94/2.50/0.9640 — PASS; identyczne z raportami Operatora i Evaluatora oraz z metrics.json w runs/<ID>/.
  git diff --check OK; YAML rust-renderer.yml parsuje się; krok CI ma WEB_COMPARE_SCENES ze wszystkimi 6 scenami + kontrolę SKIPPED.
  Tezy raportów potwierdzone (entry.ts: setFog, CityRenderer outline 0->player/1->war, UnitRenderer; scena large = fikstura 168x120).
UWAGI (nie blokują): sceny cities/units mają obiekty <0,3% kadru — mała czułość bramki CI (ROI liczone ręcznie, poza run.sh); paski jednostek niewidoczne w Rust w 3/4 żetonów (brak MSAA) — ustalenie z przyczyną, do R3D-ANTYALIASING.
BLOKADY: brak.
RUNDY: 1/5
NASTĘPNY KROK: integracja orkiestratora.
DEPLOY/PUSH: NIE WYKONANO
