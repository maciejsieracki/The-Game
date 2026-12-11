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
- Prędkość: `speedMul = 8` (mnożnik zegara wirtualnego ustawiany w harnessie, jak w repro/B7). Nie jest to
  suwak gry; suwak prędkości bitwy w grze ma indeks maksymalny 9 — NIE ZMIERZONO, czy wyniki (rundy, straty,
  zwycięzca) zależą od mnożnika; mnożnik nie zmienia logiki walki, tylko tempo zegara.
- Trudność AI (×1,05 symetrycznie z poprzedniej rundy) NIE jest w tym harnessie ustawiana: bitwa testowa
  nie przenosi poziomu trudności kampanii. NIE ZMIERZONO.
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
