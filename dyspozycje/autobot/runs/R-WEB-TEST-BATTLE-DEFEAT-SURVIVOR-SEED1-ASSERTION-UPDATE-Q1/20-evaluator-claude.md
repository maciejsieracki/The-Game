STATUS: PASS-WITH-NOTES
DOMAIN: GAME-TEST
TEMAT: R-WEB-TEST-BATTLE-DEFEAT-SURVIVOR-SEED1-ASSERTION-UPDATE-Q1
GOAL: test battle-defeat-survivor-retreat zielony na bazie i nadal wykrywa regresje (mutacja)
ZMIANY/COMMIT: kandydat 07c3bc45d vs baza d12fdc95e: allowlista OK (2 pliki: gra/tools/battle-defeat-survivor-retreat-browser-test.cjs + raport operatora 10-operator-claude.md). Zero zmian gra/src. Diff testu: +flaga zeroSurvOk na ziarnie 1 i galaz `else if (c.zeroSurvOk)` (loserSurvivorsExported===0 && loserOnMap===0 && loserDeadStillOnMap===0); pozostale galezie (survAgg, siege, instant, cap, remis) niezmienione.
TESTY (wlasne, na 07c3bc45d, node_modules z npm ci, google-chrome):
- tsc --noEmit: 1 blad, znany src/ui/eventViewport.ts(38,24) TS2488 (zgodnie z dispatchem).
- logic-test: LOGIC OK (213/213).
- battle-defeat-survivor-retreat-browser-test.cjs: BROWSER PASS, 13 przypadkow, 0 timedOut, 0 errors; ziarno 1: ocalali 0, loserOnMap 0, deadOnMap 0; DIAG 4/10 bitew z ocalalym (nie bramka).
- Mutacja wlasna (kopia src/game/post-battle-map.ts, zakomentowane applyManualSurvivors(input): przegrani/polegli zostaja na mapie): BROWSER FAIL 12, w tym FAIL ziarna 1 (zeroSurvOk) -> asercja ziarna 1 wykrywa regresje. Plik przywrocony z kopii (diff pusty).
- Pozostale bramki referencyjne (tech-tree, research, unit-replace, combat, unit-power): NIE ZMIERZONO w tej rundzie (zmiana dotyczy wylacznie pliku testu). Wynik testu PRZED zmiana na bazie: NIE ZMIERZONO przeze mnie (opieram sie na raporcie operatora).
BLOKADY: brak (w swiezym worktree wymagane npm ci).
RUNDY: ocena Evaluatora 1/5
UWAGI (nie zarzuty blokujace):
1. Nieaktualne komentarze w naglowku testu (linie ~11-14): "ziarno 1 -> 1 ocalaly", "asercja ocalali > 0 zostaje ostra" -- sprzeczne z nowym oczekiwaniem 0 ocalalych dla ziarna 1. Kosmetyka.
2. Asercja ziarna 1 wymaga DOKLADNIE 0 ocalalych (===0), wiec jest krucha: zmiana gry dajaca ocalalego na ziarnie 1 zaczerwieni test (kierunek nie-regresyjny). Zgodne z propozycja DIAGSURV.
3. Dispatch wskazuje mutacje w battleScene.ts; logika odwrotu/usuwania lezy w src/game/post-battle-map.ts (applyPostBattleMap) -- mutacje wykonano tam.
4. Test nie weryfikuje odleglosci odwrotu dla ziarna 1 (przy 0 ocalalych bezprzedmiotowe); odleglosc pokrywaja ziarna 2-10 (survAgg).
DEPLOY-PUSH: NIE WYKONANO
NASTEPNY KROK: Final Control / Obrona
