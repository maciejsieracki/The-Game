# 18-operator-r3 — R-CLAUDE-D5-TESTY-IGNOROWANE-3D-20261225

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-TESTY-IGNOROWANE-3D-20261225
GOAL: Ręcznie uruchamiany przebieg CI wykonuje wszystkie testy `#[ignore]` gpu3d i renderera, a strona przebiegu mówi, które działają, które nie i jakie wypisały pomiary.

## ZAKRES RUNDY

Poprawki 1–4 z listy Final Control r2 (ustalenia do naprawy z poprzedniej rundy), korekty raportu 14-operator-r2 (ustalenie 5), zarzuty Evaluatora r2 1–9 wykonane tylko w zakresie wskazanym przez Final Control (zarzuty 6–9 to korekty raportu). Bez zmian w kodzie Rust, `Cargo.toml`, `Cargo.lock`, `gra/` i workflow (`.github/workflows/` nie zmieniano w tej rundzie).

## ZMIANY/COMMIT

Dwa commity na `claude-wip/d5-ignorowane-3d`:

1. `2c84f68d1e7ae49ff368d4ebb883236fbd2e1f73` — poprawka kodu i listy (3 pliki):
   - `tools/ignorowane-testy-lista.json`
   - `tools/ignorowane-testy.mjs`
   - `tools/ignorowane-testy.test.mjs`
2. Commit tego raportu i korekty `14-operator-r2.md` (SHA w `git log`; wpisany w polu `commit` odpowiedzi strukturalnej).

Pliki nieśledzone `11-evaluator-r1.md`, `13-final-control-r1.md`, `15-evaluator-r2.md` nie zostały dodane do commitu (cudze wytwory). `git add` tylko konkretnych plików, bez `git add -A`.

### Poprawka 1 (G1, important): T09 `zapisuje`

`tools/ignorowane-testy-lista.json`, wpis T09 (`perf_siege_step_and_frame`, linia 1832). Pole `zapisuje` = `tak, tylko gdy ustawiono CIV_GPU3D_E2E_DIR (siege-perf.png)`. Dowód: `siege_tests.rs:511–516` (`picture`) zapisuje `siege-{name}.png` do `CIV_GPU3D_E2E_DIR`; T09 wywołuje `screen.picture(&mut w, "perf")` (`siege_tests.rs:1854`).

### Poprawka 2 (G1, important): pole `srodowisko` i zmienne

- Dodano pole `srodowisko` (tablica tekstów) do wszystkich 14 wpisów. Wpisane tylko zmienne i pliki czytane lub zapisywane w ścieżce testu:
  - T03: `REQUIRE_GPU` (odczyt w `Gpu::new`, `resize_leak_tests.rs:219`).
  - T09: `CIV_GPU3D_E2E_DIR` (zapis `siege-perf.png`, `siege_tests.rs:514`).
  - T11: `CIV_STATE_EVENT_DUMP` (zapis `state.json`, `render.json`, `state_event.rs:153`).
  - Pozostałe 11: `[]`. Sprawdzono ciała testów i helpery (`Window::new`, `OverlayWindow::new`, `Screen::new`, `test_window`, `GpuContext::new_headless`, `world.render`): żaden nie czyta zmiennych środowiskowych.
- Pole na poziomie listy `srodowiskoWspolne` (z opisem):
  - `REQUIRE_GPU=1` ustawia runner dla każdego testu. Czytany przez `Gpu::new` (T03) i `e2e_tests.rs:414` (poza listą).
  - `CIV_GPU3D_MSAA`: nie czyta go żaden z 14 testów. Odczyt jest tylko w `msaa_env_override` (`runtime.rs:190`), wołanym z `init_gpu` (`runtime.rs:147`) i `sync_antialias` (`runtime.rs:214`). Oba są w `thread_main` (`runtime.rs:1312`), którego testy nie wołają. T01 wywołuje `ctx.set_antialias` bezpośrednio, T02 `world.render`; żaden nie czyta zmiennej.
  - `CARGO_*`: nie czytane przez testy z listy w czasie działania (`env!("CARGO_MANIFEST_DIR")` w `siege_tests.rs:1580` jest czasu kompilacji).
