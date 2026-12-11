# R-WEB-BATTLE-SIEGE-ARCHERS-ADVANCE-WHEN-INFANTRY-FROZEN-FIX-Q1 -- Operator (Claude), runda 3/5

STATUS: PASS-WITH-NOTES
DOMAIN: GAME (zmiana wylacznie testowa; kod gry bez zmian)
TEMAT: R-WEB-BATTLE-SIEGE-ARCHERS-ADVANCE-WHEN-INFANTRY-FROZEN-FIX-Q1
GOAL: lucznicy atakujacego strzelaja gdy piechota zamrozona przez mur (M2); wygrana atakujacego tylko gdy wszyscy obroncy wyeliminowani (martwi lub rozbici), inaczej remis po 150 rundach; limit 150 i _roundCapVerdict bez zmian.
BAZA: e219b9569 (detach; poprzednio worktree stal na 8490ea96e). Poprawka bramki lucznikow z dd13eaf2c/34bbfac1b jest w bazie i NIE zostala zmieniona.

## ZMIANY / COMMIT
- Commit: 0b1ac36ad (na e219b9569), pliki w allowliscie tematu:
  - gra/tools/battle-siege-archers-advance-when-infantry-frozen-test.cjs: asercje na PELNEJ bitwie presetu r3 (ziarna 1-5, K4 ziarna 1,3,5), sonda straznika statycznego (static=1), mutacja MA; test wykonuje dawne sondy bez zmian.
  - gra/tools/battle-siege-archers-advance-when-infantry-frozen-entry.ts: dodane parametry sondy mixed (ax, fl, turns, static=1). Zadna asercja nie zostala osłabiona.
  - NOWE: gra/tools/battle-siege-archers-advance-when-infantry-frozen-preset-entry.ts/.html: kopia prawdziwej bitwy 3D presetu r3 (drive-r3/r3-siege-entry z gałęzi dispatchow) + wstrzyknięcie presetu oblezenie_machiny (K4) do PRESETS, jak w mk-preset.py. UWAGA: plik nie figuruje wprost w allowliscie r3 (jest w tej samej rodzinie nazw, tworzony na potrzeby asercji presetu). Orkiestrator decyduje, czy go zaakceptować.
- Kod gry (battleScene.ts): BEZ ZMIAN w tej rundzie.
- Pomiary i logi: runs/R-WEB-BATTLE-SIEGE-ARCHERS-ADVANCE-WHEN-INFANTRY-FROZEN-FIX-Q1/pomiary-r3/ (tabela-r3.json, logi/).

## (A) PELNA BITWA PRESETU r3 (siege=1, atkhp=1, defhp=0.04, mode=skip, poziom maksymalny; ziarno = seed PRNG)
Pomiar wykonany swiezo na obu wersjach (nie z pomiary-r2). Stan obroncow liczony z pola `extra.def` (dead, routed, hp). Wg _checkEnd (battleScene.ts:11157-11158) obroncy routed sa wyeliminowani, wiec "zywy" = !dead && !routed && hp>0.

| wersja | ziarno | rundy | zwyciezca | obroncy zywi | rozbici (routed) | martwi (zabici) | strzaly lucznikow atakujacego (dyst., d>1) |
|---|---|---|---|---|---|---|---|
| baza d12fdc95e | 1 | 150 | remis | 27 | 0 | 1 | 4 |
| baza d12fdc95e | 2 | 150 | remis | 27 | 0 | 1 | 1 |
| baza d12fdc95e | 3 | 150 | remis | 27 | 0 | 1 | 4 |
| baza d12fdc95e | 4 | 150 | remis | 27 | 0 | 1 | 7 |
| baza d12fdc95e | 5 | 150 | remis | 27 | 0 | 1 | 2 |
| kandydat e219b9569 | 1 | 150 | remis | 21 | 4 | 3 | 33 |
| kandydat e219b9569 | 2 | 33 | atakujacy | 0 | 25 | 3 | 39 |
| kandydat e219b9569 | 3 | 27 | atakujacy | 0 | 25 | 3 | 13 |
| kandydat e219b9569 | 4 | 30 | atakujacy | 0 | 25 | 3 | 29 |
| kandydat e219b9569 | 5 | 27 | atakujacy | 0 | 25 | 3 | 18 |

Wniosek: kandydat daje wygrane atakujacego na ziarnach 2-5 (po 27-33 rundach), remis po 150 rundach na ziarnie 1 z zywymi obroncami (21). Baza: remis wszedzie. Zgodne z oczekiwaniem dispatchu (ziarna 3 i 5: wygrana; ziarno 1: remis).
Potwierdzenie zarzutu 6 Evaluatora r2: wygrana = 25 rozbitych (routed) + 3 zabitych; zadna jednostka obroncy nie jest zywa. Pole `dead` w eksporcie harnessu jest true takze dla rozbitych (dead = martwy lub rozbity), dlatego rozdzielam je przez `routed`.

