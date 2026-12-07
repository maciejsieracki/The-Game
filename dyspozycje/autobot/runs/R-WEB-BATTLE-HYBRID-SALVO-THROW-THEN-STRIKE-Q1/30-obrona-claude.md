# R-WEB-BATTLE-HYBRID-SALVO-THROW-THEN-STRIKE-Q1 — obrona Operatora, runda 2

STATUS: BLOCK
DOMAIN: GAME
TEMAT: R-WEB-BATTLE-HYBRID-SALVO-THROW-THEN-STRIKE-Q1
GOAL: odpowiedzieć na zarzuty Evaluatora r1 (4aa158fcf) w logice salwy hybryd; kandydat = eac93ff7c.
ZMIANY/COMMIT: brak zmian w kodzie gry i w testach w tej rundzie. Commit obejmuje wyłącznie ten raport.
TESTY: patrz "Wyniki pomiarów" (liczby z surowego wyjścia).
BLOKADY: zarzuty 1, 2, 5, 6, 7 NIE ZAMKNIĘTE; zarzut 3 częściowo; zarzut 4 zmierzony częściowo.
RUNDY: 2/5. Ostatni werdykt: FAIL (Evaluator r1). Decyzja wymagana: TAK (zarzut 6).
NASTĘPNY KROK: patrz "Plan domknięcia".
DEPLOY/PUSH: NIE WYKONANO

## Odpowiedź na zarzuty

1. Regresja battle-full-move-strike-test (6/6 baza, 3/6 kandydat). PRZYJMUJĘ — potwierdzone na świeżym przebiegu.
   - Kandydat (eac93ff7c): `FAIL (a) piechota msmInf=0`; `FAIL (b) aktywacje z >1 ciosem: 114`; `FAIL (a) strzelcy postHitThenMoveRanged=0`. Mutacje 4/4 wykryte.
   - Baza (17743c20e, wyeksportowana przez git archive poza repo): 6/6 pass, `msmInf=6`, `postHitThenMoveRanged=12`, `doubleStrike=0`.
   - Rozbicie aktywacji po nazwie (3 ziarna, ATK Hastati:8,Lucznik:6,Konnica:4), kandydat vs baza: `Hastati/RM/noMv/post` 114 (salwa + cios, bez ruchu po ciosie); `Hastati/M/mvAfter/post` 0 vs 24; `Archer/R/mvAfter/post` 0 vs 12.
   - Część przyczyny: metryka klasyfikuje aktywację po PIERWSZYM trafieniu; hybryda zaczyna od salwy (ranged), więc jej cios wręcz nie trafia do kubełka „piechota”. To błąd metryki testu.
   - Przyczyna NIEDOWIEDZIONA: brak ruchu po ciosie u Hastati wręcz i łuczników. Może to być mniejsza liczba punktów ruchu po zmianie przebiegu bitwy, ale może też być regresja (np. `_continueAfterStrike` nie dostaje wrapowanego `done` z `_doHybridSalvo`). NIE ZBADANO do końca; traktuję jako możliwą regresję do zamknięcia przed FC.
   - Zarzut (b) „max jeden cios”: wg dispatchu Q83=A salwa i cios wręcz w jednej turze są zamierzone (ONE_STRIKE/_continueAfterStrike). Metryka liczy salwę jako cios. Wymaga jawnej reguły w teście (salwa hybrydy nie jest drugim ciosem), nie osłabienia. NIE WPROWADZONO w tej rundzie.

2. Regresja battle-routed-pursued-destroyed-test (38 PASS/1 FAIL vs 39/0). PRZYJMUJĘ — przyczyna nieznana, brak poprawki.

3. Słabość battle-hybrid-salvo-test. CZĘŚCIOWO PRZYJMUJĘ. Brak poprawki w tej rundzie (dolna granica, Q92, mutacje M1/M4). Do zrobienia.

4. Brak dowodu czerwony-na-bazie. PRZYJMUJĘ, zmierzone częściowo: test z kandydata uruchomiony na bazie daje FAIL 2 (ranged > hybryd, seed 5 i 6). Pełny zestaw asercji czerwony-na-bazie NIE zmierzony.

