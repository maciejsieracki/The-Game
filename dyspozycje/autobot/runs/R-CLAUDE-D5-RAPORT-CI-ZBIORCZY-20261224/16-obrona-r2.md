STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-RAPORT-CI-ZBIORCZY-20261224
GOAL: Jeden dokument stanu CI portu Rust, w którym każda liczba pochodzi z odczytanego przebiegu, oraz narzędzie, które odświeża liczby jednym poleceniem.
ZMIANY/COMMIT: Obrona runda 2 na gałęzi claude-wip/d5-raport-ci, worktree /tmp/claude-0/s/978716030049/scratchpad/wt-raport-ci, baza poprawek 959438a84. Pliki w allowliście:
- tools/ci-raport.mjs: linie 20-22 (opis reguły kosztu), linia 190 (warunek kosztu: `run.event === 'push' && jobs.length > 0`), linia 318 (tekst linii kosztu).
- tools/ci-raport.test.mjs: trzy nowe testy kosztu i pomocnicze funkcje (linie 186-214), nazwy po angielsku.
- tools/ci-raport-fixtures/runs.json: pole `event` = `push` w 7 przebiegach (wszystkie siedem sprawdzone GET-em w API).
- dyspozycje/autobot/workflow/STAN-CI.md: linia 11 (pomiar), sekcja (b) linie 56-66, sekcja (c) linia 70, sekcja (d) linie 210-231.
- dyspozycje/autobot/runs/R-CLAUDE-D5-RAPORT-CI-ZBIORCZY-20261224/10-operator-r1.md: linia 27 (zdania bez źródła zastąpione odwołaniem do pliku kontrolnego).
- nowe: runs/.../ci-raport-koszt-push-odczyt-2.json (wynik narzędzia, odczyt 2026-12-24T06:33:18Z), runs/.../ci-odczyt-kontrolny-historia-2026-12-24.md (surowe pola API), runs/.../16-obrona-r2.md (ten raport).
Nieśledzone 11-evaluator-r1.md, 13-final-control-r1.md i 15-evaluator-r2.md zostają poza commitem. SHA końcowego commita: pole `commit` wyniku.
TESTY:
- node --test tools/ci-raport.test.mjs: tests 24, pass 24, fail 0 (w rundzie 2: 21/21; trzy nowe testy kosztu).
- Mutacja A (usunięte oba warunki: event i jobs): not ok 17 (`minute cost ignores a manual (workflow_dispatch) run`) i not ok 19 (`minute cost: a red run without job data...`), pass 22/24. Mutacja B (usunięty tylko warunek jobs): not ok 19, pass 23/24. Plik przywrócony z kopii (cmp bez różnic), 24/24.
- node tools/i18n/check-new-code-en.mjs --base a622add18bbcbc5e5ff925ee5d8f6b949bfe4869: rc 0, mode=warn, 19 trafień, jak w rundzie 2. Trafienia w ci-raport.test.mjs to istniejące polskie literały asercji (oczekiwany tekst raportu, przesunięte o wstawione linie), nie nazwy testów.
- git diff --check: rc 0.
- Odczyt kosztu (tylko GET, bez rerunów i zapisu): `node tools/ci-raport.mjs rust-port-wip/civ3-claude-20261220 --runs 337 --json`, rc 0, real 2 min 56 s, user 15.8 s, sys 5.7 s (4 rdzenie współdzielone z innymi tematami).
- Odczyt kontrolny historii (GET): total_count 347, created=<2026-12-20T09:40:49Z → 0, najstarszy 2026-12-20T09:40:49Z, najnowszy 2026-12-24T06:12:13Z; 178 success, 114 failure, 54 cancelled, 1 in_progress; czas T1 06:36:23Z, T2 06:36:30Z.
- Tauri Windows x64, run 50624195667: GET potwierdza `event` = `workflow_dispatch`, `head_branch` = rust-port-wip/civ3-claude-20261220.
- Nie uruchamiano cargo ani npm (zmiany tylko Node i dokumenty); katalog CARGO_TARGET_DIR nie powstał.
BLOKADY:
- Stopka commitu: dispatch wymaga dosłownie `Co-Authored-By: Claude <noreply@anthropic.com>`, a atrybucja sesji wskazuje `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>`. Użyto wariantu sesji i linii `Claude-Session`, tak jak w rundach 1 i 2. Do decyzji orkiestratora.
- Okno kosztu w (d) (06:33Z, 337 najnowszych przebiegów, od 2026-12-20T15:29:28Z) różni się od okna tabel (a) i (c) (05:43:08Z, do 2026-12-24T04:34:11Z). Oznaczono to wprost w (d). Tabele (a) i (c) nie zostały odświeżone; to wymagałoby nowej migawki całości.
- Definicja „pełnego pusha” przyjęta z pola `event` i z `on: push` w plikach workflow. Nie jest to wybór właściciela, więc nie oznaczam DECISION_REQUIRED.
- Brak blokad technicznych.
RUNDY: 2/5
NASTĘPNY KROK: Evaluator, runda 3, ten sam ID i gałąź claude-wip/d5-raport-ci: sprawdzić poprawki 1-5 (plik:linia wyżej) i wynik testów; potem Final Control. Integracja i READY_FOR_DEPLOY poza tym etapem.
DEPLOY/PUSH: NIE WYKONANO

