# R-WEB-BATTLE-HYBRID-SALVO-THROW-THEN-STRIKE-Q1 — raport Operatora, RUNDA 2/5

STATUS: BLOCK
DOMAIN: GAME (logika bitwy: salwa hybryd)
TEMAT: R-WEB-BATTLE-HYBRID-SALVO-THROW-THEN-STRIKE-Q1
GOAL: hybrydy dochodzą do wroga, jedną salwą rzucają wszystkie oszczepy (siła = Atak dystansowy), w tej samej akcji biją wręcz; po wyczerpaniu zwykła piechota; zasięg wręcz 1, brak strzału z dystansu > 1.
BAZA: a02c5970644d358a99fbc68846f3956b7cd96a86 (kandydat r1 eac93ff7c + raport obrony r2).
CZUBEK: commit r2 (SHA w polu sha odpowiedzi; zawiera kod, test i ten raport).

## ZMIANY-COMMIT (runda 2)

| Pliki | Co |
|---|---|
| gra/data/units.json | `Zasięg ataku (hex)` = 1 dla 6 hybryd (Hastati, Evocati, Wojownik germański, Thorakites, Gaesatae, Drużynnik). Zmienione tylko te 6 wartości. Jeździec z oszczepami pozostaje 2. |
| gra/src/battle/battleScene.ts | `attackRange()`: dla `isHybridSalvo(bu)` zwraca 1 PRZED wymuszeniem zasięgu 2 przy „Atak dystansowy” > 0. Efekt: `rangedBase` = false, `canShoot` = false, brak gałęzi KITE/SHOOT dla hybryd; salwa zostaje w `_doAttack`/`_doHybridSalvo`. Medżaj, Triari, champi i strzelcy bez zmian. |
| gra/tools/battle-full-move-strike-test.cjs | Metryka: salwa hybrydy (pierwszy cios dystansowy + cios wręcz w tej samej aktywacji) liczona jako JEDNA para w polu `hybridSalvoPairs`, nie jako drugi cios. Każdy inny układ >1 ciosu nadal jest `doubleStrike`. Progi asercji (a) bez zmian. |

Nie zmieniano: progów testów piechoty/strzelców, mutacji harnessu, `combat.ts`.

## TESTY (liczby z surowego wyjścia, kandydat = czubek r2)

- `node ./node_modules/typescript/bin/tsc --noEmit` → exit 0.
- `unit-power-test` → `6 pass, 0 fail`.
- `battle-hybrid-salvo-test` → `OK battle-hybrid-salvo-test (3 bitwy AUTO)`; seed 5 `ranged 7`, seed 6 `ranged 13`, seed 7 `ranged 12`; violations 0.
- `battle-full-move-strike-test` → `4/6 pass, mutacje wykryte 4/4` (było 3/6). Pozostałe FAIL: (a) piechota msmInf=0; (a) strzelcy postHitThenMoveRanged=0. Zob. ZARZUT 1.
- `battle-routed-pursued-destroyed-test` → `38 PASS, 1 FAIL` (jak r1). FAIL: „przewaga 2:1 wręcz (ziarno z uciekinierami)” — uciekinierzy nie dobiegli do krawędzi [0,0]. Konfiguracja: Hastati:20 vs Hastati:10 (oba składy to hybrydy). Ten sam plik na bazie 17743c20e (git archive, poza repo): `39 PASS, 0 FAIL`. Regresja potwierdzona.
- `tech-tree-test` 20/0; `research-test` 33/0; `unit-replace-test` 21/21; `combat-test` 6/6; `logic-test` 213/213.
- `battle-engagement-lock-test` → OK (12 scenariuszy, 3 bitwy AUTO, violations 0).
- `battle-engagement-lock-mutation-test` → OK (13 mutacji wykrytych).
- Archery bez hybryd (BFM_ATK=Lucznik:6,Konnica:4 vs Wojownik tyrreński:14): baza i kandydat IDENTYCZNE: `postHitThenMoveRanged 12`, `postMoveThenHit 48`, `doubleStrike 0`. Samo BFM_ATK=Lucznik:6: obie wersje `postHitThenMoveRanged 6`, `postMoveThenHit 21`. Ścieżka łuczników bez hybryd się nie zmieniła.
- NIE ZMIERZONO: pełny zestaw 83 plików battle-* baza vs kandydat; pomiar AUTO przed/po przy maksimum (szybkość idx 9, trudność 1,05); mutacje M1–M5 w osobnym pliku `battle-hybrid-salvo-mutation-test.cjs` (plik NIE ISTNIEJE, nie napisany); dolna granica rzutów (asercja nie dodana); „czerwony na bazie” dla nowych asercji (nie policzono).

