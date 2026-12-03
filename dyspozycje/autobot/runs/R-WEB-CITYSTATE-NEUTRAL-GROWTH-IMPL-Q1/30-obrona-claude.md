# 30-obrona-claude — R-WEB-CITYSTATE-NEUTRAL-GROWTH-IMPL-Q1 (runda 2/5, obrona Operatora)

STATUS: BLOCK
DOMAIN: GAME (wzrost i limit ludności miast-państw tego samego typu co gracz; decyzja Q52=A)
TEMAT: R-WEB-CITYSTATE-NEUTRAL-GROWTH-IMPL-Q1 (CSNEUTRAL, Q52=A)
GOAL: miasta-państwa tego samego typu co gracz zachowują nazwy i wygląd, a wzrost i limit populacji liczone jak dla cywilizacji bez premii. Kryterium binarne: żywa suma populacji miast-państw w T30 przy graczu Egipcjaninie ma spaść (rozjazd z graczem Grekiem zniknąć lub wyraźnie zmaleć) i być zmierzona do T30.

## Baza i kandydat
- Kandydat obrony: bed419e2b (ta sama baza origin/main 269a985da). Zmiany rundy obrony: tylko test `gra/tools/population-growth-citystate-neutral-test.cjs` i ten raport. Kod gry bez zmian.
- Uwaga: w worktree `gra/node_modules` zainstalowano przez `npm ci --ignore-scripts` (potrzebne do esbuild w teście). Nie uruchamiano `npm run build`/`dev`.

## Odpowiedzi na zarzuty

1. **Dowód żywy niepełny (urwane w T14–T21, brak T30). PRZYJMUJĘ.** Potwierdzam: pętla końca tury w harnessie (`turn0 == turn1` po 2 s) zatrzymuje przebiegi w T20/T21 (4242 Egipt T20, 4242 Grecy T21, 1337 Egipt T20, 1337 Grecy T21, 1337 Grecy wariant po zmianie T14). Kryterium T30 jest NIE_ZMIERZONO. Nie naprawiono pętli harnessu w tej rundzie: wymaga osobnego tematu harnessu (poza zakresem CSNEUTRAL) i pełnego pomiaru ponad 4 przebiegi wraz z ponownym zbudowaniem Chromium. Stąd STATUS: BLOCK.

2. **Ziarno 1337: odwrócona różnica (T11 Egipt cs=6 vs Grecy cs=3), wariant Grecy urwany w T14. PRZYJMUJĘ.** Brak dowodu, że rozjazd zniknął dla ziarna 1337. Przyczyna NIE_ZMIERZONO. Jedynym czystym dowodem jest ziarno 4242 (T16: Egipt 9 vs Grecy 9; baza 15 vs 12). Ziarno 1337 nie może być powołane jako potwierdzenie kryterium.

3. **Test jednostkowy czerwony na bazie tylko przez brak funkcji. PRZYJMUJĘ i naprawiam.** Dodano sekcję „Okablowanie w main.ts” (4 asercje na źródle `gra/src/main.ts`): `growthCivMapForSameTypeRivals(ownerCivMap, humanSeats.humanOwnerIds)`, `ownerCivByOwnerId: growthCivMap,`, `const civKey = growthCivMap.get(city.ownerId) ?? null;`, `populationMatrixByOwnerId: growthPopulationMatrixByOwnerId,`. Dowód czerwieni na bazie: `git show 269a985da:gra/src/main.ts` zawiera te ciągi 0 razy (grep -cF = 0 dla każdego). Test zielony na bieżącym kodzie: 16 pass / 0 fail, EXIT 0. Jest to asercja strukturalna (źródło), a nie żywy pomiar; czerwień bazy w tej sekcji nie jest pomiarem gry.

