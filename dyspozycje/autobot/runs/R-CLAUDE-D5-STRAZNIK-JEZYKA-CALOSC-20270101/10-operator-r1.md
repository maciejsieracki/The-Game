# 10-operator-r1 — R-CLAUDE-D5-STRAZNIK-JEZYKA-CALOSC-20270101

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-STRAZNIK-JEZYKA-CALOSC-20270101
GOAL: poz. 210 — nieblokujący tryb raportu strażnika języka dla całego śledzonego drzewa: lista pozostałych polskich linii wg działu; porównanie z długiem ok. 44 linii.
ZMIANY/COMMIT:
- kod i testy: `3612e85771` — `tools/i18n/check-new-code-en.mjs`, `tools/i18n/check-new-code-en.test.mjs` (zakres: tools/**)
- poprawka po zarzucie 1 Evaluatora (obrona r1): `287c39d1c2` — testy mapgen w `rust-port/engine/tests/` trafiają do D4 (reguła nazwy przed regułą katalogu `tests/`); test `D5-210` rozszerzony
- raport: ten plik, commit osobny po `3612e85771` (katalog runu)
- baza: `505ab8542a`; poprzedni tip gałęzi `a64387faee` (dispatch)
- worktree `/tmp/claude-0/s/978716030049/scratchpad/wt-sjca` nie usunięty; `gra/` nietknięte; web nie był potrzebny (brak pytań o zachowanie gry)

TESTY:

K1 — tryb raportu, kod 0 przy trafieniach, tryby i progi bez zmian
- Nowa flaga `--report` (parseArgs); `runCli` w tym trybie zwraca 0 przy dowolnej liczbie trafień. Błędy konfiguracji (2) i nieukończone sprawdzenie (3) zachowują kody. `--base`, `--mode` i opcje zakresu są pomijane.
- Zakres: `git ls-tree -r` na HEAD, filtr `outOfScopeReason` (ta sama lista wykluczeń co w trybie blokującym). Treść z `git show HEAD:plik`, nie z drzewa roboczego.
- Detekcja, ocena i dopuszczenia: te same funkcje (`isPolish`, `judgeAddedLine`, `EXCLUSIONS.lines` dla cytatów web, `EXCLUSIONS.allowMarker`, `tools/i18n/kod-en-dopuszczenia.tsv`). Funkcje `lintRange`, `judgeLine`, `hitKind` nietknięte.
- Dowód: `node tools/i18n/check-new-code-en.mjs --report` na HEAD 287c39d1c2 → exit 0 (29736 trafień). Tryb blokujący nietknięty: testy istniejące przechodzą.

K2 — raport, liczby, działy, porównanie z ok. 44
Liczby (HEAD 3612e85771, zakres strażnika, 2478 plików, 964 281 linii):
- trafienia: 29736; ostrzeżenia: 10423; dopuszczone: 160 (lista 7, inline 153); pominięte jako quoted: 110; cytaty web: 16.
- pliki z trafieniami: 1617.

Działy (trafienia / ostrzeżenia), wg DZIALY.md:
- D1 RENDERER: 142 / 504
- D2 OKNO: 8 / 91
- D3 SILNIK-DTO: 93 / 111
- D4 MAPGEN: 11 / 3 (testy mapgen w `rust-port/engine/tests/`: `mapgen_gen_opts.rs`, `playable_mapgen_d1b.rs`; przed poprawką były w D5)
- D5 CI-NARZEDZIA-I18N: 22051 / 6955
- D6 ROZGRYWKA: 7431 / 2759

Zasada przypisania (jawnie oznaczona w nagłówku raportu):
- katalogi: `rust-port/renderer/**` i `tools/web_compare/**` → D1; `src-tauri/src/gpu3d/**` → D2; `rust-port/engine/src/mapgen/**` → D4; `rust-port/engine/tests/*mapgen*.rs` → D4 (DZIALY.md: testy mapgen); pozostałe `rust-port/engine/tests/**` → D5 (sekcja D5 w DZIALY.md); `rust-port/engine/src/**` → D6; reszta (`.github`, `tools`, `src-tauri`, `rust-port/view-model`, `rust-port/client`, frontend) → D5 jako reguła domyślna.
- HEURYSTYKA (niepewna): D3 dla `rust-port/engine/src` z segmentem lub nazwą dto/render/bridge oraz dla `src-tauri/src/render_payload.rs`. Reguła jest w kodzie (`DEPARTMENT_RULES`) i w nagłówku raportu jako „heurystyka”. Granica D3/D6 wymaga decyzji orkiestratora, jeśli chce inaczej.

Lista plik:linia:
- D1–D3 (243 trafienia) — liczba trafień na plik:
  - D1 (142 trafienia, 64 pliki): największe `rust-port/renderer/src/models/units_braz/konnica.rs` 9, `rydwan_woly.rs` 8, `taran.rs` 8, `models/improvements/registry.rs` 6, `miecznik.rs` 5, `wlocznik.rs` 5, `rust-port/renderer/tests/camera_limits_web.rs` 5; pozostałe po 1–4.
  - D2 (8): `src-tauri/src/gpu3d/siege_tests.rs` 7, `src-tauri/src/gpu3d/battle_panels.rs` 1.
  - D3 (93): `rust-port/engine/src/domain/render_frame.rs` 53, `rust-port/engine/src/bridge.rs` 21, `rust-port/engine/src/domain/dto_bridge.rs` 19.
- D5 i D6 (29493 trafienia): podział wg katalogu — `src-tauri/frontend-v2` 15307, `rust-port/engine/src` (D6) 7431, `rust-port/engine/tests` (D5) 6172, testy mapgen (D4) 11, `rust-port/view-model/src` 253, `.github/workflows` 69, `src-tauri/frontend` 67, `rust-port/client` 35, `tools/cargo-locked-check.mjs` 32, `tools/cargo-lock-wersje.mjs` 24.
- Pełna lista plik:linia (trafienia i ostrzeżenia, pogrupowana wg działu, z fragmentem linii) jest generowana komendą `node tools/i18n/check-new-code-en.mjs --report` (także `--json`). Wynik z tego pomiaru (HEAD 287c39d1c2): `/tmp/claude-0/s/978716030049/scratchpad/sjca-report-r1.txt`; nie jest commitowana: ok. 40 tys. linii, głównie dług istniejącego kodu.

Porównanie z długiem ok. 44 linii:
1. „44” nie jest liczbą całego drzewa. W ZADANIA-DZIALOW (poz. 210) to dług z partii 18. W `23-evaluator-r4.md` (run R-CLAUDE-D5-CI-PIERWSZY-PRZEBIEG-20270101) czerwień CI „Code language” (run 53110145028) to 44 pozycje `##[error]` (10 Rust + 34 frontend). Blokujący strażnik sprawdza tylko własne linie zakresu push/PR (blame), więc jego wynik jest podzbiorem drzewa.
2. Sprawdzone: wszystkie 44 pozycje z logu CI (run 53110145028, job 164462053192, pobrany przez `gh api .../actions/jobs/164462053192/logs`; 44 linie `##[error]` z polskim tekstem i pozycją `plik:linia`) są w raporcie pod tym samym `plik:linia` z tym samym słowem i rodzajem „trafienie” (0 brakujących). Dopasowanie zrobiono skryptem po `plik:linia` i słowie względem `sjca-report-r1.txt`; pełna tabela 44 pozycji:

| # | plik:linia (log CI) | słowo | w raporcie (plik:linia) | rodzaj w raporcie | dział |
|---|---|---|---|---|---|
| 1 | `rust-port/engine/src/domain/siege_tactics_pathstep.rs:40` | zmien | TAK, `rust-port/engine/src/domain/siege_tactics_pathstep.rs:40` | trafienie | D6 |
| 2 | `rust-port/engine/tests/p6_k5loop_wiring_a_pin.rs:484` | zwycięzcę | TAK, `rust-port/engine/tests/p6_k5loop_wiring_a_pin.rs:484` | trafienie | D5 |
| 3 | `rust-port/engine/tests/p6_k5loop_wiring_a_pin.rs:497` | błąd | TAK, `rust-port/engine/tests/p6_k5loop_wiring_a_pin.rs:497` | trafienie | D5 |
| 4 | `rust-port/engine/tests/p6_k5loop_wiring_a_pin.rs:498` | błąd | TAK, `rust-port/engine/tests/p6_k5loop_wiring_a_pin.rs:498` | trafienie | D5 |
| 5 | `rust-port/engine/tests/p6_k5loop_wiring_a_pin.rs:518` | różnią | TAK, `rust-port/engine/tests/p6_k5loop_wiring_a_pin.rs:518` | trafienie | D5 |
| 6 | `rust-port/engine/tests/p6_k5loop_wiring_a_pin.rs:523` | zwycięzca | TAK, `rust-port/engine/tests/p6_k5loop_wiring_a_pin.rs:523` | trafienie | D5 |
| 7 | `rust-port/engine/tests/p6_k5loop_wiring_a_pin.rs:525` | końca | TAK, `rust-port/engine/tests/p6_k5loop_wiring_a_pin.rs:525` | trafienie | D5 |
| 8 | `rust-port/engine/tests/p6_k5loop_wiring_a_pin.rs:528` | rzutów | TAK, `rust-port/engine/tests/p6_k5loop_wiring_a_pin.rs:528` | trafienie | D5 |
| 9 | `rust-port/engine/tests/p6_k5loop_wiring_a_pin.rs:532` | wyłom | TAK, `rust-port/engine/tests/p6_k5loop_wiring_a_pin.rs:532` | trafienie | D5 |
| 10 | `rust-port/engine/tests/p6_k5loop_wiring_a_pin.rs:536` | pełny | TAK, `rust-port/engine/tests/p6_k5loop_wiring_a_pin.rs:536` | trafienie | D5 |
| 11 | `src-tauri/frontend-v2/tools/dom-harness-run-helpers.test.mjs:1` | pomocników | TAK, `src-tauri/frontend-v2/tools/dom-harness-run-helpers.test.mjs:1` | trafienie | D5 |
| 12 | `src-tauri/frontend-v2/tools/dom-harness-run-helpers.test.mjs:13` | postać | TAK, `src-tauri/frontend-v2/tools/dom-harness-run-helpers.test.mjs:13` | trafienie | D5 |
| 13 | `src-tauri/frontend-v2/tools/dom-harness-run-helpers.test.mjs:17` | różnym | TAK, `src-tauri/frontend-v2/tools/dom-harness-run-helpers.test.mjs:17` | trafienie | D5 |
| 14 | `src-tauri/frontend-v2/tools/dom-harness-run-helpers.test.mjs:27` | każdy | TAK, `src-tauri/frontend-v2/tools/dom-harness-run-helpers.test.mjs:27` | trafienie | D5 |
| 15 | `src-tauri/frontend-v2/tools/dom-harness-run-helpers.test.mjs:34` | dokładne | TAK, `src-tauri/frontend-v2/tools/dom-harness-run-helpers.test.mjs:34` | trafienie | D5 |
| 16 | `src-tauri/frontend-v2/tools/dom-harness-run-helpers.test.mjs:35` | błąd | TAK, `src-tauri/frontend-v2/tools/dom-harness-run-helpers.test.mjs:35` | trafienie | D5 |
| 17 | `src-tauri/frontend-v2/tools/dom-harness-run-helpers.test.mjs:36` | błąd | TAK, `src-tauri/frontend-v2/tools/dom-harness-run-helpers.test.mjs:36` | trafienie | D5 |
| 18 | `src-tauri/frontend-v2/tools/dom-harness-run-helpers.test.mjs:39` | różnicy | TAK, `src-tauri/frontend-v2/tools/dom-harness-run-helpers.test.mjs:39` | trafienie | D5 |
| 19 | `src-tauri/frontend-v2/tools/dom-harness-run-helpers.test.mjs:40` | błąd | TAK, `src-tauri/frontend-v2/tools/dom-harness-run-helpers.test.mjs:40` | trafienie | D5 |
| 20 | `src-tauri/frontend-v2/tools/dom-harness-run-helpers.test.mjs:41` | Odstępstwo | TAK, `src-tauri/frontend-v2/tools/dom-harness-run-helpers.test.mjs:41` | trafienie | D5 |
| 21 | `src-tauri/frontend-v2/tools/dom-harness-run-helpers.test.mjs:42` | błąd | TAK, `src-tauri/frontend-v2/tools/dom-harness-run-helpers.test.mjs:42` | trafienie | D5 |
| 22 | `src-tauri/frontend-v2/tools/dom-harness-run-helpers.test.mjs:43` | Różnica | TAK, `src-tauri/frontend-v2/tools/dom-harness-run-helpers.test.mjs:43` | trafienie | D5 |
| 23 | `src-tauri/frontend-v2/tools/dom-harness-run-helpers.test.mjs:44` | błąd | TAK, `src-tauri/frontend-v2/tools/dom-harness-run-helpers.test.mjs:44` | trafienie | D5 |
| 24 | `src-tauri/frontend-v2/tools/dom-harness-run-helpers.test.mjs:47` | pasującej | TAK, `src-tauri/frontend-v2/tools/dom-harness-run-helpers.test.mjs:47` | trafienie | D5 |
| 25 | `src-tauri/frontend-v2/tools/dom-harness-run-helpers.test.mjs:51` | cudzysłów | TAK, `src-tauri/frontend-v2/tools/dom-harness-run-helpers.test.mjs:51` | trafienie | D5 |
| 26 | `src-tauri/frontend-v2/tools/dom-harness-run-helpers.test.mjs:56` | cudzysłowu | TAK, `src-tauri/frontend-v2/tools/dom-harness-run-helpers.test.mjs:56` | trafienie | D5 |
| 27 | `src-tauri/frontend-v2/tools/dom-harness/approved-text.mjs:1` | odstępstwa | TAK, `src-tauri/frontend-v2/tools/dom-harness/approved-text.mjs:1` | trafienie | D5 |
| 28 | `src-tauri/frontend-v2/tools/dom-harness/approved-text.mjs:3` | Źródło | TAK, `src-tauri/frontend-v2/tools/dom-harness/approved-text.mjs:3` | trafienie | D5 |
| 29 | `src-tauri/frontend-v2/tools/dom-harness/approved-text.mjs:4` | różnicy | TAK, `src-tauri/frontend-v2/tools/dom-harness/approved-text.mjs:4` | trafienie | D5 |
| 30 | `src-tauri/frontend-v2/tools/dom-harness/approved-text.mjs:5` | zapisują | TAK, `src-tauri/frontend-v2/tools/dom-harness/approved-text.mjs:5` | trafienie | D5 |
| 31 | `src-tauri/frontend-v2/tools/dom-harness/approved-text.mjs:6` | się | TAK, `src-tauri/frontend-v2/tools/dom-harness/approved-text.mjs:6` | trafienie | D5 |
| 32 | `src-tauri/frontend-v2/tools/dom-harness/approved-text.mjs:8` | ścisłe | TAK, `src-tauri/frontend-v2/tools/dom-harness/approved-text.mjs:8` | trafienie | D5 |
| 33 | `src-tauri/frontend-v2/tools/dom-harness/approved-text.mjs:9` | są | TAK, `src-tauri/frontend-v2/tools/dom-harness/approved-text.mjs:9` | trafienie | D5 |
| 34 | `src-tauri/frontend-v2/tools/dom-harness/approved-text.mjs:10` | dosłowne | TAK, `src-tauri/frontend-v2/tools/dom-harness/approved-text.mjs:10` | trafienie | D5 |
| 35 | `src-tauri/frontend-v2/tools/dom-harness/approved-text.mjs:11` | dokładnie | TAK, `src-tauri/frontend-v2/tools/dom-harness/approved-text.mjs:11` | trafienie | D5 |
| 36 | `src-tauri/frontend-v2/tools/dom-harness/approved-text.mjs:15` | zewnętrznych | TAK, `src-tauri/frontend-v2/tools/dom-harness/approved-text.mjs:15` | trafienie | D5 |
| 37 | `src-tauri/frontend-v2/tools/dom-harness/approved-text.mjs:27` | różnica | TAK, `src-tauri/frontend-v2/tools/dom-harness/approved-text.mjs:27` | trafienie | D5 |
| 38 | `src-tauri/frontend-v2/tools/dom-harness/pin-label.mjs:3` | literałem | TAK, `src-tauri/frontend-v2/tools/dom-harness/pin-label.mjs:3` | trafienie | D5 |
| 39 | `src-tauri/frontend-v2/tools/dom-harness/pin-label.mjs:5` | więc | TAK, `src-tauri/frontend-v2/tools/dom-harness/pin-label.mjs:5` | trafienie | D5 |
| 40 | `src-tauri/frontend-v2/tools/dom-harness/run.mjs:173` | odstępstwa | TAK, `src-tauri/frontend-v2/tools/dom-harness/run.mjs:173` | trafienie | D5 |
| 41 | `src-tauri/frontend-v2/tools/dom-harness/run.mjs:174` | Różnica | TAK, `src-tauri/frontend-v2/tools/dom-harness/run.mjs:174` | trafienie | D5 |
| 42 | `src-tauri/frontend-v2/tools/dom-harness/run.mjs:175` | są | TAK, `src-tauri/frontend-v2/tools/dom-harness/run.mjs:175` | trafienie | D5 |
| 43 | `src-tauri/frontend-v2/tools/dom-harness/run.mjs:176` | wyłącznie | TAK, `src-tauri/frontend-v2/tools/dom-harness/run.mjs:176` | trafienie | D5 |
| 44 | `src-tauri/frontend-v2/tools/dom-harness/run.mjs:756` | modułów | TAK, `src-tauri/frontend-v2/tools/dom-harness/run.mjs:756` | trafienie | D5 |

3. Różnica: 29736 − 44 = 29692 trafień to dług istniejącego kodu, który z założenia nie jest blokowany (KOD-EN-REGULA). To nie jest nowy kod i nie jest regres tego zakresu.
4. Wniosek dla orkiestratora: do blokady nowego kodu nadal służy tryb blokujący. Raport służy do planowania długu; nie zastępuje 44.

K3 — testy, diff, bramka języka
- `node --test tools/*.test.mjs tools/i18n/*.test.mjs`: PRZED 931/931 (real 25,8 s, user 33,7 s); PO 938/938 (real 39,9 s, user 37,6 s). Wzrost czasu częściowo z obciążenia wspólnego (inne tematy na tych samych 4 rdzeniach) i z 7 nowych testów, które uruchamiają git.
- Nowe testy `D5-210`: 7/7 zielone, w tym kontrola negatywna (czyste drzewo: 0 trafień, exit 0) i zgodność z trybem blokującym na w pełni własnym zakresie (ten sam zbiór plik:linia:rodzaj:ocena:słowo).
- Pomiar raportu (HEAD 3612e85771): real 13,5 s, user 6,4 s, sys 7,2 s. Wcześniej, na 505ab8542a/a64387faee, ten sam zestaw trafień (29736); zmiana 2 ostrzeżeń pochodzi z nowych linii testów.
- `git diff --check`: czysto (przed commitem i po).
- Bramka języka (tryb error, zakres a64387faee..3612e85771): 0 trafień, 0 dopuszczeń, 2 ostrzeżenia (celowe polskie słowa w danych testów: `zmien` w `PL_CODE_WARN` i `brak` w linii 1972 testu), exit 0.
- Poprawka 287c39d1c2 (zarzut 1): `node --test tools/*.test.mjs tools/i18n/*.test.mjs` 938/938; `git diff --check` czysto; bramka języka 133dd87644..287c39d1c2: 0 trafień, exit 0.
- Bramki Cargo, Tauri i npm nie dotyczą (DOMAIN INFRA, bez zmian w Rust i frontendzie). Nie uruchamiano cargo, nie powstał katalog `.target`, nie było czego usuwać.

BLOKADY: brak techniczny. Uwaga zgodna z zakresem: pełna lista plik:linia nie jest w repo (rozmiar), jest generowana komendą.

RUNDY: 1/10
NASTĘPNY KROK: Evaluator (runda 2) — weryfikacja poprawek po zarzutach 1–2 (obrona r1: `287c39d1c2`, tabela 44 pozycji w punkcie 2). Decyzja, czy pełna lista plik:linia ma być w repo, czy zostaje komendą, należy do orkiestratora (zarzut 3).
DEPLOY/PUSH: NIE WYKONANO
