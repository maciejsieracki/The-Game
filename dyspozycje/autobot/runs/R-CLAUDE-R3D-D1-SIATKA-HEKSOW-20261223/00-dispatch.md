# DISPATCH R-CLAUDE-R3D-D1-SIATKA-HEKSOW-20261223 (dział D1 RENDERER, poz. 14)
## WYZWALACZ
Przydział orkiestratora (ZADANIA-DZIALOW.md, D1 poz. 14); zgoda właściciela z 2026-12-23 na 3 tematy równolegle, temat rozłączny plikowo z trwającymi.
## NAJPIERW
Stan PRZED w rendererze i pełne sprawdzenie weba w pinie 07d2fbd72f758705f8e1d59cc4968027ffbafe75: czy scena mapy 3D (nie bitwa, nie minimapa 2D) rysuje linie siatki heksów, także za przełącznikiem ustawień, w materiale/shaderze, teksturze albo jako szczelina między heksami.
## GOAL
Siatka heksów na mapie 3D w porcie odpowiada webowi; jeśli web jej w 3D nie rysuje, powstaje raport „nie dotyczy" bez kodu.
## KRYTERIA KOŃCA
1. Odpowiedź tak/nie dla weba z plikami i liniami w pinie; przy „nie" lista sprawdzonych miejsc i wzorców szukania oraz dowód z klatki web.
2. Przy „tak": parytet geometrii, koloru, przezroczystości i warunków widoczności, test czerwieniejący po usunięciu siatki oraz porównanie obrazu z webem.
3. Przy „nie": brak zmian w kodzie i dowód, że port też siatki nie rysuje.
## REGUŁA PRZECIW SAMOOSZUKIWANIU
Brak trafień jednego grepa nie dowodzi braku siatki; sprawdź kod budujący scenę i klatkę web. Nie dodawaj funkcji, której web nie ma.
## ALLOWLISTA
rust-port/renderer/src/** z wyjątkiem rust-port/renderer/src/gpu/draw.rs (równoległy temat SFERA; potrzeba zmiany tam = BLOCK z opisem), rust-port/renderer/tests/** (z wyjątkiem niżej), dyspozycje/autobot/runs/R-CLAUDE-R3D-D1-SIATKA-HEKSOW-20261223/.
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
