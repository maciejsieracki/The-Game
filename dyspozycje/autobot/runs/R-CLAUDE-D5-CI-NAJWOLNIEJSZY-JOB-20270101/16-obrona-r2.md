# 16-obrona-r2 — R-CLAUDE-D5-CI-NAJWOLNIEJSZY-JOB-20270101

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-NAJWOLNIEJSZY-JOB-20270101
GOAL: Poz. 200: skrócenie najwolniejszego joba CI bez wyłączania testów, z pomiarem przed i po.
ZMIANY/COMMIT: Baza f002a86a31 (gałąź claude-wip/d5-njob). Zmienione pliki (allowlista: `.github/**`, katalog runu): `.github/workflows/rust-engine.yml` (tylko komentarz nad `CARGO_BUILD_JOBS`, kod bez zmian), `.github/workflows/frontend-v2.yml` (tylko komentarz w kroku „Harnesy repin”, kod bez zmian), `dyspozycje/autobot/runs/R-CLAUDE-D5-CI-NAJWOLNIEJSZY-JOB-20270101/10-operator-r1.md` (adnotacja nad K1). Plik `16-obrona-r2.md` (ten raport). Commit: SHA w polu `commit` wyniku. Niezałączone nieśledzone pliki `11-evaluator-r1.md`, `13-final-control-r1.md`, `15-evaluator-r2.md` zostają nieśledzone (nie są wytworem Obrony). Brak `git add -A`. `gra/`, `tools/`, `rust-port/` nietknięte. Zmiany kodu (wartości, klucze, kroki) nie wystąpiły; zmieniono wyłącznie tekst komentarzy i adnotację raportu.

## Odpowiedzi na zarzuty Evaluatora (runda 2)

1. PRZYJMUJĘ — Komentarz w `.github/workflows/rust-engine.yml`, linie 195–198, podawał „4-vCPU windows-latest runner” jako fakt. Po poprawce (linie 195–198): „Compile parallelism (was 2). Assumed: windows-latest has 4 vCPU. This is an assumption, not read from the job log or the API.” Komentarz w `.github/workflows/frontend-v2.yml`, linie 410–412 (krok „Harnesy repin”), podawał „ubuntu-latest runner (2 vCPU)” jako fakt. Po poprawce: „The vCPU count (assumed 2) is an assumption, not read from the job log or the API: correct the timeouts from the wall time in the first CI run log.” Dowód: `actionlint` oba pliki rc 0; `git diff --check` rc 0; `git diff f002a86a31 -- .github/workflows/` pokazuje wyłącznie zmiany w komentarzach. Kod bez zmian.

2. PRZYJMUJĘ — W `10-operator-r1.md` dopisano pod nagłówkiem „## K1: pomiar PRZED” blockquote: „Adnotacja (runda 2, obrona): ten K1 rundy 1 jest ZASTĄPIONY przez K1 rundy 2 (`14-operator-r2.md`). Wskazanie joba „Typecheck i harness:mapa-duza” jako najwolniejszego jest nieaktualne: na gałęzi najwolniejszy job rust-engine to `windows` (65 min w runie 53102623723), a pomiar rundy 1 nie objął wszystkich workflow.” Oryginalna treść (linia 11, „1014 s wall”) pozostaje nietknięta, bo to dokument historyczny.

3. PRZYJMUJĘ — Run ID czterech przebiegów zakresu 60.8–67.2 min ustalono przez `gh api` (GET, tylko odczyt) na gałęzi `rust-port-wip/civ3-claude-20261220`, job „Native Windows parity, tests, clippy and benchmarks”:
   - run 53102623723, job 164438776199: 06:48:03 → 07:53:20 = 65 min 17 s (zweryfikowany przez Ewaluatora);
   - run 53095596848, job 164416743917: 05:38:27 → 06:45:40 = 67 min 13 s (max zakresu);
   - run 53088221780, job 164393475968: 04:26:31 → 05:32:31 = 66 min 0 s;
   - run 53073416824, job 164345973266: 02:25:05 → 03:25:53 = 60 min 48 s (min zakresu).
   Zastrzeżenie: oryginalna lista run ID z rundy 1 nie zachowała się w repo, więc te cztery są dobrane przez dopasowanie do krańców zakresu i czasów, a nie odczytane z dokumentu źródłowego. Dodatkowo run 53067112124 (job 164325707239, 01:17:13 → 02:38:57 = 81 min 44 s) leży poza cytowanym zakresem; nie wlicza się go do czterech, ale zakres „60.8–67.2” w `14-operator-r2.md` nie jest pełnym zakresem wszystkich przebiegów z tego okna. Decyzja, czy traktować 81.7 min jako część pomiaru, należy do orkiestratora (patrz pkt 4/NASTĘPNY KROK). Nie sprawdzono, czy ww. przebiegi były na commitach przed zmianą CARGO_BUILD_JOBS (ich headSha różnią się); pomiar „przed” opiera się na tym, że są przed zmianą na wip.

