STATUS: FAIL
DOMAIN: PROCESS/GAME
TEMAT: R-WEB-INTEG-BATTLE-CANDIDATES-B7-Q1
GOAL: Integracja 8 kandydatów bitewnych (B2 BATLOCK, B2b, B3, B4, B2c; B1 BATDATA, JAVPOW, UNITTXT, UNITTXT2, FLANK6, REAR6, STOPHINT) na bazę 886a4736a w gałęzi autobot-wip/INTEG-B7-r1, z rozwiązaniem konfliktów i bramkami. Bez pushu na main, bez deployu.
ZMIANY/COMMIT: gałąź autobot-wip/INTEG-B7-r1, czubek = 6fc33b752 (merge STOPHINT), plus commit raportu (SHA w polu sha). Diff względem bazy: 106 plików, +6090/−182.
  Wszystkie 8 kandydatów to przodkowie HEAD (sprawdzone git merge-base --is-ancestor).
  Scalone w kolejności z dispatchu: 83efa86d3 (czysto, łańcuch B2..B2c), 011478ac6 (konflikt units.json), 144adf683 (konflikt units.json + unit-power-test.cjs), fe7561464 (konflikt wikiBundle.json → regeneracja), 2462a7c4e (konflikt wikiBundle.json → regeneracja), 8038beef4, d9a98a812, 61fb43d9e (czysto).
  Allowlista: gra/data/units.json, gra/tools/unit-power-test.cjs, gra/src/data/wikiBundle.json, dyspozycje/autobot/runs/R-WEB-INTEG-BATTLE-CANDIDATES-B7-Q1/**. Nie tknięto WERSJE.md, gra-robocza/**, ani logiki poza konfliktami.

TABELA KONFLIKTÓW (kandydat | merge | konflikt | rozwiązanie | dowód):
| kandydat | plik | hunk | wybór | dowód |
|---|---|---|---|---|
| 011478ac6 BATDATA | gra/data/units.json | Gaesatae „Zasięg ataku (hex)” HEAD=1 vs BATDATA=2 (baza —) | HEAD = 1 | zasięg hybryd 1 ustalony w łańcuchu B2/B3 i HYBRIDPLAN (dispatch: „zasięg wręcz 1”); BATDATA ustawił 2 przed tą decyzją |
| 011478ac6 BATDATA | gra/data/units.json | Słowianin, Thorakites(4947), Evocati(5023): zasięg HEAD=1 vs BATDATA=2 (baza 2, BATDATA nie zmienił pola) | HEAD = 1 | suma zmian: BATDATA nie zmieniał tego pola, więc wynik = zmiana HEAD |
| 144adf683 JAVPOW | gra/data/units.json | Hastati(898), Łucznik asyryjski(3960), Thorakites(4947): zasięg HEAD=1 vs JAVPOW=2 (baza 2, JAVPOW nie zmienił pola) | HEAD = 1 | jw. |
| 144adf683 JAVPOW | gra/tools/unit-power-test.cjs | komentarze przy asercji Hastati 58.5 (2 hunki) | HEAD (treść równoważna, asercje 58.5 identyczne) | unit-power-test: 6 pass / 0 fail |
| fe7561464 UNITTXT | gra/src/data/wikiBundle.json | konflikt całego pliku | regeneracja: node gra/tools/bundle-wiki-for-game.cjs (NIE ręcznie) | wynik: 22 rozdz. + 186 haseł, JSON poprawny, 0 znaczników konfliktu |
| 2462a7c4e UNITTXT2 | gra/src/data/wikiBundle.json | konflikt całego pliku | regeneracja generatorem (jw.) | jw. |

Uwaga: BATDATA-only i JAVPOW-only zmiany pól bez konfliktu (np. Medżaj atak 3→4, rola Dystans, champi bez dystansu, pociski, fieldPower, Hastati dystans 6) zostały zachowane (suma zmian pól). Nie policzono formalnej listy pól względem obu gałęzi (NIE ZMIERZONO) poza przeglądem diffów.

TESTY (surowe wyniki, scratchpad: /tmp/claude-0/-home-user-The-Game/cbf4a126-dca3-5f50-bfb0-2a747b18a590/scratchpad/wf4810/*.log):
- tsc --noEmit: 1 błąd TS2488 w src/ui/eventViewport.ts:38 (NodeListOf iteracja). Plik i tsconfig NIE są zmieniane przez żadnego kandydata → błąd dziedziczony z bazy (wnioskowane z diffu, NIE ZMIERZONO na samej bazie). Dispatch wymaga „tsc BEZ błędu” — NIE SPEŁNIONE, do decyzji orkiestratora.
- vite build (outDir poza repo): OK, rc=0, 12.99 s.
- logic-test OK (213/213); tech-tree-test 20/0; research-test ALL GREEN; combat-test OK; unit-power-test 6/0; unit-power-sort-test 13/0; flank-penalty-explicit-six-units-test 6/0; rear-penalty-explicit-six-units-test 8/0; wiki-no-dev-keys-guard-test GREEN; wiki-rules-text-guard-test GREEN (23 PASS / 0 FAIL); unit-replace-* (6 plików) rc=0.
- battle-engagement-lock-test OK (12 scen.); battle-engagement-lock-mutation-test OK (13/13 wykryte); battle-cavalry-melee-exception-test OK (7 bitew); battle-cavalry-melee-exception-mutation-test OK (5/5); battle-hybrid-salvo-test OK (3 bitwy AUTO, zasieg 1); battle-hybrid-salvo-mutation-test 5/5; battle-skip-equals-auto-resolve-test 42 ok / 0 fail; battle-siege-machines-walls-test OK (13); battle-siege-machines-walls-mutation-test 9/9; battle-first-strike-stop-hint-test OK; battle-first-strike-stop-hint-behavior-test 28/0; battle-formation-rules-test PASS; battle-roster-test 7/0; battle-melee-attack-doctrine-test PASS.
- CZERWONE: units-battle-rules-data-test.cjs → 70 pass / 6 FAIL. Wszystkie 6 to „Zasięg ataku (hex)” oczekiwane 2 (Hastati, Wojownik germański, Evocati, Thorakites, Drużynnik, Gaesatae), dane = 1. Test został dodany przez 144adf683 (JAVPOW) i zakłada zasięg 2 z tamtej gałęzi; łańcuch B2/B3 i HYBRIDPLAN ustaliły zasięg 1. To nie jest błąd silnika, tylko nieaktualna oczekiwana wartość w teście (poza allowlistą). Propozycja: zmienić te 6 oczekiwań na 1 (decyzja orkiestratora; NIE zrobiono bez zgody, bo plik poza allowlistą).
- NIE ZMIERZONO / bez wyniku werdyktu: battle-natural-chariot-r5-test (drukuje JSON FINAL, bez linii PASS/FAIL), battle-natural-near-range-r6-test (jw.). Exit code batcha 0, ale rc pojedynczych nie zapisany.
- NIE URUCHOMIONO: pełny zestaw battle-* w przeglądarce (testy *-live, *-browser; brak Chromium w tym środowisku). Porównanie baza vs zintegrowany dla tych testów NIE wykonane.

BLOKADY:
1. units-battle-rules-data-test: 6 czerwonych asercji (zasięg 2 vs 1) — wymaga decyzji orkiestratora/korekty testu poza allowlistą.
2. tsc: 1 błąd dziedziczony z bazy (eventViewport.ts:38) — dispatch wymaga zera błędów.
3. Testy przeglądarkowe (live/browser) niewykonane.

RUNDY: 1/5 (Operator HAIKU 5.5; Evaluator/FC nie uruchamiane w tej rundzie)
NASTĘPNY KROK: (a) orkiestrator decyduje: zaktualizować 6 oczekiwań zasięgu w gra/tools/units-battle-rules-data-test.cjs na 1 (zgodnie z łańcuchem) albo wycofać zasięg 1 w danych; (b) potwierdzić błąd tsc na bazie 886a4736a; (c) pomiar przed/po dla testów przeglądarkowych (battle-*-live/browser) w środowisku z Chromium; (d) dopiero potem Evaluator/Final Control.
DEPLOY/PUSH: NIE WYKONANO (zgodnie z dispatchem: bez pushu na main, bez deployu; gałąź lokalna autobot-wip/INTEG-B7-r1 nie została wypchnięta).