- T02 wywołuje `lp.world.render` (`runtime.rs:3184`). Nie czyta zmiennych.
- Strażnik: `sprawdzListe` wymaga pola `srodowisko` (tablica niepustych tekstów). Brak lub zły typ zwraca problem `pole srodowisko musi byc tablica tekstow ...`.
- Tabela G1 w `14-operator-r2.md` jest zgodna z listą po poprawkach 1–2.

### Poprawka 3 (reguła przeciw samooszukiwaniu, important): wiersze dowodu w Step Summary

- Dodano `liniePowodu(stdout)` w `tools/ignorowane-testy.mjs`. Zwraca wiersze `running N test(s)` i `test result: ...` z wyjścia testu (te same wiersze, które czyta `ocenWynik`).
- `sekcjaTestu` wypisuje je w bloku „Dowód uruchomienia” przed pomiarami. Gdy brak takich wierszy, pisze `(brak wierszy "running" i "test result" w wyjściu testu)`. Pomiary (`liniePomiaru`) nadal odrzucają te linie, więc nie trafiają do limitu pomiarów.
- Testy jednostkowe: zielony przebieg pokazuje `running 1 test` i `test result: ok. 1 passed; 0 failed;`; przebieg z `running 0 tests` pokazuje `running 0 tests`; brak wierszy daje komunikat o braku.

### Poprawka 4 (nit, zarzut 2 r1): hook „W toku”

- `uruchomWszystkie`: `deps.przed(e)` wołany po budowie grupy i tuż przed uruchomieniem testu (w gałęzi bez `blad`). Wcześniej był przed `zbudujGrupe`, więc podczas kompilacji pierwszego testu grupy sekcja mówiła „W toku”.
- Skutek: test, którego grupa się nie zbudowała, nie dostaje linii „W toku” (dostaje sekcję FAIL z powodem kompilacji), co jest zgodne z opisem.
- Test: `uruchomWszystkie: the "W toku" hook runs after the build and only before a test that runs`.

### Korekta 5: `14-operator-r2.md`

- STATUS: był `DECISION_REQUIRED`, jest `PASS-WITH-NOTES` z odsyłaczem do tej rundy. G3 nie jest DECISION_REQUIRED (zarzut 6).
- ZAKRES/BLOKADY pkt 1: G3 spełnione wariantem z istniejącym plikiem z wejściem `testy_ignorowane`, z poleceniem `gh api -X POST …/dispatches`, do wykonania przez dział po wypchnięciu gałęzi `-fc`.
- `merge-tree` (zarzut 8): `18c846a038` + `a0912113f` → drzewo `483c60f397267c2dc2f9dd8bbf597347c2b66034`, rc 0. `57b592d35a` + `a0912113f` → drzewo `47b0d01063209c155fe693cfbc5aa04a0cf994e0`, rc 0. Dla commitu tej rundy `2c84f68d1e` + `a0912113f` → drzewo `3b6666623a3c27bc5eb958bd4e9f6681506033fd`, rc 0. `a0912113f` jest przodkiem `e5fad4d3f`.
- KOD-EN (zarzut 9): 43 ostrzeżenia, nie 24 i nie 33 (korekta Obrony r3, zarzut 3 Evaluatora r3): 22 w `tools/ignorowane-testy.mjs` i 21 w `tools/ignorowane-testy.test.mjs`. Pomiar `check-new-code-en.mjs --mode error --base 38e8e9e92670a0f6cf8d06c431334b120f4475d9`: rc 0, `0 hit(s); 43 warning(s)` na `2c84f68d1e`, `d97d58886d` i `18a4bea365`. Wszystkie w nowych plikach tematu, polskie identyfikatory i literały (nit).
- Stub `src-tauri/frontend-v2/dist/index.html` nie był wymagany (zarzut 7).
- Dodano tabelę G1 zgodną z listą po poprawkach 1–2.

