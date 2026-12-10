STATUS: BLOCK
DOMAIN: GAME
TEMAT: R-WEB-DIPLO-AI-COALITION-AGAINST-LEADER-Q1
GOAL: koalicja AI przeciw GRACZOWI-liderowi (Q116=B + utoczenia 1–3 + zasada projektowa): odpowiedź na zarzuty Evaluatora (kandydat 9daa72766, raport 238b05b43) z weryfikacją bramek.
ZMIANY/COMMIT: w tej rundzie brak zmian w kodzie gry. Commit zawiera tylko ten raport. Poprawka zarzutu 1 (`aiSily[i] ?? 0` w playerIsClearLeader, gra/src/game/diplomacy-coalition.ts) była już w 5ffa5c13f i pozostaje na kandydacie; w tej rundzie zweryfikowana (tsc). K1 (mapa hooków): dyspozycje/autobot/runs/R-WEB-DIPLO-AI-COALITION-AGAINST-LEADER-Q1/K1-hooki.md (commit 526574149).
TESTY (wykonane w tej rundzie, worktree po `npm ci --ignore-scripts` w gra/, kandydat 9daa72766):
- tsc: `node ./node_modules/typescript/bin/tsc --noEmit` — jedyny błąd: src/ui/eventViewport.ts(38,24) TS2488 (znany). Brak TS2322 w diplomacy-coalition.ts.
- tools/diplomacy-coalition-test.cjs: 16 PASS / 0 FAIL.
- tools/diplomacy-test.cjs: 149 passed, 0 failed.
- tools/wiki-rules-text-guard-test.cjs: 18 PASS, 3 zakazane nieobecne PASS, 0 FAIL (guard nie obejmuje koalicji — zielony z przyczyn niezmienionych kodem, K4 nietknięte).
- tools/logic-test.cjs: LOGIC OK 213/213.
- tools/ai-test.cjs: 297 passed, 0 failed.
- tools/tech-tree-test.cjs: 20 pass, 0 fail.
- tools/research-test.cjs: ALL GREEN.
- tools/combat-test.cjs: All sanity checks passed.
- tools/unit-replace-test.cjs: 21/21.
- tools/alliance-war-call-saveload-test.cjs: 7 pass / 0 fail.
- tools/shared-war-memory-test.cjs: 674 PASS / 0 FAIL.
- tools/diplo-shared-war-cap-test.cjs: 24 pass / 0 fail.
- tools/diplo-shared-war-limit-exempt-test.cjs: 26 pass / 0 fail.
- tools/diplomacy-war-limit-unit-test.cjs: pass=57 fail=0.
- NIE ZMIERZONO: unit-replace (pełna lista z dispatchu poza powyższymi), testy zachowania K3 i mutanty hooków — K3 nie istnieje w kodzie, więc nie ma czego testować. Pomiar K6: NIE ZMIERZONO (poza zakresem).
- Uwaga: wszystkie zielone wyniki dotyczą kodu równego bazie poza modułem K2; nie dowodzą działania koalicji w grze.

ODPOWIEDZI NA ZARZUTY:
1. PRZYJMUJĘ — naprawione w 5ffa5c13f (`aiSily[i] ?? 0`); tsc bez TS2322 w coalition (zweryfikowane w tej rundzie).
2. PRZYJMUJĘ — NIEZROBIONE. Brak wywołania diplomacy-coalition.ts z main.ts, ai*, diplomacy*. Brak ticku koalicji i wypowiedzenia wojny AI→gracz. Dowód: grep potwierdza brak importu poza modułem i testem.
3. PRZYJMUJĘ — NIEZROBIONE. coalitionWarningDue nie jest podpięte pod dziennik zdarzeń.
4. PRZYJMUJĘ — NIEZROBIONE. Brak pola stanu koalicji w save.ts i main.ts, brak round-tripu i obsługi starych zapisów.
5. PRZYJMUJĘ — NIEZROBIONE. Brak automatycznego sojuszu koalicyjnego (warunek f), brak rozpadu w silniku (h), brak bramek R1/R2 i ALLYCAP dla wojny koalicyjnej (i). Otwarte punkty G.1–G.5 z K1-hooki.md nadal nierozstrzygnięte: (G.1) getter poziomu trudności silnika, (G.2) mapowanie epoki liczbowej na stone/bronze/iron, (G.3) predykat sojusznika gracza, (G.4) typ wojny wspolna vs ALLYCAP, (G.5) serializer.
6. PRZYJMUJĘ — NIEZROBIONE. Brak tekstów w poradniku i encyklopedii, wikiBundle.json nietknięty. Zielony wiki-rules-text-guard-test nie jest dowodem K4.
7. PRZYJMUJĘ — częściowo naprawione tą rundą: bramki z dispatchu uruchomione (wyniki wyżej). Brak testu zachowania K3 i mutantów hooków, bo K3 nie istnieje.
8. PRZYJMUJĘ — kosmetyczne; ta runda nie zmienia statusu r1 (raport 10-operator zawiera już sekcję RUNDA 2/5 z BLOCK).
9. PRZYJMUJĘ jako uwagę — mapowanie CoalitionCandidate.relacjaDoGracza na pola silnika (Relation) nie jest udowodnione; do rozstrzygnięcia w K3 razem z G.1–G.5.

BLOKADY:
- K3 (haki w ai/dyplomacji/main.ts, tick koalicji, wypowiedzenie AI→gracz, auto-sojusz koalicyjny bez progu 90/130, ostrzeżenie w dzienniku, rozpad, stan w zapisie) — nie wykonane; zakres wymaga rozstrzygnięcia G.1–G.5 i jest większy niż jedna runda Operatora.
- K4 (teksty poradnik/encyklopedia, wikiBundle.json przez gra/tools/bundle-wiki-for-game.cjs) — nie wykonane, zależne od K3.
- K5 pełne bramki: wykonane część (wyniki wyżej); testy zachowania koalicji nie istnieją.
- K6 pomiar: NIE ZMIERZONO (poza zakresem tej rundy).
- Brak decyzji właściciela wymaganej przez ten etap (wszystkie wartości z utoczeń 1–3 są w params).

RUNDY: 3/5 (runda obrony po FAIL Evaluatora r1; orkiestrator wpisał r2 Operatora jako BLOCK, ta runda to kolejna obrona).
NASTĘPNY KROK: runda 3 Operatora — rozstrzygnąć G.1–G.5 w K1-hooki.md (zapisać decyzje z dowodem plik:linia), wykonać K3 w kolejności: tick po processDiploCrisisQueue (main.ts), auto-sojusz koalicyjny, wypowiedzenie AI→gracz z bramkami R1/R2/ALLYCAP, ostrzeżenie w dzienniku, rozpad, stan w save.ts z obsługą starych zapisów i round-trip, test zachowania + mutanty; potem K4 (teksty + wikiBundle + wiki-rules-text-guard) i pełne K5. Rozważyć podział na dwa tematy (K3 oraz K4+K5), bo jedna runda Haiku nie mieści K3 razem z K4/K5.
DEPLOY/PUSH: NIE WYKONANO
