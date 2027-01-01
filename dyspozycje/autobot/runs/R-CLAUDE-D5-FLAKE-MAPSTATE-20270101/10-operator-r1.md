# 10-operator-r1 — R-CLAUDE-D5-FLAKE-MAPSTATE-20270101

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-FLAKE-MAPSTATE-20270101
GOAL: Poz. 217: niestabilność `src-tauri/frontend-v2/src/main.mapState.test.mjs` (z poz. 198, nie odtworzona): 20 powtórzeń, przyczyna albo zapis w rejestrze.

## ZMIANY/COMMIT

Brak zmian w kodzie i w teście (K2, gałąź „nie odtworzono, bez zmian kodu”). Jedyny plik commitowany: ten raport, w katalogu runu (allowlista: katalog runu).

Baza: `5018a5b10b`. Worktree: `/tmp/claude-0/s/978716030049/scratchpad/wt-flms`, gałąź `claude-wip/d5-flms`. Przed raportem `git status` czysty poza raportem, `git diff --check` czysto.

Mutacja diagnostyczna (sekcja „Wrażliwość”) wykonana na KOPII testu `src/zz-flms-mut.test.mjs`, usuniętej po pomiarze. Oryginał nietknięty.

## Ustalenia wejściowe (K1: odtworzenie warunków)

- Dispatch wskazuje poz. 198 z gałęzi `rust-port-wip/claude-d5-tdat-fc` (pobrane `git fetch`). Z raportów tam: `R-CLAUDE-D5-TESTY-DATA-STREFA-20261231/13-final-control-r1.md` i `14-operator-r2.md`.
- Jedyna czerwień w tych raportach: `kD` (data 2027-01-01T12:00Z, `TZ=Pacific/Kiritimati`, LANG=C): `main.mapState.test.mjs` 135/136 na poziomie pliku, 14 subtestów zielonych, `rc=1`, ponowienie 3/3 zielone. Helper `until()` (linie 193–199, 400 x 5 ms) wskazany jako podejrzany.
- **Definicja kD przyjęta w tym temacie: 2027-01-01T12:00Z, `TZ=Pacific/Kiritimati`, LANG=C (definicja z `13-final-control-r1.md:6`, `git show rust-port-wip/claude-d5-tdat-fc:dyspozycje/autobot/runs/R-CLAUDE-D5-TESTY-DATA-STREFA-20261231/13-final-control-r1.md`).** Uzasadnienie: K1 każe odtwarzać warunki, w których czerwień faktycznie wystąpiła; tylko ta definicja ma obserwowaną czerwień (135/136, rc=1). Zapis `10-operator-r1.md` (tdat, linia 56) definiuje kD jako 2027-01-28 23:59Z, UTC, pl_PL (inny wariant, w którym tdat `14-operator-r2.md:42` zmierzył 5/5 w izolacji i 5/5 pod 5 równoległymi uruchomieniami). Wariant 2027-01-28 23:59Z został zmierzony w rundzie 3 (Obrona r3, wiersz „tdat” w tabeli K1 poniżej): 20/20 zielone. Wynik z gałęzi tdat (5/5) nie był dowodem; dowodem jest pomiar w tym temacie.
- Poz. 198 jako taka (`perf-report-pl-en.test.mjs:72`, regex `\d{2}`) jest naprawiona commitem `0c0a988037` (poza tym tematem). Ten temat dotyczy wyłącznie flake'a `main.mapState`.
- Ślad z innego raportu: `R-CLAUDE-D5-CI-FRONTEND-SCIEZKI-20261224/22-operator-r4.md`, BLOKADA 1. Ten sam test „each gesture on the map closes the open army list exactly when the web does” failował 2/6 przebiegów pod obciążeniem (wariant probe) i 0/4 bez obciążenia. Mechanizm tam nie ustalono.

## Środowisko pomiaru

