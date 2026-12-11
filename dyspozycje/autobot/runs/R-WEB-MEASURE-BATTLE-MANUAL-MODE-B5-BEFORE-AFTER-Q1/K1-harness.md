# K1 — harness pomiaru bitwy ręcznej (B5 przed/po)

Zero zmian w `gra/` i w testach repo. Kopie poza repo: `/home/user/vb-bmq1-base/gra` (baza 1a571aee1,
rozpakowana przez `git archive`) i `/home/user/vb-bmq1-cand/gra` (kandydat ed46bfefe, kopia worktree).
Zależności: `npm ci --ignore-scripts` w kopii kandydata; baza używa tego samego `node_modules` (dowiązanie).

## Pliki (allowlista: ten katalog)
- `pomiary/bm-entry.ts` + `bm-entry.html` — strona przeglądarki: jedna bitwa `BattleScene` (preset `maly`,
  składy z query), ziarno `Math.random` i `_combatRng`, start przez `_endDeployPhase` + `_kickoffBattleTurn`
  (ta sama ścieżka co repro `battle-manual-orders-full-move-repro-browser-entry.ts`).
- `pomiary/bm-measure.cjs` — runner Playwright (Chromium headless, `--no-sandbox --disable-gpu`), MAKS. 1 strona naraz.
- `pomiary/bm-run.sh` — kopiuje entry + runner do `tools/` KOPII (odmowa dla ścieżek spoza `/home/user/vb-bmq1-*/gra`).
- `pomiary/bm-sweep.sh` — dokładna kolejność przebiegów (wyniki w `/home/user/vb-bmq1-out/*.json`, poza repo).

## Rozkazy gracza (tryb RĘCZNY, strona atk)
- `move`: każda jednostka atk dostaje raz rozkaz „marsz 6 kolumn do przodu” (kierunek ku środkowi wroga).
- `attack`: każda jednostka atk dostaje rozkaz „atak na najbliższego żywego wroga” i powtarza go, gdy cel zginie.
- Rozkazy są wydawane w `_beginTurn` (przed każdą turą), tak jak w repro. Liczba rozkazów = `playerOrders` w wyniku.

## Strona komputera (def) — dwa warianty, JAWNIE rozdzielone
- `shim=0` — produkcyjna ścieżka bieżącego kodu bez obejścia. Na kandydacie (B5) komputer gra jak w AUTO.
  Na bazie komputer w RĘCZNYM nie wykonuje aktywacji doktryny (zmierzone w repro: tura nie domyka się), więc
  `shim=0` na bazie = stall do limitu tur (pokazany przez przebieg `base-shim0`, ziarna 1–2).
- `shim=1` — tylko na bazie: strona def aktywowana jak AUTO w `_activateUnit` (ten sam wzorzec co w repro).
  To jest odpowiednik zachowania B5 po stronie komputera, potrzebny, by bitwa bazowa się zakończyła.
  Różnica wyników shim=1 (baza) vs shim=0 (kandydat) jest więc mieszaniem dwóch czynników: samej zmiany B5
  i sposobu obejścia. Dlatego raportowany jest też stall bazy i dokładnie ten wariant, który go wyjaśnia.

## Poziom maksymalny (ZASADA TESTOWANIA)
- [R4 — KOREKTA: ten opis dotyczy harnessu r1/r2 (`bm`), NIE r3/r4 (`bm3`).] Prędkość r1/r2: `speedMul = 8`.
  Prędkość r3/r4 (`bm3`, `bm4`): `speedIdx = 9` (`_setSpeedIdx(9)` = 512×, indeks maksymalny suwaka); oba parametry
  to tempo zegara wirtualnego, nie logika walki. Wpływ mnożnika na wyniki: w r3 zmierzony tylko na ziarnie 1
  (speed 8×/trudność 1,0 vs indeks 9/1,05: 28 rund i 0 zabitych obrońców w obu; ciosy gracza 39 → 32). NIE ZMIERZONO na pozostałych ziarnach.
- Trudność AI: w r1/r2 NIE ustawiana (bitwa testowa nie przenosi poziomu trudności kampanii). W r3 i r4 ustawiana
  przez `BM_DIFF=1.05` = `attackerDifficultyCombatMult` = `defenderDifficultyCombatMult` = 1,05 (symetrycznie, mnożnik
  walki obu stron). Każdy rekord JSON z r3/r4 ma pole `diff` — to jest źródło prawdy dla poziomu.
- Składy: 6 ziaren × 2 składy (piechota lustro; piechota + łucznicy) × 2 tryby rozkazów.

## Bramki i wyniki
- Wyniki z surowego JSON (`rounds`, `result`, `playerOrders`, `strikesAtk/Def`, `atkAliveEnd/defAliveEnd`,
  `atkMoves/defMoves`, `timedOut`, `result.capped`). Cap tur = 30; `capped=true` = bitwa nieskończona w limicie.
- Smoke (kandydat, lustro, ziarno 1, move, shim=0): 9 tur do capu 8, 59 ciosów komputera, 0 ciosów gracza
  (rozkazy marszu nie zadają ciosów), 6 vs 6 jednostek przy końcu — dowód, że harness działa end-to-end.

## Dopisek r3 (Operator, obrona r2 → runda 3): pola harnessu z HP
- Każdy rekord JSON (`dowody/r2-*.json`) ma: `blows` (każdy cios: runda, strona, atakujący, cel, `ranged`, `hit`, `dmg`, `hpBefore`, `hpAfter`, `killed`), `attackLog` (wywołania ataku z `via`), `orders` (rozkazy wydane, `type` move/attack, runda), `endHp` (HP i stan każdej jednostki PO zakończeniu bitwy, nie snapshot), `playerOrders` (liczba rozkazów, także re-wydanych po zabiciu celu).
- Trafienie = cios z `dmg > 0`; chybienie = `hit: false, dmg: 0`. `strikesAtk` liczy wywołania, `blowsAtk` ciosy — w r2 różnią się (43 vs 39 na ziarnie 1 kandydata).
- Brak zmiany w kodzie harnessu w r3; dane powyżej są z przebiegów r2.

