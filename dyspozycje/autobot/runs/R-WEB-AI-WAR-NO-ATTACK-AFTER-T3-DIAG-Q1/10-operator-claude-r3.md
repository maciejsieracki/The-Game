# R-WEB-AI-WAR-NO-ATTACK-AFTER-T3-DIAG-Q1 — Operator, runda 3/5 (Sonnet)

STATUS: BLOCK (mechanizm częściowo ustalony i zmierzony; przyczyna braku przejęcia przy dystansie 1 NIE rozstrzygnięta; naprawa próbna wycofana, bo nie zmienia zachowania na żywo)
DOMAIN: GAME (diagnoza)
TEMAT: R-WEB-AI-WAR-NO-ATTACK-AFTER-T3-DIAG-Q1
GOAL: rozstrzygnąć, czy AI nie przejmuje PUSTEJ stolicy gracza (błąd gry), czy to zamierzone.
BAZA: a88a3be396a112362eef507d0f638e57a2da8e5b

## ZMIANY/COMMIT (tip = wartość pola sha)
- 7f905ddff: `gra/tools/ai-war-noattack-r3-patch-bundle.cjs` (nowy; haki tylko-odczytowe: `__dbgCapLog` = wejścia do `tryAutoCaptureEmptyCityAt`/`applyCityCaptureToMap`, `__dbgExecLog` = każde `executeAiCityMove`), `ai-war-noattack-diag-live.cjs` (odrzucanie ofert handlowych AI przez `measure-reject-offers.cjs`, logi per tura).
- 77949379c: log decyzji AI (`__dbgDecideLog`: pozycje, hp, obrońcy miasta, stan wojny w chwili `decideAITurn`).
- 07cd17e72 + e81f71048 (revert): próbna naprawa `ai.ts`/`ai-city-capture-executor.ts`/`city-hex-movement.ts` + test `ai-city-capture-in-place-test.cjs` (16/16 zielony, na bazie czerwony: P1, E1 FAIL). WYCOFANA, bo pomiar na żywo (niżej) pokazał brak wpływu. Do odzyskania: `git show 07cd17e72`.
- Dane: `data/r3-scen-4242-base.json`, `r3-scen-777-base.json`, `r3-scen-4242-with-inplace-fix.json`. Bundle budowany skryptem z repo (`test-hook-setcitylimit-live-bundle.cjs`, esbuild, katalog w scratchpadzie poza repo) + patch r3; zero `npm run build`.
- Zero zmian `gra/data`, WERSJE.md, gra-robocza. Brak commita zmieniającego kod gry w tipie (revert).

## (1) KOD — jak miasto zostaje zdobyte (plik:linia, baza)
- Wejście w PUSTE miasto przez rozkaz `move`: `ai.ts:4736-4750` (gałąź „4b”, TYLKO dystans == 1: `isWithinCityAttackRange` ai.ts:942) -> `executeAiCityMove` (`ai-city-capture-executor.ts`, wymaga `canAiEnterEmptyEnemyCity`: dystans 1, brak obrońców, brak muru/palisady/fortu/baszty, `targetCityId`, widoczność, wojna) -> `onCapture` = `tryAutoCaptureEmptyCityAt` (`main.ts:41956`) -> `captureCityWithoutBattle` (`main.ts:42011`) -> `applyCityCaptureToMap` (`main.ts:41673`). Wywołanie z AI: `main.ts:48833-48875`. Gracz: wejście ruchem -> `tryAutoCaptureEmptyCityAt` (`main.ts:16572, 50128, 50644`); atak na miasto z obrońcami przez wybór oblężenia/szturmu (`offerCityAttackChoice` `main.ts:19775`).
- Atak polowy jednostki na jednostkę STOJĄCĄ w mieście (AI: `main.ts:48984-49060` -> `doAutoPowerMapBattle`/`launchIncomingMapFieldBattle`) NIE przejmuje miasta: `applyMapBattleOutcome` przejmuje tylko przy `opts.allowCityCapture === true || opts.siegeContext === true` (`main.ts:40064-40073`); `allowCityCapture` przekazują wyłącznie barbarzyńcy-hard (komentarz `main.ts:39282-39288`, `39403-39409`). Zwycięski atakujący zajmuje zwolniony heks miasta (post-battle placement) bez zmiany właściciela.

## (2) POMIAR NA ŻYWO (Chromium, Trudny, koszty Wysoki, kultura/dyplomacja/barbarzyńcy trudni, rzeki Dużo, 14 typów cywilizacji; maksimum jak w r2 — mapa „Mała”/9 rywali NIE zmierzona jako maksimum, zgodnie z ustaleniem r2; harness odrzuca oferty handlowe AI: odrzuceń 0 w tych przebiegach)
Tabela „pusta stolica” (ziarno 4242, `r3-scen-4242-base.json`, scenariusz r2: setWar + 2 Wojowników AI w T3):

| Tura | zdarzenie (źródło: aiCmds/decideLog/capLog) |
|---|---|
| T4 | rozkaz `attack` AI na Wojownika gracza STOJĄCEGO NA HEKSIE stolicy (60,38); capLog pusty (brak `tryAuto`/`applyCapture`) |
| T5 start | jednostka AI (hp 12/22) na heksie stolicy (60,38), stolica nadal właściciel 0, gracz bez jednostek (`meTotal` 0, `meCities` 1) |
| T5 decyzja AI | w chwili `decideAITurn` ta jednostka jest już na (61,38) (dystans 1; wyrzucona z heksu miasta między zrzutem a fazą AI), `defenders=false`, `canEngageOwner=true`, hp 13; PLANISTA wydaje `move` na (59,38) BEZ `targetCityId`, drugi Wojownik (hp 22, (62,37), dystans 2) wraca na (62,35) |
| T6–T8 | jednostki oddalają się na północ (59,37)->(59,35); 0 ataków, 0 prób przejęcia (capLog/execLog dla miasta puste); stolica gracza pozostaje właścicielem 0 |

