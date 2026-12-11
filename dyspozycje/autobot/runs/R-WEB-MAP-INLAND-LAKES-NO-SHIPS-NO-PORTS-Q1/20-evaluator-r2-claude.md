# R-WEB-MAP-INLAND-LAKES-NO-SHIPS-NO-PORTS-Q1 — Evaluator, runda 2/5 (Claude)

STATUS: FAIL
DOMAIN: GAME
TEMAT: R-WEB-MAP-INLAND-LAKES-NO-SHIPS-NO-PORTS-Q1
GOAL: jezioro daje słodką wodę, ale nie jest morzem (bez portu, statków, łodzi, rajdów, zaokrętowania, szlaku morskiego).
ZMIANY-COMMIT: oceniany kandydat 18e2b04b7 (baza ad3dc40fd). Allowlista (git diff --name-only): embarkation.ts, trade-routes.ts, barbarians.ts, warAllInCapital.ts, main.ts, map-lakes-no-ships-test.cjs, runs/<ID>/{10-operator,inwentaryzacja}. warAllInCapital.ts jest w inwentaryzacji (pkt 19) — akceptowalne. Brak zmian gra/data, generatora map, wzorców.

## TESTY (własne, surowe wyjścia)
- tsc --noEmit: 0 błędów.
- map-lakes-no-ships 30/0; na src bazy ad3dc40fd (test z kandydata): 24 pass / 5 fail (czerwony poprawnie).
- Mutacja własna (usunięcie isOpenSeaHex w applyEmbarkStateAfterMove i nearestFreeWaterHex + filtra jeziora w seaPassableFor): 27 pass / 3 fail — testy K, L, N wykrywają.
- Zielone: map-lakes-end 25/0, freshwater-access 37/0, river-sea-buffer 9/0, naval-water-access-gate 40/0, water-access-port-vs-mill ALL PASS, fishing-boats-666 26/0, trade-sea-bonus-requires-port 30/0, barbarians 213/0, logic 213/213, tech-tree 20/0, research ALL GREEN, unit-replace 21/21, combat OK, trade-routes 96/0, -limit 76/0, -income 135/0, -contact-only 36/0, -ownership-income 18/0.
- world-density: 30 pass / 1 fail (rzeki sum) — znana czerwień.
- map-gen-hash-identity-test: kandydat FAIL 17 / OK 3. Ten sam test na 1a571aee1 (przed jeziorami): OK 20 / FAIL 0.
- vite build: NIE POWTÓRZONO przez Evaluatora (wynik Operatora rc=0 przyjęty bez weryfikacji).

## ZARZUTY
1. Hash-identity: Operator błędnie nazywa czerwień „przedistniejącą na bazie” i NIE odświeżył wzorców, choć dyspozycja (r1 krok 4, r2 pkt 3) tego wymaga. Dowód: na 1a571aee1 test jest ZIELONY 20/20, na ad3dc40fd i 18e2b04b7 CZERWONY 17/3 (identyczne skróty baza=kandydat). Przyczyną są commity jezior LAKES4 (7d59814d0..), nie ten temat — ale zadanie „ustal skutek jezior i odśwież wzorce komendą testu (--capture), zapisz diff wzorców, potwierdź zielony” NIE zostało wykonane, a wniosek w raporcie (10-operator, pkt TESTY/BLOKADY/UWAGI) jest nieprawdziwy co do przyczyny („ref-hashe nie pasują do środowiska”).
2. Brak testu behawioralnego ruchu/budowy jednostki morskiej (statek/galera): dyspozycja r2 pkt 2 wymaga testu dla każdej zmiany z (1) włącznie z units/setup i ruchem statków; inwentaryzacja pkt 15 mówi „NIE ZMIERZONO”, uzasadnienie tylko z topologii. Sekcje J–N pokrywają zaokrętowanie, rajdy, szlak handlu, ale nie ścieżkę statku.
3. Pkt 21 (AI osadnictwa nadmorskiego/jednostek morskich) i auto-improvements (pkt 20) rozstrzygnięte tylko grepem/uzasadnieniem, bez testu zachowania; wymaganie „auto-łodzie tylko na morzu otwartym” poparte jedynie odwołaniem do kwalifikatora z r1 (sekcja G) — akceptowalne, ale bez dowodu w r2.
4. Sekcja (F) z r1 (test tekstowy) — wymóg zastąpienia testem zachowania budowy portu nie został przez Operatora r2 jawnie rozliczony w raporcie.
5. units-battle-rules-data-test nie istnieje w gra/tools (Operator to odnotował; bramka niewykonalna — informacyjnie, nie wina kodu).

## UWAGI
Kod zmian (embarkation, trade-routes, barbarians, warAllInCapital, main moveCostFnForUnit) wygląda poprawnie i minimalnie; brak osłabionych testów, brak zmian logiki morza otwartego (kontrole pozytywne w J–N). Blokującym jest zarzut 1.

## NASTĘPNY KROK
Operator r3: uruchomić `node tools/map-gen-hash-identity-test.cjs --capture`, odświeżyć REF_HASHES w teście, zapisać diff wzorców, potwierdzić 20/20 zielone oraz wykazać, że różnice dotyczą wyłącznie map z jeziorami; skorygować raport; rozważyć test ruchu statku.

RUNDY: 2/5
DEPLOY-PUSH: NIE WYKONANO
