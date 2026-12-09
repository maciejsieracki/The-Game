STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-DIPLO-AI-ALLIANCES-STAGE1-SHARED-ENEMY-Q1 (etap ALLY1A, runda 2/5)
GOAL: wpiac modul wspolnej wojny (diplomacy-shared-war-proposal.ts) w silnik: AI<->AI propozycja wspolnej wojny przeciw X, akceptacja z modulu, wypowiedzenie wojny przez B tym samym lancuchem skutkow (bez kary Wiarygodnosci), jednorazowe +90 Zaufania dla pary A<->B na epizod.
ZMIANY/COMMIT: gra/src/main.ts (import modulu; sharedWarBlockingPactBetween, sharedWarCtxFor, declareSharedWarOnX, runAiAiSharedWarProposals; wywolanie po petli wlascicieli AI, przed CUDA-AI); gra/tools/diplo-shared-war-engine-test.cjs (nowy); ten raport.
TESTY:
- gra/tools/diplo-shared-war-engine-test.cjs: 34 pass / 0 fail (bramki W1, akceptacja W2 z R1/R2/epoka, +90 clamp i idempotencja na epizod W3, zapis/wczytanie W4, rdzen sojuszu W5, wiring main.ts W6, 4 mutanty wykryte).
- tsc --noEmit: tylko znany przedistniejacy blad gra/src/ui/eventViewport.ts(38,24).
- Regresje (exit 0): alliance-war-obligation-test 14/0; city-state-alliance-test 74/0; ai-test 297/0; diplomacy-barbarian-cooperation-test 10/0; ai-ai-alliance-limit-test 4/4 mutantow.
- NIE ZMIERZONO: 5 bramek referencyjnych, determinizm x2, zapis->wczytanie w polowie partii na zywo, pelne testy diplomacy-*, pomiar 60 tur (KROK 5).
BLOKADY / LUKI:
1. Relief rdzenia sojuszu (Q118=A): allianceCoreMetDuringSharedWar istnieje w module, ale NIE jest podpiete do wywolan allianceCoreMet (diplomacy.ts:1430, ai-ai-treaty-evaluate.ts:235, ai.ts:7881, diplomacy-proposals.ts:1734). Brak sharedWarActive w ctx.
2. Sciezka gracz<->AI (AI->gracz oferta, gracz->AI przycisk „Zaproponuj wspolna wojne”) NIE wdrozona. Pary z graczem wykluczone z runAiAiSharedWarProposals (filtr isHuman).
3. Wiersz czynnika „Wspolna wojna” w diplomacy-factors.ts NIE dodany; brak tekstow w panelu i karty zdarzenia.
4. Komenda AI nie przechodzi przez union AIDiplomacyCommand ani petle komend (main.ts ~48560): wykonanie bezposrednie w runAiAiSharedWarProposals (jeden przebieg na ture, pierwszy wg id).
5. Zapis: epizody zapisywane juz wczesniej (save.ts sharedWarGranted, main.ts export/import); nie dodawano nowych pol.
6. Pomiar 60 tur (KROK 5) NIE ZMIERZONO.
RUNDY: 2/5 (runda 1: Evaluator FAIL, Obrona BLOCK; runda 2: wpiecie rdzenia w silnik, luki 1-4 zgloszone).
NASTEPNY KROK: runda 3 — podpiac relief (pkt 1) do allianceCoreMet/ctx; wiersz czynnika i zdarzenie (pkt 3); test macierzy na prawdziwym silniku; pomiar KROK 5 po zakonczeniu.
DEPLOY/PUSH: NIE WYKONANO
UWAGI-DLA-ORKIESTRATORA: wspolna wojna AI<->AI dziala teraz w kazdej partii (zmienia przebieg AI); przed integracja wymagany pomiar wplywu (liczba propozycji/akceptacji, bloki) i pelne regresje diplomacy-*.
