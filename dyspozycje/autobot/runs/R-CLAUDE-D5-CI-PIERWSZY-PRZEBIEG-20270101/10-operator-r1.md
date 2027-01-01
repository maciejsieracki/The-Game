# 10-operator-r1 — R-CLAUDE-D5-CI-PIERWSZY-PRZEBIEG-20270101

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-PIERWSZY-PRZEBIEG-20270101
GOAL: Poz. 195 (z 192 i 193): odczyt przebiegów na prawdziwym CI na `rust-port-wip/civ3-claude-20261220` po partiach 14-17. Tylko odczyt (gh api REST), bez uruchamiania i anulowania przebiegów.
ZMIANY/COMMIT: Brak zmian kodu CI (`.github/**`, `tools/**` bez zmian). Jedyny artefakt: ten raport w katalogu runu. Commit: patrz sekcja „Commit” niżej.
TESTY: Pomiar PRZED = stan API z 2027-01-01 (przebiegi z `gh api repos/maciejsieracki/The-Game/actions/runs?branch=rust-port-wip/civ3-claude-20261220`, joby `/jobs`, logi `/jobs/{id}/logs`). Pomiar PO = identyczny, bo nie wprowadzono zmian kodu. Bramka języka `node tools/i18n/check-new-code-en.mjs --base 447c24d9e4 --head HEAD` uruchomiona na zakresie zmian tego raportu: `new-code-en: 0 hit(s); 0 warning(s); 0 in-scope added line(s) in 0 file(s) checked; mode=error`, exit 0 (sekcja „Bramki”). Cargo nie uruchamiano (brak zmian w kodzie Rust, `CARGO_TARGET_DIR` nie utworzono).
BLOKADY:
- Pobranie ZIP artefaktów `test-logs-*` jest zablokowane przez proxy (blob storage, w rundzie 1 host `productionresultssa14.blob.core.windows.net`, 403). Potwierdzono tylko istnienie, rozmiar i brak wygaśnięcia artefaktów przez API. Zawartość artefaktów niezweryfikowana (patrz K2). Logi jobów (`/actions/jobs/{id}/logs`) są dostępne przez API i zostały użyte w K1 i K2 (193).
- Reruny CI nie są wykonywane (zakaz z dispatchu). Przy odczycie w tej rundzie przebieg Rust engine 53110145066 (8566ec3cb2) nadal `in_progress` (patrz tabela).
- Czas CPU (user) z CI niedostępny: `/actions/runs/{id}/timing` zwraca tylko `billable.total_ms` (0 ms dla 53102623723), bez czasu CPU. Dispatch wymaga czasu user do porównania, więc brak pomiaru jest blokadą.
- Czerwienie (poniżej) wymagają zmian poza allowlistą tego tematu (silnik Rust, testy frontendu). Nie zostały naprawione w tym temacie.
RUNDY: 1/10
NASTĘPNY KROK: Właściciele działów (silnik P6, harness DOM D5) usuwają przyczyny czerwieni w osobnych tematach. Po zielonym przebiegu rerun tylko przez właściciela. Ten temat można zamknąć po akceptacji odczytu.
DEPLOY/PUSH: NIE WYKONANO

---

## K1 — najnowsze zakończone przebiegi (branch `rust-port-wip/civ3-claude-20261220`)

Dla każdego workflow (nazwa z API) najnowszy przebieg `completed`:

