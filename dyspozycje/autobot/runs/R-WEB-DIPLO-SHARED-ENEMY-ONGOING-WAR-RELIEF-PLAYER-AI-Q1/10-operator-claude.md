STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-DIPLO-SHARED-ENEMY-ONGOING-WAR-RELIEF-PLAYER-AI-Q1
GOAL: Ulga wymagań sojuszu dla pary (gracz↔AI, AI↔AI), która od kilku tur walczy z tą samą nie-barbarzyńską cywilizacją X; ulga rośnie do sufitu, progi Zaufania i Relacji pozostają dodatnie; znika po zakończeniu wspólnej wojny.
ZMIANY/COMMIT: KROK 1 wykonany: nowy moduł gra/src/game/diplomacy-shared-enemy-relief.ts, parametry gra/data/diplomacy-shared-enemy-relief-params.json (wartości w JSON, nie w kodzie), test gra/tools/diplomacy-shared-enemy-relief-test.cjs. Zapis gry NIE zmieniony. Brak wpięcia w allianceCoreMet (KROK 2).
TESTY: node tools/diplomacy-shared-enemy-relief-test.cjs -> ALL GREEN (R1-R8 OK; mutanty M1, M2, M3 wykryte). tsc --noEmit: 1 błąd = znany eventViewport.ts:38. Pozostałe bramki (diplomacy*, alliance-*, zero-trust, tick-brake, ai-test, city-state-alliance, diplo-shared-war-engine-r4, 5 bramek referencyjnych) NIE ZMIERZONO w tej rundzie.
BLOKADY: KROK 2 (wpięcie w allianceCoreMet/ai.ts/diplomacy-proposals.ts/ai-ai-*/diplomacy-factors.ts/main.ts) NIE WYKONANO. Luka projektowa: licznik tur wspólnej wojny (updateSharedEnemyTracker) wymaga trwałego zapisu mapy pary->tura startu; bez pola w save ulga po wczytaniu zaczynałaby od zera. Założenie na KROK 2: opcjonalne pole zapisu sharedEnemyWarSince (domyślnie {} przy wczytaniu starych zapisów). KROK 3 (testy wykonawcze na modułach esbuild) i KROK 4 (wiki + wikiBundle.json narzędziem) NIE WYKONANO. KROK 5 pomiar NIE ZMIERZONO.
RUNDY: 1/5
NASTĘPNY KROK: Runda 2 (Operator): KROK 2 wg założenia powyżej, potem KROK 3, 4, 5.
UWAGI-DLA-ORKIESTRATORA: brak. Nie tworzono sesji ani zadań.
DEPLOY/PUSH: NIE WYKONANO
