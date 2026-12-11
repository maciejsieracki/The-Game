STATUS: FAIL
DOMAIN: GAME
TEMAT: R-WEB-BATTLE-MANUAL-ORDER-STRIKE-SWALLOWED-FIX-Q1
GOAL: w trybie recznym rozkaz ataku gracza zawsze zadaje cios (nie jest polykany), bez zmiany AUTO/komputera; runda 2: pomiar PO, przyczyna wzgledem bazy 1a571aee1, regresje.
ZMIANY/COMMIT: oceniony kandydat 719fb52eb == baza 719fb52eb (diff pusty). Runda 2 NIE wniosla zadnego commita. Wzgledem a18ac343f kod = jedyna zmiana battleScene.ts (_manualOrderStrike, +6 linii) + battle-manual-order-strike-test.cjs (allowlista zachowana).
TESTY (odtworzone przeze mnie, worktree 719fb52eb, HOTSEAT_CHROME_PATH=/usr/bin/google-chrome):
- tsc --noEmit: EXIT 0
- battle-manual-order-strike-test: 0; battle-manual-melee-manual-mode: 0; battle-engagement-lock: 0 (12 scenariuszy + 3 bitwy AUTO, violations 0)
- battle-cavalry-melee-exception 0; battle-autobatch-engaged-target-priority 0; battle-neverrout-hold 0; battle-line-advance-uniform 0; battle-full-move-strike 0; battle-manual-orders-full-move 0
- battle-siege-archers-advance-when-infantry-frozen: 124 przy limicie 200 s, 0 przy limicie 900 s (wolny, nie bledny); battle-defeat-survivor-retreat-browser: 0
- Nie uruchomiono przeze mnie: logic/tech-tree/research/unit-replace/combat/units-battle-rules-data, vite build (brak wyniku w raporcie r2 Operatora).
- Pomiar PO (probka, nie komplet): harness bm3, tryb reczny attack, max (speedIdx 9, diff 1,05, shim 0), lustro Hastati, ziarna 1-2, kandydat 719fb52eb: s1 cap 31 rund, ciosy gracza 61 (blowsAtk 99), straty obroncy 5, gracz zywych 1 vs obronca 5; s2 wygrywa obronca, ciosy gracza 75 (blowsAtk 105), straty obroncy 3. Wzorzec a18ac343f: 0 zabitych obroncow, 0/12 wygranych. Baza 1a571aee1: 4/12 wygranych gracza, ~137 ciosow gracza/bitwe. Wniosek: poprawka przywraca ciosy i straty obroncy (kierunek dobry), ale 2 z 12 bitw NIE dowodzi "zblizenia do bazy": ciosy gracza 61-75 vs ~137 na bazie (rozne definicje liczenia: strikesAtk vs blowsAtk, nie uzgodnione) i 0/2 wygranych.
ZARZUTY:
1. Runda 2 nie wykonana: kandydat 719fb52eb jest identyczny z baza rundy; brak nowego commita, brak raportu Operatora r2 (10-operator-claude.md nadal "RUNDY 1/5"). Zadania r2 (1)-(3) bez dowodu Operatora.
2. Brak POMIARU PO w pelnej serii (12 bitw: lustro Hastati + Hastati+Lucznik, ziarna 1-6): brak tabeli baza 4/12 vs a18ac343f 0/12 vs kandydat; moja probka 2 bitw wskazuje ciosy gracza 61/75 (< ~137 bazy) i 0 wygranych - rozbieznosc nierozstrzygnieta, brak sladu ciosow (bm3-slad.py), nie wyjasniono co jeszcze polyka ciosy.
3. PRZYCZYNA wzgledem 1a571aee1 nierozstrzygnieta (przyczyna.md: "NIEROZSTRZYGNIETE"; baza polyka 8/8 w sondzie 1 na 1, a w pelnej bitwie ma cios) - brak analizy git diff 1a571aee1..a18ac343f dla _manualOrderStrike/_doAttack i a52a198c0. Nie wiadomo, czy poprawka usuwa realna regresje fali, czy blad dawny przedistniejacy.
4. Regresje nie sa udokumentowane w raporcie jako tabela exit/wynik na kandydacie ORAZ na a18ac343f (brak porownania z a18ac343f).
5. Bramki logic/tech-tree/research/unit-replace/combat/units-battle-rules-data i vite build --outDir poza repo nie potwierdzone dla kandydata w r2 (nie odtworzone przeze mnie).
UWAGI (nie zarzuty): poprawka sama w sobie jest minimalna i poprawna wg kodu (_doAttack ustawia struckRound; ONE_STRIKE nadal blokuje drugi cios); _isUnitDoctrineAuto nietkniete; allowlista OK; brak oslabionych testow wykrytych. Dodatkowo test dowodowy zalezy od harnessu 1 na 1 (nie od pelnej bitwy). Moja mutacja nie wykonana oddzielnie: MUTATE=swallow w ttescie operatora odtwarza stara sciezke (zob. evidence/result-swallow.json); nie powtorzylem.
BLOKADY: brak technicznych (podpis commitow dziala).
RUNDY: ocena r2, 2/5 uzytych
NASTEPNY KROK: Operator r3 (ten sam ID): pelny pomiar PO 12 bitw, przyczyna.md z diff 1a571aee1..a18ac343f, tabela regresji kandydat vs a18ac343f, slad ciosow gracza jesli ciosy < baza.
DEPLOY/PUSH: NIE WYKONANO
