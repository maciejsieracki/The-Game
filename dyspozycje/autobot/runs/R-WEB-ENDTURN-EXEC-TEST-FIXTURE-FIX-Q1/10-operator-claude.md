# R-WEB-ENDTURN-EXEC-TEST-FIXTURE-FIX-Q1 — raport Operatora (runda 1/5)

STATUS: PASS-WITH-NOTES
DOMAIN: INFORMATIONAL (zmiana wyłącznie w narzędziu testowym; zero zmian w gra/src i gra/data)
TEMAT: R-WEB-ENDTURN-EXEC-TEST-FIXTURE-FIX-Q1
GOAL: usunąć 7 przedistniejących czerwonych asercji exec-testu końca tury wynikających z artefaktu fixtury (brak deklaracji globalnych czytanych przez advanceSeat() w main.ts), bez zmiany asercji i progów.
BAZA: 62455802a359f05d4e670ad080eb36ffb5764942 (origin/main, kandydat NONDET r5)

## ZMIANY / COMMIT

- `gra/tools/endturn-battle-deadlock-exec-test.cjs`: +6 linii, tylko w preludium fabryki fixtury (po deklaracji `nnsGateForPlayer`):
  - `let _nnsHumanForecast: any = null;`
  - `let empireFoodStates: any = new Map();`
  - `function ME(): number { return 0; }`
  - komentarz (3 linie) z odwołaniem do 9eaf5e958 / R-WEB-STARVATION-IMPL-Q44A.
- Zmieniono wyłącznie te 6 linii (`git diff --stat`: 1 plik, 6 insertions, 0 deletions). Asercje, progi, `FN_HEADERS` i inne testy bez zmian.
- Nagłówek pliku NIE został zmieniony (nazwa pliku w nagłówku pozostaje oryginalna).
- Commit: SHA w polu `sha` wyniku orkiestratora (commit obejmuje plik testu i ten raport).
- Źródła `gra/src/main.ts` i `gra/src/ui/preBattle.ts` po mutacjach przywrócone (`git checkout --`); `git status` przed commitem: tylko plik testu i raport.

## TESTY

Bramka główna (`node tools/endturn-battle-deadlock-exec-test.cjs`, z gra/):

| Stan | Wynik |
|---|---|
| Oryginał (62455802a, przed poprawką) — zmierzone | 47 pass, 7 fail |
| Po poprawce (zmieniony plik) — zmierzone | **54 pass, 0 fail** (rc=0) |

Czerwone przed poprawką (zmierzone, 7 asercji): [B2], [D2 advanceSeat], [D3 advanceSeat], [D2 triggerPlayerEndTurn], [D3 triggerPlayerEndTurn], [G5], [F-M4] — zgodnie z dispatchem.

Bramki pozostałe (kod gry bez zmian):

| Bramka | Wynik (zmierzony) | Oczekiwane |
|---|---|---|
| `npx tsc --noEmit` | rc=0 | 0 |
| logic-test | 213 linii PASS, 0 FAIL | 213 |
| tech-tree-test | 20 pass, 0 fail | 20 |
| research-test | 33 / 0 (TOTAL 33) | 33 |
| unit-replace-test | 21 linii [OK], rc=0 | 21 |
| combat-test | "All sanity checks passed." rc=0 | 6 |
| unit-power-test | 6 pass, 0 fail | 6/0 |

Instalacja: w worktree wykonano `npm ci --ignore-scripts` w gra/ (brak node_modules w worktree; wymagane przez `esbuild` w teście). Nie wykonano `npm run build/dev`.

### Tabela mutacji (kopia źródła w worktree, każda przywracana po teście)

| # | Mutacja w gra/src | Wynik testu | Wykryta? |
|---|---|---|---|
| M1 | advanceSeat(): wyłączone wywołanie `healStuckDeferredPreBattleQueueOnEndTurnAttempt()` (main.ts ~50312) | 38 pass, 16 fail | TAK (oczekiwane ~38/16) |
| M2 | canPlayerInitiateEndTurn(): `if (true) return true;` na początku (bramka wyłączona) | 36 pass, 18 fail | TAK (oczekiwane ~36/18) |
| M3 | canPlayerInitiateEndTurn(): usunięty warunek `isTechDiscoveryNoticeOpen()` (main.ts ~44057, gałąź z komunikatem „Zamknij kartę odkrycia technologii”) | 54 pass, 0 fail | NIE — patrz UWAGI |
| M3b | healStuck…(): usunięty warunek `isTechDiscoveryNoticeOpen()` (main.ts ~44153, bramka NONDET r2: zegar nie kasuje kolejki pod modalem technologii) | scenariusz [J] FAIL, [J2] FAIL; run przerwany w autotestowej podmianie (patrz UWAGI) | TAK |
| M4 | gra/src/ui/preBattle.ts przywrócone do 777ffdeed (scenariusz K czerwony) | 52 pass, 2 fail: [K] FAIL, [K2] FAIL | TAK |

Liczba wykrytych mutacji w sensie kryterium (bramka NONDET r2 + wyłączenie healStuck + wyłączenie bramki + cofnięcie preBattle): 4/4 (M1, M2, M3b, M4).

## UWAGI (kluczowe dla orkiestratora)

1. **M3 (warunek w canPlayerInitiateEndTurn) NIE jest wykrywany przez exec-test.** Test nie ma scenariusza, w którym otwarta karta technologii blokuje klik przez tę gałąź (`env.techNotice` ustawiane tylko w scenariuszu J, który dotyczy healStuck). To luka pokrycia, nie błąd fixtury; asercji nie dodawano (zakaz zmiany asercji). Zalecenie: osobny temat testowy (scenariusz klik-z-modalem-technologii), NIE zawarty w tym temacie. Interpretacja dispatchu: „gate NONDET r2” = bramka w healStuck (M3b), wykryta.
2. **M3b — artefakt harnessu:** test ma wewnętrzną podmianę `M8` (needle `      if (isTechDiscoveryNoticeOpen()) return;`), która czyta źródło z dysku. Po mutacji needle nie pasuje i harness przerywa się wyjątkiem (`replaceOnce`, linia ~759) przed wypisaniem podsumowania. Wynik M3b odczytano z wykonanych asercji [J], [J2] (czerwone). Nie zmieniano harnessu (poza allowlistą).
3. **Brak zapisanych oczekiwanych liczb w repo.** `git grep endturn-battle-deadlock-exec` (poza dyspozycjami) zwraca tylko sam plik testu; nie ma bramki zbiorczej ani package.json-skryptu, który go wywołuje. Wzmianki liczbowe w `dyspozycje/analizy/DLUG-TESTOWY-Q16-2026-11-28.md` są historyczne i nie zostały zmienione.
4. Maksymalny poziom testowy (zasada testowania): NIE DOTYCZY — test nie mierzy suwaków ani poziomów trudności.
5. Zakres: zero zmian w gra/src, gra/data, WERSJE.md, gra-robocza/, rust-port/. Brak `git add -A`, brak --no-gpg-sign, brak sesji/zadań.
6. Pliki pomocnicze wygenerowane przez uruchomienie testu (`tools/.endturn-exec-*`) usunięto; `node_modules` w worktree pozostaje (ignorowany przez git).

## RUNDY

1/5 (runda 1 Operatora; wynik do Evaluatora).

## NASTĘPNY KROK

Evaluator (SONNET): zweryfikować diff (6 linii, tylko prelude), powtórzyć 47/7 → 54/0, mutacje M1/M2/M4 oraz M3b (wynik J/J2), zanotować lukę M3 jako osobny temat testowy.

DEPLOY/PUSH: NIE WYKONANO
