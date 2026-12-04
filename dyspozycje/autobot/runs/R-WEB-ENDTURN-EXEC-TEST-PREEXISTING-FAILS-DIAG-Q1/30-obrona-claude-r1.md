# R-WEB-ENDTURN-EXEC-TEST-PREEXISTING-FAILS-DIAG-Q1 — obrona Operatora (runda 1, odpowiedź na raport Evaluatora)

STATUS: PASS-WITH-NOTES
DOMAIN: PROCESS (diagnoza testu; zero zmian w gra/src, gra/data, istniejących testach i progach)
TEMAT: R-WEB-ENDTURN-EXEC-TEST-PREEXISTING-FAILS-DIAG-Q1
GOAL: odpowiedzieć na pięć zarzutów (commit 6f8d3088b) dowodem; dla zarzutu 1 (kolejka bitew na żywo) podjąć próbę odtworzenia; tabela 7/7 bez zmian werdyktów.
BAZA/KANDYDAT: 24c7bf9b9 (kandydat obrony; baza origin/main 62455802a)

## ODPOWIEDZI NA ZARZUTY

### Zarzut 1 — brak odtworzenia kolejki bitew na żywo: PRZYJMUJĘ (częściowo wykonane, wynik: NIE ZMIERZONO dla kolejki)

Co zrobiono: zbudowano bundle Vite z kandydata (`vite build`, poza repo, /tmp/claude-0/hx-r2/dist), uruchomiono harness `advanceTurn()` z dispatch-brancha (patrz zarzut 2) przez Chromium (`?playtest=mapa&civTest=1&civSeed=4242`), 8 tur (1 → 9), każda tura przez prawdziwy przycisk i obsługę blokad jak gracz. Skrypt: `gra/tools/endturn-exec-diag-live2.cjs`.

Wynik (surowe wyjście, `data/live-8turns-seed4242.txt`):
- 8/8 tur `advanced=true`, `reason=ok`; `errors: []` (0 pageerror, 0 console.error).
- Blokady obsłużone: wyłącznie `techNotice` (tura 2 i 8, „zamknięto”). Brak blokad `battle`, `offer`, `forcedPeace`, `nns`, `diploAudience`, `armyMerge`.
- Stan bitew w każdym z 8 zapisów przed kliknięciem: `preBattleOpen=false, pendingAuto=false, sceneOpen=false, summaryOpen=false, resolving=false`.
- Scenariusz kolejki bitew (odłożona auto-bitwa, flush przy klikaniu) NIE ZOSTAŁ odtworzony: w tym przebiegu żadna bitwa nie została wygenerowana ani odłożona. Nie znaleziono publicznego haka, który wymusza odłożenie bitwy w żywej grze (przeszukano `__aiTradeWiringTestDebug`: brak metody dodającej bitwę do kolejki; `flushBattles` i `closeBattleSummary` działają tylko na istniejącym stanie).
- Nie podjęto próby wymuszenia wojny (zmiana stosunków przez hak `setRelationTotal`) ani dłuższych przebiegów (>8 tur): ograniczenie czasu tej rundy.

Wniosek: dla kolejki bitew — NIE ZMIERZONO na żywo. Zaktualizowany tekst raportu 10-operator z 1. rundy (sekcja „NIE ZMIERZONO: odtworzenie kolejki bitew”) pozostaje prawdziwy. Werdykt B dla 7 asercji opiera się na dowodzie z fixtury (ReferenceError w `advanceSeat`, wyjątek `empireFoodStates is not defined` / `_nnsHumanForecast is not defined`, po uzupełnieniu trzech deklaracji 54/0) i na kodzie gry, nie na pomiarze kolejki na żywo. Zaznaczam to wprost: wniosek B dla scenariuszy B2/D/G jest oparty na kodzie i wyniku fixtury; scenariusz kolejki na żywo nie został potwierdzony.

### Zarzut 2 — pominięty `gra/tools/live-harness-endturn.cjs`: PRZYJMUJĘ