4. **Podglądy ekonomii (turn-economy previewCityEconomy ~2489/~3218) czytają cywilizację właściciela dla miast-państw. CZĘŚCIOWO ODRZUCAM, CZĘŚCIOWO PRZYJMUJĘ (zakres, nie naprawiono).**
   - ODRZUCAM dla podglądów HUD: wszystkie wywołania `previewCityEconomy` w `gra/src/main.ts` dla HUD (linie ~23477, ~23697, ~23912, ~24019, ~24131) przekazują wyłącznie miasta gracza (komentarz D7 przy ~23870: „licz ekonomię TYLKO miast gracza”). Miasta gracza nie są miastami-państwami tego samego typu, więc ich civKey (premie gracza) jest poprawny. HUD nie pokazuje projekcji wzrostu miast-państw.
   - PRZYJMUJĘ dla projekcji AI (NNS): `gra/src/main.ts` ~7847–7916 (`NnsPreCtx.ownerCivMap` → `previewCityEconomy(ownerCities, …, ctx.ownerCivMap)`) przewiduje wzrost miast AI wg cywilizacji właściciela, a nie wg mapy neutralnej. Rozjazd z realnym naliczeniem jest prawdziwy. NIE naprawiono: poprawka wymaga zmiany API `previewCityEconomy` (osobna mapa dla wzrostu, bo ta sama mapa steruje też innymi wartościami w projekcji), czyli zmiany w `gra/src/game/turn-economy.ts`, która nie była częścią tej rundy i wpływa na planowanie AI. Zgłoszone orkiestratorowi jako osobny temat/decyzja zakresu (sekcja UWAGI).

5. **Kryterium „tego samego typu” neutralizuje każdego nie-ludzkiego właściciela o tej samej cywilizacji, nie tylko rywali; NIE_ZMIERZONO czy zdarza się inny przypadek. ODRZUCAM z dowodem, z zastrzeżeniem testów presetów.**
   - Kryterium w `growthCivMapForSameTypeRivals` jest identyczne jak zbiór rywali spawnowanych przez `spawnPendingSameTypeRivals`. Jedyny zapis `aiOwnerCivMap` z cywilizacją równą graczowi w ścieżce gry to `aiOwnerCivMap.set(ownerId, rivalCivId)` w `gra/src/main.ts` ~12091, gdzie `rivalCivId = _menuCivId` (~12021).
   - Dobór rosterów AI wyklucza cywilizację gracza: `gra/src/game/civ-roster.ts` ~73 (`others = pool.filter((id) => id !== playerCivId)`), ~91 (`preferredCivIds` filtrowane `id !== playerCivId`), ~158 (`aiTypes = activePool.filter((id) => id !== playerCivId)`), ~171 (fallback `id !== playerCivId`). Zwykła ścieżka AI więc nie daje obcego AI cywilizacji gracza.
   - Wyjątki NIE_ZMIERZONO: presety playtestu `gra/src/main.ts` ~51845 i ~52334 ustawiają `aiOwnerCivMap.set(preset.aiOwnerId, 'grecy')` (mogą trafić na cywilizację gracza, jeśli gracz to Grek). Są to ścieżki playtestu, nie partia. Nie zmierzono, czy w którymś presecie gracz jest Grekiem.
   - Wniosek: neutralizowane są wyłącznie rywale tego samego typu (oraz ewentualnie owner presetu playtestu o tej samej cywilizacji), a nie każdy obcy AI.

