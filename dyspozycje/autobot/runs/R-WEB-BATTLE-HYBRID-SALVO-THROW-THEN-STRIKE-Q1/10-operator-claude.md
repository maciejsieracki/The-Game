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