## Runda 3 (Operator SONNET 5.5): harness bm3 i poziom maksymalny
Kopie pomiarowe (poza repo i poza /tmp, usuwane po pracy): `/home/user/vb-manr3-{base,cand,b7,b7b5}/gra` = `git archive` commitow
1a571aee1 (baza PRZED), ed46bfefe (kandydat), ebfb05805 (B7 BEZ B5), ce03de1b3 (B7 Z B5); `node_modules` z `npm ci --ignore-scripts` w kopii kandydata
(dowiazanie w pozostalych). Zero zmian w `gra/` repo.

Pliki (pomiary/): `bm3-entry.ts/.html` (wejscie przegladarkowe), `bm3-measure.cjs` (runner Playwright, 1 strona naraz), `bm3-run.sh` (kopiuje
do `tools/` kopii; odmowa dla sciezek spoza `/home/user/vb-manr3-*/gra`), `bm3-stepA/A2/A3/B/C.sh` (dokladna kolejnosc przebiegow),
`bm3-trace.py`, `bm3-seq.py`, `bm3-table.py` (analiza).
Nowe w bm3 wzgledem bm (r2):
- `mode=auto` — kontrola AUTO: po `_endDeployPhase` ustawione `_manualMode=false`, brak rozkazow gracza, ta sama bitwa, te same skladniki i ziarna.
- `trace=1` — slad zdarzen z numerem kolejnosci `seq` (wspolnym dla ciosow i zdarzen): `act` (aktywacja jednostki, obu stron: pozycja, rozkaz, zapas ruchu,
  `struckRound`, rozbita?, HP), `ppo` (wejscie w `_performPlayerOrder`: adjacent, chain, `_fullMoveRuleActive`, `_meleeLatched`), `manualStrike`
  (wejscie w `_manualOrderStrike`), `move` (z lancuchem wywolan — zrodlo ruchu: rozkaz gracza vs `_fleeStep`). Blow: `roll` (wylosowane 0-100), `missPct`
  (z logu przy chybieniu), `dmg`, `hpBefore/After`, `killed`. attackLog (`bm3c`): `struckRoundAtEntry`, `fmr`, `latched`, `syncDone` (czy `done` wywolano synchronicznie = cios polkniety).
- `mut=nofmr` — MUTACJA hipotezy (tylko kopia, nie repo): `_fullMoveRuleActive` zwraca false dla jednostek gracza w trybie recznym (reszta bez zmian).
- `diff=1.05` — trudnosc symetryczna: `attackerDifficultyCombatMult = defenderDifficultyCombatMult = 1.05` (opcje konstruktora sceny; mnoznik walki obu stron).
- `speedIdx=9` — maksymalny indeks suwaka predkosci bitwy (`_setSpeedIdx(9)` => SPEED_STEPS[9] = 512x).

### Poziom maksymalny (ZASADA TESTOWANIA) — co uznano za maksimum
Predkosc: indeks 9 (512x). Trudnosc: mnoznik walki 1,05 dla obu stron symetrycznie (jak w B7-MAX). Zmierzone na kandydacie, ziarno 1, lustro, move:
speed 8x/trudnosc 1,0 = 28 rund, 0 zabitych obroncow; speedIdx 9/trudnosc 1,05 = 28 rund, 0 zabitych obroncow (wynik tej samej klasy, liczby szczegolowe sie roznia:
ciosy gracza 39 -> 32, obrazenia obroncy 214 -> 227). Wszystkie pomiary r3 wykonano na speedIdx 9 i trudnosc 1,05. Czas scianowy 1 bitwy recznej ok. 100-130 s, AUTO ok. 30 s
(renderer, nie logika, ogranicza tempo; indeks 9 nie przyspiesza ponad ok. 100 s).

### Wyniki r3 w jednym miejscu (szczegoly: 10-operator-claude.md, dowody/r3-*)
- Krok 1 (anomalia): BLAD GRY, nie artefakt harnessu. Dowod bezposredni (bm3c, `attackLog.syncDone`): 46 z 46 wywolan `_doAttack` z rozkazu gracza (ziarna 1 i 2, kandydat, rundy 1-4)
  wchodzi z `struckRound == roundNo` i `_fullMoveRuleActive == true` i konczy sie `done()` wywolanym synchronicznie = 0 ciosow. Z mutacja `nofmr`: 0 z 45 polknietych.
- Krok 2 (AUTO): `dowody/r3-B-auto-tabela.txt`. Krok 3 (B5): `dowody/r3-B5-efekt-parami.txt`, `dowody/r3-C-tabela.txt`. Krok 1d (poprawka): `dowody/r3-F-tabela.txt`. Tabela zbiorcza: `dowody/r3-k4-tabela.md`.
- Uwaga o wczesniejszych opisach w tym pliku (r2): zdanie "na bazie komputer w RECZNYM nie wykonuje aktywacji doktryny (tura nie domyka sie)" jest NIEPRECYZYJNE — w r3 `base-shim0`
  (dowody/base-shim0.json, r2) pokazuje, ze komputer na bazie bil (43-104 wywolan ataku obroncy) i bitwy sie toczyly do limitu tur; nie bylo zawieszenia tury. Roznica B5 jest miedzy
  "komputer gra wg ogolnej logiki jednostki" (bez B5) a "komputer gra wg doktryny jak w AUTO" (z B5); zmierzona w r3 (B7 bez B5 vs z B5).
