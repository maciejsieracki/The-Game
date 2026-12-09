# R-WEB-BATTLE-HYBRID-SALVO-THROW-THEN-STRIKE-Q1 — Final Control, RUNDA 4/5

STATUS: FAIL
DOMAIN: GAME
TEMAT: R-WEB-BATTLE-HYBRID-SALVO-THROW-THEN-STRIKE-Q1
GOAL: niezalezny werdykt dla kandydata 7524f184e (baza 8f35ccfc6): salwa hybryd (ruch -> wszystkie oszczepy -> cios, zasieg 1) bez regresji bitwy.
ZMIANY/COMMIT: kandydat 7524f184e; `git merge-base --is-ancestor 8f35ccfc6 7524f184e` = TAK. `git diff --stat 8f35ccfc6..7524f184e`: 5 plikow — 3 w gra/tools (battle-dead-unit-e2e-entry.ts, battle-pursuit-move-behavior-test.cjs, battle-skip-equals-auto-resolve-test.cjs) + 2 raporty runs/<ID>/. Zero zmian w gra/src i gra/data (r4 tylko testy/raporty). Allowlista: OK. Ten raport = jedyny commit FC.
TESTY (wlasne przebiegi na 7524f184e, node_modules dowiazany z innego worktree; surowe wyniki):
- tsc --noEmit rc=0; logic 213/213; tech-tree 20/0; research 33/0 ALL GREEN; unit-replace 21/21; combat 6/6; unit-power 6/0.
- battle-hybrid-salvo-test OK (3 bitwy AUTO); battle-hybrid-salvo-mutation-test OK 5/5 (rc=0); battle-engagement-lock-test OK (12 scen., violations 0); battle-engagement-lock-mutation-test OK 13 mutacji; battle-full-move-strike-test 9/9, mutacje 4/4.
- battle-skip-equals-auto-resolve-test: 42 ok, 0 fail (ziarna 1,2,3,7) — zarzut r3 pkt 1 zamkniety (zegar fixtury, nie silnik; dowod w raporcie r4 sekcja 1 i komentarz w tescie).
- battle-routed-pursued-destroyed-test: 48 PASS 0 FAIL (rerun solo; pierwszy przebieg rownolegly z 5 procesami: timeout 60 s = obciazenie, nie wynik).
- battle-pursuit-move-behavior-test: 15/15, mutacje 6/6 (rerun solo; rownolegle: timeout).
- battle-collision-arbitration-test, BCA_PART=live BCA_SEEDS=1 (mierzone przeze mnie na OBU wersjach, ten sam harness):
  * baza 17743c20e: `5 ok, 0 FAIL`; BASE pingpong ustepujacych 2/8, z arbitrazem 2/8; kolizje lucznik->piechota 3.
  * kandydat 7524f184e: `3 ok, 2 FAIL` rc=1; BASE 1/4, z arbitrazem 2/4 (FAIL ping-pong); kolizje lucznik->piechota 0 (FAIL realnosci scenariusza; ten drugi FAIL wynika czesciowo z uruchomienia tylko ziarna 1, ale na bazie to samo ziarno daje 3 > 0, wiec sklad scenariusza sie zmienil).
  Regresja wzgledem bazy POTWIERDZONA, powtarzalna, przyczyna niezdiagnozowana, test nie dostosowany ani kod nie naprawiony.
- NIE ZMIERZONO przeze mnie: pelny zestaw 84 plikow battle-* (baza ani kandydat); pomiar AUTO przed/po (cytowany z raportu r4, nie powtorzony).

OCENA ZARZUTOW (bez etykiet rol):
1. T5 wastedInf == 0 nie przywrocone (limit 3%): przyczyna (a) legalna i obecna na bazie; przyczyna (b) (Hastati, plan 4 kroki uciety do 1 przez arbitraz) to NOWE zachowanie zwyklej piechoty, udokumentowane i zmierzone (2/100, limit 3%), ale dispatch r4 pkt 2 pozwalal na limit tylko przy legalnej przyczynie; legalnosc (b) nie jest dowiedziona, a autor sam zalicza rozszerzenie PATH_RESERVE do decyzji zasad szyku. => ODDAL (uwaga do orkiestratora), nie samodzielna podstawa FAIL; wymaga akceptacji oslabienia asercji.
2. collision-arbitration ziarno 1: ZARZUT TRAFNY, potwierdzony przeze mnie (baza zielona, kandydat czerwony, 2 FAIL). Wymog "wyjasnij lub napraw" niespelniony. Hipoteza do sprawdzenia: sklad fixtury (Hastati jako piechota zmienia, kto z kim koliduje; kolizje lucznik->piechota spadly 3 -> 0), czyli artefakt testu — ale to hipoteza, nie dowod. => NAPRAW (FAIL).
3. Pelny zestaw battle-* baza vs kandydat nie domkniety (baza tylko 16 testow; przedistniejace czerwone live zadeklarowane, zmierzone dla czesci). Brak dowodu braku regresji w pozostalych plikach; zmiana zwyciezcy bitwa_duza_pole ziarno 1 nie wyjasniona przyczynowo (tylko rozrzut 14-31 rund). => NAPRAW (FAIL) w czesci pelnego zestawu; zmiane zwyciezcy mozna zaakceptowac jako uwage, jesli zestaw zostanie zamkniety.

WERDYKT: FAIL. Kod gry (gra/src, gra/data) bez zmian od r3, bramki referencyjne i testy tematu sa zielone; blokuja dwa niedomkniete elementy dispatchu r4: (a) czerwony collision-arbitration ziarno 1 (regresja vs baza, bez diagnozy), (b) brak pelnego zestawu battle-* baza vs kandydat.
BLOKADY: zarzut 2 (collision-arbitration) i zarzut 3 (pelny zestaw); T5 do akceptacji orkiestratora.
RUNDY: 4/5; ostatni werdykt FAIL. Pozostala 1 runda (5/5).
NASTEPNY KROK (runda 5, Operator): (1) trace per aktywacja ziarno 1 collision-arbitration — rozstrzygnac, czy ping-pong 2/4 vs 1/4 i spadek kolizji lucznik->piechota 3 -> 0 to artefakt skladu fixtury (wtedy przepisac fixture na prawdziwych dystansowych + osobny przypadek hybryd, bez oslabiania progu), czy regresja arbitrazu (wtedy naprawic kod); (2) pelny zestaw battle-* BAZA 17743c20e vs kandydat w partiach nohup (maks. 2-3 rownolegle, solo dla live), tabela rc; (3) T5: orkiestrator decyduje o limicie 3% albo o PATH_RESERVE dla zwyklej piechoty (zmiana zasad szyku W19 = osobny temat).
DEPLOY/PUSH: NIE WYKONANO

UWAGI-DLA-ORKIESTRATORA:
- Uruchamianie wielu przegladarkowych testow rownolegle (5 naraz) daje timeouty 60 s; solo przechodza. Operator r4 mial ten sam efekt.
- Baze do porownan zbudowalem przez git archive 17743c20e poza repo (/tmp/fc-r4) z dowiazanym node_modules; po pracy sprzatniete.
