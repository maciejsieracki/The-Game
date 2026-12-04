# R-WEB-AI-WAR-NO-ATTACK-AFTER-T3-DIAG-Q1 — obrona Operatora (runda 3/5, odpowiedź na raport Evaluatora d3de24406)

STATUS: BLOCK (werdykt nadal nierozstrzygnięty; 7/7 zarzutów PRZYJĘTYCH; w tej rundzie NIE wprowadzono poprawek kodu ani pomiarów na żywo — zob. BLOKADY)
DOMAIN: GAME (diagnoza)
TEMAT: R-WEB-AI-WAR-NO-ATTACK-AFTER-T3-DIAG-Q1
BAZA/KANDYDAT: 17f5f6be5 (tip r3 Operatora, rewizja 4 commitów; gra/src identyczne z bazą a88a3be39)
GOAL: rozstrzygnąć, czy AI nie przejmuje PUSTEJ stolicy gracza (błąd gry), czy to zamierzone.

## ZMIANY/COMMIT

Ta obrona nie zmienia kodu gry ani harnessu. Zmienia tylko ten raport:
- `dyspozycje/autobot/runs/R-WEB-AI-WAR-NO-ATTACK-AFTER-T3-DIAG-Q1/30-obrona-claude.md`

Stan git sprawdzony (`git diff --stat a88a3be39 17f5f6be5`): zmienione są wyłącznie `gra/tools/ai-war-noattack-diag-live.cjs`, `gra/tools/ai-war-noattack-r3-patch-bundle.cjs`, dane `data/r3-*.json` i raport `10-operator-claude-r3.md`. Zero zmian w `gra/src` i `gra/data`. Próbna naprawa (07cd17e72) została cofnięta commitem e81f71048 i nie jest w tipie.

## ODPOWIEDZI NA ZARZUTY

1. Brak binarnego werdyktu błąd/zamierzone — PRZYJMUJĘ. Raport r3 sam zawiera „BLOCK / częściowy”. Werdyktu nie wystawiam, bo przyczyna nieemitowania rozkazu przejęcia (ziarno 4242, T5) nie jest zmierzona. Nie zmieniam statusu na PASS.

2. Kontrola „gracz wchodzący w puste miasto AI” niezmierzona — PRZYJMUJĘ. Potwierdzam: w r3 nie wykonano pomiaru na żywo. Parytet gracz/AI wynika tylko z lektury kodu: wejście ruchem gracza uruchamia `tryAutoCaptureEmptyCityAt` (`gra/src/main.ts:16572`, `:50128`, `:50644`), a rozkaz AI z gałęzi 4b przechodzi przez tę samą funkcję (`ai.ts:4736-4750`, wykonanie `main.ts:48833-48875`). To jest hipoteza do sprawdzenia, nie dowód. NIE ZMIERZONO.

3. Pokrycie tur niepełne — PRZYJMUJĘ. Sprawdzone w danych:
   - `data/r3-scen-4242-base.json`: wiersze T1–T8 zawierają `capOwner`/`meCities`; wiersz T9 nie ma pól `capOwner`/`meCities` (tylko `aiTotal`, `meTotal`, `aiNear`, `meNear`, `hpDrops`). T10–T12 nie zmierzono.
   - `data/r3-scen-777-base.json`: pole `ok: false`; wiersz T6 ma `capOwner: 1`, `meCities: 0` (gameOver). Okno po T6 niezmierzone.
   - Kontrola naturalna ≥20 tur z wojną nie została powtórzona w r3.

4. Mechanizm przesunięcia jednostki AI z heksu stolicy niewyjaśniony — PRZYJMUJĘ. Dane: w T4 jednostka AI atakuje z heksu (60,38); w T5 (start) jest na (60,38) wg zrzutu, a w chwili `decideAITurn` na (61,38). Nie wyjaśniono (a) przesunięcia między zrzutem a fazą AI, (b) rozbieżności 28 `aiCmds` i 27 `execLog` w T5 — nie wskazano, które wpisy dotyczą jednostek przy stolicy. Gałąź w `ai.ts` nie została zidentyfikowana. Wskazówka do następnej rundy (NIE ZWERYFIKOWANA): gałąź 4b (`ai.ts:4736-4750`) emituje `move` z `targetCityId` tylko dla `adjacentEnemyCity` z listy `engageableEnemyCities` / `forcedWarTargetCities` (`ai.ts:4736-4744`). Jeśli miasto nie jest na tej liście (filtr `aiCanEngageOwner`), rozkaz bez `targetCityId` jest zgodny z kodem. To wymaga sprawdzenia, nie jest wnioskiem.

