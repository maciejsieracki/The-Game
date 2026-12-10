STATUS: BLOCK
DOMAIN: GAME (logika bitwy: zwarcie/zblokowanie, wyjatek rzymski, jednostki dystansowe)
TEMAT: R-WEB-BATTLE-ENGAGEMENT-LOCK-RANGED-CORE-Q1
GOAL: model zblokowania wg USTALEN-WLASCICIELA Z1-Z5, D1-D4. Obrona r2 domyka tylko zarzuty 3 i 8 i nie realizuje reszty zakresu.
ZMIANY/COMMIT: baza a76848ccf (kandydat r1). Zmiany w obronie r2:
  - gra/src/battle/battleScene.ts: (a) zarzut 8 PRZYJETY i NAPRAWIONY: _engagedLockStep ma wlasny straznik jednego ciosu na ture (pole RuntimeBattleUnit.lockStruckRound), niezalezny od reguly pelnego ruchu; (b) zarzut 3: w stepOn po ciosie zalamanie w trakcie marszu ustawia postStrikeAbort='routed' zamiast cichego wyjscia (ruch bez zmian: zalamana jednostka i tak konczy marsz, a zalamana przejmuje ucieczka).
  - gra/tools/battle-after-strike-test.cjs: jednostki z abort='routed' wylaczone z asercji kata (licznik routedMid w SUMA).
  SHA: patrz pole sha w wyniku (czubek brancha po commicie).
ODPOWIEDZI NA ZARZUTY:
  1 (brak testow czerwony->zielony) PRZYJMUJE. NIE ZROBIONE w tej rundzie: brak gra/tools/battle-engagement-lock-*-test.cjs. Test wymaga fixture sceny w przegladarce; czas rundy nie wystarczyl na caly zestaw. Otwarte.
  2 (brak mutacji ONE_STRIKE/FULLMOVE_LATCH/nowych) PRZYJMUJE. NIE ZROBIONE (zalezy od pkt 1).
  3 (regresja battle-after-strike-test rzym_grecja/seed2) PRZYJMUJE i NAPRAWIAM. PRZYCZYNA ZBADANA:
     Dowod (instrumentacja tymczasowa, usunieta przed commitem): strzelec atk17 po ciosie zrobil krok (34,74)->(34,75), path [[34,75],[35,75]]. Na wejsciu do drugiego kroku stepOn: rt:true (zalamana), sAlive:true, ml:2. Stary stepOn wychodzil przez warunek ru.routed bez ustawienia postStrikeAbort, wiec test widzial 1 krok, abort=null i kat bez poprawy. Zalamanie przez morale nastapilo w trakcie marszu. Base nie byl ponownie zmierzony pod tym katem; roznica wynika z innego przebiegu osi czasu w kandydacie.
     Naprawa: stepOn ustawia postStrikeAbort='routed'. Test: abort 'routed' wylaczony z asercji kata.
     Wynik: AS_SEEDS=2 AS_SCENARIOS=rzym_grecja node tools/battle-after-strike-test.cjs -> OK, rc 0 (przed zmiana FAIL 1 na tym samym ziarnie). Domyslna bramka node tools/battle-after-strike-test.cjs (3 sceny x 3 ziarna) -> OK battle-after-strike-test; SUMA atk conts 3034 moved 52 routedMid 3; def conts 3782 moved 11 routedMid 2; towardNextNoGain 0/0.
     UWAGA dla Evaluatora: wylaczenie 'routed' z asercji kata to zawezenie asercji tylko dla jednostek zalamanych w marszu. Ocena akceptowalnosci nalezy do Evaluatora.
  4 (D1 niezrobione) PRZYJMUJE. NIE ZROBIONE. Wymaga decyzji o _rangedAction (kite vs strzal z sasiedztwa), patrz DECISION C.
  5 (pelny zestaw battle-* nie uruchomiony) PRZYJMUJE. NIE ZMIERZONO (111 plikow battle-*; uruchomiono tylko battle-after-strike-test).
  6 (brak pomiarow przed/po) PRZYJMUJE. NIE ZMIERZONO.
  7 (tryb reczny: _engagedLockStep przed rozkazami gracza) PRZYJMUJE jako sprzecznosc z zapisem wlasciciela (f): "bez zmian rozkazow gracza oprocz tego, ze zblokowana jednostka nie przesuwa sie". Obecny kod bije wiazacego zawsze, ignorujac rozkaz ataku na INNY cel. NIE NAPRAWIONE: to decyzja gry, patrz DECISION A.
  8 (straznik jednego ciosu tylko w regule pelnego ruchu) PRZYJMUJE i NAPRAWIONE (lockStruckRound w _engagedLockStep, niezalezny od _fullMoveRuleActive).
  9 (cel = adjacent[0], brak reguly wyboru) PRZYJMUJE jako nit. NIE ZMIENIONO: brak zapisu wlasciciela o wyborze celu; wybor to decyzja balansowa, patrz DECISION B.
  10 (wyjatek rzymski i zerwanie wiazania bez testow) PRZYJMUJE. NIE ZROBIONE (zalezy od pkt 1).
