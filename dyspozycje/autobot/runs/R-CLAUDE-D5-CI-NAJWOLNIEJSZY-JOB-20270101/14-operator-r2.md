# 14-operator-r2 — R-CLAUDE-D5-CI-NAJWOLNIEJSZY-JOB-20270101

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-NAJWOLNIEJSZY-JOB-20270101
GOAL: Poz. 200: skrócenie najwolniejszego joba CI bez wyłączania testów, z pomiarem przed i po.
ZMIANY/COMMIT: Baza 6ffc27538e. Gałąź claude-wip/d5-njob, commity: `dbd30bd5e7` (zmiana CI: `.github/workflows/rust-engine.yml`, +4/-1, jeden wiersz env w jobie `windows`) oraz commit tego raportu (SHA w polu `commit` wyniku). Allowlista: `.github/workflows/rust-engine.yml` (.github/**) i katalog runu. Poprzedni commit `eeaa0da6e1` (równoległy repin w `frontend-v2.yml`) zostaje bez zmian jako poboczny wkład; NIE przypisuje się mu skrócenia najwolniejszego joba. `gra/` nietknięte, `tools/` nietknięte, `tests/` silnika nietknięte, brak `git add -A`. Pliki `11-evaluator-r1.md` i `13-final-control-r1.md` są nieśledzone w worktree i nie zostały scommitowane (nie są wytworem Operatora).

## Poprawka wg ustaleń Final Control (K1 → cel)

### K1 — ponowny pomiar (tylko odczyt: gh api GET, plik logu joba)

- Najwolniejszy job na wip: „Native Windows parity, tests, clippy and benchmarks” (`rust-engine.yml`, job `windows`, runner windows-latest). Zakres z rundy 1 (FC): 60.8–67.2 min (4 przebiegi). Ten job jest cel.
- Pobrano pełny log joba `164438776199` (run 53102623723): `gh api repos/maciejsieracki/The-Game/actions/jobs/164438776199/logs` (rc 0, 744 KB). Plik: `/tmp/claude-0/s/978716030049/scratchpad/njob-r2/win-job.log`.
- Krok „All engine targets” (`cargo test --locked --all-targets --no-fail-fast`), start 06:54:47 UTC:
  - faza kompilacji profilu test: `Finished test profile in 17m 32s` (koniec 07:12:20), czyli ok. 17,5 min z 51,8 min kroku;
  - faza uruchomienia binarek: 07:12:20 → 07:46:32, czyli ok. 34,2 min;
  - z tego testy `suites/g01`–`g12` (szeregowo, jedna binarka po drugiej): 1655 s ≈ 27,6 min. Najdłuższe: g03 301,7 s, g11 222,6 s, g08 203,4 s, g01 180,7 s, g10 153,9 s, g09 124,9 s, g07 114,1 s. Pozostałe binarki: ok. 3 min razem.
- Krok „Public parity and golden vectors” (5,2 min) kompiluje profil test jako pierwszy (`Finished test profile in 5m 14s`), więc kompilacja w kroku „All engine targets” to dobudowanie reszty binarek.
- Czas CPU (user) z logu GitHub nie jest dostępny; w tabeli rundy 1 pomiar lokalny dotyczył innego joba (repin), nie tego.

### Wybór zmiany

- Zmiana w jobie `windows`: `CARGO_BUILD_JOBS: 2` → `4` (plik `.github/workflows/rust-engine.yml`, linia ok. 195–200 po zmianie). Powód: faza kompilacji 17,5 min przy limicie 2 zadań kompilacji na 4-vCPU runnerze (założenie: windows-latest ma 4 vCPU, zgodnie ze specyfikacją runnera GitHub; nie odczytano z logu). Zestaw poleceń testowych, progi (timeout 90 min), grupy concurrency, strażniki i kroki logów bez zmian.
- Alternatywy świadomie nieprzyjęte:
  - Podział binarek `suites/g01`–`g12` na równoległe joby: wymagałby zmian w `rust-port/engine/tests/suite_guard.rs` i w `tests/suites/generate.py`, czyli poza allowlistą tematu (`rust-port/engine/tests/**` nie jest w allowliście). Zarówno guard, jak i generator wymuszają jeden krok `cargo test --all-targets` w kroku głównym. Potencjalnie największy zysk (ok. 27,6 min szeregowo), ale wymaga rozszerzenia allowlisty. To jest kwestia zlecenia, nie agenta.
  - Usunięcie lub zawężenie testów, progów lub pokrycia: zakazane dispatchem, nie wykonano.
- Ryzyko zmiany (do weryfikacji na CI): cztery równoległe rustc na windows-latest mogą przekroczyć pamięć. Nie znaleziono w repo dokumentacji uzasadniającej limit 2 w tym jobie (sprawdzono `rust-engine.yml`, `RECEPTA-WINDOWS.md`, `tools/gpu3d-filtr.mjs`, `tools/web-compare-lokalnie.mjs`; w tych miejscach 2 jest tylko domyślną wartością). Jeśli pierwszy przebieg pokaże błąd pamięci lub brak zysku w fazie kompilacji, cofnąć do 2.

### K2 — inwentarz przed i po (bez utraty poleceń, progów i pokrycia)

| Kryterium | Przed (eeaa0da6e1, job windows) | Po (dbd30bd5e7) |
|---|---|---|
| Polecenia testowe w jobie windows | `cargo test --locked --test parity_suite`; `cargo test --locked --all-targets --no-fail-fast`; `cargo clippy --locked --all-targets -- -D warnings`; `cargo bench --locked --bench engine_modules --no-run`; `cargo test --locked --release --bench engine_modules -- --nocapture`; fmt-check | bez zmian (diff: tylko env) |
| Progi: timeout-minutes 90, CARGO_BUILD_JOBS | 90 / 2 | 90 / 4 |
| Pokrycie (binarki, testy, suites) | bez zmian (ten sam `--all-targets`, ten sam zestaw targetów; `test = false` targety nadal w windows-slow) | bez zmian |
| Grupy concurrency, logi, strażniki | bez zmian | bez zmian |

Kontrola: `git diff 6ffc27538e..dbd30bd5e7 -- .github/workflows/rust-engine.yml` pokazuje wyłącznie dodanie 3 linii komentarza i zmianę wartości `CARGO_BUILD_JOBS` w jobie `windows`. Koszt wariantów przy utracie pokrycia: nie dotyczy (pokrycie nie zmienione).

### Pomiar po zmianie

- NIE ZMIERZONO w tej rundzie: uruchamianie CI jest zakazane w temacie, a natywny Windows nie jest dostępny lokalnie. Pomiar „po” = pierwszy przebieg CI po scaleniu: odczyt czasu fazy „Finished test profile” w kroku „All engine targets” i całego joba `windows` (run na gałęzi tematu) względem 17m32s i 51,8 min z runu 53102623723.
- Oczekiwanie (hipoteza, niezmierzona): skrócenie fazy kompilacji; faza testów (ok. 34 min, szeregowo) nie zmienia się tą zmianą.

## K3 — bramki (lokalnie, po zmianie)

| Bramka | Wynik |
|---|---|
| `actionlint .github/workflows/rust-engine.yml .github/workflows/frontend-v2.yml` | rc 0 |
| `git diff --check` (worktree) | rc 0 |
| `node tools/i18n/check-new-code-en.mjs --base 6ffc27538e` | `new-code-en: 0 hit(s); 0 warning(s); 18 in-scope added line(s) in 2 file(s) checked`, rc 0 |
| `node --test $(git ls-files 'tools/*.test.mjs' 'tools/**/*.test.mjs')` (root) | `# tests 928 # pass 928 # fail 0 # skipped 0`, rc 0 |
| Cargo | NIE uruchamiano (zmiana tylko YAML; brak `.target` do usunięcia) |
| Natywna aplikacja Tauri | NIE uruchamiano |

Uwaga: `suite_guard.rs` (test Rust) parsuje `rust-engine.yml`; zmiana dotyczy tylko wartości env, nie linii `cargo test`, więc nie powinna zmienić wyniku guardu. Nie uruchomiono go lokalnie (wymagałoby kompilacji silnika na tym obciążonym maszynie; poza zakresem tej rundy).

## Frontend-v2 (poboczny wkład z rundy 1)

- `frontend-v2.yml`, krok „Harnesy repin” (eeaa0da6e1): równoległe uruchomienie czterech harnessów. To poprawna zmiana (FC pkt 2–3: ODDAL jako wada). Nie skraca najwolniejszego joba: job „Typecheck i harness:mapa-duza” (15–17 min) nie jest najwolniejszym jobem na wip. Decyzja, czy ta zmiana zostaje jako osobny wkład, należy do orkiestratora (FC pkt 5 i NASTĘPNY KROK, opcja c).

## Odpowiedzi na ustalenia Final Control (runda 1)

1. NAPRAW (cel): wykonane. Zmiana przeniesiona do najwolniejszego jobu `windows`; pomiar z logu i rozbicie kroków w K1.
2. ODDAL (ryzyko 2 vCPU przy repin): bez zmian, weryfikacja pierwszym przebiegiem CI (jak w FC).
3. ODDAL (nit komentarza repin): bez zmian.
4. Pozostałe kryteria: zmierzone powyżej; „47/47” i „61/20” nie odtwarzano (brak wskazanej listy i skryptu, jak w FC).
5. Zmiana celu tematu z frontend-v2 na inny job: NIE podejmowano; cel tematu pozostaje „najwolniejszy job”, a wskazany jest job `windows`. Żadnej zmiany celu nie zrobiono bez decyzji właściciela.

## BLOKADY

- Brak blokad formalnych w zakresie tematu.
- Otwarte: pomiar „po” wymaga pierwszego przebiegu CI po scaleniu (poza tym tematem, zgodnie z dispatchem).
- Otwarte (poza allowlistą): największy możliwy zysk (podział binarek silnika `suites/g01`–`g12`, ok. 27,6 min szeregowo) wymaga zmian w `rust-port/engine/tests/suite_guard.rs` i `tests/suites/generate.py`. Wymaga rozszerzenia allowlisty przez właściciela.

RUNDY: 2/10
NASTĘPNY KROK: Evaluator i Final Control (przegląd commitu `dbd30bd5e7` i tego raportu; ocena K1 z logu joba `windows` oraz zmiany CARGO_BUILD_JOBS). Po scaleniu: pierwszy przebieg CI na gałęzi tematu, odczyt czasu fazy kompilacji w „All engine targets” i czasu joba `windows`; przy błędzie pamięci cofnąć do 2.
DEPLOY/PUSH: NIE WYKONANO
