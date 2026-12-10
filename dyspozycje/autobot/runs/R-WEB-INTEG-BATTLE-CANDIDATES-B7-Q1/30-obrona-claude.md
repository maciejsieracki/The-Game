# Obrona Operatora r1 — R-WEB-INTEG-BATTLE-CANDIDATES-B7-Q1

STATUS: PASS-WITH-NOTES
DOMAIN: PROCESS/GAME
TEMAT: R-WEB-INTEG-BATTLE-CANDIDATES-B7-Q1
GOAL: integracja 8 kandydatów bitewnych na origin/main 886a4736a; zamknięcie zarzutów Evaluatora (d58c031e7 / b86386113).
BAZA: origin/main 886a4736a. KANDYDAT wejściowy obrony: d58c031e7. Czubek obrony: patrz sekcja ZMIANY/COMMIT.

## Odpowiedzi na zarzuty

| nr | zarzut | werdykt | dowód / działanie |
|---|---|---|---|
| 1 | 6 czerwonych asercji „Zasięg ataku (hex)” (units-battle-rules-data-test) | PRZYJMUJĘ — błąd testu, nie danych | Zasięg 1 dla 6 hybryd został wpisany celowo w `424f23802` (B3 salwa, runda 2, decyzja orkiestratora r2: „zasieg wrecz 1; salwa oszczepow tylko w zwarciu, bez wymuszenia zasiegu 2”). Test `battle-hybrid-salvo-test` (zasięg 1) jest zgodny z danymi. Test `units-battle-rules-data-test` nadal oczekiwał 2 (stan z B1 `011478ac6`). Poprawiono oczekiwania tabeli `hybrydy` (linie 50–55) z 2 na 1. Wynik: `node gra/tools/units-battle-rules-data-test.cjs` → **76 pass / 0 fail** (przed: 70/6). |
| 2 | tsc: TS2488 w `src/ui/eventViewport.ts:38` | ODRZUCAM jako regresję kandydata; bramka „tsc bez błędu” NIE SPEŁNIONA | `git diff --stat 886a4736a d58c031e7 -- gra/src/ui/eventViewport.ts` = pusty (plik nietknięty przez integrację). Błąd jest przedistniejący w bazie (potwierdzony przez Evaluatora na 886a4736a). Naprawa wymagałaby zmiany poza allowlistą (`gra/src/ui/`), więc NIE wprowadzono jej. Do decyzji orkiestratora. Wynik własny: `npx tsc --noEmit` w gra/ → 1 błąd (ten sam), exit 2. |
| 3 | brak formalnej listy zmienionych pól units.json | PRZYJMUJĘ — uzupełniono | Skrypt porównania (Python, plik poza repo) baza 886a4736a vs kandydat d58c031e7: 75 jednostek w obu, 0 dodanych/usuniętych, **60 zmienionych pól w 14 jednostkach** (lista poniżej). |
| 4 | brak porównania baza vs zintegrowany dla testów live/browser i sweepu battle-* | PRZYJMUJĘ — NIE ZMIERZONO | Brak Chromium w środowisku (testy live/browser nieuruchamialne). Sweep battle-* nie wykonany w tej rundzie (poza wymienionymi niżej testami węzłowymi). |

## Lista zmian pól units.json (baza 886a4736a → kandydat d58c031e7)

Zmiany danych liczbowych (wartość bazy → kandydata):

- Hastati: Atak dystansowy 4→6; missileAttack 4→6; Zasięg ataku (hex) 2→1; fieldPower 57.5→58.5
- Medżaj (Gwardia Faraona): Atak dystansowy 3→4; missileAttack 3→4; fieldPower 64.5→65; Rola (linia) „Wręcz”→„Dystans”
- Gaesatae: Atak dystansowy 0→4; missileAttack 0→4; Ilość pocisków —→4; Zasięg ataku (hex) —→1; fieldPower 29.5→31.5
- Wojownik germański: Zasięg ataku (hex) 2→1
- Drużynnik: Atak dystansowy 7→4; missileAttack 7→4; Ilość pocisków —→2; Zasięg ataku (hex) 2→1; fieldPower 36→34.5
- Thorakites: Atak dystansowy 6→4; missileAttack 6→4; Ilość pocisków —→2; Zasięg ataku (hex) 2→1; fieldPower 41→40
- Evocati: Ilość pocisków —→2; Zasięg ataku (hex) 2→1
- Gwardzista z champi: Atak dystansowy 5→0; missileAttack 5→0; Zasięg ataku (hex) 2→—; fieldPower 44.5→42
- Zwiadowca, Galera, Taran, Taran okuty, Katapulta, Wieża oblężnicza: Kara obrony z flanki (%) —→50; Kara obrony z tyłu (%) —→80 (dla Zwiadowcy i Galery; pozostałe 4 jednostki oblężnicze: ten sam wpis — łącznie 12 pól z FLANK6/REAR6)

