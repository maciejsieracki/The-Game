STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-WEB-COMPARE-SCENY-2-20261223
GOAL: sceny web_compare improvements/resources/villages/coast/clouds/selection; wejście identyczne, ROI, --require-roi, negatyw DROP_OBJECT rc=1, progi bez zmian.
ZMIANY/COMMIT: weryfikowany 0547f76a8 (claude-wip/r3d-sceny2); rodzic = baza 8246e4c1f (merge-base --is-ancestor OK). 83 pliki, wszystkie w allowliście (renderer/tests, tools/web_compare, runs/<ID>); compare.mjs (progi) nietknięty; git diff --check czysto. FC nie zmieniał kodu.
TESTY (świeży worktree, llvmpipe Vulkan + Chrome):
- run.sh --list-scenes: 12 scen (6 starych + 6 nowych).
- WEB_COMPARE_SCENES=all run.sh: rc=0, "all scenes within the thresholds" 12/12; selection ROI route MAE 1.80 SSIM 0.9890 — zgodne z raportami.
- Negatywy WEB_COMPARE_DROP_OBJECT=1: improvements/resources/villages/coast/clouds/selection — wszystkie rc=1.
- cargo clippy --features gpu --tests -D warnings: czysto; cargo fmt --check: czysto.
UWAGI: (1) clouds = klatka jak terrain, wartość tylko w 87 ROI chmur + negatywie; (2) samo usunięcie gliny mieści się w progach (kandydat ABC); (3) konflikt tekstowy z GRANICE-STREF (scena borders) przy integracji — dopisać do jednolinijkowego const SCENES. Tezy Operatora i Evaluatora potwierdzone.
BLOKADY: brak.
RUNDY: 1/5
NASTĘPNY KROK: integracja orkiestratora.
DEPLOY/PUSH: NIE WYKONANO
