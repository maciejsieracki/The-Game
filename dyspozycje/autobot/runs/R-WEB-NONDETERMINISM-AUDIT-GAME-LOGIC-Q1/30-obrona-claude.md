# Obrona Operatora r3 — R-WEB-NONDETERMINISM-AUDIT-GAME-LOGIC-Q1 (Haiku, 2026-12-04)

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-NONDETERMINISM-AUDIT-GAME-LOGIC-Q1
GOAL: odpowiedź na zarzuty Evaluatora r3 (commit dad094d2d24b5c84bdf8867d0702c7e7c4fb0fcf, raport 20-evaluator-claude.md): każdy zarzut przyjęty albo odrzucony z dowodem. Pomiary live (zarzuty 1 i 2) NIE wykonane w tej rundzie.
KANDYDAT: 8affa02de402a2a16b5f3eee6930a20448b9a950 (checkout --detach; czubek = commit r3 obrony z poprawką healStuck i testem J). Ten raport zastępuje wcześniejszą wersję, która opisywała kandydata 4307ed02f i deklarowała brak commita; commit 8affa02de istnieje i zawiera poprzednią wersję tego pliku.

## Poprawka w tej rundzie

Kod w tej rundzie NIE zmieniony (poza kandydatem 8affa02de): gra/src/main.ts:44153 — bramka `if (isTechDiscoveryNoticeOpen()) return;` przed zegarem 8 s w healStuck. Test: gra/tools/endturn-battle-deadlock-exec-test.cjs, scenariusze J/J2 i mutacja F-M8.

## Odpowiedzi na zarzuty