| Workflow (nazwa) | Run ID | Wynik | SHA | Start (UTC) → koniec (UTC) |
|---|---|---|---|---|
| Tools tests (node --test) | 53115025322 | success | d78dcdea9c | 08:46:24 → 08:50:02 |
| Frontend v2 (typecheck + harness mapy) | 53110145128 | success | 8566ec3cb2 | 07:59:56 → 08:17:51 |
| Bridge contract | 53110145352 | success | 8566ec3cb2 | 07:59:56 → 08:19:32 |
| Tauri gpu3d tests (lavapipe) | 53110145036 | success | 8566ec3cb2 | 07:59:56 → 08:21:17 |
| Rust renderer (scaffold) | 53110145037 | success | 8566ec3cb2 | 07:59:56 → 08:32:07 |
| MSRV 1.88 | 53110145074 | success | 8566ec3cb2 | 07:59:56 → 08:03:27 |
| Code language (new lines in English, blocking) | 53110145028 | **failure** | 8566ec3cb2 | 07:59:56 → 08:02:29 |
| Tauri Windows cargo check (--locked, default, gpu3d, no default features) | 53110145046 | success | 8566ec3cb2 | 07:59:56 → 08:04:54 |
| Rust lint (fmt, clippy, tests) | 53110145051 | success | 8566ec3cb2 | 07:59:56 → 08:09:16 |
| actionlint | 53102623788 | success | 7e0ef22df2 | 06:46:51 → 06:47:45 |
| Cargo --locked guard | 53102623774 | success | 7e0ef22df2 | 06:46:51 → 06:47:57 |
| Rust engine (Linux + Windows parity) | 53102623723 | **failure** | 7e0ef22df2 | 06:46:51 → 07:53:21 |
| Dependency audit (report only) | 53073416880 | success | 72eb26c7e8 | 02:05:39 → 02:37:10 (starszy SHA) |
| Tauri Windows cargo check (--locked, default and gpu3d) — wariant nazwy sprzed zmiany | 52932263488 | success | cff160a02d | 2026-12-31 08:34 → 08:40 (starszy) |
| Rust lint (fmt + clippy) — wariant nazwy sprzed zmiany | 51700256466 | success | 3d49b6c0c0 | 2026-12-25 (starszy) |
| Code language (warn mode) — wariant nazwy sprzed zmiany | 51657566802 | success | 7ba1ad1853 | 2026-12-24 (starszy) |

Uwaga o stanie przy odczycie (2027-01-01, ok. 08:52 UTC): Tools tests 53115025322 (d78dcdea9c) i 53114918526 (447c24d9e4) są `completed`/`success`; poprzedni wpis tabeli (53113713700) był nieaktualny. Rust engine 53110145066 (8566ec3cb2) jest nadal `in_progress`, więc jego wynik nie jest w tabeli.

### Czerwień 1: Code language (blocking), run 53110145028, SHA 8566ec3cb2

- Job 164462053192 „Lint added lines for Polish letters (blocking)”, krok „Lint added lines (blocking mode)”, exit 1.
- Log joba (`/actions/jobs/164462053192/logs`, zweryfikowany): 45 linii `##[error]` i 2 linie `##[warning]`. Z 45 linii 44 to błędy bramki, a 45. to „Process completed with exit code 1.”. Check-run annotations API (`/check-runs/164462053192/annotations`) zwraca tylko 12 pozycji (10 failure, 2 warning), czyli podzbiór logu.
- Przyczyna: polskie znaki (i polskie słowa bez diakrytyków) w nowych liniach kodu, komentarzy i nazw testów. Bramka działa poprawnie (nie jest to błąd narzędzia). Pełna lista z logu (plik:linia, błędy; ostrzeżenia osobno):
  - `rust-port/engine/src/domain/siege_tactics_pathstep.rs:40` — 1 błąd (komentarz). Linia 40: `/// wiec wybor hasza nie zmienia wyniku.` Flagowany token „zmien” to prefiks słowa „zmienia” (w cytacie z pierwszej wersji raportu był błąd).
  - `rust-port/engine/tests/p6_k5loop_wiring_a_pin.rs` — 9 błędów: 484, 497, 498, 518, 523, 525, 528, 532, 536; 1 ostrzeżenie: 495.
  - `src-tauri/frontend-v2/tools/dom-harness-run-helpers.test.mjs` — 16 błędów: 1, 13, 17, 27, 34, 35, 36, 39, 40, 41, 42, 43, 44, 47, 51, 56; 1 ostrzeżenie: 55.
  - `src-tauri/frontend-v2/tools/dom-harness/approved-text.mjs` — 11 błędów: 1, 3, 4, 5, 6, 8, 9, 10, 11, 15, 27.
  - `src-tauri/frontend-v2/tools/dom-harness/pin-label.mjs` — 2 błędy: 3, 5.
  - `src-tauri/frontend-v2/tools/dom-harness/run.mjs` — 5 błędów: 173, 174, 175, 176, 756.
  - Suma: 10 (rust) + 34 (frontend) = 44 błędy bramki, zgodnie z logiem.
