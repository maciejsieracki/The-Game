STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-MAP-RIVER-LEVEL-DENSITY-AND-COUNTERS-Q1
GOAL: poziomy gęstości rzek Dużo > Normalnie > Mało bez zmiany decyzji właściciela (Q1=A, Q2=A, Q3=B, N/M z R3f) + liczniki per klasa + test relaxedTry.
ZMIANY/COMMIT: oceniony kandydat 737dd3f74 (baza b8e312917fc6b22124ba370b34c3f37d22e50e26). Allowlista (git diff --name-only): gen-helpers.ts, river-interior-coverage-test.cjs, river-level-density-test.cjs, run dir — OK, nic poza allowlistą. Brak osłabionych testów (jedyna zmiana asercji: E1 zaostrzone 0,97× → ścisłe). Evaluator nie zmienia kodu; tylko ten raport.
TESTY (własne, odtworzone na 737dd3f74; poziom maksymalny = Dużo, ale monotoniczność wymaga wszystkich trzech):
- tsc --noEmit: EXIT=0
- river-always-created: 15 pass / 0 fail
- river-best-effort-no-all-or-nothing: 22 pass / 0 fail
- river-sea-buffer: 9 pass, 0 fail
- river-mouth-gap-enforce: 4 pass, 0 fail
- river-tree-proportion --quick: 56 pass / 0 fail
- river-interior-coverage: 98 pass / 0 fail (E1 ścisłe)
- medium-river: 29 pass, 0 fail
- river-path-adjacency: 16634 pass, 0 fail
- river-level-density --quick (nowy): 156 pass / 0 fail
- map-gen-hash-identity: EXIT=1, 7 FAIL z 20, wszystkie „Dużo” (pangea-Maly-rzDużo-s42, kontynenty-Maly-rzDużo-s42, kontynenty-Standardowy-rzDużo-s42, pangea-Standardowy-rzDuzo-s7, kontynenty-Standardowy-rzDuzo-s7, kontynenty-Standardowy-rzDużo-s42-wdLow/-wdHigh); wszystkie Normalnie i Ziemia OK — zgodne z raportem operatora (zamierzona zmiana, REF_HASHES do odświeżenia po akceptacji).
- world-detail-coast-river: przerwany po 18/48 przypadkach (zbyt długi, ~100 s/przypadek): landTouchingSea 9–43 (>0 w każdym), oceanRiver+badMain+badGaps = 0. Baza b8e31291, kontynenty 42 undefined: landTouchingSea=50 (czerwone też na bazie), kandydat 27 → stan PRE-ISTNIEJĄCY potwierdzony na 1 przypadku; nie jest pass→fail.
- map-gen-regression, river-grid-coverage: NIE powtarzane (R1b); logi operatora w r1/pomiary/ (EXIT=0; grid-coverage 4 czerwone, wg operatora pre-istniejące — NIE zmierzono na bazie ani przeze mnie).
MUTACJE WŁASNE (kopia drzewa w /tmp, repo nietknięte):
- relaxedTry = false w riverTraceMainAttempt: river-level-density --d4-only 10 pass / 6 fail (D4 „ostatnia próba poluzowana” i „daje trasę” czerwone na 3 ujściach) — test dowodowy działa.
- RIVER_INTERIOR_GOAL_TIER_SCALE high 0,7 → 1 (cofnięcie naprawy): --quick 149 pass / 7 fail; D1/D2 czerwone m.in. Kontynenty 84x60 z42 772<824<821 (Dużo/Normalnie 0,996), z7 698<836<827, z777 784<814<796 — odtwarza wadę z dispatchu, więc test poziomów realnie ją wykrywa.
ZARZUTY:
1. (zakres/proces, istotny) Dispatch pkt 1: „NIE zmieniaj parametrów-celów bez raportu (DECISION_REQUIRED zamiast cichej zmiany)”. Operator zmienił parametry balansu: RIVER_INTERIOR_GOAL_TIER_SCALE high 1→0,7 oraz budżet „Mało” poza Ziemią (mainFactor 0,6→0,4, maxMediums 5→4, maxSmalls 6→4; gen-helpers.ts riverTreeTierBudget) i dostarczył to jako PASS-WITH-NOTES z „DECYZJA-DO-ROZWAŻENIA”, zamiast zwrócić DECISION_REQUIRED. Skutek w grze: „Mało” ma o ok. 2–18% mniej pól rzek (Kontynenty 168x120 z42: 2141→1760 = −17,8%; Kontynenty 84x60 z777: 682→784 rośnie, z42 787→772), „Dużo” +5–18%. To decyzja produktowa; wymaga zadania właścicielowi (ABC) przed integracją, nie samej adnotacji.
2. (test, istotny dla pkt 3) D3 „powód inny = 0” jest tautologią dla klas średnia/mała: w gen-helpers.ts nic nie inkrementuje bstat/…notCreatedOther dla gałęzi (jedyne ścieżki: noRoomJunction, brak najlepszej gałęzi, noteRiverBranchNoParent), a „nieutworzone = brak rodzica + brak miejsca + inny” i „kandydaci = utworzone + nieutworzone” są prawdziwe z konstrukcji. 216 asercji D3 nie może wykryć żadnego „innego” przypadku. Dodatkowo „kandydaci” dla gałęzi to liczba PRÓB (z rollbackami; np. 19899 prób vs 6707 utworzonych), nie liczba miejsc/gałęzi — porównywalność z klasą dużą jest ograniczona (operator to opisał, ale pkt 3 dispatchu prosi o kandydat/utworzone/nieutworzone).
3. (bramka) map-gen-hash-identity jest czerwone (7 FAIL, powyżej); REF_HASHES poza allowlistą i nieodświeżone. Bramka nie jest zielona do czasu `--capture` po decyzji właściciela (zarzut 1). Zmiana zamierzona, ale to otwarta czerwona bramka z listy dispatchu.
4. (test, drobny) D4 testuje wspólną funkcję riverTraceMainAttempt przez testRiverMainAttempt z ręcznie zbudowanym pierścieniem cudzych rzek i centroid/centerSquare = null, nie pętlę generateRiverTree. Mutacja w miejscu wywołania (np. haveMain przekazywane jako `main != null` → stałe false/true, lub pominięcie poluzowania w pętli) nie jest pokryta; pokryta jest tylko sama definicja relaxedTry.
5. (test, drobny) Wyjątek Ziemi (RIVER_INTERIOR_GOAL_TIER_SCALE_ZIEMIA, 4. argument worldTyp riverInteriorCoverGoal) nie ma bezpośredniej asercji: E0 wywołuje riverInteriorCoverGoal bez worldTyp (rozróżnia tylko tabelę ogólną, a g(900, ziemiaArea, 'high') liczy 0,7 zamiast realnie używanego 1). Chroni go tylko pośrednio F (Ziemia ≤ 1,55×); regresja wyjątku wykryta dopiero przy przekroczeniu progu.
6. (uwaga, informacyjnie) Marginesy D2 są małe względem progu 1,03 (min Normalnie/Mało 1,038, Dużo/Normalnie 1,052 na Kontynenty 84x60 z777) — każda następna zmiana generatora może zaświecić D2 bez realnej wady. Grid-coverage (4 czerwone) i world-detail (landTouchingSea) pre-istniejące wg operatora; potwierdzone przeze mnie tylko na 1 przypadku world-detail.
BLOKADY: brak (INFRA: npm ci wykonane lokalnie w worktree Evaluatora).
RUNDY: Evaluator r1 (runda tematu 1/5)
NASTĘPNY KROK: Obrona operatora (zarzuty 1–5), Final Control; zarzut 1 i 3 do orkiestratora (pytanie ABC do właściciela o zmianę ilości rzek „Mało”/„Dużo”, potem --capture REF_HASHES).
DEPLOY/PUSH: NIE WYKONANO
