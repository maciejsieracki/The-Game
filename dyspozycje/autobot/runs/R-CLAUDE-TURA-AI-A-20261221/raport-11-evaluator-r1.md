STATUS: FAIL
DOMAIN: GAME
TEMAT: R-CLAUDE-TURA-AI-A-20261221
GOAL: tura AI w advance_turn 1:1 z webem (pin 07d2fbd72): adapter, build/move/found/endTurn, kolejnosc i RNG 1:1, porownanie dokladne z wektorami weba
ZMIANY/COMMIT: oceniony c1a8175b8 (baza bc4170556); diff = 8 plikow, wszystko w allowliscie; brak naruszen granic
TESTY: wlasny worktree: p6_tura_ai_a 12/12 ok, fmt ok, diff --check ok (pelnego suite nie powtarzalem; raport operatora 4608 passed)
BLOKADY: kryterium dispatchu "1:1 jak web / porownanie dokladne" NIESPELNIONE: parytet listy komend 0/7 (test sam to asercja: full==0); planista ai_turn.rs to uproszczony v0.1 (Lucznik/Wojownik zamiast Zwiadowcy, Move = 1 krok zamiast celu wielokrokowego, brak modelu fazy lokalnej ekspansji, brak RNG/tie-break weba). Test parytetu "zielony" tylko dzieki przypieciu rozbieznosci.
RUNDY: 1/5
NASTEPNY KROK: Obrona: przepisac planer pod decideAITurnCore (ai.ts: computeEarlyScoutProductionScore, availableProduction, isLocalExpansionPhase, findCityFoundingHex, LCG tie-break), Move z celem i wykonaniem do wyczerpania ruchu; wektory: pelna zgodnosc listy komend (Attack/zakup/badania moga zostac na B, ale build/move/found/endTurn musza byc rowne), dodac N tur na seedach 11/7/42
DEPLOY/PUSH: NIE WYKONANO