- Węzeł Node v22.24.0, 4 rdzenie współdzielone z innymi tematami. `npm ci` w `src-tauri/frontend-v2` worktree (60 pakietów, rc 0).
- Preload zegara poza repo: `/tmp/claude-0/s/978716030049/scratchpad/flms/fakedate.mjs` (stały offset `Date.now` do `FAKE_NOW_ISO`, zegar płynie).
- Skrypty: `/tmp/claude-0/s/978716030049/scratchpad/flms/run.sh` (seria, opcjonalnie obciążenie 6 pętli), `/tmp/claude-0/s/978716030049/scratchpad/flms/run2.sh` (2 równoległe procesy na iterację, 12 pętli obciążających).
- Cargo: nie uruchamiano (test frontendowy, bez silnika). Katalog `.target` nie powstał.

## TESTY: wyniki (K1)

Źródło danych: wszystkie wiersze poniżej są pomiarem Operatora w tym temacie, z jednym wyjątkiem: wiersz „tdat” bez obciążenia (20/20, tabela, wiersz pod nagłówkiem `tdat: 2027-01-28T23:59Z`, bez „+ pętli obciążających”) to pomiar Obrony r3 (artefakty `scratchpad/flms/tdatUTC/`). Ewaluator nie powtórzył tych przebiegów (ani wariantu 40-przebiegowego, ani mutacji 60 ms); w Obronie r1 również nie powtórzono. Bramka języka: `node tools/i18n/check-new-code-en.mjs --base 5018a5b10b --head b996f673b7` daje 0 trafień, ale 0 plików i 0 linii w zakresie (zakres to wyłącznie pliki `.md` runu); wynik nie dowodzi czystości kodu, bo kodu w zakresie nie ma.

| warunki | przebiegi | wynik | czas wall (s) |
|---|---|---|---|
| Bazowe, bez daty/TZ (preload daty, domyślna TZ) | 2 | 2/2 zielone: 23 pass, 0 fail, 1 pominięty (pomiar na żądanie) | ok. 14,5 (user 7,6, sys 0,5 — jedyny pomiar CPU, 1 przebieg) |
| kD: 2027-01-01T12:00Z, Pacific/Kiritimati, bez obciążenia | 20 | **20/20 zielone** | 14,4–15,3 |
| kD + 6 pętli obciążających | 20 | **20/20 zielone** | 18,9–33,6 |
| kD + 12 pętli obciążających, 2 równoległe procesy testu na iterację | 20 iteracji = 40 przebiegów | **40/40 zielone** | (nie mierzono per przebieg) |
| tdat: 2027-01-28T23:59Z, `TZ=UTC`, `LANG=pl_PL.UTF-8`, `LC_ALL=pl_PL.UTF-8` (locale niezainstalowany w sandboxie: „setlocale: cannot change locale”, przebiegi w locale C), bez obciążenia; pomiar Obrony r3 | 20 | **20/20 zielone** (każdy: 23 pass, 0 fail, rc 0) | 14,5–15,2 |
| tdat + 6 pętli obciążających (runda 4, Operator r4): 2027-01-28T23:59Z, `TZ=UTC`, `LANG=pl_PL.UTF-8`, `LC_ALL=pl_PL.UTF-8` (locale niezainstalowany, przebiegi w locale C), pod obciążeniem | 20 | **20/20 zielone** (każdy: rc 0, 0 fail; artefakty `scratchpad/flms/tdatUTCload/`, `summary.txt`, `DONE`) | 21,1–28,4 |

Wariant tdat jest potwierdzony dwoma seriami po 20 przebiegów, 0 czerwieni: bez obciążenia (pomiar Obrony r3, `scratchpad/flms/tdatUTC/`) i pod obciążeniem (pomiar Operatora r4, `scratchpad/flms/tdatUTCload/`). Dane „FC r3” dla tego wariantu (20/20 normal i 20/20 pod obciążeniem) nie są przypisywane do żadnego pliku runu: raport FC r3 nie jest dostępny w tym worktree, więc wiersz pochodzi wyłącznie z pomiaru Operatora r4.