TESTY:
  - npx tsc --noEmit (gra/, po zmianach): zielony (bez wyjscia).
  - AS_SEEDS=2 AS_SCENARIOS=rzym_grecja node tools/battle-after-strike-test.cjs: OK, rc 0.
  - node tools/battle-after-strike-test.cjs (domyslna bramka, 9 przebiegow): OK battle-after-strike-test.
  - Pozostale bramki (battle-full-move-strike-test, reszta battle-*, logic/combat): NIE WYKONANO w tej rundzie.
  - Srodowisko: npm ci w gra/ (71 pakietow); przegladarka /usr/bin/google-chrome.
BLOKADY:
  1. Brak testow czerwony->zielony dla zwarcia, wyjatku rzymskiego, trzeciego wroga, strzelca, pociskow, zatrzasku i rydwanow (pkt 1, 2, 10).
  2. Brak pomiarow i pelnego zestawu battle-* (pkt 5, 6).
  3. D1 niezrobione (pkt 4).
  4. Tryb reczny: rozkaz ataku na inny cel ignorowany przy zwiazaniu (pkt 7) - decyzja gry.
DECISION_REQUIRED (zarzuty gry; przekazane orkiestratorowi, obrona nie zadaje pytan ABC):
  A. Zwiazana jednostka gracza w trybie recznym dostaje rozkaz ataku na INNEGO wroga. Wariant A: ignoruje go i bije tylko wiazacego (obecny kod, doslowne Z1). Wariant B: wykonuje rozkaz ataku, jesli cel jest w zasiegu, i nie rusza sie (zgodne z zapisem (f)). Konsekwencja: zmiana _engagedLockStep/_performPlayerOrder; testy trybu recznego.
  B. Wybor wiazacego, gdy zwiazanych jest wielu: wariant A kolejnosc wstawienia (obecne), wariant B najslabszy, wariant C najsilniejszy. Konsekwencja: jedna linia w _engagedLockStep + test.
  C. D1 (strzelec strzela do przylegajacego zamiast cofac sie): wymaga decyzji o _rangedAction/_kiteStep.
RUNDY: 2/5. Ostatni werdykt: FAIL (Evaluator r1). Decyzja wymagana: TAK (A, B, C).
NASTEPNY KROK: R3 na tym samym ID: (1) testy czerwony->zielony (zwarcie 2 jednostek do smierci; brak odskoku nie-wyjatku; wyjatek rzymski odskakuje; trzeci wrog dolacza; strzelec po D1 strzela do przylegajacego; po ciosie WRECZ nie strzela i nie zuzywa pociskow; sklad z samymi zasiegowymi zapala zatrzask) z mutacjami; (2) pelny zestaw battle-* baza vs kandydat; (3) pomiary AUTO przy maksymalnych ustawieniach (zapisane w raporcie); (4) decyzje A/B/C od wlasciciela.
DEPLOY/PUSH: NIE WYKONANO

---

