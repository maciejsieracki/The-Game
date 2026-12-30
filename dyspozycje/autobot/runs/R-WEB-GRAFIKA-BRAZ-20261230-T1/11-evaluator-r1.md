STATUS: PASS
DOMAIN: GAME
TEMAT: R-WEB-GRAFIKA-BRAZ-20261230-T1
GOAL: `gra/tools/memory-unit-static-merge-test.cjs` przechodzi 9/9 na scalonym drzewie G1–G3, a S1 nadal czerwienieje, gdy scalanie siatek jest wyłączone.
ZMIANY/COMMIT: oceniany commit 9942bf163e1f4d073be96d26dfd4b2d553b5d054 (claude-wip/braz-T1). Diff względem rodzica 0813bf589 (dispatch): 2 pliki — `gra/tools/memory-unit-static-merge-test.cjs` (+7/−2) i `dyspozycje/autobot/runs/R-WEB-GRAFIKA-BRAZ-20261230-T1/10-operator-r1.md` (+46). Allowlista zachowana: brak zmian w `gra/src`, modelach ani pozostałych asercjach. Zmiana S1: `B.meshes < 0.4 * A.meshes` → `B.meshes <= S1_MAIN_B_MESHES` (2729), zgodnie z decyzją właściciela z dispatchu. Komentarz nagłówkowy zaktualizowany o S1. `git diff --check` czysto.
TESTY:
- Świeży worktree ewaluatora (detach @ 9942bf163), `cd gra && npm ci` (71 pakietów), `node tools/memory-unit-static-merge-test.cjs` → **9 pass, 0 fail**, exit 0. Liczby: S1 A=6211, B=2501, limit 2729; S2 draw calls A=7146, B=3436, limit 4248; S3 idle 5 / march 0 / attack 0 px; S4 picking 170/170; S5, S6, S7, S8 OK. Czas run A/B 21132/17607 ms.
- `npx tsc --noEmit` → exit 0.
- Mutacja niezależna, pełne wyłączenie scalania (`units.ts:6937` `if (false && merge)` + `units.ts:6956` `if (true) return;` w `_mergeDeferredToken`): **S1 FAIL** (A=6211, B=6211, limit 2729), S2 FAIL (B draw calls 7146 > 4248), S5 FAIL; wynik 6 pass / 3 fail. Zgodne z raportem operatora (próba 3).
- Samo wyłączenie tylko `_mergeDeferredToken` (bez `_registerToken`) NIE czerwieni S1 (B=2501) — to zgodne z raportem operatora, który odrzucił tę próbę jako niewystarczającą; nie jest to wada commita, a dowód właściwej mutacji jest powyżej.
- Mutacje zostały cofnięte (`git checkout -- gra/src/render/units.ts`) w worktree ewaluatora, który następnie usunięto (`git worktree remove --force`). Worktree gk-int nietknięty.
BLOKADY: brak
RUNDY: 1/10
NASTĘPNY KROK: Final Control (SONNET) na 9942bf163; integracja i push wyłącznie przez orkiestratora po READY_FOR_DEPLOY.
DEPLOY/PUSH: NIE WYKONANO

## Ustalenia (nie wymagają obrony)
1. (nit, process) Trailer `Co-Authored-By` w commicie 9942bf163 brzmi „Claude Sonnet 5.6” (przepisany z dispatchu); operator w raporcie sam zauważył, że działał na Haiku 5.5. Nie wpływa na wynik testu ani zakres. Przy integracji orkiestrator może ujednolicić trailer zgodnie z zasadą autorstwa sesji.
2. (nit, dokumentacja) Pomiar „PRZED” (bazowa asercja 40% na scalonym drzewie) nie był wykonany osobno — raport operatora oznacza to jawnie jako NIE_ZMIERZONO; decyzja właściciela opiera się na pomiarze z main (A=7839, B=2729). Nie jest to wada w zakresie tematu.

defenseNeeded: false
