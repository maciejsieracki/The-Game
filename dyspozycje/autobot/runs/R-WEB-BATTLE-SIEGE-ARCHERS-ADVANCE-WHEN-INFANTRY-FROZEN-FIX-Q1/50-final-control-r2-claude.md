# FINAL CONTROL — R-WEB-BATTLE-SIEGE-ARCHERS-ADVANCE-WHEN-INFANTRY-FROZEN-FIX-Q1 (runda 2/5)

STATUS: FAIL
DOMAIN: GAME
TEMAT: R-WEB-BATTLE-SIEGE-ARCHERS-ADVANCE-WHEN-INFANTRY-FROZEN-FIX-Q1
GOAL: pelna bitwa presetu r3 (siege=1, atkhp=1, defhp=0.04, tryb skip, poziom maksymalny) wygrana atakujacego tylko przy wybiciu obroncow, inaczej remis po 150 rundach; poprawka bramki lucznikow udowodniona testem na pelnej bitwie.
ZMIANY/COMMIT: kandydat e219b9569; potomek bazy dd13eaf2c (merge-base --is-ancestor: TAK). Od dd13eaf2c zmienione tylko raporty i pomiary-r2 w runs/<ID>/ (zero zmian w gra/). Zmiany gra/ wzgledem d12fdc95e: battleScene.ts, tools/battle-siege-archers-advance-when-infantry-frozen-{entry.ts,entry.html,test.cjs} — w allowliscie.

## Wlasne bramki (kopia gra/ poza repo, npm ci --ignore-scripts)
- tsc --noEmit: jedyny blad znany eventViewport.ts:38 TS2488 (zgodnie z dispatchem).
- battle-siege-archers-advance-when-infantry-frozen-test.cjs: PASS (8 zapytan). PELNA siege-full ziarna 1..5: wszystkie identycznie remis, 150 rund, defAlive 1, atkAlive 6, 36 strzalow — potwierdza zarzut 1/2: fixture jest maly, ziarno nie wplywa, test przeszedlby przy kazdej bitwie konczacej sie remisem; brak asercji pozytywnej (wygrana + 0 zywych obroncow).
- Pozostale bramki (logic, tech-tree, research, unit-replace, combat, units-battle-rules-data, vite build) i regresje battle-* na obu wersjach, K4 z machinami, mutacje: NIE WYKONANO — Operator (BLOCK) i Obrona (BLOCK) ich nie wykonali, a brak dowodu na pelnej bitwie rozstrzyga werdykt bez nich.

## Ocena zarzutow Evaluatora (obrona przyjela wszystkie 8 bez naprawy)
1. NAPRAW (FAIL): brak asercji pozytywnej; potwierdzone wlasnym przebiegiem.
2. NAPRAW (FAIL): test nie uzywa presetu r3 28 na 28; pomiary r3 sa tylko surowym JSON w pomiary-r2, poza testem.
3. NAPRAW (FAIL): zadania rundy 2 (asercje, czesciowe zamrozenie, K4, regresje, bramki, mutacje) niewykonane; zakaz odkladania zakresu.
4. NAPRAW (FAIL): brak dowodu czerwony->zielony na pelnej bitwie (test nie dziala na bazie, wynik bazy tylko jako JSON).
5. NAPRAW (FAIL): czesciowe zamrozenie niechronione (mutacja zniesienia warunku „za niezamrozona linia” nie czerwieni testu wg Evaluatora; sonda mixed maxExcess -2 przechodzi).
6. ODDAL (uwaga): rozbici vs martwi nierozdzieleni; zgodnosc z Q130=A wymaga potwierdzenia, ze _checkEnd liczy rozbitych jako wyeliminowanych. Strzaly lucznikow atakujacego w presecie r3: NIE ZMIERZONO.
7. ODDAL (uwaga): galaz allies.length===0 -> true osiagalna tylko w oblezeniu po stronie atakujacego wg kodu; brak testu i pomiaru poza oblezeniem.
8. ODDAL (uwaga): ziarno 1 remis 150 zgodne z oczekiwaniem; brak asercji do dopisania razem z pkt 1.

Pozytywne: pomiar pelnej bitwy r3 (Operator r2) pokazuje poprawke dzialajaca (kandydat: ziarna 2-5 wygrana atakujacego po 27-33 rundach, baza: remis na wszystkich) — kod prawdopodobnie poprawny, ale nieudowodniony testem.

BLOKADY: brak asercji na pelnym presecie r3, brak regresji/bramek/K4/mutacji; Operator i Obrona nie dostarczyli pracy z dispatchu (limit proceduralny).
RUNDY: 2/5; po tej rundzie 3 pozostale. Werdykt FC: FAIL.
NASTEPNY KROK: runda 3 do TEGO SAMEGO ID, Operator (Haiku mial 2 nieudane rundy: BLOCK r2 bez kodu; mozliwa eskalacja do Sonnet z pisemnym uzasadnieniem): test w pelnej bitwie presetu r3 (ziarna 3,5 wygrana atakujacego i 0 zywych obroncow; ziarno 1 remis), czerwony na d12fdc95e; mutacja zarzutu 5 i M1/M2; K4 z machinami; regresje battle-* baza vs kandydat; bramki; rozdzielenie rozbitych/martwych; decyzja o ograniczeniu galezi allies.length===0 do oblezenia.
DEPLOY/PUSH: NIE WYKONANO