Plik istnieje na gałęzi dispatchów (`origin/claude/sprawdzenie-funkcjonalnosci-ek4ra0`, blob 992dfa554, 351 linii) i nie ma go na kandydacie. Operator w 1. rundzie błędnie zapisał „nie istnieje” — sprawdzono tylko kandydat. W tej rundzie plik użyty: skopiowany jako `gra/tools/endturn-exec-diag-harness.cjs` (nazwa zgodna z allowlistą; zależności `measure-reject-offers.cjs`, `measure-forced-peace.cjs`, `measure-close-modals.cjs` są na kandydacie, `node -e require` przechodzi). Zmieniono tylko nazwę pliku; treść bez zmian.

### Zarzut 3 — niewyjaśniony overlay `div.vsc-overlay.win` po turze 2: PRZYJMUJĘ (NIE ZBADANO nadal; nowy przebieg go nie odtworzył)

W 8-turowym przebiegu z zarzutu 1 `winOverlay=false` przed każdym kliknięciem tury 1–9 (`data/live-8turns-seed4242.json`, pole `perTurn[i].before.winOverlay`). Poprzednia obserwacja (kliki 2–4 po turze 2 w `endturn-exec-diag-live.cjs`) nie została odtworzona tym skryptem, który ma inną sekwencję (zamknięcie ekranu powitalnego, `foundFirstCity`, obsługa modali). Przyczyny nie ustalono; nie twierdzę, że to zamierzony skutek AIEMPTYCITY Q57=C. Nie wpływa na werdykt B dla siedmiu asercji (te padają w fixturze, nie w żywej grze).

### Zarzut 4 — bisect ograniczony do pary commitów: ODRZUCAM z dowodem

Dowód:
- `git diff --stat 22b62f79a 9eaf5e958 -- gra/tools/endturn-battle-deadlock-exec-test.cjs` → pusty wynik: plik testu jest identyczny w obu commitach, więc różnica wyniku pochodzi wyłącznie z kodu gry.
- 22b62f79a: `49 pass, 0 fail` (49 asercji, wszystkie zielone, w tym wszystkie 7 spornych).
- 9eaf5e958: `42 pass, 7 fail` (te same 49 asercji; czerwone dokładnie 7 spornych: B2, D2×2, D3×2, G5, F-M4).
- Liczba asercji w obu wynikach = 49, a w rodzicu wszystkie są zielone. Zatem dla każdej z 7 asercji ostatni zielony commit to 22b62f79a, a pierwszy czerwony to 9eaf5e958 (jeden krok, bez potrzeby dalszego bisectu). Bisect per asercja dałby ten sam wynik.

### Zarzut 5 — poprawka fixtury (54/0) nie wdrożona w oryginalnym teście: PRZYJMUJĘ jako stan zgodny z dispatchem

Nie zmieniono `gra/tools/endturn-battle-deadlock-exec-test.cjs` (zakaz zmian istniejących testów i progów, dispatch pkt „ZAKAZ”). Oryginał pozostaje 47 pass / 7 fail na kandydacie. Kopia diagnostyczna `gra/tools/endturn-exec-diag-fixture-patched.cjs` (54/0) jest tylko dowodem przyczyny, nie wdrożoną poprawką. Wdrożenie = osobny temat testowy (zgodnie z ENDEXEC w kolejce orkiestratora).

## TABELA 7/7 — bez zmiany werdyktów