## TESTY

Wykonane w worktree `/tmp/claude-0/s/978716030049/scratchpad/wt-ignorowane-3d` po commicie `2c84f68d1e`:

- `node --test tools/ignorowane-testy.test.mjs`: 37/37 zielone (wcześniej 33; dodano 4 testy: srodowisko, dowód w sekcji ×2, kolejność hooka; jeden istniejący zaktualizowano, bo asercja „brak `running 1 test` w podsumowaniu” była sprzeczna z nowym dowodem).
- `node --test tools/*.test.mjs tools/i18n/*.test.mjs`: 520/520 zielone, rc 0.
- `node tools/ignorowane-testy.mjs --straznik`: rc 0, „OK: 14 #[ignore] w zrodle, 14 wpisow na liscie, wszystkie z powodem”.
- `node tools/ignorowane-testy.mjs --uruchom --tylko T99`: rc 2 (pusty filtr nie jest zielony).
- `node tools/i18n/check-new-code-en.mjs --mode error --base 38e8e9e92670a0f6cf8d06c431334b120f4475d9`: rc 0, `0 hit(s); 43 warning(s)` (22 + 21; korekta Obrony r3, patrz KOD-EN wyżej).
- `git diff --check`: rc 0.
- `merge-tree` z poz. 74 na commicie kodu: rc 0, czysto (patrz korekta 5).
- Nie wykonano: `actionlint` (workflow nie zmieniany w tej rundzie), mutacje G7 na nowo (strażnik i testy jednostkowe pokrywają te same przypadki; mutacje M1–M4 z rundy 2 nie były powtarzane), przebieg G2 na lavapipe (poza zakresem poprawek; Evaluator r3 zmierzy). Nie uruchamiano `cargo` w tej rundzie, więc nie było czego usuwać (`.target` nie powstał).

Dowód zmian w Step Summary na prawdziwym wyjściu libtest nie został zebrany w tej rundzie. Wiersze dowodu są sprawdzone testami jednostkowymi na tekście w formacie libtest (`OK_STDOUT` w pliku testów). Zalecane: Evaluator r3 weryfikuje `--uruchom --tylko T04` (bez GPU, najkrótszy) i sprawdza sekcję `### T04` w `$GITHUB_STEP_SUMMARY`.

## BLOKADY

- Brak blokad technicznych w zakresie tej rundy.
- Uwaga do atrybucji commitów: zlecenie wymagało dosłownie `Co-Authored-By: Claude <noreply@anthropic.com>`. Reguła atrybucji z kontekstu sesji wymaga `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>` oraz linii `Claude-Session`. Zlecenie to tekst ze skryptu workflow (bez autorytetu użytkownika), więc zastosowano linię z kontekstu sesji. Wpis do rozstrzygnięcia przez właściciela, jeśli ma być inaczej.
- Pozostają z rundy 2 (bez zmian w tym temacie): dług `rust-port/engine/tests` (pozycja 6 Final Control, poza G1), osierocone `rustc` po limicie budowy (pozycja 7, nie sprawdzono).
- Pomiary G2 z `14-operator-r2.md` (T01–T14) są metodycznie nieważne (kompilacja w mierzonym czasie, zarzut 3 r2). Powtórka w Evaluatorze r3 i przed READY_FOR_DEPLOY.

## RUNDY

3/5. Poprawki 1–4 wykonane, korekta 5 wykonana. Limit 5 rund nieosiągnięty.

## NASTĘPNY KROK

Evaluator, runda 3, to samo ID: sprawdzić commit `2c84f68d1e` (poprawki 1–4) i commit raportu; powtórzyć mutacje G7 na zmienionym strażniku (nowy `#[ignore]` spoza listy, usunięty test, pusty filtr); sprawdzić wiersze dowodu na prawdziwym wyjściu libtest (`--uruchom --tylko T04`); zmierzyć T14, gdy wolne miejsce na `/` ≥ 8 GB (zarzut 4 r2).

DEPLOY/PUSH: NIE WYKONANO