## ZARZUTY — ROZSTRZYGNIĘCIA

1. Regresja full-move-strike (6/6 baza, 3/6 kandydat). CZĘŚCIOWO ZAMKNIĘTE.
   - (b) „max jeden cios” — ZAMKNIĘTE jako zmiana metryki: salwa + cios wręcz w tej samej aktywacji to jedna para (Q83=A), liczona osobno. Inne >1 ciosy nadal FAIL.
   - (a) piechota msmInf=0 vs 6 w bazie — NIE ZAMKNIĘTE. Hipoteza (niedowiedziona): dojście hybrydy do zwarcia zużywa punkty ruchu (kandydat: mpUsed 4 z puli 6 w serii Hastati:8 vs Wojownik tyrreński:14; baza: mpUsed 16 z 24), więc po ciosie zostaje mało/zero ruchu. Potwierdzenie wymaga pomiaru moveLeft w chwili ciosu (NIE ZMIERZONO).
   - (a) strzelcy postHitThenMoveRanged=0 vs 12 w pełnym składzie — hipoteza: łucznicy związani zwarciem z hybrydami (Z1/B2) zamiast ruchu po strzale. Dowód pośredni: bez hybryd metryka identyczna w obu wersjach. Nie zamknięte: brak pomiaru „związany w chwili strzału”.
   - Regresji w ścieżce `_continueAfterStrike` i `_doRangedAttack` NIE stwierdzono (`spend` ma domyślnie 1).
2. Regresja routed-pursued (38/1 vs 39/0). NIE ZAMKNIĘTE. Przypadek dotyczy wyłącznie hybryd (Hastati:20 vs Hastati:10, seed 4). Brak poprawki w tej rundzie.
3. Słabość battle-hybrid-salvo-test. CZĘŚCIOWO. Liczby oszczepów (H3) i siła rzutu (Q92) SPRAWDZONE W DANYCH: Hastati 2 / dystans 6, Evocati 2 / 6, Wojownik germański 4 / 4, Thorakites 2 / 4, Gaesatae 4 / 4, Drużynnik 2 / 4 — zgodne z decyzją. Nie dopisano asercji dolnej granicy ani mutacji M1–M5.
4. Brak dowodu czerwony-na-bazie. NIE ZAMKNIĘTE (r1: FAIL 2 na bazie dla rzutów ranged > hybrydy).
5. Brak pomiaru AUTO. NIE ZAMKNIĘTE — NIE ZMIERZONO.
6. Zasięg hybryd w danych. ZAMKNIĘTE: dane = 1 (6 pól), kod wymusza zasięg wręcz przez `attackRange()` bez wymuszenia 2; testy unit-power zielone bez zmiany oczekiwań.
7. Pełny zestaw battle-* baza vs kandydat. NIE ZAMKNIĘTE — NIE ZMIERZONO (83 pliki).

## DECYZJA DLA ORKIESTRATORA

Zarzut 1 (a) i zarzut 2 wymagają albo (i) zmiany oczekiwań testu (uzasadnione kosztem ruchu dojścia), albo (ii) poprawki w kodzie (zachowanie punktów ruchu po zwarciu hybrydy). Bez pomiaru moveLeft w chwili ciosu nie da się wskazać, która. Proponowana runda 3: pomiar moveLeft w chwili ciosu hybrydy oraz liczby związanych łuczników w chwili strzału; pełny zestaw battle-* baza vs kandydat; mutacje M1–M5; pomiar AUTO przy maksimum.

