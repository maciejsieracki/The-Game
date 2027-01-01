# 17-final-control-r2 — R-CLAUDE-D5-CI-NAJWOLNIEJSZY-JOB-20270101

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-NAJWOLNIEJSZY-JOB-20270101
GOAL: Poz. 200: skrócenie najwolniejszego joba CI bez wyłączania testów, z pomiarem przed i po.
ZMIANY/COMMIT: Przegląd stanu f5e532ecae55734ac3c22eda029d2215102caae4 (gałąź claude-wip/d5-njob). UWAGA: SHA podany w briefie (f5e532ecae4e4ab6e1f1a1c6bd4e5e25e8f7dd48) nie istnieje w repo (`git cat-file`: brak obiektu); pierwsze 10 znaków są zgodne, a gałąź wskazuje f5e532ecae55734ac3c22eda029d2215102caae4. Zweryfikowano ten commit. Baza: merge-base = 6ffc27538e. Zakres diffu (allowlista `.github/**`, `tools/**`, katalog runu): `.github/workflows/frontend-v2.yml` (+15/-4), `.github/workflows/rust-engine.yml` (+5/-1), pięć plików katalogu runu (00, 10, 12, 14, 16). `tools/` i `gra/` nietknięte. `git diff --check` rc 0. FC nie zmienił kodu ani nie commitował. Jedyny zapis FC: ten raport. Worktree FC usunięty po przeglądzie.

## Zakres i przebieg

- Zmiana kodu (nie tylko komentarze): `frontend-v2.yml`, krok „Harnesy repin”: cztery harnessy uruchamiane w tle (`&`) i zbierane przez `wait`. Polecenia, argumenty, nazwy logów `dom-repin-<harness>`, limity 12/25 min i grupy bez zmian. Izolacja potwierdzona w kodzie: każdy harness ma własny `mkdtemp` (`--tmp-dir` domyślnie `tmpdir()`), `PNG_DIR` zapisywany przez `writePngEvidence`, który robi `mkdirSync(dir, {recursive: true})`, więc wspólny rodzic `$RUNNER_TEMP/repin-pix` nie powoduje wyścigu.
- Zmiana wartości: `rust-engine.yml`, job `windows`, `CARGO_BUILD_JOBS: 2` → `4` (plus komentarz).