Ziarno 777 (`r3-scen-777-base.json`): obrońca stał POZA miastem (zabity w T4), miasto puste; w T5 jednostki AI (dystans 1) wydają `move` z `targetCityId=city0`, `tryAutoCaptureEmptyCityAt` + `applyCityCaptureToMap` w T6 (capLog), `capOwner` 1, `meCities` 0, gameOver. Czyli ścieżka przejęcia pustego miasta przez AI DZIAŁA, gdy planista wyda rozkaz z `targetCityId`.
KONTROLA „gracz wchodzący w puste miasto AI”: NIE ZMIERZONO na żywo (brak haka dodającego jednostkę gracza przy mieście AI w tym harnessie). Z kodu: wejście ruchem przejmuje (`main.ts:16572/50128/50644`, `tryAutoCaptureEmptyCityAt`), więc parytet na poziomie reguły istnieje.

## (3) WERDYKT
Częściowy, bez rozstrzygnięcia binarnego:
- USTALONE (zmierzone): (a) reguła „atak polowy na jednostkę w mieście nie przejmuje miasta” istnieje i jest zamierzona dla gracza/AI (allowCityCapture tylko barbarzyńcy); zwycięzca zostaje na heksie miasta tymczasowo; (b) przy decyzji AI jednostka jest już na dystansie 1, a nie 0 — więc hipoteza „AI stoi na mieście i nie umie go przejąć w miejscu” (dystans 0) NIE jest przyczyną; moja próbna naprawa dystansu 0 (07cd17e72) nie zmieniła przebiegu na żywo (`r3-scen-4242-with-inplace-fix.json`: te same ruchy, capOwner 0) i została wycofana.
- NIEROZSTRZYGNIĘTE: dlaczego przy dystansie 1, pustym mieście (`defenders=false`) i wojnie planista 4242 T5 nie wydaje rozkazu `move`+`targetCityId` (gałąź 4b), tylko odsyła jednostkę dalej (bez `targetCityId`). Różnica względem 777: tam rozkaz z `targetCityId` powstaje. Kandydaci do sprawdzenia (NIE ZMIERZONO): wcześniejsza gałąź planisty/nadpisanie rozkazów (`applyWarAllInCapitalToCommands`, `warAllInCapital.ts`; marsz „all-in” przed turą otwarcia wojen międzycywilizacyjnych `delayInterCivWarsUntilTurn`), `engageableEnemyCities` ai.ts:4146 (filtr `aiCanEngageOwner`), `cityGarrisonUnitIds`/`homeDefenderAssignments` (ai.ts ~4640), oraz czy rozkaz powstaje, a jest odrzucany po stronie `main.ts` (`aiCityCaptureAllowed`/mgła) — execLog dla tej jednostki nie ma wpisu miasta, więc rozkaz z `targetCityId` w ogóle nie powstał.
- NIE jest to więc udowodniony błąd gry ani udowodniona reguła zamierzona. Brak naprawy (zgodnie z kryterium: naprawa tylko przy udowodnionym błędzie).

## TESTY (surowe wyjście, kod z naprawą próbną na dysku w chwili uruchomienia; potem revert)
- `tsc --noEmit`: exit 0. `logic-test` 213/213. `tech-tree-test` 20 pass 0 fail. `research-test` 33/33. `unit-replace-test` 21/21. `combat-test` 6/6. `unit-power-test` 6 pass 0 fail. `ai-test` 297 passed 0 failed. `ai-zdobycie-miasta-adiacencja-test` 96/96. `ai-city-capture-integration-test` 21. `ai-city-capture-in-place-test` 16/16 (na bazie czerwony: P1, E1 FAIL; mutacje M1-M3 złapane).
- Tip (po revercie) = baza dla kodu gry (zero zmian `gra/src`); bramki z naprawą próbną są poglądowe, po revercie kod = a88a3be39.

## BLOKADY
Przyczyna nieemitowania rozkazu przejęcia w gałęzi planisty przy ziarnie 4242 (dystans 1, puste miasto, wojna) niezmierzona; wymaga instrumentacji gałęzi w `ai.ts` (log, która gałąź emituje `move` jednostki) — to kolejny krok.

## RUNDY
3/5.

## NASTĘPNY KROK
Runda 4 (Sonnet): hak/instrumentacja po stronie źródeł `ai.ts` (tylko log; np. tymczasowy znacznik gałęzi przy każdym `commands.push` jednostki dla `civtest-*`) lub test jednostkowy `decideAITurn` odtwarzający stan 4242 T5 (jednostka (61,38), miasto (60,38) bez obrońców, wojna z właścicielem 0, `opts` z `main.ts:47215-47242`), by wskazać gałąź; dopiero potem werdykt błąd/zamierzone. UWAGA-DLA-ORKIESTRATORA: harness (`ai-war-noattack-diag-live.cjs` r3) odrzuca oferty handlowe AI automatycznie; kontrola „gracz w puste miasto AI” wymaga nowego haka (poza allowlistą tej rundy: `main.ts` hak testowy).

DEPLOY/PUSH: NIE WYKONANO
