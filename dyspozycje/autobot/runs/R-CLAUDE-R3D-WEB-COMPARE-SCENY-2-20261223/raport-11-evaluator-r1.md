STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-WEB-COMPARE-SCENY-2-20261223
GOAL: sceny web_compare improvements/resources/villages/coast/clouds/selection, wejście identyczne, ROI, --require-roi, negatyw DROP_OBJECT rc=1, progi bez zmian.
ZMIANY/COMMIT: oceniany 0547f76a8 (rodzic = baza dispatchu 8246e4c1f). Diff: rust-port/renderer/tests/gpu_web_compare.rs, tools/web_compare/{entry.ts,run.sh,README.md}, runs/<ID>/ — w całości w allowliście; brak src-tauri/.github/renderer/src/gra. Progi compare.mjs nietknięte (MAE<=8, BAD%<=12, SSIM>=0.9). Brak zmian Evaluatora.
TESTY (własny świeży worktree, llvmpipe + Chrome):
- WEB_COMPARE_SCENES=all run.sh: rc=0, 12/12 scen (frame+ROI); selection route ROI MAE 1.80 SSIM 0.9890 — zgodne z raportem Operatora.
- Negatywy WEB_COMPARE_DROP_OBJECT=1: improvements rc=1 (ROI SSIM 0.7141), resources rc=1 (0.7651), villages rc=1 (0.4971), coast rc=1 (0.8150), clouds rc=1 (0.8179), selection rc=1 (0.6487) — 1:1 z raportem.
- clippy --features gpu --tests -D warnings: czysto; cargo fmt --check: czysto; git diff --check: czysto.
- run.sh --list-scenes zwraca 12 scen; CI (.github/workflows/rust-renderer.yml:153) używa run.sh --list-scenes, więc zmiana formatu na jednolinijkowe const SCENES jest kompatybilna.
UWAGI (bez wpływu na werdykt):
1. Scena clouds = klatka identyczna z terrain (md5 web/rust/diff równe); dodaje tylko 87 ROI na kłębach chmur + negatyw. Zgodne z GOAL (chmury rysowane w presecie), ale nie jest to osobne wejście.
2. Negatyw resources celowo usuwa konia; samo usunięcie gliny mieści się w progach (SSIM ROI 0.905) — słusznie zgłoszone jako kandydat (decyzja progowa → ABC).
3. Konflikt tekstowy z GRANICE-STREF (scena borders) przy integracji — opisany przez Operatora.
BLOKADY: brak.
RUNDY: 1/5
NASTĘPNY KROK: Final Control.
DEPLOY/PUSH: NIE WYKONANO
