# DISPATCH R-CLAUDE-R3D-D1-SFERA-INSTANCJI-CACHE-20261223 (dział D1 RENDERER, poz. 2)
## WYZWALACZ
Przydział orkiestratora (ZADANIA-DZIALOW.md, D1 poz. 2); zgoda właściciela z 2026-12-23 na 3 tematy równolegle.
## KONTEKST
gpu/draw.rs liczy środek sfery otaczającej instancje na potrzeby sortowania przezroczystych (sort_center). three r169 liczy InstancedMesh.computeBoundingSphere raz, gdy boundingSphere === null, i trzyma wynik.
## NAJPIERW
Stan PRZED: gdzie i ile razy na klatkę liczona jest sfera (licznik albo pomiar), klatki web_compare jako wzorzec, zachowanie weba w pinie 07d2fbd72f758705f8e1d59cc4968027ffbafe75 i w three r169 (kiedy sfera jest unieważniana).
## GOAL
Sfera InstancedMesh jest liczona raz jak w three (computeBoundingSphere), a nie co klatkę, przy niezmienionym obrazie.
## KRYTERIA KOŃCA
1. Test wykazuje, że kolejne klatki bez zmiany instancji nie przeliczają sfery, i czerwienieje po usunięciu cache.
2. Zmiana instancji lub geometrii daje wynik zgodny z three/webem: opisane w raporcie i pokryte testem.
3. Klatki Rust web_compare PRZED i PO są identyczne bajtowo w medium i high.
4. Pomiar kosztu PRZED/PO z liczbami. Jeśli sfera już nie jest liczona co klatkę, raport z dowodem zamiast zmiany kodu.
## REGUŁA PRZECIW SAMOOSZUKIWANIU
Nie zakładaj z komentarza ani nazwy funkcji, że liczenie odbywa się co klatkę; pokaż to pomiarem. Zysk czasu podawaj tylko ze zmierzonych liczb.
## ALLOWLISTA
rust-port/renderer/src/**, rust-port/renderer/tests/** (z wyjątkiem niżej), dyspozycje/autobot/runs/R-CLAUDE-R3D-D1-SFERA-INSTANCJI-CACHE-20261223/.
## MODEL
Operator / Evaluator / Obrona / Final Control: OPUS, effort LOW (praca 3D). ŚCIEŻKA: A (Workflow). DOMAIN: GAME. RUNDA: 1/5.

## IZOLACJA
Jeden worktree tematu, baza a3816216dcb20b1028281d31bd872db1c68b474e (wip). Równolegle trwają inne tematy D1, dlatego NIE dotykaj: rust-port/renderer/tests/gpu_web_compare.rs, rust-port/renderer/tools/web_compare/**, .github/**. Przed pracą: git log -1 i git status --short; rozbieżność = BLOCK. Mutacje cofaj przez kopię pliku, nie przez git checkout.

## BRAMKI
Z rust-port/renderer: cargo test bez cech i z cechą gpu, clippy -D warnings (oba warianty), fmt --check; run.sh all medium i high (oczekiwane przed i po: medium rc=0; w high nie przechodzi wyłącznie znany artefakt referencji animals); git diff --check. Komendy i sterownik jak w .github/workflows/rust-renderer.yml.

## PROCEDURA PRZY FAIL
Evaluator wskazuje konkretny defekt (plik:linia) i poprawkę; kolejna runda na tym samym ID i gałęzi, najwyżej 5 rund, potem LIMIT-5-EXCEEDED.

## GRANICE
R-PROC-AUTOBOT.md §9. Bez zmian w gra/, src-tauri, engine; progi web_compare bez zmian; bez push, merge, PR i deployu. Decyzja produktowa = DECISION_REQUIRED.
