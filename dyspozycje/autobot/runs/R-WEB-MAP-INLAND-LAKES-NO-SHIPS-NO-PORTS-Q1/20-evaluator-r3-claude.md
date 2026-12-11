# R-WEB-MAP-INLAND-LAKES-NO-SHIPS-NO-PORTS-Q1 — Evaluator (Claude, Sonnet 5.5), runda 3

STATUS: FAIL
DOMAIN: GAME
TEMAT: R-WEB-MAP-INLAND-LAKES-NO-SHIPS-NO-PORTS-Q1
GOAL: jezioro = słodka woda bez portu/statków/łodzi/rajdów morskich (Q131=C).
ZMIANY-COMMIT: kandydat 206343cc0 vs baza 38284195921c: tylko 2 pliki (runs/<ID>/10-operator-claude.md, hash-identity-diff.md); zero zmian kodu i testów; allowlista OK, brak osłabionych testów.

## TESTY (własne uruchomienia na 206343cc0)
tsc 0 błędów | logic 213/213 | tech-tree 20/0 | research 33/0 | unit-replace 21/21 | combat 6/6 | map-lakes-end 25/0 | map-lakes-no-ships 36/0 | freshwater-access 37/0 | river-sea-buffer 9/0 | fishing-boats-666 26/0 | trade-sea-bonus-requires-port 30/0 | barbarians 213/0 | map-gen-hash-identity 20/20 OK, "HASH-IDENTITY: PASS" | vite build (poza repo) exit 0 | world-density 30/1 (rzeki sum low=1492 med=1740 high=1757; znana przedistniejąca czerwień wg operatora, na 1a571aee1 NIE odtworzono przeze mnie).
CZERWONE: naval-water-access-gate-test 39/1 (pin tekstowy na ciele cityHasCoastOrRiverAccess); water-access-port-vs-mill-test FAILED=1 (tools/water-access-port-vs-mill-test.cjs:74, regex na main.ts). units-battle-rules-data-test.cjs NIE ISTNIEJE w repo (bramka z dispatchu niewykonalna; uwaga, nie wina kandydata).
Mutacja własna: cityPortWaterAccess -> `return true` => map-lakes-no-ships 33/3 (sekcja F czerwienieje na 3 asercjach) — testy dowodowe wykrywają.

## ZARZUTY
1. Regresja dwóch istniejących testów: naval-water-access-gate-test (39/1) i water-access-port-vs-mill-test (FAILED=1; :74) są czerwone na kandydacie, a zielone na bazie 1a571aee1 (wg operatora). Przyczyna: formuła przeniesiona do barbarians.ts cityPortWaterAccess, main.ts:6410-6413 deleguje. Kandydat ich nie naprawił ("poza allowlistą") — runda kończy się z czerwonymi bramkami wymaganymi w dispatchu. Naprawa = przepięcie pinu na delegację (bez osłabiania), co wymaga rozszerzenia allowlisty przez orkiestratora.
2. Brak testu zachowania (a): budowa jednostki Naval w mieście nad jeziorem (gate main.ts:5091 i :5254 `Typ==='Naval' && !cityHasCoastOrRiverAccess`) nie jest przetestowana wprost; sekcja (O) testuje tylko canUnitEmbark(galera) i moveCostFnFor(galera)===undefined, co nie dotyczy jeziora (trywialne). Dispatch r3 wymagał testu zachowania.
3. Brak testu zachowania (b) dla auto-łodzi: auto-improvements.ts:802/:950 dotyczą liczenia zysku terytorium fortów (nie łodzi). Łodzie przechodzą przez qualifies = buildImprovementQualifier (improvement-build.ts:1279 ma isOpenSeaHex), więc zachowanie wynika z kodu, ale raport operatora nie ustalił tego (napisał "NIE ZMIERZONO") i nie ma testu planowania auto-ulepszeń na jeziorze (sekcja G testuje tylko kwalifikator).
4. Brak przeglądu/testu (c) AI osadnictwa/jednostek morskich: operator zapisał "NIE ZMIERZONO"; moja ocena: AI buduje przez isBuildAllowed z cityHasCoastOrRiver (main.ts:8239 itd.) → bramka portu obejmuje jezioro, ale to wniosek z kodu bez testu i bez wpisu w raporcie.
5. hash-identity-diff.md niekompletna wzgl. dispatchu: wiersz pangea-Maly-rzNormalnie-s42-wdHigh pominięty (kierunek zmian NIEZWERYFIKOWANY; w tabeli 19 z 20 konfiguracji); liczba jezior to przybliżenie składowych. Skróty 20/20 zgodne (potwierdzone), więc ryzyko niskie, ale wymaganie "każda konfiguracja" niespełnione.
6. Operator sam wystawił BLOCK i przyznał, że zakres r3 pkt 3 i część pkt 4 niewykonany ("NIE ZROBIONE") — zakaz odkładania zakresu na kolejną rundę naruszony.

## UWAGI-DLA-ORKIESTRATORA
- Kod produkcyjny (barbarians.ts, main.ts, freshwater.ts, embarkation.ts, trade-routes.ts, improvement-build.ts) działa wg zielonych testów tematu i hash-identity; brakuje tylko zamknięcia pinów, testów (a)/(b) i uzupełnienia tabeli.
- Bramka units-battle-rules-data-test nie istnieje — usunąć z dispatchu.

NASTĘPNY KROK: runda 4: allowlista +2 piny, test (a)/(b), dopełnić tabelę, FC.
DEPLOY/PUSH: NIE WYKONANO
