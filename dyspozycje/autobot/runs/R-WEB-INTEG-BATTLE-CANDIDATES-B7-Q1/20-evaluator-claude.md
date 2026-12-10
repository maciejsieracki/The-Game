STATUS: FAIL
DOMAIN: PROCESS/GAME
TEMAT: R-WEB-INTEG-BATTLE-CANDIDATES-B7-Q1
GOAL: Niezależna ocena kandydata d58c031e7 (baza 886a4736a): integracja 8 kandydatów bitewnych, bramki dispatchu.
ZMIANY-COMMIT: Evaluator nie zmienia kodu; tylko ten raport. Kandydat d58c031e7 ma 886a4736a jako przodka (is-ancestor OK). Zmienione pliki spoza runs/ i docs/: gra/data/units.json, gra/src/battle/battleScene.ts, gra/src/data/wikiBundle.json oraz ok. 40 plików gra/tools/* i docs/encyklopedia|PORADNIK — wszystkie pochodzą z scalonych kandydatów (B2..B2c, BATDATA, JAVPOW, UNITTXT/2, FLANK6, REAR6, STOPHINT). Pliki rozwiązywane w konfliktach (units.json, unit-power-test.cjs, wikiBundle.json) mieszczą się w allowliście.

TESTY (własny przebieg na d58c031e7, logi w scratchpad ev-*.log):
- tsc --noEmit: 1 błąd TS2488 src/ui/eventViewport.ts:38. TEN SAM błąd na bazie 886a4736a (zmierzone, plik niezmieniony) -> dziedziczony, nie od kandydata.
- logic-test OK 213/213; tech-tree 20/0; research 33/0; combat 6/6; unit-power 6/0; unit-replace (6 plików) zielone; wiki-rules-text-guard 23 PASS/0 FAIL; wiki-no-dev-keys-guard GREEN; flank6 6/0; rear6 8/0; unit-descriptions-hybrid 54/0; unit-top3-player-language OK.
- battle: engagement-lock 12 scen. OK + mutacje 13/13; cavalry-melee-exception 7 bitew OK + mutacje 5/5; hybrid-salvo OK + mutacje 5/5; siege-machines-walls 13 OK + mutacje 9/9; first-strike-stop-hint OK, behavior 28/0; skip-equals-auto-resolve 42 ok/0 fail.
- CZERWONE: units-battle-rules-data-test.cjs 70 pass / 6 FAIL (Zasięg ataku (hex): Hastati, Wojownik germański, Evocati, Thorakites, Drużynnik, Gaesatae — dane 1, oczekiwane 2). Na bazie test nie istnieje (dodany przez JAVPOW).
- Własna mutacja: pierwsze pole zasięgu 1->2 w units.json (Hastati) -> battle-hybrid-salvo-test FAIL ("Hastati zasieg 2 != 1"); engagement-lock tej mutacji nie łapie (poza jego zakresem). units.json przywrócony.
- Suma zmian pól units.json: skrypt porównujący (flatten JSON) base/BATDATA/JAVPOW/integracja: jedyne pole, w którym integracja różni się od wartości z BATDATA/JAVPOW, to „Zasięg ataku (hex)” Gaesatae 2->1 (świadoma decyzja: zasięg wręcz 1). Pozostałe zmiany BATDATA/JAVPOW zachowane; zmiany zasięgu 2->1 pozostałych hybryd pochodzą z łańcucha B2/B3.
- NIE ZMIERZONO: testy przeglądarkowe live/browser (brak Chromium), natural-chariot-r5/r6 (bez linii werdyktu), sweep battle-* baza vs zintegrowany, vite build.

ZARZUTY:
1. gra/tools/units-battle-rules-data-test.cjs: 6 czerwonych asercji „Zasięg ataku (hex)” (got 1, want 2) — bramka „wszystkie testy danych jednostek” niespełniona; konflikt semantyki (JAVPOW oczekuje 2, łańcuch B3 wymusza 1) nierozstrzygnięty, test zostawiony czerwony.
2. Dispatch wymaga „tsc BEZ błędu”: 1 błąd TS2488 — potwierdzone na bazie, więc nie regresja kandydata, ale bramka nie jest zielona; wymaga decyzji orkiestratora.
3. Raport operatora nie zawiera formalnej listy pól units.json (suma zmian) — luka dowodowa; moja niezależna kontrola nie wykazała utraconych pól.
4. Brak porównania baza vs zintegrowany dla testów przeglądarkowych i natural-chariot-r5/r6 (NIE ZMIERZONO) — luka bramek dispatchu.

RUNDY: Evaluator r1
NASTĘPNY KROK: Operator r2: zaktualizować 6 oczekiwań zasięgu w units-battle-rules-data-test (decyzja orkiestratora o allowliście), udokumentować tsc, uzupełnić pomiary live.
DEPLOY-PUSH: NIE WYKONANO
