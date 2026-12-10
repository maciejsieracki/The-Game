STATUS: FAIL
DOMAIN: GAME
TEMAT: R-WEB-DIPLO-ALLIANCES-PLAYER-CHANNELS-AND-SHARED-ENEMY-UI-Q1 (ALLYUI)
GOAL: kanały gracza dla wspólnej wojny (oferta AI->gracz, akcja gracz->AI), UI wspólnego wroga, podpowiedź, reset, testy wykonawcze, dowód UI
BAZA: cb96d2799864346d894112376b663f0748dbce0e (origin/main po FALI 987; runda 3/5)
ZMIANY/COMMIT: 21be3cc2b — KROK 2 (gracz->AI) wdrożony:
- gra/src/ui/diplomacyAudience.ts: pole stanu sharedWarTargets, callback onSharedWarRequest, sekcja „Zaproponuj wspólną wojnę przeciw X” (jeden przycisk na każdego wspólnego wroga X, lista wyboru), obsługa kliknięcia
- gra/src/main.ts: sharedWarRequestTargetsFor (X: A w wojnie z X, gracz nie w wojnie z X, playerMayDeclareWarOn), handlePlayerSharedWarRequest (decyzja evaluateSharedWarAcceptance; odmowa = komunikat z powodem; akceptacja = applySharedWarAcceptedByPlayer, czyli ta sama ścieżka co KROK 1: bez kary Wiarygodności, +90 Zaufania raz na epizod)
- gra/src/game/diplomacy-shared-war-proposal.ts: sharedWarRefusalText (teksty odmów po polsku, bez identyfikatorów technicznych)
- gra/tools/diplo-shared-war-player-request-test.cjs (nowy): 30/0 — teksty odmów (10 powodów), decyzja AI na prośbę gracza (przypadki z dispatchu), 3 mutanty wykryte
KROK 1 (oferta AI->gracz) — nie ruszany, zgodnie z dispatchem.

TESTY (surowe wyniki w tej rundzie):
- npx tsc --noEmit: tylko znany błąd eventViewport.ts:38 (zero nowych błędów)
- diplo-shared-war-player-request-test: 30 pass / 0 fail
- diplo-shared-war-player-channels-test: 106 pass / 0 fail
- diplo-shared-war-offer-wiring-test: PASS=10 FAIL=0
- diplo-shared-war-player-wiring-ast-test: mutacje wiringu wykryte 10/10, PASS=13 FAIL=0
- diplo-shared-war-engine-r4-test: 43 pass / 0 fail
- NIE ZMIERZONO w tej rundzie: 5 bramek referencyjnych, diplomacy-shared-enemy-relief, diplo-shared-war-proposal, alliance-*, diplomacy-test, ai-test, city-state-alliance, zero-trust, tick-brake, wiki-rules-text-guard, era-war-ally-protects-target

BLOKADY / NIEWYKONANE KROKI (przyczyna: zakres rundy nie został domknięty w czasie tej sesji):
- KROK 3 NIEWYKONANY: brak wiersza czynnika „Wspólny wróg” w diplomacy-factors.ts i brak podpowiedzi „Cywilizacja Y też walczy z X — wspólna wojna ułatwia sojusz.” przy wejściu w wojnę; brak resetu/testu przy nowej grze w tej rundzie.
- KROK 4 CZĘŚCIOWY: testy modułu i wiringu KROKU 2 są; BRAK wykonawczych testów wiringu UI/main dla KROKU 2 (klik przycisku, ścieżka odmowy w main.ts) oraz BRAK ≥6 mutacji dla kroków 2–3 w AST; BRAK testów KROKU 3.
- KROK 5 NIEWYKONANY: brak dowodu UI na żywo (zrzuty), brak rozszerzenia docs/encyklopedia/pojecia/wspolna-wojna.md o kanały gracza, brak regeneracji gra/src/data/wikiBundle.json narzędziem gra/tools/bundle-wiki-for-game.cjs.
- Uwaga: przycisk w audiencji jest renderowany w kolumnie środkowej nad panelem relacji; nie zweryfikowano wizualnie (NIE ZMIERZONO).

RUNDY: 3/5 (runda 3 zakończona częściowo; KROKI 3–5 do następnej rundy)
NASTĘPNY KROK: runda 4 — KROK 3 (wiersz „Wspólny wróg” + podpowiedź + reset), potem testy wykonawcze wiringu UI/main dla KROKU 2 i 3 (≥6 mutacji), na końcu KROK 5 (dowód na żywo + wiki + bundle narzędziem).
DEPLOY/PUSH: NIE WYKONANO
