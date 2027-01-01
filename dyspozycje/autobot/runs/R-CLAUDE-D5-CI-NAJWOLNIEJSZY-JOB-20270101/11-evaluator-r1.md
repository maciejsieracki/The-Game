# 11-evaluator-r1 — R-CLAUDE-D5-CI-NAJWOLNIEJSZY-JOB-20270101

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-NAJWOLNIEJSZY-JOB-20270101
GOAL: Poz. 200: skrócenie najwolniejszego joba CI bez wyłączania testów, z pomiarem przed i po.
ZMIANY/COMMIT: Oceniany commit 133c5af80c64fcce7925db77b06b96272bb28588 (claude-wip/d5-njob). Diff względem bazy 6ffc27538e: trzy pliki, wszystkie w allowliście: `.github/workflows/frontend-v2.yml` (+12/-3, krok „Harnesy repin": cztery harnessy w tle z `wait` po PID), `dyspozycje/autobot/runs/R-CLAUDE-D5-CI-NAJWOLNIEJSZY-JOB-20270101/00-dispatch.md`, `.../10-operator-r1.md`. Poza allowlistą: nic. `gra/` nietknięte. Ten raport nie został scommitowany.
TESTY:
- K1 (odczyt CI, `gh api`, tylko GET): run 53102623804, job „Typecheck i harness:mapa-duza": started 06:46:53, completed 07:03:47 UTC = 1014 s, zgodnie z raportem operatora. Kroki: „Harnesy repin" 307 s, „Testy frontend-v2" 228 s, „Harness nowej gry" 96 s, „Mutacje harnessu i18n" 92 s, „K-series harnesses B" 42 s, „Fetch web pin objects" 64 s, „Instalacja Playwright" 21 s, „Generatory danych gpu3d" 30 s. Rozbicie z raportu operatora zgadza się z danymi API. Najwolniejszy job potwierdzony.
- K2 (przegląd diffu, cały): pętla `for ... &` zapisuje `$!` w `repin_pid[$h]`, druga pętla robi `wait` i przy porażce ustawia `repin_rc=1` z `::error::`; na końcu `exit "$repin_rc"`. Polecenie per harness (argumenty, `--png-dir "$RUNNER_TEMP/repin-pix/$h"`, `--pix-report-only`, nazwa logu `dom-repin-$h`) identyczne z bazą. Brak fail-fast. Symulacja pętli z kodem porażki (mock, w scratchpadzie): rc=1 i komunikat dla właściwego harnessu; `wait` zwraca kod procesu.
- K2 (izolacja harnessów, sprawdzona w kodzie `src-tauri/frontend-v2/tools/dom-harness/run-repin-{ui2c,ui3b,ui3c,ui3d}.mjs`): każdy ma `mkdtempSync(... tmpdir/--tmp-dir)`; serwer `srv.listen(0, '127.0.0.1')`; `bundle()` pisze do `join(TMP, ...)`; `--png-dir` to osobny katalog per harness (`repin-pix/$h`); `--out` nie jest podawany w CI. Nie znaleziono wspólnej ścieżki zapisu ani `userDataDir`. `run-logged.sh` pisze do `test-logs/<NAME>.log`, nazwy są unikalne. Wniosek: równoległość nie zmienia wyników poszczególnych harnessów.
- K2 (`shellcheck` na wyciągniętym bloku `run`): tylko SC2030/SC2031 (info), dotyczą istniejącej linii `pin_sha`, zgodnie z raportem operatora.
- K3 `actionlint .github/workflows/frontend-v2.yml`: rc 0.
- K3 `git diff --check 6ffc27538e 133c5af80c`: rc 0, czysto.
- K3 bramka języka `node tools/i18n/check-new-code-en.mjs --base 6ffc27538e`: `0 hit(s); 0 warning(s); 12 in-scope added line(s) in 1 file(s) checked`, rc 0.
- K3 `node tools/check-dom-harness-ci.mjs` (w src-tauri/frontend-v2): ok; 61 harnessów osiągalnych z CI, 20 poza CI, rc 0.
- K3 `node --test tools/*.test.mjs` (root): 802/802 pass, 0 fail.
- K3 `node --test` pięciu plików strażników (check-dom-harness-ci, check-frontend-ci-paths, ci-logi, check-web-pins-ci, ci-persist-credentials): 47/47 pass.
- K3 `node --test tools/*.test.mjs` w src-tauri/frontend-v2 (po `npm ci` w worktree ewaluatora): 238 tests, 233 pass, 0 fail (różnica 5 to testy pominięte/todo, nie porażki; operator podał 233 pass, 0 fail, zgodnie).
- Cargo: nieuruchamiane (zmiana tylko YAML i dokumenty); katalog `.target` nie powstał. Natywna aplikacja Tauri nieuruchamiana.
- Pomiar PRZED/PO na CI: nie wykonany (zakaz uruchamiania CI w temacie); pomiar lokalny operatora (317,5 s → 170,2 s real, user 50,3 → 46,7 s) jest pojedynczym przebiegiem na obciążonej maszynie i nie został przeze mnie odtworzony (koszt: kilka minut Chromium na obciążonej maszynie, brak wpływu na wynik oceny).

BLOKADY: brak blokad formalnych. Otwarte: pomiar „po” na runnerze ubuntu-latest (2 vCPU) wymaga pierwszego przebiegu CI po scaleniu; do tego czasu zysk 10–15% joba jest szacunkiem, nie pomiarem.

USTALENIA (nie wymagają poprawki w tym temacie):
1. Ryzyko, nie defekt: na runnerze 2 vCPU cztery równoległe Chromium mogą zwiększyć obciążenie CPU i pamięci oraz ryzyko timeoutu kroku 12 min. Limity czasu są zachowane zgodnie z dispatchem; pierwszy przebieg CI powinien odczytać czas kroku i ewentualnie skorygować limity (komentarz w workflow to już mówi).
2. Ryzyko: komentarz w workflow nadal zawiera stare zdanie „Timing: measured ... ~5.2 min real, ~48 s CPU in all four” obok nowego opisu równoległości. Nie jest błędne (opisuje pomiar sekwencyjny), ale mogłoby być oznaczone jako pomiar sprzed zmiany. Nit.
3. Zakres: zgodnie z raportem operatora, alternatywa (podział joba na dwa) i równoległość innych kroków Chromium (newgame, mapa) nie zostały zrealizowane; to świadoma decyzja z kosztami opisanymi w 10-operator-r1.md.

RUNDY: 1/10. Werdykt: PASS-WITH-NOTES. Brak FAIL, brak DECISION_REQUIRED. Brak wad w zakresie tematu wymagających poprawki; defenseNeeded=false.

NASTĘPNY KROK: Final Control (przegląd tego raportu i diffu). Po Final Control integracja przez orkiestratora. Po scaleniu: pierwszy przebieg CI na gałęzi tematu, odczyt czasu kroku „Harnesy repin” (oczekiwane ok. 170 s wobec 307 s) i korekta limitów 12/25 min.

DEPLOY/PUSH: NIE WYKONANO
