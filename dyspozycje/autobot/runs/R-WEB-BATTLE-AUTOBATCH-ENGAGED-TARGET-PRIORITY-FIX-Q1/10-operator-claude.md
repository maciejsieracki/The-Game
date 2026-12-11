STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-BATTLE-AUTOBATCH-ENGAGED-TARGET-PRIORITY-FIX-Q1
GOAL: w bitwie AUTO każdy cios jednostki związanej w zwarciu idzie w jej PIERWSZEGO wiążącego (USTALENIA Z7 / Q100=A), bez psucia wyjątków Z9/Z10/D2.
ZMIANY/COMMIT: baza ed46bfefe (detached). Commity: 064728001 (test czerwony na bazie) + commit poprawki z tym raportem (SHA w polu sha wyniku). Allowlista: gra/src/battle/battleScene.ts (tylko _resolveAutoBatchAttack, 4 linie), gra/tools/battle-autobatch-engaged-target-priority-test.cjs (nowy), dyspozycje/autobot/runs/R-WEB-BATTLE-AUTOBATCH-ENGAGED-TARGET-PRIORITY-FIX-Q1/10-operator-claude.md. Brak zmian w innych plikach gra/.

Poprawka: na początku `_resolveAutoBatchAttack` cel = pierwszy żywy wiążący w zasięgu 1 (`_liveEngagers` + `_canStrikeTargetFrom`, ta sama reguła co `_engagedLockStep`); gdy takiego nie ma, zostaje zamrożony cel jak dotąd. Reszta walidacji bez zmian.

## Krok 1 — odtworzenie i pomiar PRZED (ed46bfefe, S4b: Rydwan egipski:4 vs Wojownik tyrreński:14, AUTO, Równina, prędkość 8, max 240 s)

Metoda: istniejący runner gra/tools/battle-engagement-lock-run.cjs (Chromium, Vite), licznik stat.wrongTarget z battle-engagement-lock-entry. Surowe JSON poza repo (scratchpad).

| Ziarno | wrongTarget przed | rundy przed | żywi atk/def przed |
|---|---|---|---|
| 1 | 0 | 15 | 4/0 |
| 2 | 1 | 15 | 4/0 |
| 3 | 0 | 16 | 4/0 |
| 4 | 1 | 16 | 4/0 |
| 5 | 0 | 16 | 4/0 |
| 6 | 0 | 15 | 4/0 |
| 7 | 0 | 17 | 4/0 |
| 8 | 1 | 19 | 4/0 |
| 9 | 0 | 18 | 4/0 |
| 10 | 1 | 16 | 4/0 |
| 11 | 1 | 16 | 4/0 |
| 12 | 0 | 16 | 4/0 |
| 13 | 0 | 17 | 4/0 |
| 14 | 1 | 17 | 4/0 |
| 15 | 0 | 16 | 4/0 |
| 16 | 0 | 15 | 4/0 |

Razem: 6 z 16 walk z naruszeniem (ziarna 2, 4, 8, 10, 11, 14). Sprawdzenie stosu dla ziaren 2/4/8 zgodne z raportem S4b (cios z fali auto-batch, nie z LOCK_STEP). Ziarna 10/11 (def10 bije atk1, pierwszy wiążący atk3) i 14 (def0 bije atk0, pierwszy atk2) zlokalizowane przez nowy test; typu i stosu dla 10/11/14 NIE ZBADANO osobno.

## Krok 2 — test (gra/tools/battle-autobatch-engaged-target-priority-test.cjs, commit 064728001)

Asercja: wrongTarget == 0 na ziarnach 1–16, bez błędów strony, bitwa zakończona w limicie. Na bazie ed46bfefe: CZERWONY (FAIL 6: ziarna 2, 4, 8, 10, 11, 14; komunikaty „cel nie jest pierwszym wiazacym def0->atk0 (pierwszy atk2)” itd.).

## Krok 3 — poprawka i wynik PO (ta sama miara, ziarna 1–16)

Test: ZIELONY, 16/16 ziaren wrongTarget=0 (OK battle-autobatch-engaged-target-priority-test, 16 ziaren S4b). Wyniki po poprawce:

