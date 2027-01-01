# 10-operator-r1 — R-CLAUDE-D5-CI-PIERWSZY-PRZEBIEG-20270101

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-PIERWSZY-PRZEBIEG-20270101
GOAL: Poz. 195 (z 192 i 193): odczyt przebiegów na prawdziwym CI na `rust-port-wip/civ3-claude-20261220` po partiach 14-17. Tylko odczyt (gh api REST), bez uruchamiania i anulowania przebiegów.
ZMIANY/COMMIT: Brak zmian kodu CI (`.github/**`, `tools/**` bez zmian). Jedyny artefakt: ten raport w katalogu runu. Commit: patrz sekcja „Commit” niżej.
TESTY: Pomiar PRZED = stan API z 2027-01-01 (przebiegi z `gh api repos/maciejsieracki/The-Game/actions/runs?branch=rust-port-wip/civ3-claude-20261220`, joby `/jobs`, logi `/jobs/{id}/logs`). Pomiar PO = identyczny, bo nie wprowadzono zmian kodu. Bramka języka `tools/i18n/check-new-code-en.mjs` uruchomiona na zakresie zmian tego raportu (wynik w sekcji „Bramki”). Cargo nie uruchamiano (brak zmian w kodzie Rust, `CARGO_TARGET_DIR` nie utworzono).
BLOKADY:
- Pobranie zawartości artefaktów `test-logs-*` jest zablokowane przez proxy (blob storage `productionresultssa6.blob.core.windows.net` zwraca 403). Potwierdzono tylko istnienie, rozmiar i brak wygaśnięcia artefaktów przez API. Zawartości logów nie zweryfikowano (patrz K2).
- Reruny CI nie są wykonywane (zakaz z dispatchu). Trzy przebiegi są jeszcze w toku (patrz tabela).
- Czerwienie (poniżej) wymagają zmian poza allowlistą tego tematu (silnik Rust, testy frontendu). Nie zostały naprawione w tym temacie.
RUNDY: 1/10
NASTĘPNY KROK: Właściciele działów (silnik P6, harness DOM D5) usuwają przyczyny czerwieni w osobnych tematach. Po zielonym przebiegu rerun tylko przez właściciela. Ten temat można zamknąć po akceptacji odczytu.
DEPLOY/PUSH: NIE WYKONANO

---

## K1 — najnowsze zakończone przebiegi (branch `rust-port-wip/civ3-claude-20261220`)

Dla każdego workflow (nazwa z API) najnowszy przebieg `completed`:

| Workflow (nazwa) | Run ID | Wynik | SHA | Start (UTC) → koniec (UTC) |
|---|---|---|---|---|
| Tools tests (node --test) | 53113713700 | success | a00ca45d43 | 08:33:26 → 08:37:09 |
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

Przebiegi jeszcze w toku (nie liczone jako wynik): Tools tests 53115025322 (d78dcdea9c) i 53114918526 (447c24d9e4); Rust engine 53110145066 (8566ec3cb2, job „Rust engine (Linux + Windows parity)” in_progress).

### Czerwień 1: Code language (blocking), run 53110145028, SHA 8566ec3cb2

- Job 164462053192 „Lint added lines for Polish letters (blocking)”, krok „Lint added lines (blocking mode)”, exit 1. Logi: 45 adnotacji `##[error]`.
- Przyczyna: polskie znaki w nowych liniach kodu, komentarzy i nazw testów. Bramka działa poprawnie (nie jest to błąd narzędzia). Przykłady (plik:linia):
  - `rust-port/engine/src/domain/siege_tactics_pathstep.rs:40` — komentarz „zmien”
  - `rust-port/engine/tests/p6_k5loop_wiring_a_pin.rs:484, 497, 498, 518, 523, 525, 528, 532, 536` — komentarze, komunikaty i literały
  - `src-tauri/frontend-v2/tools/dom-harness-run-helpers.test.mjs:1–56` (ok. 20 linii) — komentarze, nazwy testów, literały
  - `src-tauri/frontend-v2/tools/dom-harness/approved-text.mjs:1–27`, `pin-label.mjs:3,5`, `run.mjs:173–176, 756`
- Właściciel (wg git blame na 8566ec3cb2):
  - `rust-port/engine/**` (p6_k5loop, siege_tactics): dział silnika P6 (commit fd0740bcd4, temat R-RUSTPORT-P6-K5LOOP-WIRING-A-Q1 / P6 SIEGE-TAKTYKA K5DOC-T4a).
  - `src-tauri/frontend-v2/tools/dom-harness*`: harness DOM, dział D5 (commit 431317c6c1, „Zatwierdzone odstępstwa tekstu od weba dla harnessu DOM”).
- Poprawka (poza allowlistą tego tematu, nie wykonana): przepisać wymienione linie po angielsku albo dopisać `i18n-allow: <powód>` na linii / wpis w `tools/i18n/kod-en-dopuszczenia.tsv` (ścieżka, TAB, dokładny tekst linii, TAB, powód). Wpis w `tools/` byłby zmianą w allowliście, ale nie dotyczy 'fałszywego alarmu': zgłoszenia są prawdziwe.

### Czerwień 2: Rust engine, run 53102623723, SHA 7e0ef22df2

- Joby: „Public parity” success; „Native Windows parity” success; „civ-i18n (fmt, test, clippy)” success; „Guard - test steps after a lint step still run” success; **„Slow engine targets (suite_slow, p6_d4_relief_seeds), Linux” failure** (164438776228); **„Slow engine targets ..., native Windows” failure** (164438776235).
- Przyczyna (identyczna na obu OS): test `p6_d4_start_city_names::session_start_city_names_match_web`, `rust-port/engine/tests/p6_d4_start_city_names.rs:293` (`assert_eq!(founded, web_cities, "{tag}: start cities differ from web")`). Dla mapy `Malenki/ziemia/77 sumer` silnik zakłada 15 miast startowych, web ma 18. Różnica: brakuje 3 miast startowych (w zapisie web: właściciele 7 (34,17), 9 (31,15), 10 (25,18) w formacie `[owner, x, y]`). Linux: `226 passed; 1 failed` w 541,25 s; Windows: `226 passed; 1 failed` w 735,20 s. Pozostałe 24 testy suite_slow przeszły.
- Web rozstrzyga: dane webowe `gra/data/e-start-params.json` (pin 07d2fbd72, „Malenki”). Czerwień to błąd silnika (brak zakładania startowych miast AI dla tej mapy), a nie błąd narzędzia CI.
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

- Bramka języka na zakresie tego raportu: wynik w sekcji „Commit” (patrz niżej).
- Cargo: nie uruchamiano.
- Brak `npm ci` (nie było potrzeby).

## Commit

Commit w worktree `/tmp/claude-0/s/978716030049/scratchpad/wt-cipp` (gałąź `claude-wip/d5-cipp`), tylko plik raportu `dyspozycje/autobot/runs/R-CLAUDE-D5-CI-PIERWSZY-PRZEBIEG-20270101/10-operator-r1.md`. Bez push, bez PR, bez merge.