## Odpowiedzi na zarzuty Evaluatora (runda 2)

1. PRZYJMUJĘ. Koszt w (d) liczony jest tylko z przebiegów z `event === 'push'` i z danymi o jobach (tools/ci-raport.mjs:190). Tauri Windows x64 (run 50624195667) ma `event` = `workflow_dispatch` (GET), więc nie wchodzi do sumy: w ci-raport-koszt-push-odczyt-2.json nie ma wpisu Tauri Windows x64 w `cost.byWorkflow`. Reguła i wyjątek są w STAN-CI.md, sekcja (d), punkty 1-2; Tauri Windows x64 pokazany osobno jako „poza sumą” (STAN-CI.md:230). Suma z odczytu 06:33:18Z: Linux 5669 s = 94.48 min, Windows 3207 s = 53.45 min (`cost.perOs`). Dowód działania reguły: mutacja A i B (ponad). Zastrzeżenie: okno (d) jest inne niż okno tabel (opisane w (d)).

2. PRZYJMUJĘ. Usunięto liczby bez źródła: „total_count gałęzi w API to 337” i „na żywo 06:11Z: 347 przebiegów i 113 czerwonych” (STAN-CI.md:70 i 10-operator-r1.md:27). Zastąpiono: zapytanie `created=<2026-12-20T09:40:49Z` → total_count 0, najstarszy przebieg 2026-12-20T09:40:49Z, oraz odczyt kontrolny z 06:36Z (347 przebiegów; 178 zielonych, 114 czerwonych, 54 anulowane, 1 w toku). Komendy, czasy T1/T2 i surowe pola są w runs/.../ci-odczyt-kontrolny-historia-2026-12-24.md. Liczba 337 w próbie to wielkość próby z ci-raport-wynik-337.md (wiersz „Próba: 337”), a nie zapisany total_count, i tak jest w dokumencie opisana. Dowód kompletności: najstarszy przebieg próby to 2026-12-20T09:40:49Z, a created=< tej daty zwraca 0, więc próba nie jest ucięta.

3. PRZYJMUJĘ. Usunięto „2 min 59 s” (STAN-CI.md:11). Zostaje pomiar z commitowanego 10-operator-r1.md, linia 22: „Narzędzie --runs 337: real 3 min 42.7 s”, z zastrzeżeniem o współdzielonych rdzeniach. Nieśledzony 13-final-control-r1.md nie jest już źródłem żadnej liczby w STAN-CI.md.

4. PRZYJMUJĘ. Sekcja (b), STAN-CI.md:56-66: każdy z 11 workflow ma jedno zdanie (średniki zamiast kolejnych zdań), a każda pozycja wymienia własny plik w wyzwalaczu: jawnie (`bridge-contract.yml`, `frontend-v2.yml` w linii 60, `rust-engine.yml`, `rust-lint.yml`, `rust-renderer.yml`, `tauri-gpu3d.yml`, `tauri-windows-check.yml`, `tauri-windows.yml`) albo przez `.github/**` lub `.github/workflows/**`, co obejmuje własny plik (`actionlint.yml`, `code-language.yml`, `cargo-locked.yml`). Dowód: `git show 73626cdcf:.github/workflows/frontend-v2.yml` zawiera w `paths:` zarówno pull_request, jak i push wpis `.github/workflows/frontend-v2.yml`.

5. PRZYJMUJĘ. tools/ci-raport.mjs:190 pomija przebiegi bez jobów (`jobs.length > 0`) w `workflowCosts`. Test „minute cost: a red run without job data is not a sample (no data, not zero)” (tools/ci-raport.test.mjs:209-214) dowodzi, że czerwony przebieg bez jobów nie tworzy wpisu kosztu i nie zmienia `perOs.linux` (891). Mutacja B (bez warunku jobs) daje not ok 19. W odczycie 06:33:18Z wpis Rust renderer ma runsUsed 64, czyli tylko przebiegi z danymi o jobach, a nie 36 próbek zerowych.