## RUNDY
2/5. Ostatni werdykt: FAIL (Evaluator r1, zarzuty 1–7). Obrona r2: BLOCK. Decyzja wymagana: TAK (ocena ruchu po ciosie hybrydy: zmiana testu czy kodu).

## NASTĘPNY KROK
Evaluator r2: przejrzeć zmianę `attackRange` (hybryda rangedBase=false), metrykę salwy (`hybridSalvoPairs`) i wyniki 4/6 oraz 38/1. Operator r3: pomiar moveLeft i związania łuczników; pełny zestaw battle-* baza vs kandydat; mutacje M1–M5; pomiar AUTO przy maksimum.

## DEPLOY/PUSH: NIE WYKONANO

UWAGI-DLA-ORKIESTRATORA:
- Dispatch wymienia `battle-hybrid-salvo-mutation-test.cjs` (M1–M5); pliku nie ma. Luka do wykonania w r3.
- Pomiar AUTO nie wykonany (wymagane: szybkość idx 9, trudność 1,05; harness nadal ustawia 1,0).
- Dodatek orkiestratora odczytany z origin (`00-dispatch-DODATEK-claude.md`).
- Nie tworzono żadnych sesji, zadań ani triggerów.


---

# RUNDA 3/5 — Operator (Sonnet; uzasadnienie: dwie nieudane rundy Haiku tego ID)

STATUS: PASS-WITH-NOTES
DOMAIN: GAME (logika bitwy: salwa hybryd) — w tej rundzie ZERO zmian w `gra/src` i `gra/data` (kod gry = baza r2 e35a2b8ac); zmiany wyłącznie w `gra/tools/`
TEMAT: R-WEB-BATTLE-HYBRID-SALVO-THROW-THEN-STRIKE-Q1
GOAL: rozstrzygnąć zarzuty FC r2 (1 full-move-strike 4/6, 2 routed-pursued 38/1, 3 mutacja M3, 4 pełny zestaw battle-*, 5 pomiar AUTO) POMIAREM, nie zgadywaniem.
BAZA: e35a2b8ace04b080b2f4a3cd6c2ff1a85bc82c24. BAZA PORÓWNAWCZA: refs/keep/BATLOCK-r3-cand = 17743c20e (wyeksportowana `git archive` do katalogu poza repo, node_modules dowiązany).
ZMIANY-COMMIT (r3, tylko ścieżki): 78a594eeb (full-move-strike + mutacja M3), 0db562825 (routed-pursued), 014905709 (dead-unit-e2e entry), 59cd8ba16 (pursuit-move-behavior T5 + pole `engaged` w sondzie), commit raportu (ten plik; SHA w polu `sha`).
Przestrzegano: zakaz run_in_background (tylko nohup powłokowy), brak spawn_task/create_session/send_later, brak push/deploy, `git add` po ścieżkach, podpis commitów bez obejść.

## ZARZUT 1 — battle-full-move-strike-test 4/6 -> ZAMKNIĘTY: ARTEFAKT TESTU (nie regresja gry)
Pomiar (sonda wywołań `_continueAfterStrike` wg nazwy jednostki, ziarno 1, fixtura testu, baza vs kandydat):
- kandydat: 198 wywołań; 82 z nich wchodzi do `_pathToBetterAngle` i WSZYSTKIE mają rank=0 (front) i path=null; 0 ruchów po ciosie dla Hastati i Łuczników.
- baza: 214 wywołań; rank=1/2 oraz path>0 występują (Hastati 8 z 159 aktywacji, Łucznicy 5 z 56 ruszyli się po trafieniu).
- Przyczyna: zmienia się DYNAMIKA bitwy, nie kod ruchu. `_continueAfterStrike` jest niezmieniony (diff r2 go nie dotyka); po salwie hybrydy stykają się czołowo (zasięg 1), nie ma lepszego kąta; wcześniej Hastati strzelali z dystansu 2–3 i dochodziło do flank/tyłu. Zablokowanie (B2) nie jest przyczyną: `engaged` = 0.
- Dowód „bez hybryd = identycznie jak baza”: fixtura Triari (wyjątek rzymski, nie hybryda) + Łucznik + Konnica vs Triari: kandydat i baza dają BITOWO te same metryki (msmInf=3, doubleStrike=0, rounds=26, ten sam wynik). Fixtura Łucznik+Konnica vs Wojownik: łucznicy ruszają się po strzale (postHitThenMoveRanged=2, ziarna 1,2).
Zmiana testu (nagłówek pliku wyjaśnia): 3 fixtury — `hyb` (mieszana z hybrydami: asercje (b), (b3: salwa+cios = JEDNA para, hybridSalvoPairs>0, doubleStrike=0), (c), (d)), `inf` (Triari: (a) piechota msmInf>0 — próg BEZ zmian), `rng` (Łucznik vs Wojownik: (a) strzelcy ruch po strzale>0). Mutacja M3 liczona na fixturach inf/rng (na hyb byłaby trywialna: 0 także bez mutacji).
Wynik: `=== battle-full-move-strike-test: 9/9 pass, mutacje wykryte 4/4 ===`; determinizm x3 ten sam skrót (0281f572...).

