STATUS: PASS-WITH-NOTES
DOMAIN: PROCESS
TEMAT: R-WEB-ENDTURN-EXEC-TEST-FIXTURE-FIX-Q1
GOAL: naprawić 7 przedistniejących czerwonych asercji exec-testu końca tury (artefakt fixtury) bez zmian gry i asercji
ZMIANY/COMMIT: oceniany kandydat 50a63036592d0270d17d94e6a958812ac481d66c, baza 62455802a. `git diff --name-only`: tylko gra/tools/endturn-battle-deadlock-exec-test.cjs (+6 linii: 4 komentarz, 3 deklaracje `_nnsHumanForecast`, `empireFoodStates`, `ME()`) oraz raport 10-operator-claude.md. Zero zmian gra/src, gra/data; asercji/progów nie ruszono (diff = wyłącznie wstawka w prelude fabryki).
TESTY (własne, surowe wyjście, worktree detach @50a63036; npm ci w gra/):
- tsc --noEmit: 0 błędów; logic 213/213; tech-tree 20/0; research 33/0; unit-replace 21/21; combat 6/6; unit-power 6/0.
- exec-test PRZED (plik z 62455802a): 47 pass, 7 fail (B2, D2 x2, D3 x2, G5, F-M4).
- exec-test PO (kandydat): 54 pass, 0 fail, exit 0.
Tabela mutacji (mutacja na źródle w moim worktree, po teście `git checkout -- src`, status czysty):
| mutacja | wynik | wykryta |
| M1 advanceSeat: wyłączone healStuck (main.ts:50312) | 38 pass / 16 fail | TAK |
| M2 advanceSeat: bramka `canPlayerInitiateEndTurn` -> `if (false)` (main.ts:50336) | 36 pass / 18 fail | TAK |
| M3b healStuck: usunięty warunek isTechDiscoveryNoticeOpen (main.ts:44153) | [J] FAIL, [J2] FAIL; run przerwany wyjątkiem własnej podmiany M8 (needle nieobecny) | TAK (J/J2) |
| M3a canPlayerInitiateEndTurn: usunięta gałąź isTechDiscoveryNoticeOpen (main.ts:44057) | 54 pass / 0 fail | NIE (luka pokrycia, nie błąd fixtury) |
| M4 preBattle.ts cofnięty do 777ffdeed | 52 pass / 2 fail ([K], [K2]) | TAK |
Zgodne co do liczb z tabelą Operatora (38/16, 36/18, 52/2, J/J2, M3a 54/0).
Wywołania testu w bramkach zbiorczych: grep nie wykazał skryptu/package.json wymuszającego liczby 47/7; brak zapisanych oczekiwanych liczb do aktualizacji.
BLOKADY: brak. Zarzutów blokujących brak.
UWAGI: (1) M3a niewykrywana przez exec-test — osobny temat testowy (scenariusz klik z otwartą kartą technologii), poza zakresem. (2) M3b: test ma wewnętrzną podmianę M8 z needle zależnym od tekstu źródła, więc przy mutacji tej linii run kończy się wyjątkiem po J/J2 — artefakt harnessu, nie zmieniano. (3) Test czerwieni też przy własnych mutacjach F-M* czytających main.ts z dysku, bez wpływu na wynik kandydata. (4) Poziom maksymalny: nie dotyczy (test bez suwaków/trudności).
RUNDY: Evaluator r1/5
NASTĘPNY KROK: Obrona -> Final Control; integracja razem z NONDET (FALA) po FC.
DEPLOY-PUSH: NIE WYKONANO