Zmiany tekstowe (Opis, Historia, Uwagi, Top3): Hastati, Medżaj, Gaesatae, Wojownik germański, Drużynnik, Thorakites, Evocati, Gwardzista z champi (teksty zgodne z hybrydami; Top3 Hastati i Medżaja zsynchronizowane z wartościami).

Liczba zmienionych pól: 60 (wg skryptu porównania, włącznie z tekstowymi). Źródła: BATDATA 011478ac6/d54e27eb7, JAVPOW 144adf683/812e2a701, UNITTXT 7377ebaab/1b739050f, FLANK6 8038beef4/233b7c1a9, REAR6 d9a98a812/..., B3 424f23802. Konflikt units.json w scaleniu rozwiązany sumą zmian obu stron (sprawdzone: każda zmiana z każdej gałęzi obecna w wyniku).

## Testy (wynik własny, wyjście surowe)

| test | wynik |
|---|---|
| tsc --noEmit (gra/) | 1 błąd TS2488 eventViewport.ts:38 (przedistniejący, patrz zarzut 2) — NIE ZIELONE |
| units-battle-rules-data-test | 76 pass / 0 fail (po poprawce oczekiwań zasięgu) |
| logic-test | LOGIC OK (213/213) |
| tech-tree-test | 20 pass, 0 fail |
| research-test | ALL GREEN |
| unit-replace-test | WSZYSTKIE TESTY ZIELONE (21/21) |
| combat-test | All sanity checks passed |
| unit-power-test | 6 pass, 0 fail |
| unit-power-sort-test | 13 pass, 0 fail |
| battle-engagement-lock-test | OK (12 scenariuszy, 3 bitwy AUTO) |
| battle-cavalry-melee-exception-test | OK (7 bitew AUTO) |
| battle-hybrid-salvo-test | OK (3 bitwy AUTO, zasięg 1) |
| wiki-rules-text-guard-test | GREEN 23 PASS, 0 FAIL |
| wiki-no-dev-keys-guard-test | GREEN, 0 trafień |

NIE URUCHOMIONO / NIE ZMIERZONO: testy live/browser (brak Chromium); mutacje M1–M5 (battle-engagement-lock, cavalry, hybrid-salvo); natural-chariot-*, siege-machines-walls, stophint, flank6/rear6 (nie uruchamiane w tej rundzie); porównanie baza vs zintegrowany dla sweepu battle-*; build vite (nie wykonany).

## Zmiany w tej rundzie

- `gra/tools/units-battle-rules-data-test.cjs`: tabela `hybrydy` — `range` 2 → 1 dla Hastati, Wojownik germański, Evocati, Thorakites, Drużynnik, Gaesatae (zgodnie z B3 / 424f23802). Tylko oczekiwania testu, bez zmiany danych ani logiki.
- Brak zmian w `gra/src`, `units.json`, `wikiBundle.json`.

## BLOKADY (do decyzji orkiestratora)

1. Bramka tsc nie jest zielona: TS2488 w `gra/src/ui/eventViewport.ts:38` — przedistniejący w bazie 886a4736a; naprawa poza allowlistą integracji.
2. Testy live/browser i pełny sweep battle-* baza vs zintegrowany NIE ZMIERZONO (brak Chromium).
3. Formalna lista pól (zarzut 3) uzupełniona powyżej, ale weryfikacja w grze nie była wykonana.

## RUNDY

1/5 obrony (Operator HAIKU; wejście: raport Evaluatora b86386113, 4 zarzuty; decyzja wymagana: punkt BLOKADY 1).

## NASTĘPNY KROK

Evaluator: sprawdzić poprawkę oczekiwań zasięgu (76/0) i wpis wyjątku dla tsc; orkiestrator: decyzja o TS2488 (osobny temat naprawy src/ui lub zgoda na poprawkę w tej integracji), oraz uruchomienie testów browser/live na maksimum poza sesją Operatora.

## DEPLOY/PUSH: NIE WYKONANO
