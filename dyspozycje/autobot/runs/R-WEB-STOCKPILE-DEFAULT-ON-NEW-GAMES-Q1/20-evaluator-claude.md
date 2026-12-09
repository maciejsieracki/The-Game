STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-STOCKPILE-DEFAULT-ON-NEW-GAMES-Q1
GOAL: nowa gra startuje z wlaczonym "Korzystaj z zapasow" (AI bez zmian); wczytanie zapisu bez zmiany wartosci.
BAZA/KANDYDAT: 3e81324e83d727dd4bacedaf045f3d95b5def0e5 / 145a9ed9c91aca3b8cd098898623fe6a80265439

ZMIANY/COMMIT: allowlista OK (diff: 10-operator-claude.md, gra/src/main.ts +6 linii, gra/tools/stockpile-default-on-test.cjs). Zmiana w initOwnerDefaultCityFields: po clear() dodanie kazdego humanOwnerIds. Jedyna sciezka nowej gry (l.12000); wywolanie wstepne l.10243 (domyslnie owner 0) jest nadpisywane. loadGame (main.ts ~53796) czysci zbior i czyta meta.autoRationsStockpileOwners; brak pola = pusty zbior = wylaczone (jak dotad). AI nie dodawane. Brak zmian logiki poza zakresem, brak oslabionych testow.

TESTY (wlasny przebieg, node w gra/, kandydat):
- tsc --noEmit: tylko znany eventViewport.ts(38,24) TS2488
- logic-test 213/213; tech-tree-test 20/0; research-test 33/0; unit-replace-test 21/21; combat-test 6/6
- stockpile-default-on-test pass 10 fail 0; na bazie (main.ts z bazy podstawiony) pass 9 fail 1 (check 1) -> wykrywa
- newgame-defaults 62/0; building-resource-visibility 15/0; resource-ledger-engine 20/0, hook-gate 6/0, save-history 15/0; wiki-rules-text-guard GREEN 18/0
- auto-wyzywienie-flow-balance, auto-wyzywienie-live-recalc: exit 0
- autowyzywienie-stan-przycisku-test i empire-stockpile-toggle-style-test: exit 1 z powodu bledu srodowiska esbuild (brak loadera .webp, src/ui/*.ts); niezalezne od kandydata (testy mockuja wlasny Set); wczesniejsze asercje PASS.
NIE ZMIERZONO: pomiar 40 tur (ziarno 42, Egipt), live w przegladarce, round-trip zapisu wykonawczy.

ZARZUTY:
1. gra/tools/stockpile-default-on-test.cjs: test wylacznie zrodlowy (regex po main.ts), a dispatch pkt 3 wymagal testu wykonawczego (nowa gra -> stan wlaczony; zapis false zostaje false, true zostaje true). Brak wykonania zachowania.
2. ten sam plik, check (5): "mutacja" modyfikuje wlasna kopie stringa i sprawdza ten sam regex (tautologia); realny dowod mutacji to tylko check (1) na bazie (potwierdzone przeze mnie: 9/1).
3. Dispatch pkt 4 (pomiar skutku 40 tur) niewykonany (jawnie NIE ZMIERZONO; nie blokuje). Skutek wymaga tez city.autoWyzywienie===true per miasto (main.ts:23628/23660) - operator nie zbadal, czy domyslne autoWyzywienie nowych miast jest true; od tego zalezy realny efekt "od pierwszej tury".
4. Raport operatora: building-resource-visibility-test oznaczony NIE URUCHOMIONO; wykonalem - 15/0 (zamkniete).

NASTEPNY KROK: Obrona/FC; sugerowany live w przegladarce przed deployem.
DEPLOY/PUSH: NIE WYKONANO