- Właściciel (wg git blame na 8566ec3cb2):
  - `rust-port/engine/**` (p6_k5loop, siege_tactics): dział silnika P6 (commit fd0740bcd4, temat R-RUSTPORT-P6-K5LOOP-WIRING-A-Q1 / P6 SIEGE-TAKTYKA K5DOC-T4a).
  - `src-tauri/frontend-v2/tools/dom-harness*`: harness DOM, dział D5 (commit 431317c6c1, „Zatwierdzone odstępstwa tekstu od weba dla harnessu DOM”).
- Poprawka (poza allowlistą tego tematu, nie wykonana): przepisać wymienione linie po angielsku albo dopisać `i18n-allow: <powód>` na linii / wpis w `tools/i18n/kod-en-dopuszczenia.tsv` (ścieżka, TAB, dokładny tekst linii, TAB, powód). Wpis w `tools/` byłby zmianą w allowliście, ale nie dotyczy 'fałszywego alarmu': zgłoszenia są prawdziwe.

### Czerwień 2: Rust engine, run 53102623723, SHA 7e0ef22df2

- Joby: „Public parity” success; „Native Windows parity” success; „civ-i18n (fmt, test, clippy)” success; „Guard - test steps after a lint step still run” success; **„Slow engine targets (suite_slow, p6_d4_relief_seeds), Linux” failure** (164438776228); **„Slow engine targets ..., native Windows” failure** (164438776235).
- Przyczyna (identyczna na obu OS): test `p6_d4_start_city_names::session_start_city_names_match_web`, `rust-port/engine/tests/p6_d4_start_city_names.rs:293` (`assert_eq!(founded, web_cities, "{tag}: start cities differ from web")`). Dla mapy `Malenki/ziemia/77 sumer` silnik zakłada 15 miast startowych, web ma 18 (dowód: log joba 164438776228, linie 797–799, `left` = silnik 15 wpisów, `right` = web 18 wpisów). Różnica (zbiór, sprawdzony na logu): web ma 3 wpisy, których nie ma w silniku: `[7, 34, 17]`, `[9, 31, 15]`, `[10, 25, 18]` (format `[owner, x, y]`); silnik nie ma żadnego wpisu spoza webu. Linux: `226 passed; 1 failed` w 541,25 s; Windows: `226 passed; 1 failed` w 735,20 s. Pozostałe 24 testy suite_slow przeszły.
- Web rozstrzyga: liczba 18 pochodzi z wektorów wygenerowanych z webu (pin 07d2fbd72, `gen_d4_start_city_names_vectors.mjs`): `rust-port/engine/tests/p6_d4_start_city_names_vectors/web-start-city-names.json`, linia 5 (`size: Malenki, seed: 77, civ: sumer`, `slots: 15`, `cities: 18`). `gra/data/e-start-params.json:11` (klucz `Malenki`) NIE zawiera liczby miast startowych (tylko `rywale_ai`, `miasta_panstwa`, `typy_cywilizacji`, `hex_w`, `hex_h`), więc nie jest źródłem liczby 18. Czerwień to błąd silnika (brak zakładania startowych miast AI dla tej mapy), a nie błąd narzędzia CI.
- Właściciel: silnik P6 (plik `rust-port/engine/tests/p6_d4_start_city_names.rs` i kod zakładania miast w `rust-port/engine`). Poprawka poza allowlistą tego tematu, nie wykonana.
- Uwaga: przebieg `Rust engine` na 8566ec3cb2 (53110145066) jest w toku; wynik slow-jobów dla tego SHA nieznany.

### Pozostałe czerwienie

Brak. Wszystkie inne joby najnowszych zakończonych przebiegów: success.

## K2 — 192: czy czerwony job zapisał artefakt z logami (także Windows)

- Mechanizm w `.github/workflows/rust-engine.yml` (SHA 7e0ef22df2): krok „Test logs (only on failure)”, `if: failure()`, `actions/upload-artifact@v6`, `path: ${{ runner.temp }}/test-logs/`, `retention-days: 7`, `if-no-files-found: ignore`. Logi zapisuje `.github/scripts/run-logged.sh` (tee do `test-logs/NAME.log`, status z PIPESTATUS).
- Fakty z API dla przebiegu 53102623723 (artefakty nie wygasły):
  - `test-logs-linux-slow-53102623723-1` — 5084 B, expired=false
  - `test-logs-windows-slow-53102623723-1` — 5110 B, expired=false