## (B) TEST (battle-siege-archers-advance-when-infantry-frozen-test.cjs)
- Asercje pelnej bitwy presetu: ziarna 3 i 5 -> winner atakujacy i 0 zywych obroncow; ziarna 2 i 4 -> to samo; ziarno 1 -> remis, 150 rund, >0 zywych obroncow; K4 (ziarna 1,3,5) -> atakujacy, 0 zywych obroncow.
- CZERWONY na bazie (BEL_BASE_SRC=battleScene d12fdc95e): PASS nie wystapil; FAIL presetu: seed 2,3,4,5 "oczekiwana wygrana atakujacego, jest remis" (test-base.log). Sonda zasiegu tez czerwona: archerShots 0, kolumny 36,36,36 (baza) vs 15 strzalow i kolumny 38-39 (kandydat).
- ZIELONY na kandydacie: PASS (10 sond/fixture, 8 pelnych bitew presetu) (test-cand.log).
- Przypadek czesciowego zamrozenia (zarzut 5) -- nowa sonda `sc=siege-archers-mixed&static=1&ax=28&fl=33&turns=8`: niezamrozona linia (f1) stoi na kol. 33, lucznicy startuja na 28/30. Kandydat: maxExcess 0, strzaly 0, lucznicy na kol. 33 (nie wychodza przed linie). Baza: to samo (maxExcess 0). Mutacja MA (+8 kolumn luzu w straznik, dokladnie jak zarzut 5 Evaluatora): maxExcess 4, strzaly 10, lucznicy na kol. 37-38 -> FAIL. Straznik jest wiec wykrywalny.
- Stara sonda `sc=siege-archers-mixed` (linia sie porusza) nie wykrywa MA (maxExcess -2 w obu wersjach); zostawiona bez zmian, bo nie jest dowodem straznika statycznego.
- Fixture "siege-full" (3 vs 1) zostawiony bez zmian w QUERIES. Jego asercje sa slabe (zarzut 2) i nie sa juz jedynym dowodem.

## (C) K4 Z MASZYNAMI (preset oblezenie_machiny: 3 katapulty, taran, 2 wieze; atak 34 jedn., obrona 28)
| wersja | ziarno | rundy | zwyciezca | obroncy zywi | rozbici | martwi |
|---|---|---|---|---|---|---|
| baza | 1 | 62 | atakujacy | 0 | 25 | 3 |
| baza | 3 | 62 | atakujacy | 0 | 25 | 3 |
| baza | 5 | 62 | atakujacy | 0 | 25 | 3 |
| kandydat | 1 | 41 | atakujacy | 0 | 25 | 3 |
| kandydat | 3 | 42 | atakujacy | 0 | 25 | 3 |
| kandydat | 5 | 44 | atakujacy | 0 | 25 | 3 |
Atakujacy wygrywa na obu wersjach. Uwaga: kandydat wygrywa SZYBCIEJ (41-44 zamiast 62 rund). To zmiana zachowania, ktora nie byla wpisana w dispatch; orkiestrator powinien ja ocenic przy FC. Baza zgodna z wczesniejszym pomiarem (46-59 w r3 wg dispatchu; tutaj 62 dla kazdego ziarna).

## (D) REGRESJE (node tools/... , exit code + linia wyniku; logi w pomiary-r3/logi/)
| test | baza d12fdc95e | kandydat e219b9569 |
|---|---|---|
| battle-siege-machines-walls-mutation-test | OK 9/9 | OK 9/9 |
| battle-cavalry-melee-exception-mutation-test | OK 5 mutacji | OK 5 mutacji |
| battle-engagement-lock-asserts | exit 0 (cisza = brak bledow) | exit 0 |
| battle-autobatch-engaged-target-priority-test | OK 16 ziaren, wrongTarget 0 | OK 16 ziaren, wrongTarget 0 |
| battle-siege-nearby-units-join-test | PASS=14 FAIL=0 | PASS=14 FAIL=0 |

## (E) BRAMKI (kandydat e219b9569)
- tsc --noEmit: 1 blad, znany src/ui/eventViewport.ts(38,24) TS2488 (nie naprawiany).
- logic-test: LOGIC OK 213/213. research-test: PASSED 33 / FAILED 0. unit-replace-test: OK. combat-test: exit 0 (PASS). units-battle-rules-data-test: exit 0. tech-tree-test: exit 0.
- vite build --outDir /home/user/vb-sfix3/build-cand (poza repo i poza /tmp): exit 0.
- Mutacje testu: MA (straznik +8) wykryta (FAIL sondy static). M1 i M2 nie uruchamiane w tej rundzie (mamy juz MA jako dowod wykrywalnosci straznika; M1/M2 sa w tescie i nie zmienione).

## (F) _checkEnd
battleScene.ts:11151 `_checkEnd`. Linie 11157-11158 (`aliveA`, `aliveD`) i 11171 (po `_routWholeArmy`): strona przegrywa gdy wszyscy jej jednostki sa `dead`, `fadingOut` lub `routed`. Rozbici obroncy LICZA SIE jako wyeliminowani (zgodnie z Q130=A). Remis tylko przez limit rund (`_roundCapVerdict`, nietkniete).

## BLOKADY
- Brak technicznych. Uwagi do decyzji orkiestratora (nie blokuja PASS):
  1. Plik preset-entry (.ts/.html) jest poza wprost wymienionym allowlistem r3; decyzja orkiestratora.
  2. K4 kandydata: rundy 41-44 vs baza 62 (zmiana tempa, nie tylko wygrana).
  3. Pomiary: NIE ZMIERZONO (poza zakresem dispatchu r3): bitwa reczna (tryby manual), inne uklady muru, tryb AUTO w czasie rzeczywistym.
  4. Sonda zasiegu `siege-archers-advance-frozen` nie wykrywa MA (nie jest to jej zadanie).
- Tryb Operator: git checkout --detach e219b9569 wykonany przed zmianami (worktree wczesniej na 8490ea96e). node_modules w gra/ zainstalowane (npm ci --ignore-scripts).

## RUNDY
3/5 (Operator). Poprzednie: r1 (commit 34bbfac1b/043807809), r2 (dd13eaf2c/fceb38251, FAIL Evaluatora).

## NASTEPNY KROK
Evaluator (SONNET): zweryfikowac wyniki (tabela A, sonda static, MA kill) z pomiary-r3/tabela-r3.json i logi/; ocenic zmiane tempa K4 (41-44 vs 62) i decyzje o pliku preset-entry.

## DEPLOY/PUSH: NIE WYKONANO