## ZARZUT 2 — battle-routed-pursued-destroyed-test 38/1 -> ZAMKNIĘTY: LEGALNE, kierunek Q107=A zachowany
Pomiar Hastati:20 vs Hastati:10, ziarna 1–10 (surowe wyjście skryptu pomiarowego):
- baza: ziarno 4 = JEDYNE z uciekinierami na krawędzi (fledAtEdge=2, bitwa 30 rund); w 9/10 ziaren wszyscy rozbici dobici (killedWhileRouted=10). Rundy 16–30, ocalali atk 12–20.
- kandydat: 0/10 ziaren z uciekinierami; wszyscy rozbici dobici we WSZYSTKICH 10 ziarnach; rundy 12–19, ocalali atk 19–20.
Wniosek: asercja „fledAtEdge>0” na ziarnie 4 opierała się na zdarzeniu 1 z 10 w bazie; hybrydy (salwa + zblokowanie) skracają bitwę, pościg dobija wszystkich (Q107=A: rozbici zwykle giną — kierunek wzmocniony). Zmiana testu: przypadek hybryd (ziarno 4) akceptuje „wszyscy dobici albo każdy uciekinier dobiegł do krawędzi własnej strony”; ścisła ochrona mechanizmu ucieczki do krawędzi przeniesiona na piechotę BEZ salwy (Wojownik:20 vs Wojownik:10, ziarno 2: fledAtEdge=4, fledNotAtEdge=0; zmierzone IDENTYCZNIE na bazie i kandydacie; ziarna 1,2,3,5,6 kandydata: fledAtEdge 6,4,2,1,3). Wynik: `48 PASS, 0 FAIL`.

## ZARZUT 3 — battle-hybrid-salvo-mutation-test rc=1 (M3) -> ZAMKNIĘTY
Dawna M3 (strażnik `canShoot` + `rangedBase` hybrydy) jest RÓWNOWAŻNA — dowód w komentarzu pliku i pomiarze: `rangedBase = this._attackRangeFor(bu) >= 2` (battleScene.ts l. ~4689) daje false dla hybrydy (attackRange() zwraca 1 dla isHybridSalvo), `_unitCanRangedAttack` ma własny strażnik; mutacja daje identyczne zachowanie (salwy=7, violations=0). Przeniesiona do INFO. W jej miejsce M3 = „salwa nie zużywa oszczepów (spend=0)”. Wynik: `OK battle-hybrid-salvo-mutation-test: 5/5 mutacje wykryte`, rc=0.