Łącznie 80 przebiegów w warunkach poz. 198 (kD) i pod obciążeniem: 0 czerwieni. Wiersz „tdat” (20 przebiegów, 0 czerwieni) to pomiar Obrony r3 w tym temacie (artefakty `scratchpad/flms/tdatUTC/`, `summary.txt` z 20 wierszami rc 0 fail 0, `DONE`); zakres K1 obejmuje więc obie definicje kD: FC (kD) i tdat. Ograniczenie: pl_PL nie jest zainstalowany, więc wariant tdat przebiegł bez prawdziwego locale pl_PL. Czerwień z raportu FC (135/136, 8,6 s, rc=1 na poziomie pliku) NIE została odtworzona.

Niezależność od strefy czasowej (runda 2, Operator r2, przebiegi wykonane w worktree tematu, ten sam preload daty kD): `TZ=Pacific/Kiritimati` 3/3 zielone i `TZ=UTC` 3/3 zielone (każdy przebieg: 23 pass, 0 fail, 1 pominięty, rc 0). Pełny opis i proweniencja w `14-operator-r2.md`.

Proweniencja: wiersze tabeli K1 to pomiar Operatora r1 w tym temacie; artefakty w `/tmp/claude-0/s/978716030049/scratchpad/flms/` (`kD/`, `kDload/`, `kDstress/`: kD 20/20, kD+obciążenie 20/20, kD+2 procesy×20 iteracji 40/40; `tzKir/`, `tzUTC/`). Seria „20 normalnych, 20 pod obciążeniem, 20 równoległych w 5 procesach × 4 rundy, 6 w dwóch strefach, wszystkie zielone” przypisana wcześniej do `13-final-control-r1.md` linia 6 (gałąź tdat) jest NIEZWERYFIKOWANA i WYŁĄCZONA z dowodu oraz z wniosku „wszystkie zielone”: linia 6 tego pliku zawiera tylko kD 135/136, ponowienie 3/3 i base 2/2; w FC ani w innych plikach runu tdat tej serii nie ma (sprawdzone w rundzie 3). Mutacja 60 ms (16 fail) pochodzi wyłącznie z pomiaru Operatora r1; FC jej nie powtórzył.

Uwaga do pomiaru: nie mierzono CPU (user+sys) osobno dla każdej serii; w tabeli podano wall czas serii. Czasy pod obciążeniem nie są porównywalne z bazowymi (współdzielony host).

## WRAŻLIWOŚĆ (mutacja diagnostyczna, kopia testu, usunięta)

Na kopii testu do mocka `engine_command` dodano sztuczne opóźnienie `setTimeout` (zmienna `FLMS_DELAY_MS`), kD:

- 0 ms: rc 0, 23 pass, 0 fail.
- 60 ms: rc 1, 7 pass, **16 fail** (m.in. „the game of the fixture…”, „a march…”, „the selection of the 3D window…”, `AssertionError`).

Wniosek: test jest wrażliwy na opóźnienie odpowiedzi silnika większe niż okno `wait(40)` w `callsOf` (linia ~202–207) i `wait(20)` w `openList`/`rebuilt`. Mock `invoke` jest oparty na mikrozadaniach (promise), więc samo `invoke` nie zależy od timerów. Okno czasowe ma znaczenie dopiero wtedy, gdy ścieżka main.ts zawiera makrozadanie (np. `await import(...)` w linii 180–184 i 889 `src/main.ts`, jeśli bundler go nie spłaszczy; `setTimeout` map3d w linii 241). To jest kandydat na mechanizm flake'a, ale NIE został potwierdzony: w 80 przebiegach z obciążeniem nie wystąpił.

## ANALIZA ŹRÓDEŁ NIEDETERMINIZMU (K2, bez zmian kodu)