| Ziarno | wrongTarget przed → po | rundy przed → po | zwycięzca przed → po |
|---|---|---|---|
| 1 | 0 → 0 | 15 → 15 | atk (4 żywych) → atk |
| 2 | 1 → 0 | 15 → 14 | atk → atk |
| 3 | 0 → 0 | 16 → 16 | atk → atk |
| 4 | 1 → 0 | 16 → 14 | atk → atk |
| 5 | 0 → 0 | 16 → 16 | atk → atk |
| 6 | 0 → 0 | 15 → 15 | atk → atk |
| 7 | 0 → 0 | 17 → 17 | atk → atk |
| 8 | 1 → 0 | 19 → 19 | atk → atk |
| 9 | 0 → 0 | 18 → 18 | atk → atk |
| 10 | 1 → 0 | 16 → 16 | atk → atk |
| 11 | 1 → 0 | 16 → 15 | atk → atk |
| 12 | 0 → 0 | 16 → 16 | atk → atk |
| 13 | 0 → 0 | 17 → 17 | atk → atk |
| 14 | 1 → 0 | 17 → 18 | atk → atk |
| 15 | 0 → 0 | 16 → 16 | atk → atk |
| 16 | 0 → 0 | 15 → 15 | atk → atk |

Wniosek z tabeli: naruszenia 0/16; zwycięzca bez zmian (4 rydwany przeżywają, 0 obrońców) we wszystkich 16 walkach. Liczba rund zmienia się na 4 ziarnach (2, 4, 11, 14) o 1–2 rundy: to skutek zmienionego celu ciosu, nie zamierzona zmiana bilansu; NIE ZMIERZONO, czy zmiana rund jest bilansowo istotna (w S4b rydwany wygrywają 16/16 przed i po).

## Krok 4 — wyjątki i testy istniejące (zielone po poprawce, także na kandydacie)

- battle-engagement-lock-test.cjs (12 scenariuszy + 3 bitwy AUTO, w tym Z9/Z10/D2 i Q99/Q100): OK, violations 0 we wszystkich bitwach, wrongTarget 0, chariotBound 0, cavBound 0.
- battle-cavalry-melee-exception-test.cjs (7 bitew AUTO, konnica uderz-i-odskocz): OK (cavStrikes=42 cavHops=8 chariotStrikes=28 chariotHops=2).
- units-battle-rules-data-test.cjs: 76 pass / 0 fail.
- NIE ZMIERZONO na bazie: pełny zestaw battle-* (poza powyższymi) i bitwa ręczna (tryb ręczny: NIE ZMIERZONO, czy poprawka dotyka rozkazów ręcznych). S1–S4a, S3 NIE ZBADANE.

## Krok 5 — mutacja

Mutację zrealizowałem jako porównanie bazy i kandydata tym samym testem (ten sam plik testu, dwie wersje battleScene.ts): baza = czerwony (FAIL 6), kandydat = zielony (0/16). Osobnej kopii z „cofniętą poprawką” nie robiłem; bazowy stan jest tą mutacją.

## Krok 6 — bramki

- npx tsc --noEmit: jedyny błąd src/ui/eventViewport.ts(38,24) TS2488 (znany, poza zakresem, NIE naprawiany).
- node tools: logic-test, tech-tree-test, research-test, unit-replace-test, combat-test: exit 0. units-battle-rules-test NIE ISTNIEJE w repo (jest units-battle-rules-data-test: 76/0).
- vite build --outDir poza repo (scratchpad): OK, 15,2 s.
- npm ci --ignore-scripts w gra/: wykonane (node_modules nieśledzone, nie w commicie).

## Ryzyka i zastrzeżenia

- Poprawka dotyczy wszystkich jednostek w AUTO-batch, które mają żywego wiążącego w zasięgu 1, także strzelców (rzutów). Z zasady lock-step zwarta jednostka nie strzela, więc to spójne; nie zbadano skutków na S1–S4a i na scenariuszach z rzutami hybryd (B3 w toku).
- Gdy zamrożony cel był inny niż wiążący, a jednostka miała w zasięgu wiążącego, jednostka bije wiążącego zamiast przejść do `_resumeFullMoveLive` (dotyczy też sytuacji „cel padł”). To zamierzone (Q100), ale nie zmierzone poza S4b.
- Nie ruszałem Z9/Z10/D2 w kodzie; testy wyjątków zielone.

## Uwagi dla orkiestratora (poza zakresem, do decyzji)

- Dispatch: baza w nagłówku (ed46bfefe) zgodna z treścią DODATKU i z poleceniem; wykonano na ed46bfefe.
- Test S4b nie jest w allowliście dispatchu jako `*-entry.js`; nie dodawałem entry (runner istniejący).

RUNDY: 1/5
NASTĘPNY KROK: Evaluator: sprawdzić diff battleScene.ts (4 linie) i test; ewentualnie pomiar S1–S4a i bitwy ręcznej.
DEPLOY/PUSH: NIE WYKONANO