4. DO DECYZJI CZŁOWIEKA — Zarzut dotyczy zakresu (nit, bez poprawki kodu): commit `eeaa0da6e1` (równoległy repin w `frontend-v2.yml`) nie skraca najwolniejszego joba `windows`. Fakty: zmiana mieści się w allowliście (`.github/**`); w `14-operator-r2.md` jest to zaznaczone wprost („NIE przypisuje się mu skrócenia najwolniejszego joba”); job „Typecheck i harness:mapa-duza” (ok. 17 min, run 53102623804 z rundy 1) nie jest najwolniejszy. Czy ten wkład ma zostać w gałęzi tematu jako poboczny, czy być wycofany, nie wynika z wytworu. Decyzja należy do orkiestratora/właściciela.

5. PRZYJMUJĘ — Test `rust-port/engine/tests/suite_guard.rs` został uruchomiony i przeszedł. Polecenie: `cargo test --locked --test suite_guard` w `rust-port/engine`, z `CARGO_TARGET_DIR=<worktree>/.target`, `CARGO_INCREMENTAL=0`, `CARGO_PROFILE_DEV_DEBUG=0`, `CARGO_PROFILE_TEST_DEBUG=0`. Wynik: `test result: ok. 38 passed; 0 failed; 0 ignored; 0 measured; 0 filtered out; finished in 0.01s` (w tym `real_tree_runs_slow_steps_only_in_slow_jobs`, `real_tree_is_fully_registered`, `parse_ci_runs_*`, `guard_rejects_*`). Czas: real 2m56s, user 6m15s. Test uruchomiono na drzewie po poprawkach komentarzy (czyli na `rust-engine.yml` z zaktualizowanym komentarzem). Prywatny `.target` usunięto po bramce.

## Bramki po zmianach (worktree tematu)

| Bramka | Wynik |
|---|---|
| `actionlint .github/workflows/rust-engine.yml .github/workflows/frontend-v2.yml` | rc 0 |
| `git diff --check` | rc 0 |
| `node tools/i18n/check-new-code-en.mjs --base 6ffc27538e` | `new-code-en: 0 hit(s); 0 warning(s); 18 in-scope added line(s) in 2 file(s) checked`, rc 0 |
| `node --test tools/check-dom-harness-ci.test.mjs tools/check-frontend-ci-paths.test.mjs tools/ci-persist-credentials.test.mjs` | tests 11, pass 11, fail 0 |
| `cargo test --locked --test suite_guard` (pkt 5) | 38 passed, 0 failed |
| Cargo `.target` | usunięty (`ls` potwierdza brak) |
| Natywna aplikacja Tauri | NIE uruchamiano |
| Uruchomienie CI / rerun | NIE wykonano (zakaz dispatchu) |

Uwaga: pełny `node --test` po korzeniu (928 testów, runda 2 Ewaluatora) nie był powtarzany, bo zmiany dotyczą wyłącznie komentarzy w YAML i adnotacji w raporcie. Wynik z rundy 2 (928/928) pozostaje aktualny dla kodu.

## BLOKADY

- Pomiar „po” na runnerze nie istnieje (zakaz CI w temacie). Zysk jest hipotezą do potwierdzenia pierwszym przebiegiem CI po scaleniu, odczyt: czas fazy „Finished test profile” w kroku „All engine targets” (przed: 17m32s) i czas joba `windows` (przed: 51,8 min kroku / ok. 65 min joba).
- Liczba vCPU runnerów nie jest odczytana z logu ani z API (obie wartości są założeniami, oznaczonymi w komentarzach).
- Decyzja o pkt 4 (poboczny wkład `eeaa0da6e1`) — DO DECYZJI CZŁOWIEKA.
- Poza allowlistą: największy możliwy zysk (podział binarek `suites/g01`–`g12`, ok. 27,6 min szeregowo) wymaga zmian w `rust-port/engine/tests/**` i `tests/suites/generate.py`; to decyzja zlecenia, nie agenta.

RUNDY: 2/10
NASTĘPNY KROK: Final Control (przegląd commitu obrony i odpowiedzi 1–5). Po scaleniu przez orkiestratora: pierwszy przebieg CI na gałęzi tematu, odczyt czasu fazy kompilacji i joba `windows`; przy błędzie pamięci cofnąć `CARGO_BUILD_JOBS` do 2.
DEPLOY/PUSH: NIE WYKONANO