## Pomiary (FC, tylko odczyt gh api i pobrany log)

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| K1: najwolniejszy job na wip i jego czas | `gh api .../actions/runs/{53102623723,53095596848}/jobs`: job „Native Windows parity, tests, clippy and benchmarks” (windows-latest) trwa 65 min 17 s i 67 min 13 s; na tych runach najdłuższy inny job „Public parity…” 38–50 min, „Slow engine targets” 14–24 min. Cztery runy z briefu (53102623723 65m17s, 53095596848 67m13s, 53088221780 66m0s, 53073416824 60m48s) potwierdzone z `started_at`/`completed_at`. | spełnione |
| K1: rozbicie na kroki (windows) | Log joba 164438776199 pobrany `gh api .../jobs/164438776199/logs` (744 KB). Krok „All engine targets” zaczyna się 06:54:47; „Finished `test` profile … in 17m 32s” o 07:12:20; testy `suites/g01–g12` 07:18:32–07:46:08 (ok. 27,6 min). Krok „Public parity” kompiluje profil test w 5m 14s. | spełnione (kroki kluczowe potwierdzone; pełnej tabeli wszystkich kroków windows FC nie wyciągał) |
| K1: rozbicie joba `Typecheck i harness:mapa-duza` (run 53102623804) | `gh api .../jobs/164438775465/steps`: repin 307 s, testy frontend 228 s, newgame 96 s, mutacje i18n 92 s, fetch pin 64 s, K-series 42 s, gpu3d 30 s, Playwright 21 s; job 1014 s. Ten job to 17 min, nie najwolniejszy. | spełnione (z zastrzeżeniem nr 2 niżej) |
| K2: polecenia testowe bez zmian (windows) | `git diff 6ffc27538e f5e532ec… -- .github/workflows/rust-engine.yml`: wyłącznie komentarz i wartość `CARGO_BUILD_JOBS`. | spełnione |
| K2: polecenia testowe bez zmian (repin) | Diff `frontend-v2.yml`: cztery te same polecenia z tymi samymi argumentami, tylko wykonywane w tle; progi 12/25 min bez zmian. | spełnione |
| K2: progi i pokrycie | Timeouty 90 min (windows) i 12/25 min (repin) niezmienione; targety `--all-targets` bez zmian. | spełnione |
| K2: grupy concurrency, logi, strażniki | `node tools/ci-logi-guard.mjs` → `ok (14 workflows, 34 jobs)`, rc 0. `node src-tauri/frontend-v2/tools/check-dom-harness-ci.mjs` → `ok; harness files reached from CI: 61; run-*.mjs outside CI with an entry: 20`, rc 0; ten sam wynik na bazie 6ffc27538e (porównanie w izolowanym worktree). `check-web-pins-ci.mjs` wymaga argumentów `--job/--log`; jego testy wchodzą w 47/47 (poniżej). | spełnione (web-pins: tylko testy, bez samodzielnego przebiegu) |
| K2: pokrycie i czas silnika po zmianie (czas joba, faza kompilacji) | Wymaga pierwszego przebiegu CI po scaleniu; uruchamianie CI zakazane w temacie. | NIE MIERZONO (patrz niżej) |
| K3: actionlint | `actionlint .github/workflows/rust-engine.yml .github/workflows/frontend-v2.yml`: rc 0. | spełnione |
| K3: git diff --check | `git diff --check 6ffc27538e f5e532ec…`: rc 0. | spełnione |
| K3: tools/**/*.test.mjs | `node --test $(git ls-files 'tools/*.test.mjs' 'tools/**/*.test.mjs')`: tests 928, pass 928, fail 0, rc 0. | spełnione |
| K3: testy strażników CI | `node --test` pięciu testów strażników (check-dom-harness-ci, check-frontend-ci-paths, ci-persist-credentials, ci-logi, check-web-pins-ci): tests 47, pass 47, fail 0. | spełnione |
| K3: bramka języka 0 trafień | `node tools/i18n/check-new-code-en.mjs --base 6ffc27538e`: `0 hit(s); 0 warning(s); 20 in-scope added line(s) in 2 file(s)`, rc 0. | spełnione |
| K3: suite_guard (Rust, parsuje rust-engine.yml) | `cargo test --locked --test suite_guard` w `rust-port/engine`, prywatny `CARGO_TARGET_DIR` w worktree FC, `CARGO_INCREMENTAL=0`, `CARGO_PROFILE_*_DEBUG=0`: `test result: ok. 38 passed; 0 failed`, real 2m20s, user 6m14s; `.target` usunięty po bramce. | spełnione |
| K3: Tauri / aplikacja natywna | Nie uruchamiano (zakaz z briefu). | nie dotyczy |

Kryteria niemierzalne w tej rundzie (osobno, z powodu):
- Czas joba `windows` i faza „Finished test profile” po zmianie `CARGO_BUILD_JOBS: 4`: wymaga przebiegu CI na runnerze Windows, którego nie wolno uruchamiać w temacie. Zysk jest hipotezą.
- Czas kroku „Harnesy repin” na runnerze CI (ubuntu, liczba vCPU): zakładane 2 vCPU, niezmierzone. Pomiar lokalny (170 s real, 46,7 s user, 4 rdzenie, obciążenie innych tematów) nie jest pomiarem CI.
- Liczba vCPU `windows-latest` i `ubuntu-latest`: nieodczytana z logu ani z API (obie oznaczone w komentarzach jako założenie).

## Zarzuty (1–5)

