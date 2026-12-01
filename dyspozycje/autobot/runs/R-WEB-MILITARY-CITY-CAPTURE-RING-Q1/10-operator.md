# 10 — Raport Operatora

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-MILITARY-CITY-CAPTURE-RING-Q1
GOAL: Przy zbrojnym zdobyciu miasta w wojnie, w tym kapitulacji oblężniczej, nowy właściciel przejmuje pola faktycznie należące do pierścienia zdobytego miasta oraz ulepszenia należące do poprzedniego właściciela na tych polach; rozstrzyganie nakładających się miast i fortów pozostaje zgodne z istniejącymi zasadami, a pokojowe założenie miasta, budowa fortu, cesja pokojowa i bunt nie dostają nowego mechanizmu przejęcia.
MODEL + EFFORT: Operator: rzeczywisty model/effort nie zostały udostępnione w metadanych delegacji; dispatch zapisuje wymagany routing repozytorium `gpt-6-luna/high` i prosi koordynatora o weryfikację. Evaluator: wymagane `gpt-6-luna/high`. Final Control: wymagane `gpt-6-luna/high`.
ZMIANY/COMMIT: gałąź `CAPTURE-RING-wip/operator`, baza `9b1d15444b0a08234eacdf72dfbc4eab0abd854f`; dispatch `00d5b787bd51391b2fe4812ac665439fdfaa016a`, implementacja/testy `d0bc42258d6d9a90879ecc7376ae250b5f32e662`. Zmieniono `gra/src/map/territory.ts`, `gra/src/game/cities.ts`, `gra/src/main.ts`; dodano `gra/src/game/city-capture-territory.ts` i `gra/tools/military-city-capture-ring-test.cjs`. Nie wykonano pushu.
TESTY: nowy test 27/27; `territory-improvement-owner-test.cjs` 34/34; `perf-territory-index-equiv-test.cjs` 6 PASS/0 FAIL; `ai-founding-territory-test.cjs` 29/29; `siege-surrender-enter-city-test.cjs` 32/32; `city-capture-pop-loss-test.cjs` 29/29; `peace-city-cession-and-rewar-test.cjs` 8 PASS/0 FAIL; TypeScript 5.9.3 exit 0; `git diff --check` PASS. `city-founding-no-fort-takeover-test.cjs`: 53 PASS/1 FAIL w asercji RF-18b, która wymaga starszego tekstowego wariantu predykatu fortu. Weryfikacja na czystym `HEAD` `9b1d1544` odtworzyła tę samą 53/1 — błąd istniejący przed zmianą, nie regresja.
BLOKADY: brak zidentyfikowanej blokady funkcjonalnej. Interfejsu przeglądarkowego nie testowano; zachowanie transferu sprawdzono na rzeczywistych funkcjach terytorium/transferu oraz asercjach kolejności obu lejków w `main.ts`. Wstępny prototyp diffu powstał przed zapisaniem `00-dispatch.md`; nota procesowa została jawnie dodana do dispatchu, więc kolejna rola powinna ocenić tę niezgodność z wymogiem kolejności. Model/effort Operatora wymaga readbacku orkiestratora, bo metadane delegacji były niewidoczne dla dziecka.
RUNDY: 1/5
NASTĘPNY KROK: niezależny Evaluator po zapisaniu/readbacku tego raportu; sprawdzić m.in. zachowanie przy przechwyceniu miasta w progu populacji, zapis/odczyt flooru, nakładające się miasta, osłonę fortu i niezmienione pokojowe ścieżki.
DEPLOY/PUSH: NIE WYKONANO

## Zmiana

`territoryNodeAt` zwraca zwycięski węzeł przy użyciu tej samej reguły co dotychczasowe `territoryOwnerAt`: najbliższe miasto, dotychczasowa kolejność przy remisie, centrum fortu oraz osłona ulepszenia w pierścieniu fortu. `territoryOwnerAt` nadal zwraca ten sam ownerId przez ten resolver. Węzły miast runtime otrzymały `cityId`, dzięki czemu helper potrafi odróżnić faktyczne pole zdobytego miasta od pola objętego wyłącznie geometrycznym promieniem, bliższego miasta tej samej cywilizacji, trzeciej strony lub fortu.

Przed stratą ludności oba wejścia zbrojne zapisują promień oraz pola faktycznie wygrywane przez ten cityId. Po zmianie ownera wspólny helper zachowuje ten promień w opcjonalnym `City.captureTerritoryRadius` i przenosi właściciela tylko ulepszeń na tych polach, które mają warstwy oraz były własnością przegranego. Pole miasta jest opcjonalne, a zapis gry zachowuje cały obiekt `City`, więc stare zapisy bez tego pola nadal wyliczają zasięg wyłącznie z populacji.

Bitwa, szturm i wejście do pustego miasta idą przez `applyCityCaptureToMap`; kapitulacja głodowa ma własne wywołanie wspólnego transferu w `resolveSiegeSurrender`. W obu ścieżkach snapshot następuje przed stratą populacji. Cesja pokojowa, bunt oraz założenie miasta nie wywołują tego helpera; dotychczasowe reguły fortów i pokoju pozostają aktywne.

## Uwagi i ograniczenia

- Zasięg rośnie 1:1 z populacją, z minimum 5 i maksimum 15. Przechwycenie przy 11 mieszkańcach zmniejszałoby normalny promień do 10; zapis zachowuje promień sprzed straty ludności, bez dodatkowego rozszerzenia ponad wcześniejszy zasięg.
- Nowy test odtwarza rzeczywisty resolver zwycięskiego węzła, nakładające się miasta, osłonę fortu, transfer właściciela ulepszeń, roundtrip zapisu pola i kolejność obu ścieżek przejęcia. Nie wykonano pełnego przebiegu mapy ani wizualnej kontroli ROBOCZA.
- Nowa trwała właściwość `captureTerritoryRadius` pozostaje na mieście po jego kolejnych zmianach ownera; nie została powiązana z cesją/buntem jako nowy hook. Evaluator powinien ocenić, czy ta trwałość jest zgodna z GOAL i istniejącym modelem pól.
