# R-WEB-SAVE-LOAD-CITY-LABOR-SPLIT-DEFAULT-Q1 — raport Evaluatora (Claude), runda 1/5

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-SAVE-LOAD-CITY-LABOR-SPLIT-DEFAULT-Q1
GOAL: niezależna ocena kandydata f1ce54e92 (rozstrzygnięcie kodowe: NORMALIZACJA BEZPIECZNA) względem bazy 4aadd3f01.
ZMIANY-COMMIT: kandydat f1ce54e92 zmienia WYŁĄCZNIE runs/<ID>/10-operator-claude.md (git diff --name-only 4aadd3f01..f1ce54e92 = 1 plik, w allowliście). Brak zmian gra/src i gra/data, brak osłabionych testów (brak zmian testów). Jedyny commit w zakresie: f1ce54e92.

## Weryfikacja cytatów kodowych (odczyt własny, detached f1ce54e92)
- empire-city-defaults.ts:76-89 resolveCityPodzialPracy: kolejność override -> ownerDefault -> pole miasta -> paramsFallback/DEFAULT — zgodna z raportem; przy ownerDefault i bez override pole miasta jest ignorowane.
- empire-city-defaults.ts:128-180 migratePodzialPracyOnLoad: końcowa pętla seeduje ownerDefault=50 dla każdego właściciela bez wpisu — ownerDefault istnieje po każdym wczytaniu.
- cities.ts:753-761 ensureCityPodzialDefaults dopisuje pole 50 — to źródło różnicy w round-trip.
- main.ts:6909-6911 effectivePodzialPracy = resolveCityPodzialPracy; hak getPodzialPracy w main.ts:35975 i 51044 (potwierdzone); cityPanel.ts:1203-1206 czyta pole dopiero po haku.
- turn-economy.ts toEconomyCity (~1109) i odczyt econCity.podziałPracy (~2428) idą przez resolve.
- Dodatkowo (poza raportem): gra sama zapisuje cache `podzialPracy` bez override dla AI (main.ts:10295, 47020, 48508, 48528 z podzialPracyOverride=false), więc stan „pole obecne, override=false" jest normalnym stanem w trakcie gry — dodatkowo wspiera wniosek.
- Domyślna JSON suwak_praca_budynki_domyslnie = 50 (easy/normal/hard), DEFAULT_PODZIAL_PRACY=50 (cities.ts:431), AI_FIXED_PROCENT_BUDYNKI=50 — brak rozjazdu wartości domyślnych. Komentarz main.ts:6688 („=70") jest przestarzały (dług dokumentacyjny, bez wpływu).
- Wniosek kodowy kandydata jest POPRAWNY.

## Bramki
tsc / 5 bramek referencyjnych / testy tematu: NIE URUCHAMIANE — kandydat nie zmienia kodu ani testów (tylko .md), więc wynik bramek byłby identyczny jak baza; to nie jest dowód zielonych bramek bazy. Własna mutacja testów dowodowych: nie dotyczy (brak testów dowodowych w kandydacie).

## ZARZUTY
1. (Zgodność z dispatchem, istotny) Brak pomiaru na żywo: dispatch zadaje Chromium, tabelę przed/po z JSON, 6 tur kontroli, stary zapis, zrzuty UI, a jednocześnie mówi „albo rozstrzygnięcie kodowe z cytatami; raport bez uruchomionego Chromium i bez JSON = FAIL" — kryterium wewnętrznie sprzeczne. Operator wybrał wariant kodowy i NIE podjął próby pomiaru, twierdząc, że „wymagałby osobnej rundy", wbrew zakazowi „NIE twierdź, że czegoś nie da się zrobić bez realnej próby". Dowód: 10-operator-claude.md, sekcje TESTY/BLOKADY (Chromium nie uruchomiono). Skutek: wniosek jest kodowy, nie empiryczny; FC musi rozstrzygnąć, czy alternatywa kodowa wystarcza.
2. (Niski) Gałąź starego zapisu bez ownerDefaultPodzialPracy w meta (migratePodzialPracyOnLoad, else, linie 138-158) nie przetestowana; raport sam to zaznacza. Z kodu: ensureCitySaveDefaults biegnie wcześniej, więc pole 50 jest już ustawione i ownerDefault=50 — brak ryzyka, ale bez pomiaru. Raport nie podaje tego mechanizmu (twierdzi tylko „pole pierwszego miasta").
3. (Niski) UWAGA 2 raportu (dwa miejsca haka) — niezbadane; potwierdzam, że oba (35975, 51044) istnieją, nie weryfikowano, czy jeden jest martwy.
4. (Informacyjny) Raport nie wspomina, że to samo pole jest rutynowo zapisywane w trakcie gry dla AI (patrz wyżej) — wzmacnia, nie osłabia wniosek.

Brak zarzutów dotyczących allowlisty, osłabionych testów ani zmian logiki gry.

RUNDY: 1/5 (Evaluator)
NASTĘPNY KROK: Obrona -> Final Control; rozstrzygnąć zarzut 1 (wystarczy kod czy zlecić pomiar).
DEPLOY/PUSH: NIE WYKONANO