1. (zegar 8 s: liczba uruchomień, prób zakończenia tury, odłożonych bitew, werdykt TAK/NIE, n>=6) — PRZYJMUJĘ. NIE ZMIERZONO. Pomiar live wymaga harnessu, który przechodzi przez blokady „Zakończ turę” (oferty AI, prognoza skarbca, podsumowanie bitwy); ten harness to temat LIVEHARN (#304), jeszcze nieukończony. Hak diagnostyczny nie został wpięty do kopii buildu. Brak liczb = brak dowodu częstości; werdykt „zegar uruchamia się w zwykłej grze” NIE ROZSTRZYGNIĘTY.
2. (tabela #18: ziarna 123 i 42, Worker vs wątek główny, 3×2) — PRZYJMUJĘ. NIE ZMIERZONO; harnessu nie uruchomiono w tej rundzie (brak zbudowanego bundla i próby przebiegu w Chromium).
3. (istnieją harnessy live: ai-army-live-measure.cjs, ai-city-live-measure.cjs itd.) — PRZYJMUJĘ. Zarzut trafny: „brak harnessu” był nieprawdziwy. Nie podjęto adaptacji żadnego z nich — w tej rundzie stan: NIE ZMIERZONO bez próby.
4. (wariant zależny od szybkości maszyny, właściwy #4, nie zbadany; brak testu czerwony→zielony) — PRZYJMUJĘ. Test J pokrywa zegar przy OTWARTYM modalu technologii, nie wariant „wolna maszyna bez modalu”. Ryzyko otwarte: w healStuck, gdy nie ma modalu i kolejka jest starsza niż 8000 ms, zegar czyści kolejkę odłożonych bitew (main.ts:44155–44157). Ścieżka ta ma zachowanie zależne od czasu ścienny; nie zbadano, czy w normalnej grze osiąga ją szybka maszyna. Brak testu symulującego opóźnienie.
5. (teza „zegar praktycznie tylko przy endTurnInProgress===true” niedowiedziona; flush i wyjątek flusha) — PRZYJMUJĘ część dotyczącą wniosku z kodu i poprawkę zachowuję. Dowód z kodu (zgodny z raportem Evaluatora): main.ts:44146 `if (!endTurnInProgress) flushDeferredPreBattleSafely('healStuck')` — flush działa przy endTurnInProgress=false; ui/preBattle.ts (flushDeferredAutoPreBattle) jest no-op przy `isOtherEndTurnModalOpen()`, które obejmuje isTechDiscoveryNoticeOpen() (main.ts:36116). Przed poprawką zegar kasował kolejkę pod żywym modalem technologii. Ścieżka wyjątku flushDeferredPreBattleSafely (hidePreBattle bez ekranu) — NIE ZBADANO; PRZYJMUJĘ jako otwartą.
6. (propozycja `if (endTurnInProgress) return;` nieprzetestowana) — PRZYJMUJĘ. Tej propozycji nie wdrożono. Wdrożona bramka (technologia) ma test.

## Pomiary / testy (kandydat 8affa02de, surowe wyniki z tej rundy)

Środowisko: `npm ci --ignore-scripts` w gra/ (exit 0, 0 błędów instalacji; komunikat audytu o podatnościach pominięto — poza zakresem).

- `tsc --noEmit` (gra/): exit 0.
- `endturn-battle-deadlock-exec-test.cjs`: exit 1, wynik **45 pass / 7 fail**. FAIL: B2, D2 advanceSeat, D3 advanceSeat, D2 triggerPlayerEndTurn, D3 triggerPlayerEndTurn, G5, F-M4. Wszystkie 7 znane z wcześniejszych rund (przedistniejące względem tej poprawki; nie naprawiane — poza zakresem). Scenariusz J: `ok [J]`, `ok [J2]`, mutacja `ok [F-M8]`. UWAGA: wcześniejsza obrona podawała 47 pass / 7 fail; zapisuję 45 z tego uruchomienia — różnica nie została wyjaśniona.
- `logic-test.cjs`: exit 0, ostatni PASS [213] (213 testów).
- `tech-tree-test.cjs`: 20 pass, 0 fail.
- `research-test.cjs`: PASSED 33 / FAILED 0.
- `combat-test.cjs`: 6/6 pass.
- `unit-power-test.cjs`: 6 pass, 0 fail.
- unit-replace (5 plików, każdy exit 0): archer-slinger 51 OK / 0 FAIL; pełny koszt 40 passed / 0 failed; ai-unit-replace-same-rules 25 OK / 0 FAIL; multi-select i multitype-walk exit 0 (liczby nie wyciągnięte). Liczba „21” z dispatchu NIE zweryfikowana jednoznacznie.
- `ai-test.cjs`: 297 passed, 0 failed (exit 0).
- `save-block-ai-attack-window-test.cjs`: REAL_FAIL=0 MUTANT_FAIL=0.

Pomiary live (zarzuty 1, 2, 4 wariant zegara): NIE ZMIERZONO. Tabela #18 (Worker vs wątek główny, hashe map): NIE ZMIERZONO.

## BLOKADY

1. Zarzut 1: liczby zegara z przebiegów live — NIE ZMIERZONO (LIVEHARN #304 niegotowy).
2. Zarzut 2: tabela #18 Worker vs wątek główny — NIE ZMIERZONO.
3. Ścieżka wyjątku flushDeferredPreBattleSafely + zegar — NIE ZBADANO.
4. Zarzut 4: wariant zegara zależny od szybkości maszyny (bez modalu) — NIE ZBADANO; otwarte ryzyko klasy A/B do decyzji orkiestratora.
5. 7 przedistniejących FAIL w exec-test (B2, D2×2, D3×2, G5, F-M4) — poza zakresem, do osobnego tematu.
6. Rozbieżność liczby pass w exec-teście (47 w poprzedniej obronie vs 45 teraz) — nie wyjaśniona.

## Commit

Ta obrona nie była wcześniej zacommitowana w tym stanie. Commit wykonany zwykłym `git add <ścieżki>` + `git commit` (bez --no-gpg-sign, bez zmiany konfiguracji podpisu). Jeżeli podpis niedostępny — STATUS: INFRA (patrz SHA w odpowiedzi orkiestratora).

## NASTĘPNY KROK

Evaluator (r4): sprawdzić kod main.ts:44153 względem 8affa02de^ i scenariusz J; decyzja orkiestratora, czy pozostawić zegar 8 s bez zmian (otwarte NIE ZBADANO z zarzutów 1, 2, 4) czy zlecić osobny temat pomiarowy po LIVEHARN.

RUNDY: 3/5 (obrona r3; poprawka klasy A z testem J zachowana; pomiary 1/2 NIE ZMIERZONO; kolejna nieudana runda Haiku uprawnia do Sonnet wg zasady 2)
DEPLOY/PUSH: NIE WYKONANO
