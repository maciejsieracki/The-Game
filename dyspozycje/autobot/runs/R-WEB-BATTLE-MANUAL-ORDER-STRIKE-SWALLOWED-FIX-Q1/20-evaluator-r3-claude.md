STATUS: FAIL
DOMAIN: GAME
TEMAT: R-WEB-BATTLE-MANUAL-ORDER-STRIKE-SWALLOWED-FIX-Q1
GOAL: w trybie recznym rozkaz ataku gracza zadaje cios (nie jest polykany); AUTO/komputer bez zmian.
ZMIANY-COMMIT: oceniany 5b208ef3f (= baza r3; git diff --name-only 5b208ef3f..5b208ef3f = pusty). Kod gry = 719fb52eb (+6 linii w _manualOrderStrike, vs a18ac343f). Brak jakiejkolwiek pracy rundy 3 w kandydacie.
TESTY (wlasne, Evaluator, poziom maks. tam gdzie dotyczy):
- npm ci --ignore-scripts 0; tsc --noEmit EXIT 0.
- battle-manual-order-strike-test na kandydacie: EXIT 0 (ziarna 1,2: swallowed 0, strikeTurns 8, orderTurns [1], oneStrike first 1 / second 0).
- Ten sam test na battleScene.ts z a18ac343f (wlasna mutacja = cofniecie poprawki): EXIT 1 (swallowed 9, strikeTurns 0, orderTurns []). Test czerwony->zielony potwierdzony.
- EXIT 0: logic, tech-tree, research, unit-replace, combat, units-battle-rules-data, battle-engagement-lock, battle-cavalry-melee-exception, battle-neverrout-hold, battle-line-advance-uniform, battle-full-move-strike.
- NIE URUCHOMIONO przeze mnie: autobatch-engaged-target-priority, siege-archers-advance-when-infantry-frozen, defeat-survivor-retreat-browser, vite build (nie sa przedmiotem zarzutow kodu, ale brak tabeli regresji w kandydacie).
ZARZUTY:
1. Kandydat 5b208ef3f nie zawiera zadnej pracy r3 (diff vs baza pusty): brak 10-operator r3, brak zaktualizowanego przyczyna.md, brak surowych wynikow A/B/C. Operator r3 (proces w tle, /home/user/vb-manr5-*, run.log) dzialal nadal w trakcie oceny - runda r3 nie dostarczyla commita.
2. Brak spojnego pomiaru trzech wersji (baza 1a571aee1 shim=1 / a18ac343f / 719fb52eb), tym samym harnessem, limit 30 tur, 12 bitew, poziom maks. Jedyny pomiar kandydata (evidence/pomiar-PO-cand-719fb52eb.json) = 0/12 wygranych gracza, limit 8 rund, nieporownywalny z wzorcem bazy (4/12, limit 30). Cel "PO zblizone do bazy" NIEUDOWODNIONY, a jedyne liczby (0/12) go nie wspieraja.
3. Test battle-manual-order-strike-test.cjs: asercja strikeTurns>=3 liczy tury z dowolnym ciosem (takze LOCK_STEP/kontry zwarcia), a nie ciosy z rozkazu. Dowod: orderTurns=[1] (cios z rozkazu tylko w turze 1), tury 2-8 to ciosy blokady. Dispatch wymagal >=3 kolejnych aktywacji z ciosem Z ROZKAZU - niespelnione; test tego nie wymusza (przyznane w obronie r1 pkt 1, nierozstrzygniete).
4. Przyczyna regresji wzgledem 1a571aee1 nierozstrzygnieta: przyczyna.md twierdzi, ze baza ma ten sam blad w sondzie 1 na 1, a pelne bitwy na bazie daja ciosy (~137/bitwe); brak sladu (bm3-slad.py) i git log -S w 1a571aee1..a18ac343f. Zadanie 2 dispatchu niewykonane; poprawka moze leczyc objaw w sondzie, nie roznice wzgledem bazy.
5. Test przy uruchomieniu nadpisuje sledzony plik evidence/result.json w repo (wykryte jako modyfikacja po przebiegu) - efekt uboczny testu w katalogu dowodow; przywrocono git checkout.
Braki zakresu: regresje autobatch/siege-archers/defeat-survivor/vite build bez wyniku w raportach Operatora/Obrony r2.
Allowlista: kod gry zmieniony tylko w battleScene.ts::_manualOrderStrike (6 linii); brak osłabionych testow; brak zmian logiki poza zakresem (AUTO/_isUnitDoctrineAuto nietkniete).
BLOKADY: brak technicznych po mojej stronie.
RUNDY: 3/5 (Evaluator r3).
NASTEPNY KROK: Obrona/Final Control; r4 Operator: dokonczyc A/B/C (30 tur) i przyczyne wg dispatchu r3, wzmocnic test o asercje ciosow z rozkazu (orderTurns).
DEPLOY-PUSH: NIE WYKONANO
