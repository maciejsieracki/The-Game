STATUS: FAIL
DOMAIN: GAME
TEMAT: R-WEB-DIPLO-AI-SHARED-WAR-CAP-ONE-EXTRA-Q1
GOAL: sufit jednej wspolnej wojny na komputer AI (Q124=C); ocena kandydata 28693bbda wzgledem bazy 62bbb66d1
ZMIANY-COMMIT: kandydat 28693bbda; allowlista OK (git diff --name-only 62bbb66d1..28693bbda: diplomacy-war-limit.ts, main.ts, diplo-shared-war-cap-test.cjs, 10-operator-claude.md). Brak zmian JSON/save.ts/progow/ALLY2/3; brak oslabionych testow (nowy plik testowy). Logika gry: tylko sufit w declareSharedWarOnX.
TESTY (wlasne odtworzenie, surowe wyniki): tsc: tylko znany blad eventViewport.ts(38,24); diplo-shared-war-cap 8/0; diplomacy-war-limit-unit 57/0; diplo-shared-war-limit-exempt 26/0; war-limit-truce-count 19/0; offer-wiring 10/0; engine-r4 43/0; era-war-ally-protects-target 38/0; proposal WSZYSTKO ZIELONE; logic 213/213; tech-tree 20/0; research 33/0; unit-replace 21/21; combat 6/6; diplomacy 149/0; ai-test 297/0; alliance-war-call-saveload 7/0; war-limit-ai-natural 14/1 (przedistniejacy).
MUTACJE WLASNE (main.ts, po kazdej przywrocone git checkout): M1 usuniecie `if (!sharedWarCapAllows(bSharedWars)) return false;` -> cap-test 8/0, offer-wiring 10/0, engine-r4 43/0, proposal zielony, exempt 26/0, engine 36/0, saveload 7/0: ZADEN TEST NIE WYKRYWA. M2 licznik liczy 'naturalna' zamiast 'wspolna' -> cap-test 8/0, offer-wiring 10/0, engine-r4 43/0, player-wiring-ast 13/0: NIE WYKRYTA.
BLOKADY: brak infrastruktury; K4 nie wykonano przez Operatora.
RUNDY: ocena r1
NASTEPNY KROK: runda 2 Operatora wg zarzutow
DEPLOY-PUSH: NIE WYKONANO

ZARZUTY
1. Test dowodowy nie dotyka logiki gry: diplo-shared-war-cap-test.cjs sprawdza wylacznie czysta funkcje sharedWarCapAllows i stala, nie okablowanie w main.ts (declareSharedWarOnX). Dowod: mutacje M1 i M2 przechodza na zielono we wszystkich testach wspolnej wojny. Wymagane mutacje K1 (usuniecie sufitu, sufit do naturalnych) niewykrywalne.
2. Brak testu czerwony-przed-zielony na bazie 62bbb66d1 (przyznane w raporcie operatora); brak scenariusza silnikowego (B z jedna wspolna wojna nie zawiera drugiej, z zerowa moze) i brak testu zwolnienia sufitu po zakonczeniu wojny.
3. GOAL (1) wymaga osobnej odmowy w licznikach sw_* (np. sw_declare=sufit_wspolnej); w kodzie brak jakiegokolwiek licznika sw_* (grep 'sw_' w main.ts: 0 trafien); odmowa nierozroznialna od innych false.
4. GOAL (5) zapis/wczytanie zachowuje typ 'wspolna' (test): brak testu tego punktu w kandydacie (alliance-war-call-saveload 7/0 go nie obejmuje).
5. K4 pomiar (12 partii, maksimum, baza vs kandydat) NIE WYKONANY (przyznane przez Operatora); poziom "dyplomacja wojen" maksimum nie ustalony w kodzie kreatora; brak dowodu osiagniecia celu Q124=C (<= ok. 6 par AI-AI naraz z 28).
6. Uwaga (niebokujaca): licznik opiera sie na meta pary 'wspolna' symetrycznym dla B i X, wiec atakowany X z taka wojna tez jest liczony jako majacy wspolna wojne przy przyszlym przylaczaniu; Operator opisal "bez dodatkowej bramki dla X" - zalozenie warto zapisac jawnie.