1. NAPRAW (wykonane w f5e532ec). Komentarze w `rust-engine.yml` (linie 195–198) i `frontend-v2.yml` (linie 410–412) oznaczają liczbę vCPU jako założenie; `git diff` pokazuje tylko komentarze. Zgodne z odpowiedzią.
2. NAPRAW (adnotacja w `10-operator-r1.md`, blockquote pod nagłówkiem K1, potwierdzony w pliku). Nit dodatkowy, ODDAL: tabela kroków w tej sekcji sumuje się do 880 s, a wiersz „pozostałe kroki ~34 s” jest błędny. Realnie pozostałe (checkout 40 s, selftest 20 s, bramki 19 s, weryfikator 10 s i nieujęta reszta) to ok. 134 s; całość 914 s ≠ 1014 s. Sekcja jest jawnie zastąpiona adnotacją, więc nie wymaga kolejnej rundy.
3. NAPRAW w 16-obrona-r2.md (run ID i czasy podane i zweryfikowane przez gh api: 53102623723 65m17s, 53095596848 67m13s, 53088221780 66m0s, 53073416824 60m48s; 53067112124 81m44s poza zakresem). Nit: w `14-operator-r2.md` dalej brak ID (tekst „4 przebiegi” bez identyfikatorów). Zastrzeżenie w obronie (dobór ID po dopasowaniu do zakresu, bo lista z rundy 1 nie zachowała się) jest uczciwe i wystarczające.
4. DO DECYZJI CZŁOWIEKA. Potwierdzone: `eeaa0da6e1` (repin równolegle, `frontend-v2.yml`) nie skraca joba `windows`, a job „Typecheck i harness:mapa-duza” (17 min) nie jest najwolniejszy. Zmiana jest w allowliście i nie narusza granic. Decyzja o jej zostawieniu należy do orkiestratora.
5. NAPRAW (potwierdzone przez FC). `suite_guard` zielony: 38 passed, 0 failed na f5e532ec. Tezę „wynik nie powinien się zmienić” potwierdzono pomiarem.

## Ustalenia dla orkiestratora (poza zarzutami)

1. SHA w briefie do poprawienia: właściwy commit to f5e532ecae55734ac3c22eda029d2215102caae4. Integracja i rekordy powinny używać tego SHA.
2. Na wip widać niezielone joby „Code language (new lines in English, blocking)” w runach 53102623758 (06:46 UTC) i 53110145028 (07:59 UTC), conclusion failure. Nie badano przyczyny. Lokalna bramka języka dla tego diffu daje 0 trafień, więc nie wiąże się z tą zmianą w sposób wykazany. Warto sprawdzić przed integracją.
3. Zakładany zysk z `CARGO_BUILD_JOBS: 4` (faza kompilacji 17m32s z limitem 2 jobów) jest nieprzetestowany. Ryzyko pamięci na runnerze opisane w raporcie Operatora. Pierwszy przebieg CI musi to potwierdzić, a przy błędzie pamięci cofnąć do 2.

## Werdykt

PASS-WITH-NOTES. Kryteria K1–K3 spełnione na faktycznym stanie gałęzi, z wyjątkiem pomiarów wymagających CI (nie wykonywanych z mocy briefu). Zarzuty 1–5 rozstrzygnięte: 1, 3, 5 NAPRAW; 2 NAPRAW z nitem ODDAL; 4 DO DECYZJI CZŁOWIEKA. Brak ustaleń wymagających kolejnej rundy (defenseNeeded=false). Uwagi 1 i 2 powyżej są do przekazania orkiestratorowi przed integracją.

BLOKADY: brak blokad formalnych; pomiar po zmianie wymaga pierwszego przebiegu CI po scaleniu (zakaz w temacie).
RUNDY: 2/10
NASTĘPNY KROK: orkiestrator: poprawić SHA w rekordzie na f5e532ecae55734ac3c22eda029d2215102caae4; decyzja o `eeaa0da6e1` (zarzut 4); integracja; pierwszy przebieg CI po scaleniu (czas fazy „Finished test profile” w „All engine targets” i czas joba windows względem 17m32s i 65–67 min); przy błędzie pamięci cofnąć `CARGO_BUILD_JOBS` do 2.
DEPLOY/PUSH: NIE WYKONANO
