STATUS: FAIL
DOMAIN: GAME
TEMAT: R-WEB-AUTOSAVE-RETRY-AFTER-AI-BATTLE-WINDOW-Q1
GOAL: autozapis rotacyjny pominiety w oknie ataku AI ponawia sie raz po zamknieciu okna.
ZMIANY-COMMIT: oceniany kandydat 098201b649e75518c8cb32fe736735b71a0637d1 (baza 63eb95cce). Allowlista OK: gra/src/main.ts, gra/tools/autosave-retry-ai-window-test.cjs, gra/tools/save-block-ai-attack-window-test.cjs (tylko mutant dopasowany do nowej linii, nie oslabiony), runs/.../10-operator-claude.md. Brak zmian gra/data, WERSJE.md, formatu zapisu.
TESTY (wlasny przebieg, surowe wyjscie): tsc rc=0; logic 213/213; tech-tree 20/0; research 33/0; unit-replace 21/21; combat 6/6; unit-power 6/0; battle-save-disabled 8/0; pre-battle-save OK; save-block-pre-capital 26/0; save-block-ai-attack-window REAL_FAIL=0 MUTANT_FAIL=0; autosave-retry-ai-window (nowy strukturalny) OK.
ZARZUTY:
1. Brak testu ZYWEGO w Chromium (kryterium binarne dispatchu: "nowy test zywy czerwony->zielony"); Operator sam zglosil BLOCK i NIE_ZMIERZONO. Brak dowodu, ze po bitwie slot autosave-1 powstaje z tura biezaca, ani ze bez okna jest jeden zapis na ture.
2. Test strukturalny zbyt slaby: moja mutacja (usuniecie wywolania retryPendingAutosaveAfterAiWindow() w healStaleEndTurnBlockers, main.ts ~43795) zostawia test ZIELONY ("OK"), bo regex dopasowuje inne wystapienia. Hooki nie sa weryfikowane indywidualnie.
3. Brak dowodu "czerwony na bazie main" o zachowaniu: test strukturalny sprawdza tylko obecnosc tekstu.
4. Niezweryfikowane zachowanie: ponowienie odpala sie po zakonczeniu wznowionej fazy AI (.then) i warunkuje na autosaveRetryPendingTurn === turn; nie wykazano, czy w tym momencie sekwencja konca tury jest spojna do zapisu ani czy `turn` nie zmienil sie (wtedy flaga przepada cicho). Wymaga pomiaru zywego.
NIE_ZMIERZONO: zachowanie w Chromium (tryb war, ziarno 4242/777, Trudny, koszty Wysoki, civTypesCount=14, battleAlwaysManual=true).
RUNDY: ocena Evaluatora, runda 1/5.
NASTEPNY KROK: runda 2 Operatora: test zywy (savestate-live-r3.cjs) + wzmocnienie testu strukturalnego (per-hook).
DEPLOY-PUSH: NIE WYKONANO
