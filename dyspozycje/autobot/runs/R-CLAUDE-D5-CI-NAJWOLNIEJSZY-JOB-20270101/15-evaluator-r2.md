# 15-evaluator-r2 — R-CLAUDE-D5-CI-NAJWOLNIEJSZY-JOB-20270101

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-NAJWOLNIEJSZY-JOB-20270101
GOAL: Poz. 200: skrócenie najwolniejszego joba CI bez wyłączania testów, z pomiarem przed i po.
ZMIANY/COMMIT: Ocena commita f002a86a31 (gałąź claude-wip/d5-njob, baza 6ffc27538e). Diff względem bazy to 6 plików: `.github/workflows/rust-engine.yml` (+4/-1, wyłącznie wartość `CARGO_BUILD_JOBS` 2→4 w jobie `windows` i komentarz), `.github/workflows/frontend-v2.yml` (krok „Harnesy repin": równoległe `&`/`wait`, komentarze), katalog runu (00-dispatch, 10-operator-r1, 12-obrona-r1, 14-operator-r2). Allowlista zachowana: `.github/**` i katalog runu; brak zmian w `tools/**`, `gra/`, `rust-port/`. Ewaluator nie zmieniał kodu i nie commitował. Worktree oceny (`eval-JWOLNIEJSZY-JOB-20270101-r2`) usunięty; `.target` nie powstał.
TESTY (dokładne wyniki, świeży worktree --detach f002a86a31):
- `actionlint .github/workflows/rust-engine.yml .github/workflows/frontend-v2.yml`: rc 0.
- `git diff --check 6ffc27538e f002a86a31`: czysto.
- `node tools/i18n/check-new-code-en.mjs --base 6ffc27538e`: `0 hit(s); 0 warning(s); 18 in-scope added line(s) in 2 file(s) checked`, rc 0.
- `node --test` pięciu strażników CI z `tools/` (check-dom-harness-ci, check-frontend-ci-paths, ci-logi, check-web-pins-ci, ci-persist-credentials): tests 47, pass 47, fail 0.
- `node --test $(git ls-files 'tools/*.test.mjs' 'tools/**/*.test.mjs')` (korzeń): tests 928, pass 928, fail 0, skipped 0.
- `node tools/check-dom-harness-ci.mjs` (uruchomione z `src-tauri/frontend-v2`, bez npm ci): `ok; harness files reached from CI: 61; run-*.mjs outside CI with an entry: 20`, rc 0.
- `node --test tools/check-dom-harness-ci.test.mjs tools/check-frontend-ci-paths.test.mjs` (src-tauri/frontend-v2): tests 33, pass 33, fail 0.
- Cargo: nie uruchamiano (zmiana wyłącznie YAML). Test Rust `rust-port/engine/tests/suite_guard.rs` nie był uruchamiany (ani przez Operatora r2, ani przez Ewaluatora); patrz BLOKADY.

WERYFIKACJA K1 (odczyt, gh api GET i log):
- Run 53102623723, job „Native Windows parity, tests, clippy and benchmarks” (rust-engine.yml, windows-latest): 65 min (gh api, started 06:48:03, completed 07:53:20). Job „Public parity…” (ubuntu): 38 min. Job frontend „Typecheck i harness:mapa-duza” z rundy 1 to ok. 17 min, więc cel z rundy 2 (job `windows`) jest poprawny.
- Log joba `164438776199` (`/tmp/claude-0/s/978716030049/scratchpad/njob-r2/win-job.log`), potwierdzone wiersze: `Finished test profile ... in 5m 14s` (06:54:47, krok parity_suite), krok „All engine targets” start 06:54:47, `Finished test profile ... in 17m 32s` (07:12:20), clippy start 07:46:32. Liczby z 14-operator-r2 zgadzają się z logiem.
- Dla tych 4 przebiegów (60.8–67.2 min) Ewaluator zweryfikował tylko jeden przebieg (53102623723). Pełnego przeglądu wszystkich jobów wszystkich workflow na wip nie wykonano w tej rundzie.

WERYFIKACJA K2 (inwentarz poleceń):
- `git diff 6ffc27538e f002a86a31 -- .github/workflows/rust-engine.yml` pokazuje wyłącznie zmianę wartości env i komentarz. Polecenia `cargo test/clippy/bench`, progi (timeout 90), grupy concurrency, strażniki: bez zmian.
- `frontend-v2.yml`: cztery polecenia `run-logged.sh dom-repin-$h ...` zachowane co do argumentów (`--web-dir`, `--playwright`, `--png-dir`, `--pix-report-only`). Pętla `wait "${repin_pid[$h]}" || { echo ...$? ...; repin_rc=1; }`: `$?` w bloku `||` to status `wait`, więc komunikat jest poprawny; `exit "$repin_rc"` zachowany.
- Izolacja harnessów sprawdzona w kodzie (`src-tauri/frontend-v2/tools/dom-harness/run-repin-ui{2c,3b,3c,3d}.mjs`): każdy ma `mkdtempSync(... 'repin-<h>-')` (TMP), serwer `listen(0, '127.0.0.1')`, brak stałych ścieżek zapisu; jedyne zapisy to `--png-dir` i `--out` podawane per proces. `run-logged.sh` tworzy osobny plik `dom-repin-<h>.log` dla każdego harnessu, `$!` wskazuje na PID `run-logged.sh` (jedna komenda w tle), więc `wait` zwraca kod harnessu.
- Zmiana `CARGO_BUILD_JOBS` nie dotyka kroków uruchamiających testy poza kompilacją; test set bez zmian.

STATYCZNA OCENA suite_guard.rs (bez kompilacji): `parse_ci_runs` pomija linie zaczynające się od `#`, rozpoznaje `jobs:`, klucze dwuspacjowe, `- name:` i `if:`, a linie `cargo test/clippy`. Zmieniona linia `CARGO_BUILD_JOBS: 4` nie pasuje do żadnego z tych wzorców, a nowe linie komentarza są pomijane. Wynik parsera nie powinien się zmienić.

FINDINGS:
1. `.github/workflows/rust-engine.yml:195-198` (komentarz nad `CARGO_BUILD_JOBS: 4`) podaje jako fakt „4-vCPU windows-latest runner”. Log joba (`win-job.log`, Image windows-2025-vs2026) i gh API nie podają liczby vCPU; 14-operator-r2 sam pisze „założenie … nie odczytano z logu”. Analogicznie `.github/workflows/frontend-v2.yml` (komentarz w kroku „Harnesy repin”, linie ok. 409–410) podaje „ubuntu-latest runner (2 vCPU)” jako fakt. Oczekiwana poprawka: w obu komentarzach oznaczyć liczbę vCPU jako założenie (np. „assumed 4 vCPU, not read from the job log”), bez zmiany kodu. Ryzyko: jeśli runner ma 2 vCPU, `CARGO_BUILD_JOBS: 4` nie przyspieszy fazy kompilacji, a może zwiększyć zużycie pamięci przez równoległe rustc.
2. `dyspozycje/autobot/runs/R-CLAUDE-D5-CI-NAJWOLNIEJSZY-JOB-20270101/10-operator-r1.md`, sekcja K1: wskazanie „najwolniejszy job: Typecheck i harness:mapa-duza, 1014 s” jest nieaktualne. Job `windows` z przebiegu rust-engine trwał 65 min, a rundy 1 nie objęły wszystkich workflow. Ustalenie z rundy 2 (14-operator-r2) poprawnie to koryguje, ale raport rundy 1 nie ma adnotacji o zastąpieniu. Oczekiwana poprawka (nit, bez zmiany kodu): dopisać w 14-operator-r2 lub przy 10-operator-r1 jednozdaniową adnotację „K1 rundy 1 superseded przez K1 rundy 2”.
3. `14-operator-r2.md`, K1: zakres 60.8–67.2 min podano dla 4 przebiegów bez identyfikatorów. Ewaluator potwierdził jeden przebieg (53102623723, 65 min). Oczekiwana poprawka (nit): w raporcie Obrony podać run ID dla każdego z 4 przebiegów.
4. Scope (nit, bez poprawki kodu): commit `eeaa0da6e1` (równoległy repin w `frontend-v2.yml`) nie skraca najwolniejszego joba. Operator sam to zaznacza i zostawia decyzję orkiestratorowi. Zmiana mieści się w allowliście, więc nie jest wadą.

BLOKADY:
- Pomiar po zmianie na runnerze nie istnieje (dispatch zakazuje CI). Zysk 10–15% z rundy 1 i wynik fazy kompilacji z rundy 2 są hipotezami; potwierdzi je pierwszy przebieg CI.
- `suite_guard.rs` nie został uruchomiony (kompilacja silnika na współdzielonej maszynie). Ocena statyczna wyżej. Zalecane: pierwszy przebieg CI lub lokalny `cargo test --test suite_guard` w `rust-port/engine` z prywatnym CARGO_TARGET_DIR, jeśli orkiestrator chce to zamknąć przed FC.
- Pytanie o wartość vCPU runnera wymaga odczytu z runu (nie z repo).

RUNDY: 2/10 (bez FAIL, bez DECISION_REQUIRED w tej ocenie)
NASTĘPNY KROK: Obrona r2 — uzupełnić komentarze o vCPU jako założenie (finding 1) i adnotacje (findings 2–3); potem Final Control. Po scaleniu przez orkiestratora: pierwszy przebieg CI na gałęzi tematu, czas fazy „All engine targets” i joba `windows`; przy błędzie pamięci cofnąć `CARGO_BUILD_JOBS` do 2.
DEPLOY/PUSH: NIE WYKONANO