- Krok „Test logs (only on failure)” wykonał się w obu jobach (Linux 07:05:21, Windows 07:13:19–07:13:21), więc upload był wywołany.
- Czerwony przebieg Code language 53110145028 (job 164462053192) też ma artefakt: `test-logs-new-code-en-53110145028-1` — 8883 B, expired=false (API `/actions/runs/53110145028/artifacts`, id 18390230554). Zawartość NIEZWERYFIKOWANA: pobranie ZIP (`/actions/artifacts/{id}/zip`) zwraca błąd przez proxy (host blob, 403). Treść logów tego joba jest dostępna przez `/actions/jobs/164462053192/logs` (patrz K1).
- Zawartość: NIE zweryfikowano. Pobranie ZIP przez `/actions/artifacts/{id}/zip` przekierowuje do blob storage, który proxy blokuje (403). Rozmiar ~5 KB przy ~900 liniach logu joba jest zgodny z zipowanym wyjściem `cargo test` (tekst mocno się kompresuje), ale to hipoteza, nie dowód.
- Werdykt K2 (192): artefakt istnieje i został wysłany na obu OS; poprawność treści wymaga pobrania z działającym dostępem do blob storage.

## K2 — 193: czasy i minuty linux-slow / windows-slow (przebieg 53102623723)

| Job | Cały job (start → koniec) | Krok „Slow engine targets” | Czas testów wg logu (suite_slow + p6_d4) | Clippy (slow targets) |
|---|---|---|---|---|
| linux-slow (164438776228) | 06:48:52 → 07:05:23 = **16 min 31 s** | 06:50:48 → 07:04:48 = 14 min 00 s | 129,04 s + 541,25 s = 670 s | 33 s |
| windows-slow (164438776235) | 06:49:02 → 07:13:25 = **24 min 23 s** | 06:50:26 → 07:12:30 = 22 min 04 s | 197,96 s + 735,20 s = 933 s | 49 s |

- Kompilacja i linkowanie to ok. 170 s (Linux) i ok. 390 s (Windows) ponad czas testów.
- Minuty rozliczeniowe: endpoint `/actions/runs/53102623723/timing` zwraca 0 ms (`billable.total_ms = 0`), a `run_duration_ms = 3 990 000` (66,5 min łącznie dla przebiegu). Nie podano rozbicia na OS. Wartość minut billing nieustalona.
- Czas CPU (user): niedostępny z CI, nie mierzono. Porównanie PRZED/PO nie dotyczy tego tematu (brak zmian kodu).

## K3 — czerwienie z przyczyną w narzędziach CI D5

- Czerwienie w narzędziach CI D5 (`.github/**`, `tools/**`): **brak**. Gate `check-new-code-en` i workflowy działają zgodnie z zamierzeniem; obie czerwienie mają przyczynę w kodzie i testach poza narzędziami CI (patrz K1).
- Zmiany kodu: nie wykonano. Poprawki leżą poza allowlistą tego tematu (`rust-port/engine/**`, `src-tauri/frontend-v2/tools/**`) i wymagają działów właścicielskich.

## Bramki

- Bramka języka: `node tools/i18n/check-new-code-en.mjs --base 447c24d9e4 --head HEAD` → `new-code-en: 0 hit(s); 0 warning(s); 0 in-scope added line(s) in 0 file(s) checked; own commits 2; ... mode=error`, exit 0 (uruchomiona w worktree tematu; potwierdzona przez ewaluatora).
- Cargo: nie uruchamiano.
- Brak `npm ci` (nie było potrzeby).

## Commit

Commit w worktree `/tmp/claude-0/s/978716030049/scratchpad/wt-cipp` (gałąź `claude-wip/d5-cipp`), pliki raportów `dyspozycje/autobot/runs/R-CLAUDE-D5-CI-PIERWSZY-PRZEBIEG-20270101/10-operator-r1.md` (poprawka po zarzutach, runda 1) i `12-obrona-r1.md` (odpowiedzi na zarzuty). Bez push, bez PR, bez merge.
