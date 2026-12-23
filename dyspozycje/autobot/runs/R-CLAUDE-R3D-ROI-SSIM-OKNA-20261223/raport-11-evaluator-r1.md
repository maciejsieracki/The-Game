STATUS: PASS-WITH-NOTES
DOMAIN: GAME (narzędzie pomiaru 3D)
TEMAT: R-CLAUDE-R3D-ROI-SSIM-OKNA-20261223
GOAL: naprawa metody (maska chmur / okna SSIM ROI) bez zmiany progów; borders do kroku high.
ZMIANY/COMMIT: oceniany bece2021e na bazie cf47ff181. Diff = 4 pliki, wszystkie w allowliście (compare.mjs, README.md, rust-renderer.yml lista high, runs/<ID>/tabela-przed-po.md). Brak zmian w src/tests/src-tauri/gra. THRESHOLDS bez zmian (nowe stałe metody CLOUD_MIN_NEIGHBOURS=6, SSIM_MAX_MASKED=16 opisane w README).
TESTY (własny worktree eval-...-r1, usunięty):
- stary (cf47ff181) vs nowy compare.mjs na klatkach operatora (scratchpad/rx/before, neg), --require-roi: 13 scen x medium/high + 9 negatywów x medium/high. Jedyna zmiana rc: high borders 1->0. Negatywy: wszystkie rc=1 w obu wersjach. (fog/large/rivers/terrain rc=1 w obu — brak ROI przy --require-roi w moim wywołaniu; bez zmiany werdyktu.)
- borders high ROI border1@12,6>11,7: MAE 2.66, BAD% 0, SSIM 0.9723, windows=4 — zgodne z raportem.
- git diff --check: czysto; actionlint rust-renderer.yml rc=0.
- Kod: SSIM na niezamaskowanych pikselach (k0 >= 48, wariancja /(k0-1)) poprawny; 0 okien jawnie "no SSIM window" = FAIL.
BLOKADY / UWAGI:
- Nie regenerowałem klatek (baza nie kompiluje się z --features gpu: territory.rs brak sort_center — potwierdzone w raporcie operatora; poza allowlistą, osobny temat). Weryfikacja na klatkach operatora.
RUNDY: 1/5
NASTĘPNY KROK: Final Control; orkiestrator: osobny temat kompilacji territory.rs.
DEPLOY/PUSH: NIE WYKONANO