6. **Rozjazd procesowy: zlecenie wskazywało IRON, kandydat i raport dotyczą CSNEUTRAL. PRZYJMUJĘ.** Temat IRON-COMMANDER-FULL-STACK-FEEDBACK-IMPL-Q1 (STACKMSG, #270) NIE został wykonany w tej obronie. Zgodnie z żądaniem użytkownika (Q52 → CSNEUTRAL) obrona dotyczy CSNEUTRAL. Raport zapisano pod ścieżką CSNEUTRAL, a nie pod ścieżką IRON wskazaną w zleceniu (zlecenie `00-dispatch-DODATEK-claude.md` IRON nie istnieje w worktree, a dispatch CSNEUTRAL w gałęzi dispatchów nie ma allowlisty). Orkiestrator musi potwierdzić, który temat idzie dalej.

## ZMIANY/COMMIT
- `gra/tools/population-growth-citystate-neutral-test.cjs`: dodano sekcję okablowania (4 asercje na `gra/src/main.ts`). Bez zmian w grze.
- `dyspozycje/autobot/runs/R-WEB-CITYSTATE-NEUTRAL-GROWTH-IMPL-Q1/30-obrona-claude.md`: ten raport.
- SHA: patrz pole `sha` w odpowiedzi strukturalnej (czubek tej obrony).

## TESTY
Wszystkie wyniki z surowego wyjścia.
- `node tools/population-growth-citystate-neutral-test.cjs` (gra/): `--- wynik: 16 pass, 0 fail ---`, EXIT 0 (po zmianie).
- Czerwień na bazie: `git show 269a985da:gra/src/main.ts` — `ownerCivByOwnerId: growthCivMap,` = 0 trafień, `growthCivMapForSameTypeRivals(ownerCivMap, humanSeats.humanOwnerIds)` = 0, `const civKey = growthCivMap.get(city.ownerId) ?? null;` = 0. Asercje okablowania na bazie są czerwone.
- Mutacja z poprzedniej rundy (filtr rywali wyłączony) pozostaje: 7 pass / 5 fail (wynik z 10-operator, nie powtarzany w tej rundzie).
- NIE_ZMIERZONO w tej rundzie: `tsc`, pozostałe bramki (logic, tech-tree, research, unit-replace, combat, unit-power, population-growth-v85), bo zmiana dotyczy wyłącznie pliku testowego i raportu; poprzednie wyniki z 10-operator-claude.md nie zostały ponownie uruchomione.
- Pomiar żywy: NIE wykonano ponownie (patrz zarzut 1). Kryterium T30: NIE_ZMIERZONO.

## BLOKADY
- Kryterium żywe T30 NIE spełnione i NIE zmierzone (pętla końca tury w harnessie, T14–T21). To jest powód STATUS: BLOCK.
- Projekcja NNS (~7847–7916 w `gra/src/main.ts`) nadal liczy wzrost miast-państw wg cywilizacji właściciela (zarzut 4, zakres).
- Ziarno 1337: rozjazd nie wyjaśniony (zarzut 2).

## RUNDY
2/5 (obrona Operatora). Poprzednio 1/5 (Operator). Ostatni werdykt Evaluatora: zarzuty 1–6 (zob. dispatch obrony).

## NASTĘPNY KROK
1. Orkiestrator: osobny temat na pętlę końca tury harnessu (`turn0 == turn1`), po którym powtórzyć pomiar do T30 na obu ziarnach i obu wariantach.
2. Decyzja zakresu: czy projekcja NNS (~7847–7916) ma używać mapy neutralnej (wymaga zmiany API `previewCityEconomy`, osobny temat).
3. Potwierdzić, który temat (IRON-STACKMSG czy CSNEUTRAL) idzie dalej.

## DEPLOY/PUSH
NIE WYKONANO (deploy i push wymagają osobnej autoryzacji po READY_FOR_DEPLOY). Commit lokalny w worktree.

## UWAGI-DLA-ORKIESTRATORA
- Temat STACKMSG (#270, IRON-COMMANDER-FULL-STACK-FEEDBACK-IMPL-Q1) nadal pending.
- Harness Chromium (`gra/tools/egypt-growth-audit-run.cjs`) zatrzymuje się na końcu tury; to samodzielny dług infrastrukturalny.
- Na dysku worktree zostało ~4,4 GB wolnego (df, `/`); po `npm ci` w `gra/` przed sprzątaniem worktree trzeba to uwzględnić.
- Tymczasowy plik `/tmp/claude-0-base-main.ts` i `/tmp/claude-0-npmci.log` (zapisy do sprawdzenia kopii bazy i logu instalacji) do usunięcia przy sprzątaniu.
