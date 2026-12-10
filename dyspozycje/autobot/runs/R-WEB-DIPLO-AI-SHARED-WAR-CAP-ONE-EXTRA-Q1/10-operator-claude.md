STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-DIPLO-AI-SHARED-WAR-CAP-ONE-EXTRA-Q1
GOAL: sufit jednej wspolnej wojny ('wspolna') na komputer AI (Q124=C): B nie dolacza do drugiej wspolnej wojny, gdy juz prowadzi jedna; typy naturalna/epoki bez zmian; wspolna nadal poza limitem; zapis/wczytanie zachowuje typ.
ZMIANY/COMMIT: baza 62bbb66d1 (origin/main). Zmienione pliki: gra/src/game/diplomacy-war-limit.ts (stala MAX_WOJEN_WSPOLNYCH_NA_KOMPUTER=1 i sharedWarCapAllows; flaga limitu OFF = parytet); gra/src/main.ts (import sharedWarCapAllows; declareSharedWarOnX liczy wojny 'wspolna' komputera B sposrod status==='wojna' i odmawia przy sufitcie, zwraca false, wiec runAiAiSharedWarProposals pomija pare); nowy gra/tools/diplo-shared-war-cap-test.cjs. Bez zmian w JSON, progach sojuszy, Zaufaniu, ALLY2/ALLY3. Sufit liczony tylko przy aktywnej wojnie (po zakonczeniu wojny licznik spada, bez resetu). Strona atakowana X: bez dodatkowej bramki (warLimitAllows dla 'wspolna' juz zwraca true; nie zaostrzano ponad cel).
TESTY:
- tsc --noEmit: jedyny blad znany (src/ui/eventViewport.ts(38,24) TS2488), bez nowych.
- diplo-shared-war-cap-test: 8 pass / 0 fail (nowy; pisany po zmianie, NIE wykazano czerwieni na bazie 62bbb66d1 - brak kontroli czerwone-przed).
- diplomacy-war-limit-unit-test 57/0; diplo-shared-war-limit-exempt-test 26/0; diplo-shared-war-proposal-test WSZYSTKO ZIELONE; diplo-shared-war-engine-test 36/0; alliance-war-call-saveload-test 7/0; ai-test 297/0; diplomacy-test 149/0; war-limit-truce-count 19/0; diplo-truce-r4-ai-test 24/0; diplomacy-trade-era-ai-test 14/0; followups-land-ai-test 9/0; fortifications-upgrade-chain-ai-test 13/0; no-negative-stocks-ai-test 8/0; pr141-matrix-only-ai-test 40/0; siege-ai-test 17/0.
- NIE ZMIERZONO: testy ALLY1A/ALLY1B/ALLY1D/ALLYEPOCH jako osobne pliki (nazwy nie zidentyfikowane w gra/tools); war-limit-ai-natural-test (przedistniejacy czerwony, nie ruszany); mutacje K1 (usuniecie sufitu, sufit do naturalnych, sufit bez resetu) - NIE WYKONANO; pomiar K4 (12 partii, 100/60 tur, ALLYDIAG, Chromium) - NIE ZMIERZONO w tej rundzie.
BLOKADY: pomiar K4 wymaga dlugich przebiegow przegladarkowych poza zakresem tej rundy; brak wyniku liczbowego (sojusze/wojny AI<->AI) dla kandydata.
RUNDY: 1/5
NASTEPNY KROK: runda 2 - red-first (test na bazie 62bbb66d1 + mutacje K1), pomiar K4 na maksimum (poziom dyplomacji wojen do potwierdzenia w kodzie kreatora; poprzednia seria 'latwa'), potem Final Control.
UWAGI-DLA-ORKIESTRATORA: npm ci --ignore-scripts wykonane w worktree (gra/node_modules, niesledzone). Brak zmian poza allowlista.
DEPLOY/PUSH: NIE WYKONANO