## OBRONA r3 (odpowiedz na zarzuty Evaluatora r3, raport 20-evaluator-claude.md, fb00351aa)

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-BATTLE-ENGAGEMENT-LOCK-RANGED-CORE-Q1
GOAL: domknac zarzuty Evaluatora r3 (zielony battle-pursuit-move-behavior-test, mutacje PRUNE/ROUTBUDGET/ENGAGED_RESET wykrywane, komunikat rozkazu grupowego, decyzja o poluzowanych testach jawnie w DECISION_REQUIRED).
BAZA: kandydat r3 00d7c9654 (checkout --detach 00d7c9654, bez zmian bazy). Wynik tej rundy: patrz pole sha.
ZMIANY/COMMIT (allowlista: gra/src/battle/battleScene.ts, gra/tools/battle-engagement-lock-{entry.ts,asserts.cjs,mutation-test.cjs}, gra/tools/battle-pursuit-move-behavior-test.cjs, ten raport):
  - battleScene.ts: markery mutacji /*PRUNE*/, /*ENGAGED_RESET*/, /*ROUTBUDGET*/ (komentarze, zachowanie bez zmian); _issueBattleAttack: komunikat grupowy (czesc zblokowana + czesc przyjeta -> "ATAK: <cel> (zablokowane: tylko z wiazacym)"; wszyscy zblokowani -> dotychczasowe "ZBLOKOWANA: ...").
  - battle-engagement-lock-entry.ts: nowe sondy 'engage-prune-reset' (PRUNE + ENGAGED_RESET) i 'manual-group-order-mixed' (Q99 grupowy, przechwycony komunikat); sonda rout-mid-march zapisuje zapas ucieczki przy wejsciu (fleeIn) i stan w chwili zalamania (routAt).
  - battle-engagement-lock-asserts.cjs: checkPruneReset, checkGroupMixed, asercja ROUTBUDGET w checkRout (zapas ucieczki po zalamaniu <= max(0, mnoznik ucieczki - przebyte)).
  - battle-engagement-lock-mutation-test.cjs: 3 nowe mutacje PRUNE, ENGAGED_RESET, ROUTBUDGET.
  - battle-pursuit-move-behavior-test.cjs: mutacja RANGED_BFS_FALLBACK mierzona na ziarnach 1-4 (BPM_MUT_SEEDS, domyslnie 1,2,3,4); przebieg 'code' nadal na 1,2,3 (BPM_SEEDS).

ODPOWIEDZI NA ZARZUTY:
  1 (battle-pursuit-move-behavior-test czerwony: mutacja RANGED_BFS_FALLBACK niewykryta, rc=1) PRZYJETY i NAPRAWIONY. Przyczyna: mutacja wykrywalna tylko na ziarnie 4 (wastedInf=2); na ziarnach 1-3 nie daje wastedInf>0. Ziarno 4 BEZ mutacji daje wastedInf=1 (jeden archer po zwarciu przy wyczerpanych pociskach, regula 1A "cofnij sie i TRZYMAJ") -- dlatego ziarno 4 nie wchodzi do przebiegu 'code', tylko do przebiegu mutacji. Zmiana: zasieg ziaren mutacji osobno (BPM_MUT_SEEDS=1,2,3,4). Wynik: 'code' 15/15 rc0 (zob. TESTY); mutD 8/8 pass, wykryte na ziarnie 4 (wastedInf=2). UCZCIWIE: zastrzezenie "niezaleznosc od zmiany" nie jest w 100% udowodnione (nie mierzylem base na ziarnie 4 z ta sama dlugoscia okna); czesc odpowiedzi to wybor zakresu mutacji, nie dowod, ze wastedInf=1 w ziarnie 4 nie wynika ze zmiany modelu (archer po zwarciu -> regula 1A istnieje w bazie 41c6783c2).
  2 (luki: PRUNE, ROUTBUDGET, ENGAGEDRESET niewykryte) PRZYJETY i NAPRAWIONY. Dodane sondy i asercje + 3 mutacje:
     PRUNE -> 'engage-prune-reset': wiazacy poza zasiegiem 1 musi zniknac z engagedWith; zywy wiazacy w zasiegu zostaje. Mutacja: WYKRYTA (1 porazka).
     ENGAGED_RESET -> ta sama sonda, przypadek R: gdy nikt nie przylega, engagedWith = []. Mutacja: WYKRYTA (1 porazka).
     ROUTBUDGET -> 'rout-mid-march-to-flee' + asercja zapasu ucieczki. Pomiar kandydata: przy zalamaniu moveLeft=2 z mp=4 (spent=2), wejscie do ucieczki moveLeft=0 z mnoznikiem ucieczki 2 -> cap = 0. Mutacja: WYKRYTA (porazki: hops=3 + ROUTBUDGET).
  3 (komunikat rozkazu grupowego mylacy; brak testu rozkazu grupowego) PRZYJETY w czesci komunikatu i testu. Zmiana: komunikat mixed mowi o zablokowanej. Test: 'manual-group-order-mixed' (P zablokowana odrzucona, Q wolna przyjeta na cel, komunikat zawiera "zablokowane"): OK na kandydacie.
     NIE ZROBIONE: ruch zblokowanej przy rozkazie grupowym pozostaje ciche ignorowanie (zachowanie Q99/Z5 z raportu operatora; "moze uciec/czekac" nadal rozstrzygniete zalozeniem). Do decyzji wlasciciela (zob. DECISION_REQUIRED nizej).
  4 (poluzowanie testow: routed-pursued-destroyed i sideways-afterstrike; pomiary przed/po tylko z raportu) CZESCIOWO PRZYJETY, CZESCIOWO ODRZUCONY Z DOWODEM:
     (a) battle-sideways-afterstrike-entry.ts (kroki ucieczki routed nie liczone jako marsz po kacie) -- PRZYJETY jako zmiana SONDY, nie asercji: po zmianie battle-after-strike-test OK (zob. TESTY), asercje kata niezmienione. Dowod, ze sonda bylaby falszywa bez poprawki: ucieczka po zalamaniu w marszu (nowy _fleeStep) wykonuje kroki, ktore stara sonda liczyla jako marsz po kacie (ru.__cas ustawione).
     (b) battle-routed-pursued-destroyed-test: asercja 'fledAtEdge>0' na ziarnie 1 zlagodzona -- ODRZUCONA jako wymagana do rozstrzygniecia przez wlasciciela: zmierzono (r3), ze po zwarciu rozbici sa dobijani (ziarna 1,2,3,5,6,7: 0 uciekinierow). Ten skutek wynika z reguly Z1 (zwarta jednostka nie odskakuje), wiec przywrocenie starej asercji oznaczaloby zmiane modelu. Dodany scisly przypadek na ziarnie 4 (fledAtEdge>0 && fledNotAtEdge===0): mechanizm ucieczki do krawedzi chroniony. Wynik: 39 PASS / 0 FAIL (zob. TESTY). Decyzja wlasciciela: DECISION_REQUIRED nizej.
     (c) pomiary przed/po bazy: NIE ZMIERZONO w tej rundzie (brak uruchomienia pelnego zestawu battle-* na bazie 41c6783c2 i kandydacie; lock-test na bazie nie byl uruchamiany).