1. **Stałe okno czasowe `wait(40)` w `callsOf`** (linia ~205): asercje o liście wywołań silnika (`assert.deepEqual(calls, …)`) zakładają, że każda reakcja na zdarzenie zakończy się w 40 ms. Pod obciążeniem makrozadanie w ścieżce main.ts może przekroczyć okno. Skutek: brakujące wywołania w bieżącym kroku albo ich przeniesienie do następnego `callsOf` (który zeruje `rust.calls` dopiero na początku, więc opóźnione wywołanie trafia w kolejny krok). Zgodne z objawem „failuje w 1 z 136” i „2 z 6 pod obciążeniem”. Poprawka (gdyby zaszła potrzeba, jako osobny temat): czekać na zdarzenie (np. `until` po stanie wywołań), a nie na czas.
2. **`until()`** (linie 194–199): 400 x `wait(5)`, czyli limit liczony w iteracjach, nie w czasie. Pod obciążeniem to limit ok. 2 s lub dłuższy, więc samo `until` raczej nie daje fałszywego timeoutu. Nie jest to źródło pewne.
3. **Zegar i strefa**: plik sam nie używa `Date`, TZ ani locale (sprawdzone w raporcie FC: brak). Czerwień kD pojawia się przy danych zależnych od daty w bundlu main.ts lub innych modułach, nie w samym teście. Nie potwierdzone, bo nie udało się wywołać czerwieni.
4. **Czerwień na poziomie pliku przy 14 zielonych subtestach** (raport FC): wskazuje na błąd poza subtestem (np. nieobsłużone odrzucenie promise po zakończeniu testu albo asercja w callbacku działającym po `test.after`/`W.close()`). Brak odtworzenia, więc nie potwierdzono. To jest najtańsze do sprawdzenia w następnej rundzie: uruchomić z `--test-reporter=spec` i przy czerwieni zapisać pełny stderr.
5. **Stan współdzielony między subtestami**: `rust` (obiekt globalny), `focused`, `redraws`, `dots`, `W.__TAURI__` są współdzielone przez cały plik. Opóźnione wywołania z jednego subtestu mogą zanieczyścić kolejny. Zgodne z punktem 1.

## BLOKADY

- Flake NIE został odtworzony w 126 przebiegach (80 kD i pod obciążeniem, 40 tdat bez i pod obciążeniem, 6 stref TZ) w warunkach poz. 198 (obie definicje kD, tdat w locale C). Przyczyna nie została ustalona. Nie wprowadzono poprawki, bo K2 wymaga poprawki wyłącznie po odtworzeniu.
- Brak danych CPU (user+sys) dla każdej serii obciążonej; jeden pomiar bazowy: user 7,6 s, sys 0,5 s.
- Etykieta `kD` w raportach tematu TESTY-DATA-STREFA jest niespójna (patrz wyżej). K1 zmierzono dla obu definicji: FC (kD, 2027-01-01T12:00Z, Pacific/Kiritimati) i tdat (2027-01-28T23:59Z, UTC). Wariant tdat przebiegł bez locale pl_PL (niezainstalowany w sandboxie); to jedyne ograniczenie K1.
- Poz. 217 NIE jest zamknięta jako zbadana pod wszystkimi warunkami poz. 198 tylko dlatego, że K1 obejmuje obie definicje: zamknięcie zależy od zapisu w rejestrze (orkiestrator) i od decyzji, czy przyjąć 106 przebiegów bez odtworzenia (80 kD/obciążenie, 20 tdat, 6 stref TZ) jako wynik.
- Nie zamknięto poz. 217 w rejestrze: rejestr jest po stronie orkiestratora.
- Zakres zamknięcia (runda 4, ustalenie FC 2): K1 zamknięte dla obu definicji kD w pomiarze emulowanym (preload daty, `scratchpad/flms/fakedate.mjs`; zegar systemu nie zmieniony). Opis błędu z poz. 198 NIE został porównany z raportem 198 w tej rundzie (poza zakresem Operatora).
- Ograniczenia środowiskowe: locale pl_PL.UTF-8 niezainstalowane w systemie (ICU pl-PL niedostępne); data emulowana preloadem, nie przez zegar systemu.

## NASTĘPNY KROK

Final Control: przyjąć wynik jako „nie odtworzono w 80 przebiegach kD/obciążenie (twarde dane), analiza w tym raporcie” albo zlecić kolejną rundę z ukierunkowanym zbieraniem stderr przy czerwieni (punkt 4) i ujednoliceniem definicji kD. Poprawka `wait(40)` → oczekiwanie na zdarzenie pozostaje kandydatem, ale nie jest uzasadniona bez odtworzenia.

RUNDY: 1/10

DEPLOY/PUSH: NIE WYKONANO