| # | Asercja | Werdykt | Dowód | Commit graniczny | Propozycja |
|---|---|---|---|---|---|
| 1 | [B2] klik 2 kończy turę | B | `threw: empireFoodStates is not defined`; po 3 deklaracjach ended=1 (10-operator) | 9eaf5e958 (22b62f79a 49/0 → 9eaf5e958 42/7) | poprawka testu: 3 deklaracje w prelude fabryki |
| 2 | [D2 advanceSeat] wyjątek z showPreBattle nie wychodzi z kliknięcia | B | ReferenceError z fixtury (nie z showPreBattle); 10-operator | 9eaf5e958 | j.w. |
| 3 | [D3 advanceSeat] koniec tury po ≤5 kliknięciach | B | endTurn=0, klik nie dociera do endActiveHumanTurn | 9eaf5e958 | j.w. |
| 4 | [D2 triggerPlayerEndTurn] wyjątek nie wychodzi z kliknięcia | B | ten sam mechanizm | 9eaf5e958 | j.w. |
| 5 | [D3 triggerPlayerEndTurn] koniec tury ≤5 kliknięć | B | ten sam mechanizm | 9eaf5e958 | j.w. |
| 6 | [G5] koniec tury po rozstrzygnięciu bitwy | B | `threw: _nnsHumanForecast is not defined` | 9eaf5e958 | j.w. |
| 7 | [F-M4] osłabiona bramka czerwieni C2 | B | mutant M4 trafia w ten sam ReferenceError; po stubie wykryty | 9eaf5e958 | j.w. |

Uwaga o zakresie werdyktu B: dowód dotyczy fixtury; scenariusz kolejki bitew na żywo NIE ZMIERZONO (zarzut 1). Dla żadnej asercji nie stwierdzono werdyktu A.

## PLIKI W COMMICIE

- `dyspozycje/autobot/runs/R-WEB-ENDTURN-EXEC-TEST-PREEXISTING-FAILS-DIAG-Q1/30-obrona-claude.md` (ten raport)
- `dyspozycje/autobot/runs/R-WEB-ENDTURN-EXEC-TEST-PREEXISTING-FAILS-DIAG-Q1/data/live-8turns-seed4242.txt` i `.json` (surowy wynik 8 tur na żywo)
- `gra/tools/endturn-exec-diag-harness.cjs` (kopia `live-harness-endturn.cjs` z gałęzi dispatchów, nowa nazwa)
- `gra/tools/endturn-exec-diag-live2.cjs` (skrypt przebiegu live: welcome → foundFirstCity → advanceTurn × N)

Zero zmian w gra/src, gra/data, istniejących `*-test.cjs`, progach, WERSJE.md, gra-robocza/, rust-port/.

## BLOKADY

Brak blokad procesowych. Ograniczenie merytoryczne: kolejka bitew na żywo NIE ZMIERZONO (brak haka wymuszającego odłożoną bitwę; 8 tur bez bitwy).

## RUNDY

2/5 (obrona po zarzutach Evaluatora; werdykt sugerowany PASS-WITH-NOTES, bez pytania do właściciela — decyzje są inżynierskie).

## UWAGI-DLA-ORKIESTRATORA

- Zarzut 1 nie jest zamknięty w pełni: aby odtworzyć kolejkę bitew na żywo, potrzebny jest hak testowy (np. wymuszenie bitwy AI w ?civTest=1) — to zmiana gra/src, więc poza tym tematem; do decyzji orkiestratora (osobny temat, jeśli uznany za potrzebny przed wdrożeniem poprawki fixtury).
- Werdykt B dla 7 asercji nie wymaga live (dowód z fixtury i bisectu wystarczający dla testu), ale wpis „zachowanie gry jest zamierzone” dla B2/D/G jest oparty na kodzie, nie na pomiarze live.
- Dług testowy (ogólny): fixture z ręczną maską gubi każdy nowy identyfikator dodany do advanceSeat (tu: `empireFoodStates`, `_nnsHumanForecast`). Propozycja asercji kontrolnej — już w raporcie 10-operator.
- Sprzątanie: `/tmp/claude-0/hx-r2` (dist, npmci.log) jest własnym katalogiem tematu; zostanie usunięty po zakończeniu, bez ruszania cudzych /tmp.

NASTĘPNY KROK: Evaluator r2 (weryfikacja: `data/live-8turns-seed4242.txt`, `git diff --stat 22b62f79a 9eaf5e958 -- gra/tools/endturn-battle-deadlock-exec-test.cjs` pusty, kopia harnessu = blob 992dfa554 z dispatch-brancha); decyzja o hacku bitwy → orkiestrator.
DEPLOY/PUSH: NIE WYKONANO