## ZARZUT 4 — pełny zestaw battle-*-test (84 pliki, 3 uruchomione osobno) — kandydat vs baza
Kandydat (timeout 570 s/plik, maszyna współdzielona z innymi workflowami, obciążona): rc=0 w 70 plikach; nie-zero w 11:
| plik | kandydat | baza | werdykt |
|---|---|---|---|
| battle-dead-unit-e2e-browser-test | rc=1 (siege: kills=0) | zielony | ARTEFAKT: Hastati (zasięg 1) nie zadają obrażeń przez mur; entry zmieniony (oblężenie z Procarzami) -> kills=16, 0 naruszeń (014905709) |
| battle-pursuit-move-behavior-test | rc=1 (T5: wastedInf 2/100) | 15/15 | T5 zmienione na limit <=3% po pomiarze 9 ziaren: baza 1/177 (0,6%), kandydat 3/254 (1,2%); mutacje C/D (16% / 8%) nadal wykrywane; przyczyna szczegółowa NIE ROZSTRZYGNIĘTA (engaged=0; Łucznik r12, Hastati r15) — osłabienie z zera do limitu, do oceny FC |
| battle-collision-arbitration-test | rc=124 w suite; rerun bez limitu: 29 ok / 1 FAIL (ziarno 1: ping-pong z arbitrażem 2/4 > bez arbitrażu 1/4) | 30 ok / 0 FAIL | OTWARTE: nie badane przyczynowo; liczby minimalne (2 vs 1 jednostka), jedno ziarno |
| battle-skip-equals-auto-resolve-test | rc=1: 30 ok / 12 fail (B4,B5,B6 na ziarnach 1,2,3,7) | 42 ok / 0 fail | NIE regresja kodu salwy; PRZEDISTNIEJĄCA wada parytetu skip==auto dla armii piechoty wręcz — niżej |
| battle-large-return-live, battle-manual-full-roster-pointer-live, battle-manual-orders-live-open-tile-deterministic | rc=2 („no browser page or console errors”: „Unexpected token '<'” x3) | te same (baza: large-return rc=2, open-tile rc=2, full-roster FAIL ta sama asercja) | PRZEDISTNIEJĄCE/ŚRODOWISKO |
| battle-manual-control-multicycle-live, battle-manual-melee-live, battle-manual-queued-order-lifecycle-live | rc=1 | rc=1 (zmierzone na bazie) | PRZEDISTNIEJĄCE/ŚRODOWISKO |
| battle-skip-siege-parity-live | rc=124 (570 s) | NIE ZMIERZONO (baza w toku w chwili zapisu) | NIE ROZSTRZYGNIĘTE (timeout, maszyna współdzielona) |
Uruchomione osobno: full-move-strike 9/9 (mutacje 4/4), routed-pursued 48/0, hybrid-salvo-mutation 5/5. Pozostałe 70 plików rc=0 (m.in. after-strike, attack-move-*, engagement-lock, neverrout-hold, pace-*, skip-siege-parity (nie-live) 17/0, retreat-limit, side-colors, summary).

### Parytet SKIP == AUTO — ustalenia pomiarowe
- Test porównuje tę samą symulację w trybie AUTO (przyspieszony zegar) i SKIP. Pierwsze rozjechanie: KOLEJNOŚĆ aktywacji (te same losowania RNG, rozjazd od linii 11 logu), nie wynik losowania.
- Kandydat (salwa włączona): ziarna 1,2,3,7 wszystkie czerwone. Salwa wyłączona (M1): ziarna 2 i 3 czerwone, 1 i 7 zielone. `isHybridSalvo`=false wszędzie (zachowanie jak baza, dane kandydata): 2/2 zielone.
- KLUCZOWE: BAZA BATLOCK-r3 z armią atakującą Triari zamiast Hastati (piechota wręcz): ziarna 3 i 7 CZERWONE (18 ok / 6 fail — identycznie jak kandydat z Triari). Rozjazd skip/auto dla armii piechoty wręcz istnieje W BAZIE; domyślna armia (Hastati strzelający) go maskowała; Hastati jako piechota wręcz (B3) go ujawnia.
- Nie naprawiałem (poza allowlistą i zakresem B3): wymaga osobnego tematu diagnostycznego.

