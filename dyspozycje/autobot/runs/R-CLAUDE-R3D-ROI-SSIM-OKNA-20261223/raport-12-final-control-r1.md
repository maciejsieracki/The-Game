STATUS: PASS-WITH-NOTES
DOMAIN: GAME (narzędzie pomiaru 3D)
TEMAT: R-CLAUDE-R3D-ROI-SSIM-OKNA-20261223
GOAL: naprawa metody (maska chmur / okna SSIM ROI) bez zmiany progów; borders do kroku high.
ZMIANY/COMMIT: bece2021e, merge-base z origin/rust-port-wip/civ3-claude-20261220 = cf47ff181 (1 commit). Diff 4 pliki, wszystkie w allowliście (compare.mjs, README.md, rust-renderer.yml lista high +borders, runs/<ID>/tabela-przed-po.md). Brak zmian w renderer/src, tests, src-tauri, gra. W diffie compare.mjs brak zmian THRESHOLDS (maeMax 8, badPctMax 12, ssimMin 0.9).
TESTY (świeży worktree fc-...-r1, usunięty):
- git diff --check: czysto.
- stary (cf47ff181) vs nowy compare.mjs na zapisanych klatkach (scratchpad/rx/before, neg), 44 wywołania: jedyna różnica rc = high borders 1->0. Wszystkie negatywy (neg, neghigh) rc=1 w nowej wersji.
- high borders nowy: FRAME PASS (SSIM 0.9641, maska 0.00%), ROI border1@12,6>11,7 zgodnie z raportami (MAE 2.66, SSIM 0.9723, 4 okna).
- actionlint i regeneracja klatek nie powtórzone (Evaluator: actionlint rc=0; baza nie kompiluje się z --features gpu — territory.rs sort_center, poza allowlistą).
BLOKADY: brak w zakresie tematu. Uwaga: CI renderera czerwone przez territory.rs:51 (sort_center) — osobny temat.
RUNDY: 1/5
NASTĘPNY KROK: integracja orkiestratora; osobny temat naprawy kompilacji territory.rs.
DEPLOY/PUSH: NIE WYKONANO
