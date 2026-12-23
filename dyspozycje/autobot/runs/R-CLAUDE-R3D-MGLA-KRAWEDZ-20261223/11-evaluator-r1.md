STATUS: PASS
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-MGLA-KRAWEDZ-20261223
GOAL: przejście mgła wojny ↔ odkryte heksy na mapie 3D jak w webie (pin 07d2fbd72)
ZMIANY/COMMIT: oceniany a5a639c9f7ac36d25af1546d4d1fa6a653e95069; diff a5a639c9f~1..a5a639c9f = 19 plików, wyłącznie rust-port/renderer/** i dyspozycje/autobot/runs/<ID>/** (allowlista OK). fc5c5e753 pomiędzy bazą 60788f286 a commitem to commit orkiestratora (ZADANIA-DZIALOW), nie operatora. Zmiana w src/ = tylko komentarz (scene.ts:164→:165, zweryfikowane: linia 165 to FOG_HIDDEN_COLOR).
Web zweryfikowany przez git show 07d2fbd72: visibility.ts:31 = 0.175; scene.ts:165 = 0x0b0d12; setFog scene.ts:3576-3601 twardy skok per heks (sig 0/1/2, ZERO_MATRIX); tło scene.ts:3647-3651; fogDim.ts:16-26 = 1/0.175/0. Wniosek operatora „brak różnic logiki” potwierdzony pomiarem.
TESTY (własny worktree eval-...-r1, własny CARGO_TARGET_DIR, usunięty):
- K1: cargo test --test fog_edge_params: 3 passed.
- K4: cargo fmt --check OK; cargo test i cargo test --features gpu: 0 wyników z failed; clippy --all-targets -D warnings z/bez gpu czyste; git diff --check OK.
- K2: fog_edge medium rc0 (MASKED 0.30/0.44/0.9917; ROI vis|expl 0.35/0.39/0.9753, expl|unk 0.02/0.01/0.9985, vis|unk 0.02/0.01/0.9994); high rc0 (0.62/0.42/0.9843; 0.73/0.39/0.9742; 0.27/0.00/0.9918; 0.09/0.00/0.9972) — identyczne z raportem operatora. Negatyw (WEB_COMPARE_DROP_OBJECT=1) medium i high rc1: vis|expl MAE ~44 SSIM ~0.77 FAIL, expl|unk MAE ~33 FAIL.
- K3: zmierzone samodzielnie terrain, fog, borders w medium i high: PASS rc0. Pozostałe sceny NIE_ZMIERZONO przez Evaluatora (zmiana w teście dotyczy tylko gałęzi fog/fog_edge; operator raportuje all medium 25/25 PASS, high wszystko poza znanym animals).
UWAGI (nie blokują): (1) ROI vis|unk nie łapie negatywu dim — z założenia (brak heksu odkrytego w parze); 2 z 3 ROI czerwone. (2) Zmienna DROP_OBJECT sprawdzana przez var_os().is_some() — ustawiona na pusty ciąg też włącza negatyw (stan sprzed tematu, wspólny dla scen).
BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Final Control
DEPLOY/PUSH: NIE WYKONANO