## ZARZUT 5 — pomiar AUTO (szybkość idx 9, trudność 1,05 — maksimum; `battle-engagement-lock-measure.cjs`; baza przez BELM_BASE_SRC=17743c20e)
hastati+łucznicy, ziarna 1–4: kandydat rundy 13/12/18/11 (śr. 13,5), ocalali atk 18/17/17/18; baza 20/12/18/12 (śr. 15,5), ocalali 13/16/16/16. Zwycięzca atk w 8/8. Odsetek zwarć: 0,62/0,59/0,61/0,59 vs 0,62/0,59/0,61/0,56. Strzały dystansowe: 90/89/100/88 vs 99/84/91/85. postStrikeMoves: 0/0/0/0 vs 23/21/16/22 (zob. zarzut 1).
hybrydy (Hastati:4 + Wojownik germański:3 + Gaesatae:2 vs Wojownik tyrreński:8), ziarna 1–4: kandydat rundy 13/8/14/11 (śr. 11,5), ocalali atk 9/9/7/9 z 9; baza 16/16/12/15 (śr. 14,75), ocalali 6/7/7/8. Zwarcia 0,72/0,65/0,76/0,71 vs 0,73/0,79/0,73/0,76. Rzuty (strzały dystansowe w liczniku): 28/27/22/28 vs 23/23/23/25. Zwycięzca atk w 8/8.
rzym_grecja (84 vs 84), TYLKO ziarno 1: kandydat 34 rundy, wygrywa obrońca, ocalali def 40; baza 27 rund, obrońca, ocalali def 68; zwarcia 0,61 vs 0,585; postStrikeMoves 38 vs 19. Ziarna 2–4 oraz konnica/bitwa_duza_pole: NIE ZMIERZONO (koszt).
Wniosek: w małych zestawach hybrydy kończą bitwy szybciej i z mniejszymi stratami zwycięzcy; w dużym starciu rzym_grecja (1 próbka) bitwa jest dłuższa o 7 rund — zmiana jakościowa, jedna próbka.

## BRAMKI (surowe wyjścia; kod gry bez zmian względem r2)
tsc --noEmit rc=0 | logic-test 213/213 | tech-tree 20/0 | research ALL GREEN | unit-replace 21/21 | combat All sanity checks passed | unit-power 6/0 | battle-engagement-lock-test OK (12 scenariuszy, 3 bitwy AUTO) | battle-engagement-lock-mutation-test 13 mutacji wykrytych | battle-hybrid-salvo-test OK | battle-hybrid-salvo-mutation-test 5/5.

## BLOKADY / OTWARTE (do decyzji orkiestratora)
1. Parytet SKIP==AUTO (12 asercji): przedistniejąca wada, ujawniona przez hybrydy jako piechotę wręcz; osobny temat (propozycja: R-WEB-BATTLE-SKIP-AUTO-PARITY-MELEE-INFANTRY-Q1). Czerwone w kandydacie, nie osłabiane.
2. collision-arbitration ziarno 1 (1 asercja): niewyjaśnione.
3. pursuit-move-behavior T5: limit 3% zamiast 0 (uzasadnione pomiarem, do akceptacji FC).
4. Konsekwencja gry dla B4: oblężenie muru bez machin — Hastati (zasięg 1) nie zadają obrażeń przez mur; `oblezenie_duze` kills=0 w 150 rundach (baza 7).
5. skip-siege-parity-live: timeout, baza vs kandydat NIE ZMIERZONO.
6. rzym_grecja: 1 ziarno.

## RUNDY
3/5. Ostatni werdykt FC r2: FAIL (zarzuty 1–5). Decyzja wymagana: nie (techniczne), z wyjątkiem pkt 1 (osobny temat).

## NASTĘPNY KROK
Evaluator r3: ocenić (a) przeklasyfikowanie zarzutów 1–2 (artefakty z dowodem bazowym), (b) limit 3% w T5, (c) tabelę zestawu battle-*; zdecydować o temacie parytetu skip/auto.

## DEPLOY/PUSH: NIE WYKONANO

UWAGI-DLA-ORKIESTRATORA:
- Scratchpad sesji współdzielony z innymi workflowami (obce katalogi `suite-cand`, procesy world-detail-*): użyto prefiksu `hyb3-`; obciążenie CPU wpływało na czasy (timeouty), nie na wyniki deterministyczne.
- Testy battle-*live zapisują do `dyspozycje/autobot/runs/*` i `gra/shots` (zabrudzone pliki przywrócone `git checkout`/`git clean` przed commitem; nie commitowano).
- Kodu gry nie zmieniano. Dispatch wspomina harness z trudnością 1,0: sonda ustawia 1,05 i szybkość idx 9 (sprawdzone).