5. Brak pomiaru AUTO przed/po. PRZYJMUJĘ — NIE ZMIERZONO (harness nadal ustawia trudność 1,0 zamiast 1,05 z dispatchu).

6. Kryterium zasięgu 1 w danych hybryd. PRZYJMUJĘ jako DECYZJĘ DO ZAMKNIĘCIA. Dane: `Zasięg ataku (hex)` = 2 u Hastati, Evocati, Wojownik germański, Thorakites, Gaesatae, Drużynnik (units.json kandydata). Kod wymusza zasięg wręcz 1 przez `canShoot=false` (battleScene.ts ok. l. 1494, 12286), nie przez dane. Dispatch wymaga zasięgu wręcz 1; pole danych pochodzi z kandydatów danych — rozbieżność źródeł. Czy zostawić 2 w danych (kryterium zmienia się na „zasięg 1 przez logikę”), czy zmienić dane na 1 — decyzja orkiestratora.

7. Pełny zestaw battle-* baza vs kandydat niewykonany. PRZYJMUJĘ — NIE ZMIERZONO w tej rundzie (83 pliki). Zrobiono tylko 9 testów dotykających hybryd, zgodnie z listą Evaluatora, bez powtórki pełnego zestawu.

## Wyniki pomiarów (surowe wyjście)

- `node tools/battle-full-move-strike-test.cjs`, kandydat eac93ff7c: `=== battle-full-move-strike-test: 3/6 pass, mutacje wykryte 4/4 ===`
- Ta sama komenda, baza 17743c20e (git archive): `=== battle-full-move-strike-test: 6/6 pass, mutacje wykryte 4/4 ===`
- `node tools/battle-hybrid-salvo-test.cjs`:
  - kandydat eac93ff7c: `OK battle-hybrid-salvo-test (3 bitew AUTO)`; ranged 7 vs 7 hybryd (seed 5), 13 vs 13 (seed 6), 12 (seed 7, z Procarzem, warunek pominięty); violations 0.
  - baza 17743c20e (ten sam plik testu): `FAIL 2`: `seed=5: ranged 20 > hybryd 7`; `seed=6: ranged 46 > hybryd 13`; violations 0.
- Składy tylko-Hastati (BFM_ATK=Hastati:8, BFM_DEF=Hastati:14), kandydat vs baza: `preMoveThenHit 220 vs 205`, `preHitThenMove 4 vs 27`, `doubleStrike 130 vs 0`, `maxStrikesRanged 2 vs 1`; `firstContact` = null w obu, więc metryka zderzenia w tym składzie nie działa.

## Plan domknięcia (przed FC)

1. Zbadać brak ruchu po ciosie u Hastati i łuczników (zarzut 1): czy `_doHybridSalvo` przekazuje wrapowany `done` (`_continueAfterStrike`) po `_doMeleeAttack`; czy `moveLeft` jest zerowane przez dojście do wroga.
2. Metryka testu: salwa hybrydy jako osobny kubełek (ranged + następujący cios wręcz w tej samej aktywacji); asercja „max 1 cios” z jawnym wyjątkiem tej pary.
3. Dolna granica (rzuty >= hybrydy w zwarciu) oraz mutacje M1 (no_salvo) i M4 (brak _doMeleeAttack po salwie) w battle-hybrid-salvo-test.
4. Zarzut 2 (routed-pursued): zbadać po poprawce zarzutu 1.
5. Pomiar AUTO przed/po przy maksimum (trudność 1,05, szybkość idx 9) po poprawce harnessu.
6. Decyzja orkiestratora o zasięgu hybryd w danych (zarzut 6).

## UWAGI-DLA-ORKIESTRATORA

- Dodatek orkiestratora `00-dispatch-DODATEK-claude.md` nadal NIE istnieje w `origin/claude/sprawdzenie-funkcjonalnosci-ek4ra0` (sprawdzone w tej rundzie).
- W worktree zainstalowano `gra/node_modules` (`npm ci --ignore-scripts`). Katalog bazowy 17743c20e w scratchpadzie (git archive) do pomiaru; do usunięcia przy sprzątaniu.
- Nie tworzono żadnych sesji ani zadań.
