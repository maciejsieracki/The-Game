STATUS: FAIL
DOMAIN: GAME
TEMAT: R-WEB-BATTLE-MANUAL-MODE-AI-PLAYS-LIKE-AUTO-Q1
GOAL: w bitwie recznej AI gra jak w AUTO (Q71=B); gracz tylko wlasne rozkazy (Q90); zblokowana nie przesuwa sie / nie zmienia celu (Z6) + komunikat odrzuconego rozkazu.
ZMIANY/COMMIT: oceniony kandydat 7277556ed (baza 83efa86d3). Allowlista OK: git diff --name-only = battleScene.ts, K1-roznice.md, 10-operator-claude.md (brak zmian w gra/data, brak oslabionych testow). Zmiana kodu: 1 warunek w _activateUnit (~l.6462, +enemyDoctrineInManual); gracz nie wchodzi do bloku doktryn.
TESTY (odtworzone samodzielnie, kandydat):
- tsc --noEmit rc=0.
- logic 213/213; tech-tree 20/0; research ALL GREEN; unit-replace 21/21; combat OK; unit-power 6/0.
- battle-engagement-lock + mutation (12 scen., 13 mutacji); cavalry-melee-exception + mutation (5); hybrid-salvo + mutation (5/5); natural-chariot-r5 rc=0; siege-machines-walls 13/13; skip-equals-auto 42 ok/0 fail (pelny przebieg w tle, rc=0; przy limicie 120 s timeout rc=124 = zabity przez timeout, nie blad).
- MUTACJA WLASNA: cofniecie zmiany kandydata (git apply -R) -> manual-orders-full-move, manual-orders-routing, flee-manual 16/0, manual-choice-contract 12/0, collision-manual-unselected, engagement-lock, siege-machines-walls: WSZYSTKIE nadal zielone. Zmiana nie jest chroniona zadnym testem.
- NIE ZMIERZONO: sweep battle-* baza vs kandydat; K5 (pomiar przed/po, >=4 ziarna, speedIdx 9).
BLOKADY: patrz zarzuty.
ZARZUTY:
1. K2 niewykonany: brak testu czerwonego na bazie (scenariusz reczny: ruch AI jak w AUTO przy tym samym ziarnie) i brak mutantow; brak pliku gra/tools/battle-manual-*-test.cjs. Dowod: mutacja wlasna (cofniecie zmiany) nie zmienia zadnego wyniku testow; operator sam to przyznaje w 10-operator.
2. K5 niewykonany: brak pomiaru dlugosci/wynikow bitew recznych przed/po (>=4 ziarna, speedIdx 9, speedMul 8) - wymagany przez dispatch i regule testowania na maksimum.
3. Q90 niespelnione: jednostka gracza bez rozkazu z domyslnym autoPlay grupy (_isUnitDoctrineAuto -> meta.autoPlay ?? true, ~l.18847; _performPlayerOrder ~l.19514/19716) nadal wykonuje doktryne, czyli rusza sie bez ruchu wskazanego przez gracza. Operator zostawil jako OTWARTE.
4. Z6/Q99=A: brak komunikatu dla gracza o odrzuconym rozkazie grupowym dla zblokowanej jednostki ("Jednostka zblokowana - moze tylko walczyc z wiazacym wrogiem, uciec lub czekac"); kod tego nie dodaje, brak testu odrzucenia rozkazu ruchu/ataku na innego dla zblokowanej jednostki gracza w recznej.
5. Q71=B niepelne/niezweryfikowane: K1 zlokalizowal tylko jeden blok; brak dowodu, ze AI w recznej stosuje pozostale zachowania (ONE_STRIKE, salwa hybryd, poscig, ucieczka z morale, machiny/mury) - wyjatki siegeDefenderNeverDoctrine/siegeMachineNeverDoctrine pozostaja, a zmiana nie ma sladu porownawczego AI reczna vs AUTO. Roznica mechanizmu (brak fali batch w recznej) pozostawiona bez rozstrzygniecia ABC/zalozenia ponad zapis w K1.
6. Brak sweepu battle-* baza vs kandydat (wymagany K4); regresji kandydata nie wykluczono dla testow live/browser.
7. Raport operatora PASS-WITH-NOTES przy 3 z 5 krokow niewykonanych (K2, K5, czesc K3) - status niezgodny z kontraktem (powinien byc FAIL/czesciowy).
NASTEPNY KROK: Operator r2 (ten sam ID): K2 test + mutanty, rozstrzygniecie Q90 (rozroznienie autoPlay ustawionego przez gracza vs domyslnego), komunikat Z6, K5, sweep.
DEPLOY/PUSH: NIE WYKONANO
