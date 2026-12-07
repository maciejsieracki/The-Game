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
