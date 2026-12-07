STATUS: FAIL
DOMAIN: GAME
TEMAT: R-WEB-BATTLE-HYBRID-SALVO-THROW-THEN-STRIKE-Q1
GOAL: niezalezny werdykt dla kandydata a02c59706 (baza 17743c20e) po zarzutach Evaluatora r1 i obronie r2.
ZMIANY-COMMIT: merge-base --is-ancestor 17743c20e a02c59706 = TAK. diff --stat: units.json, battleScene.ts (+44), battle-engagement-lock-entry.ts, battle-hybrid-salvo-test.cjs (nowy), unit-power-test.cjs, 2 raporty. Kod gry zmieniony w r1 (eac93ff7c); a02c59706 dodaje tylko raport obrony (BLOCK, brak zmian kodu).
TESTY: wlasne bramki (tsc, 5 referencyjnych, testy tematu) NIE URUCHOMIONE w tej rundzie: worktree bez node_modules; werdykt oparty na dowodach Evaluatora potwierdzonych przez obrone (full-move-strike kandydat 3/6 vs baza 6/6; hybrid-salvo czerwony na bazie, zielony na kandydacie) oraz na lekturze diffu. NIE ZMIERZONO: pelny zestaw battle-*, pomiar AUTO przed/po przy maksimum.
BLOKADY / ocena zarzutow:
 1 (regresja full-move-strike 6/6 -> 3/6): ZASADNY, NAPRAW. Obrona przyznaje, ze nieusunieta i czesciowo niezbadana. Diff: _doHybridSalvo przekazuje surowe done i po salwie robi drugi cios w tej samej akcji (lamie "max jeden cios na aktywacje"); brak ruchu po ciosie niezbadany.
 2 (routed-pursued-destroyed 39/0 -> 38/1): ZASADNY, NAPRAW. Nieopisany, nieusuniety.
 3 (test za slaby): ZASADNY, NAPRAW. Test sprawdza tylko gorna granice ranged <= hybryd i violations=0; mutacje no_salvo i brak ciosu po salwie niewykryte. Dispatch wymaga wykrycia kazdej mutacji.
 4 (brak czerwony->zielony): CZESCIOWO ODDALONY (obrona zmierzyla czerwony na bazie dla gornej granicy), lecz bez dolnej granicy dowod malo wart; zalezy od 3.
 5 (brak pomiaru AUTO przed/po przy maksimum, harness 1,0 zamiast 1,05): ZASADNY, NAPRAW.
 6 (dane hybryd: Zasieg ataku=2 -> rangedBase=true, hybryda zostaje w galeziach dystansowych): ZASADNY. Wymaga decyzji orkiestratora (dane/klasyfikacja vs dispatch); decyzja inzynierska z wplywem na AI hybryd.
 7 (pelny zestaw battle-* niewykonany): ZASADNY, NAPRAW.
RUNDY: 2/5. Ostatni werdykt: FAIL. Dodatek 00-dispatch-DODATEK-claude.md nie istnieje w galezi (luka zalozona: obowiazuje oryginalny dispatch).
NASTEPNY KROK: runda 3 Operatora na tym samym ID: (a) usunac regresje full-move-strike, (b) routed-pursued, (c) dolna granica i mutacje w hybrid-salvo-test, (d) rozstrzygnac zasieg hybryd (zarzut 6), (e) pelny zestaw battle-* i AUTO przed/po przy maksimum trudnosci. Nie integrowac.
DEPLOY/PUSH: NIE WYKONANO
UWAGI-DLA-ORKIESTRATORA: brak dodatku dispatchu w galezi; zarzut 6 wymaga decyzji orkiestratora.
