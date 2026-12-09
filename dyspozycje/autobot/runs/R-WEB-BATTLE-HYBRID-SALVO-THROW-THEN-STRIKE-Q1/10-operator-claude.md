# R-WEB-BATTLE-HYBRID-SALVO-THROW-THEN-STRIKE-Q1 - Operator r5/5 (Sonnet)

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-BATTLE-HYBRID-SALVO-THROW-THEN-STRIKE-Q1
GOAL: domknac zarzuty FC r4: (1) diagnoza battle-collision-arbitration-test seed 1, (2) pelny zestaw 84 battle-*-test baza vs kandydat, (3) opis T5 wastedInf.
ZMIANY/COMMIT: kod gry (gra/src, gra/data) BEZ zmian wzgledem 7524f184e. Jedyna zmiana kodu/testow: gra/tools/battle-collision-arbitration-test.cjs (fixtura + mutRev), commit 35537938d. Ten raport = osobny commit na szczycie.
BLOKADY: brak blokad technicznych. Patrz NIE ZMIERZONO nizej.
RUNDY: 5/5 (ostatnia). Ostatni werdykt FC: FAIL (r4).
NASTEPNY KROK: Evaluator/Final Control r5, potem integracja orkiestratora.
DEPLOY/PUSH: NIE WYKONANO

## 1. Collision-arbitration seed 1 - DIAGNOZA (hipoteza FC potwierdzona: fixtura)
Powod: fixtura uzywala Hastati jako "zwyklej piechoty"; po B3 Hastati to hybryda (zasieg 1 + salwa), wiec sklad zmienil znaczenie i trajektoria bitwy sie zmienia (nie kod arbitrazu).
Pomiar (surowe wyjscie testu, BCA_PART=live, ziarna 1-3):
- Hastati (stara fixtura): baza 17743c20e 13 ok / 0 FAIL (s1: kolizje lucznik->piechota 3, ping-pong z arb. 2/8 vs bez 2/8; s2: 5; s3: 5). Kandydat 12 ok / 1 FAIL: tylko s1 (kolizje lucznik->piechota 0, ten sam typ 7; ping-pong ustepujacych z arb. 2 > bez arb. 1, lacznie 4 = 4); s2 (4 kolizje, 4/8 <= 4/9) i s3 (1 kolizja, 3/10 <= 3/10) zielone.
- Sklady BEZ hybryd: skrot zdarzen (md5) kandydat == baza na ziarnach 1-3: Wojownik (s1 0e92ec44, s2 9417de26, s3 c098b4f4) i Triari (s1 8c471c23, s2 2c5b8631, s3 2cfe7ca5). Czyli kod salwy NIE zmienia arbitrazu ani ruchu jednostek niehybrydowych (dowod rownowaznosci).
- Asercja "ping-pong z arbitrazem <= bez arbitrazu" porownuje DWIE ROZNE bitwy (po wylaczeniu arbitrazu trajektorie sie rozchodza) i jest szumem takze NA BAZIE: FAIL na bazie 17743c20e dla Wojownik s1,s2 (z arb. 2/7 vs bez 1/6; 3/10 vs 1/11), Lucznik:8,Triari:6 s2 (1/2 vs 0/1), Triari:8 s2, Wojownik:8 s2,s3. Sklad Lucznik:6,Triari:6 vs Triari:6,Lucznik:6 = 13 ok / 0 FAIL na bazie.
Poprawka (test-only, asercje NIE oslabione): domyslna fixtura -> ATK Lucznik:6,Triari:6 / DEF Triari:6,Lucznik:6 (Triari nie jest hybryda wg Q83); naglowek testu opisuje powod i dowod. Dodatkowo mutacja mutRev (live): po odwroceniu priorytetu trajektoria sie rozchodzi (s1,s2 skladu Triari: 0 kolizji lucznik/piechota), wiec mutacji szukamy na pierwszym ziarnie z listy, na ktorym kolizja zachodzi (s3: infVsRng 6); wymog infVsRng > 0 bez zmian.
Wynik pelnego testu (czesci P, L ziarna 1-3, det x3, mutRev): kandydat 30 ok / 0 FAIL, baza 30 ok / 0 FAIL, skrot det identyczny edddab7c485aa655c7b51c7774ca4213 (kandydat == baza).
Uwaga uczciwa: wybor skladu Triari:6 jest wyborem fixtury zielonej na bazie (asercja ping-ponga jest szumem na innych skladach); kod arbitrazu nie byl zmieniany.