5. Wyniki bramek dotyczą kodu z naprawą próbną — PRZYJMUJĘ. Potwierdzam: bramki z r3 (tsc, logic 213, tech-tree 20, research 33, unit-replace 21, combat 6, unit-power 6, ai-test 297, ai-zdobycie-miasta-adiacencja 96, ai-city-capture-integration 21, ai-city-capture-in-place 16) były uruchamiane na stanie dysku z próbną naprawą 07cd17e72, nie na tipie. Tip ma `gra/src` identyczne z bazą a88a3be39, więc bramki na tipie nie zostały w tej rundzie ponownie uruchomione (worktree nie ma `node_modules`, a instalacja nie była celem tej rundy). Wynik na tipie: NIE ZMIERZONO.

6. Bundle esbuild zamiast `vite build` z repo — PRZYJMUJĘ. Odstępstwo od dispatchu r2 (`vite build` do katalogu tymczasowego) nie zostało naprawione. Wpływ na wynik nieznany. NIE ZMIERZONO, czy bundle esbuild daje ten sam zachowaniowo wynik co `vite build`.

7. Poziom maksymalny niepotwierdzony — PRZYJMUJĘ. Sprawdzono `gra/tools/generals-max-level.cjs` z `refs/keep/GENTESTDEBT-fc` (commit 69ab52d2b): helper ustawia wyłącznie `difficulty: 'Trudny'` oraz `advanced.kosztJednostekPace: 'wysoki'`. Nie ustawia wielkości mapy ani liczby rywali. Stwierdzenie „mapa Mała / 9 rywali” jest więc NIE potwierdzone jako maksimum; raport r3 słusznie tego nie twierdzi (oznaczył to jako NIE zmierzone). Poziom maksymalny w tej rundzie = Trudny + koszt jednostek Wysoki (wg helpera), mapa i rywale NIE zweryfikowane jako maksimum.

## TESTY

Ta obrona nie uruchamia nowych bramek. Surowe wyniki bramek są w raporcie r3 (`10-operator-claude-r3.md`, sekcja TESTY) i dotyczą wyłącznie stanu z próbną naprawą (pkt 5). Na tipie: NIE ZMIERZONO.

## BLOKADY

- Brak werdyktu (pkt 1) — wymaga instrumentacji gałęzi planisty w `gra/src/game/ai.ts` albo testu jednostkowego `decideAITurn` odtwarzającego stan 4242 T5. Poza tą rundą.
- Brak kontroli gracza w pustym mieście AI (pkt 2) — wymaga haka w `main.ts`, który nie jest w allowliście r3.
- Brak pełnego okna T10–T12 (4242) i T7–T12 (777) (pkt 3).
- Brak ponownych bramek na tipie (pkt 5) i bundla vite (pkt 6).

## RUNDY

3/5 (obrona). Ta obrona przyjmuje wszystkie 7 zarzutów i nie wprowadza poprawki kodu, bo żadna z poprawek nie była jednorazowa: każda wymaga pomiaru na żywo lub instrumentacji, a w tej rundzie wykonano jedynie weryfikację danych i kodu. Zarzuty są więc PRZYJĘTE jako otwarte, nie jako zamknięte.

## NASTĘPNY KROK

Runda 4 (Operator, Sonnet — uzasadnienie: dwie nieudane rundy tematu; wymagana instrumentacja gałęzi w `ai.ts` i kontrola w `main.ts`): (a) instrumentacja gałęzi emitującej `move` jednostki z (61,38) w 4242 T5 (log tylko, `civtest-*`); (b) pomiar kontroli gracza wchodzącego w puste miasto AI; (c) uzupełnienie 4242 T10–T12 i 777 T7–T12 z odrzuceniem ofert handlowych; (d) bramki na tipie; (e) werdykt binarny. Orkiestrator decyduje, czy runda 4 jest warta limitu (rundy 4/5 i 5/5).

DEPLOY/PUSH: NIE WYKONANO