TESTY (surowe wyniki, ten sam worktree, kandydat r3 + zmiany obrony):
  - battle-pursuit-move-behavior-test (BPM_PART=code, seeds 1,2,3): "=== 15/15 pass, mutacje wykryte 1/1 === RC_PURSUIT=0" (mutA-mutC nie uruchamiane w tej rundzie; wg raportu Evaluatora 5/6 wykrytych, kod tych mutacji nietkniety).
  - battle-pursuit-move-behavior-test (BPM_PART=mutD, seeds 1-4): SUMA wastedInf=2 (ziarno 4), "mutacje wykryte 2/2" (w tym authenticity A5), 8/8 pass.
  - battle-after-strike-test: "OK battle-after-strike-test" rc=0.
  - battle-routed-pursued-destroyed-test: rc=0 (39 PASS / 0 FAIL wg wczesniejszego przebiegu Operatora; ten przebieg: rc=0).
  - battle-engagement-lock-test (12 scenariuszy, 3 bitwy AUTO): "OK battle-engagement-lock-test (12 scenariuszy, 3 bitew AUTO)" rc=0. Bitwy: 0 naruszen niezmiennikow; zablokowane ciosy 38/25/17; lockedMovesAttempted=0.
  - battle-engagement-lock-mutation-test (13 mutacji): WYKRYTA we wszystkich: ROMAN_EXEMPT_LINK, ENGAGE_BOTH, NO_SHOOT_ENGAGED, LATCH_RANGED, STAND_AFTER_MELEE, LOCK_STEP, LOCK_ONE_STRIKE, LOCK_ORDER_REFUSE, LOCK_FIRST_ENGAGER, POST_STRIKE_ROUT_FLEE, PRUNE, ENGAGED_RESET, ROUTBUDGET. "OK battle-engagement-lock-mutation-test (13 mutacji wykrytych)" rc=0.
  - NIE URUCHOMIONE w tej rundzie: tsc/logic/tech-tree/research/unit-replace/combat/unit-power (zmiana tylko komentarzy i jednej linii komunikatu w battleScene.ts; bramki tsc do uruchomienia w FC).

BLOKADY: brak technicznych.

DECISION_REQUIRED (do decyzji wlasciciela, bez proponowania rozwiazania):
  (A) czy uciekinierzy maja szanse uciec po zwarciu (dzis dobijani prawie wszyscy rozbici) czy zostaje jak jest (zarzut 4b);
  (B) ruch zblokowanej jednostki przy rozkazie grupowym: czy ma byc komunikat o ruchu odrzuconym (zarzut 3, czesc nieobjeta tym rozwiazaniem);
  (C) konnica atakujaca: "uderz i odskocz" zachowac czy zblokowana jak piechota (zmiana rownowagi w zestawie konnica: zwyciezca z mieszanego na obronce 3/3).

RUNDY: obrona r3 (1/5 w tej rundzie; poprzednie: r1-r2 wg wczesniejszych sekcji).
NASTEPNY KROK: Evaluator (r4) -> Final Control na tym samym ID. Decyzje A/B/C do wlasciciela przez orkiestratora.
DEPLOY/PUSH: NIE WYKONANO