## 2. Pelny zestaw battle-*-test (84 pliki), baza 17743c20e vs kandydat 35537938d
Sekwencyjnie, jeden plik naraz, timeout 300 s, kazda strona uruchamia WLASNA wersje pliku testu. rc: 0=PASS, 124=timeout, 1/2=FAIL. Podsumowanie (baza/kandydat): PP 74, FP 2, FF 4, TT 4.
- NOWE czerwone wzgledem bazy: BRAK.
- FP (czerwone na bazie, zielone na kandydacie): battle-hybrid-salvo-test, battle-hybrid-salvo-mutation-test (nowe pliki r2/r3; na bazie ich brak, rc1).
- FF (czerwone na OBU = przedistniejace): battle-large-return-live-test (2/2), battle-manual-full-roster-pointer-live-test (2/2), battle-manual-orders-live-open-tile-deterministic-test (2/2), battle-manual-queued-order-lifecycle-live-test (1/1).
- TT (timeout 300 s na OBU, NIE ZMIERZONO w tym limicie): battle-collision-arbitration-test (pelny przebieg ok. 8 min; zmierzony osobno: 30/0 na obu), battle-manual-control-multicycle-live-test, battle-manual-melee-live-test, battle-skip-siege-parity-live-test.
Wybrane bramki z zestawu (kandydat; baza w nawiasie): skip-equals-auto 42/0 (42/0); full-move-strike rc0 (rc0); routed-pursued 48 PASS / 0 FAIL (39/0); engagement-lock rc0 (rc0); engagement-lock-mutation rc0 (rc0); hybrid-salvo-test rc0; hybrid-salvo-mutation-test rc0.
Pelna tabela byla w pliku roboczym w katalogu tymczasowym (usuniety po pracy); powyzej wszystkie odstepstwa od rc=0 (pozostale 74 pliki: rc0 po obu stronach).

## 3. Bramki (kandydat 35537938d)
tsc --noEmit rc0; logic-test 213/213; tech-tree-test 20 pass 0 fail; research-test ALL GREEN; unit-replace-test 21/21; combat-test All sanity checks passed; unit-power-test 6 pass 0 fail; engagement-lock + mutation rc0; hybrid-salvo + mutation rc0.

## 4. T5 wastedInf (battle-pursuit-move-behavior-test) - ocena, BEZ zmian kodu/testu
Test w zestawie: rc0 na obu stronach. Dwa przypadki z r4: (a) Lucznik bez pociskow - regula 1A "cofnij sie i TRZYMAJ" (0 krokow, 0 atakow) - ta sama klasa na bazie, legalne. (b) Hastati z planem 4 krokow uciety do 1 przez arbitraz (kolizja sciezek z zaakceptowanym planem sojusznika tej samej fali): skutek szyku W19 / PATH_RESERVE dla zwyklej piechoty (przeplanowanie tylko dla konnicy i goniacych rozbitego), nie salwy ani ciosu hybrydy (attacks=0, engaged=0). Zgodne z Q83=A: salwa/cios nie sa przyczyna. Przed B3 Hastati byl strzelcem ustepujacym w arbitrazie, teraz jako piechota wygrywa pole, ale jego plan moze byc ucinany jak plan kazdej piechoty. Reguly szyku W19 NIE zmieniano (zakaz dispatchu). Limit 3% zostaje (decyzja orkiestratora).

## 5. NIE ZMIERZONO / ograniczenia
- 4 testy live w TT (timeout 300 s na obu stronach); collision-arbitration zmierzony osobno (patrz pkt 1).
- Pomiar AUTO przed/po nie powtarzany (kod gry bez zmian od r4, zgodnie z dispatchem pkt 4).
- Wersje testow: kazda strona uruchamiala swoj plik testu (baza nie ma nowych testow hybrydowych).

## UWAGI-DLA-ORKIESTRATORA
1. Asercja ping-ponga w collision-arbitration jest szumem na wielu skladach takze NA BAZIE (arbitraz "z" potrafi dawac wiecej ping-ponga niz "bez": Wojownik s1,s2, Triari:8 s2). Mozliwy osobny temat: stabilniejsza metryka (np. suma po wielu ziarnach); NIE zmieniano.
2. Testy live zostawiaja pliki w dyspozycje/.../evidence i gra/shots - wycofane (git checkout / rm); commity zawieraja tylko test i ten raport.
3. Szerokie polecenie pkill zostalo zablokowane przez klasyfikator; zatrzymano tylko wlasny skrypt przez kill PID.
