# R-WEB-BATTLE-SIEGE-ARCHERS-ADVANCE-WHEN-INFANTRY-FROZEN-FIX-Q1 — Operator (runda 1/5, HAIKU 5.5)

STATUS: PASS-WITH-NOTES
DOMAIN: GAME (zmiana kodu bitwy: bramka łuczników; BEZ deployu, BEZ push)
TEMAT: R-WEB-BATTLE-SIEGE-ARCHERS-ADVANCE-WHEN-INFANTRY-FROZEN-FIX-Q1
GOAL: łucznicy atakującego idą pod mur i strzelają, gdy piechota stoi zamrożona przez M2; szturm kończy się remisem po 150 rundach, chyba że padną wszyscy obrońcy (bez zmiany limitu i `_roundCapVerdict`).
ZMIANY/COMMIT: baza d12fdc95e (detach). Commit 34bbfac1b: `gra/src/battle/battleScene.ts` (bramka `_rangedFiringStepStaysBehindMelee`: piechota zamrożona przez `_siegeApproachRestricted` nie jest liczona jako linia; gdy nie ma żadnej innej linii, krok dozwolony), `gra/tools/battle-engagement-lock-entry.ts` (nowy scenariusz sondy `siege-archers-advance-frozen`, poza allowlistą dosłownie — tylko dopisek, reszta pliku bez zmian), `gra/tools/battle-siege-archers-advance-when-infantry-frozen-test.cjs` (nowy test). Brak zmian w limicie rund ani w `_roundCapVerdict`.

## Co zrobiono i czego NIE

- Patch P1 z SIEGESTALL r3 (`pomiary/r3/src/patch-P1.diff`) NIE jest dostępny w repo ani na dysku (gałęzie `autobot-wip/SIEGESTALL-r3` zawierają tylko raport FC; harness `pomiary/r3/src` i `r3-siege-entry` nie istnieją na żadnym dostępnym commicie ani w katalogach roboczych). Poprawkę napisałem od nowa wg opisu z dispatchu i raportu FC (`50-final-control-claude.md` pkt 3).
- Krok 1 (pomiar harnessu r3 PRZED/PO na ziarnach 1,3,5 i tabela rund/zwycięzcy/strzałów/strat) — NIE ZMIERZONO: brak harnessu r3 (patrz wyżej). Zamiast tego zmierzono sondę jednostkową (poniżej).
- Pełne bitwy K4 (z machinami) i pełny preset siege=1/atkhp=1/defhp=0.04 na 150 rund — NIE ZMIERZONO w tej rundzie.
- Mutacja i kontrola regresji na pełnym zestawie battle-* — wykonane częściowo (lista niżej).

## Odtworzenie zastoju (sonda jednostkowa, nie pełna bitwa)

Scenariusz: wall na kol. 40 (brama zamknięta, mur stoi), 3 piechoty atakującego (fixture FxMelee, doctrine aggressive) — jedna na kol. 36 w rzędzie R (linia strzelców), dwie daleko poza liniami; 3 łuczników atakującego (doctrine steady) na kol. 28 w rzędach R-1, R+1, R-2; łucznik obrońcy na murze (ammo 30). Zasięg Łucznika = 3 (odczyt z sondy). 8 rund aktywacji.

| wariant | kolumny łuczników (koniec) | strzały łuczników atakującego |
|---|---|---|
| baza d12fdc95e | 36, 36, 36 | 0 |
| poprawka 34bbfac1b | 38, 38, 39 | 15 |
| mutant (filtr zamrożonej piechoty usunięty) | 36, 36, 36 | 0 |

Diagnoza na bazie (sonda dbg): `_bestForwardStep` = wejście 37 odrzucone przez `_rangedFiringStepStaysBehindMelee(…,37)` = false, a `(…,36)` = true; po zmianie 37 = true. Potwierdza mechanizm z dispatchu (bramka za linią zamrożonej piechoty).

Uwaga: pierwsze dwa układy (piechota na kol. 38 i 35 w pełnej kolumnie 3 jednostek) NIE odtwarzały zastoju — strzelcy byli blokowani fizycznie przez piechotę (brak kroku `_bestForwardStep`), nie przez bramkę. Wybrany układ (jedna zamrożona jednostka na linii) jest czysty dla bramki.

## Testy

- `node tools/battle-siege-archers-advance-when-infantry-frozen-test.cjs` — baza (BEL_BASE_SRC = d12fdc95e): FAIL (0 strzałów, kol. 36) — CZERWONY; poprawka: PASS (2 zapytania, 15 strzałów); mutant: FAIL — CZERWONY po mutacji.
- Kopie do mutacji i bazy wykonane poza repo (`/home/user/vb-sfix-base`, `/home/user/vb-sfix-mut`), po pracy usunięte.
- `npx tsc --noEmit`: 1 błąd, przedistniejący `src/ui/eventViewport.ts(38,24) TS2488` (nie naprawiany). 0 nowych.
- Node: logic-test 213 PASS (exit 0), tech-tree-test 20/0, research-test 33/0, unit-replace-test OK, combat-test OK, units-battle-rules-data-test 76/0.
- Chromium (poprawka): battle-engagement-lock-test rc=0, battle-siege-machines-walls-test rc=0, battle-siege-nearby-units-join-test PASS=14/0, battle-cavalry-melee-exception-test rc=0, battle-autobatch-engaged-target-priority-test rc=0, battle-ranged-approach-regression-test rc=0, battle-neverrout-hold-test 67/0, battle-line-advance-uniform-test rc=0, battle-formation-rules-test rc=0, battle-hybrid-salvo-test rc=0, battle-skip-siege-parity-test pass=17/0, battle-ranged-mounted-doctrine-test rc=0.
- Nie uruchomiono: battle-siege-machines-walls-mutation-test, battle-cavalry-melee-exception-mutation-test, battle-engagement-lock-mutation-test, battle-skip-siege-parity-live-test, battle-retreat-limit-*, battle-*-live (Chromium, długie) — NIE ZMIERZONO w tej rundzie.
- Test `seed=3` daje identyczny wynik jak seed 1 (parametr `seed` nie zmienia tu przebiegu) — drugie zapytanie nie wnosi niezależnego dowodu.

## Ryzyka i uwagi dla FC

1. Dodany przypadek `allies.length === 0 → true`: gdy cała piechota atakującego jest zamrożona, strzelcy nie są już blokowani wcale (poza zwykłym `_bestForwardStep`). Zachowanie zgodne z intencją (nie ma linii do pilnowania), ale do oceny w pełnych bitwach (remis 150 vs wygrana).
2. Poprawka nie dowodzi wyniku bitwy (wygrana tylko przy padnięciu obrońców). To wymaga pomiaru pełnej bitwy z machinami/bez, czego nie zrobiłem.
3. Dispatch miał P1 jako gotowy diff z harnessem; tu jest własna implementacja wg opisu — FC powinien porównać z oryginalnym P1, jeśli zostanie odnaleziony.

BLOKADY: brak harnessu r3 (pomiar PRZED/PO na ziarnach 1,3,5, K4, pełne bitwy siege=1) — NIE ZMIERZONO.
RUNDY: 1/5
NASTĘPNY KROK: Evaluator (SONNET): zweryfikować 34bbfac1b (diff 3 plików), uruchomić test RED/GREEN; zlecić pełny pomiar bitew (siege=1, atkhp=1, defhp=0.04, ziarna 1,3,5) i K4 z machinami, zanim FC da PASS.
DEPLOY/PUSH: NIE WYKONANO
