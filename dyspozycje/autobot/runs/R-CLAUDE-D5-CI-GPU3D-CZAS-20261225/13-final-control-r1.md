> Zapis działu D5: agent nie zapisał pliku; dosłowna treść pola report z dziennika Workflow.

# 13 — Final Control, runda 1 — R-CLAUDE-D5-CI-GPU3D-CZAS-20261225

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-GPU3D-CZAS-20261225
GOAL: Job testów gpu3d w CI z co najmniej 10 min zapasu do limitu 30 min, przy tym samym zestawie testów i tej samej surowości (kryteria G1-G6 z 00-dispatch.md).
ZMIANY/COMMIT: Stan sprawdzany: 2c03ed07f (gałąź claude-wip/d5-gpu3d-czas), merge-base z bazą fa22f255a. Zakres względem bazy (4 pliki, zgodny z allowlistą): `.github/workflows/tauri-gpu3d.yml` (komentarze, `timeout-minutes` bez zmian, trzy zmienne `CARGO_PROFILE_*` w `env`) oraz pliki katalogu runu `00-dispatch.md`, `10-operator-r1.md`, `12-obrona-r1.md`. Brak zmian w src-tauri/, rust-port/, gra/, Cargo.toml, Cargo.lock. Final Control nie zmienia kodu i nie commituje; worktree tymczasowy usunięty.
TESTY: Tabela K1 poniżej. Skrót: actionlint rc 0; `node --test tools/*.test.mjs tools/i18n/*.test.mjs` 272/272 pass; rust-testy-po-lint violations=0; cargo-locked-check naruszeń=0; KOD-EN `--base fa22f255a` 0 trafień; `git diff --check` rc 0; `cargo test --list` 318 wpisów; 3 lokalne przebiegi lavapipe rc 0 (308 passed, 0 failed, 10 ignored każdy).
BLOKADY:
1. GOAL (zapas ≥10 min w CI) nie jest zweryfikowany: nie ma przebiegu CI na nowym kodzie. Agenci nie pushują i nie uruchamiają rerunów CI. Przewidywanie 15,6 min (zakres 14,8-17,1), oznaczone PREDICTED.
2. G1 częściowo: warianty (a) podział na 2 procesy i (d) inne tanie opcje nie zostały zmierzone. Wybór (b)+(c) jest decyzją zapisaną w odpowiedzi 2.
3. G5 częściowo: limit czasu nie został ustawiony na podstawie pomiaru (30 min zostaje). To zarzut 4, do decyzji człowieka.
RUNDY: 1/5
NASTĘPNY KROK: Obrona r2: poprawić jedną linię komentarza w `.github/workflows/tauri-gpu3d.yml` (ustalenie 1 poniżej). Potem integracja orkiestratora. Po pierwszym przebiegu CI na nowym kodzie odczytać czas joba przez `gh api` i porównać z zapasem 10 min. Jeśli zapas jest mniejszy, otworzyć nową rundę z pomiarem wariantów (a) i (d). Decyzja o progu `timeout-minutes` należy do właściciela.
DEPLOY/PUSH: NIE WYKONANO

## Orzeczenia per zarzut

1. NAPRAW (poprawka częściowo wykonana, pozostaje błąd SHA). Przeliczenie zweryfikowane: 373 × 387/362 = 398,8 s; 1139 × 318/296 = 1223,7 s; × 374/995 = 460 s; +78 s narzutu = 937 s = 15,6 min. Etykieta PREDICTED jest obecna (linia 38). Liczby testów: CI 287 passed + 9 ignored = 296 (potwierdzone w logach CI obu przebiegów). Lokalnie 318 (`cargo test --list` = 318; statyczna liczba `#[test]` rośnie o 22 między fd892f9 a bazą, zgodnie z różnicą 296 → 318). Błąd w pliku: linia 26 mówi, że oba przebiegi CI są „on fd892f9”. Przebieg 51664312003 miał head_sha 772bb221 (potomek fd892f9, workflow identyczny, 287 passed / 9 ignored, job 26 min 41 s). Ustalenie 1 poniżej. Uwaga do tekstu odpowiedzi (nie do pliku): „Stare +37% (373/294)” jest błędną arytmetyką, 373/294 = +27%; +37% to 403/294 (build wariantu E1).

2. NAPRAW (zaakceptowane jako droga wskazana w zarzucie). Odpowiedź oznacza G1 jako częściowe, zapisuje decyzję wyboru (b)+(c) i zostawia (a) jako rezerwę. Zmierzone: CI baseline (build 373 s / 370 s, testy 1139 s / 1123 s z logów), konfiguracja pliku na tej maszynie (build 495 s real, testy 354 s real, średnia z 3 przebiegów). Nie zmierzone: (a) i (d). Uzasadnienie wyboru nie opiera się wyłącznie na przewidywaniu: nawet najgorszy zakres przewidywania (17,1 min) daje zapas 12,9 min, czyli ponad 10 min. Zostaje ryzyko, że wybór nie spełni GOAL, dopóki nie ma przebiegu CI.

3. NAPRAW (wykonane, zweryfikowane). Komentarz w liniach 89-94 jest zgodny z grafem jednostek cargo (`RUSTC_BOOTSTRAP=1 cargo +1.100.1 test --locked --features gpu3d --no-run --unit-graph -Z unstable-options`, bez kompilacji, z env jak w workflow): `civ_engine` ma opt-level 2 (build), `tauri`, `wgpu`, `tokio`, `civ_renderer`, `civ-desktop` (test) mają opt-level 1, debuginfo 0 wszędzie. Cargo.toml nietknięty.

4. DO DECYZJI CZŁOWIEKA (nie blokuje tej rundy). `timeout-minutes: 30` zostaje (linia 81), a uzasadnienie w liniach 79-80 jest spójne z GOAL. Obniżenie progu to zmiana progu, czyli kategoria decyzji z dispatchu. Bez przebiegu CI na nowym kodzie nie ma podstawy pomiarowej. Rekomendacja Final Control: zostawić 30 min do pierwszego odczytu CI. Warunek G5 „nowy limit oparty na pomiarze” pozostaje niespełniony do tej decyzji.

## Tabela K1 (kryteria końca z dispatchu, zmierzone na 2c03ed07f)

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| Stan końcowy 2c03ed07f | `git rev-parse HEAD` w worktree = 2c03ed07fd54a59268d5b9878557069b7ba64d20; `git merge-base HEAD fa22f255a` = fa22f255a | SPEŁNIONE |
| G1: warianty zmierzone real i user, wybór najprostszego | (1) CI, `gh api .../actions/jobs/{159706850953,159700890937}/logs`, grep „Finished” i „test result”: fd892f9 build 6m13s (373 s), testy 1138,78 s; 772bb221 build 6m10s (370 s), testy 1123,48 s. (2) Config pliku, `--unit-graph` (opt-level i debuginfo jak wyżej). (3) Lokalnie, obciążenie ~5 na 4 rdzeniach: build real 495,05 s / user 726,69 s; testy real 354,0 / 359,6 / 349,3 s, user 343,1 / 359,0 / 341,5 s. Warianty (a) i (d) nie zmierzone (koszt: kolejne pełne buildy i przebiegi). | CZĘŚCIOWO: (b)+(c) zmierzone, (a) i (d) nie; wybór zapisany w odpowiedzi 2 |
| G2: zestaw testów identyczny, każdy raz, REQUIRE_GPU=1 zostaje | `git diff --stat fa22f255a 2c03ed07f`: 4 pliki, żaden w src-tauri/ ani rust-port/. `cargo test --list` na 2c03ed07f: 318 wpisów (`grep -c ': test$'`), zgodnie z komentarzem (308 + 10). Workflow linia 112: `REQUIRE_GPU: "1"`. Brak podziału na procesy, więc suma nie dotyczy. Porównania nazw z buildem bazy nie wykonano osobno. | SPEŁNIONE (zestaw identyczny przez konstrukcję; liczba zgodna) |
| G3: strażnik działa | Kroki Guard (linie 117-148) niezmienione (brak hunka w diffie). Odtworzenie z workflow (26 linii) na wyjściu cargo z logów CI obu przebiegów: rc 0, 287 passed, `e2e: name=` obecne, 0 SKIPPED. Na 3 lokalnych przebiegach: rc 0, adapter `llvmpipe`, 0 SKIPPED. Pierwsze odtworzenie na surowym logu CI dało fałszywy błąd, bo log GitHub zawiera treść skryptu Guard (linia 2970 logu). Miarodajne jest odtworzenie na samym wyjściu cargo. | SPEŁNIONE |
| G4: 3 lokalne przebiegi na lavapipe bez awarii | `cargo +1.100.1 test --locked --features gpu3d -- --test-threads=1`, 3 razy, env jak w workflow (REQUIRE_GPU=1, CARGO_BUILD_JOBS=2, CARGO_INCREMENTAL=0, CARGO_PROFILE_DEV/TEST_DEBUG=0, CARGO_PROFILE_TEST_OPT_LEVEL=1). rc 0 ×3; każdy `test result: ok. 308 passed; 0 failed; 10 ignored`; czasy testów 353,4 / 359,0 / 348,7 s. Adapter lokalny: llvmpipe LLVM 20.1.2 (CI: LLVM 22.1.2). Testy zmiennoprzecinkowe przeszły przy opt-level 1. | SPEŁNIONE |
| G5: limit i komentarz oparte na pomiarze, przewidywany oznaczony | Etykieta PREDICTED (linia 38). Przeliczenie z ustaleniem 1 się zgadza. Nasz przelicznik z 3 przebiegów (354,3 s zamiast 374 s, build z komentarza): ok. 15,2 min, czyli w zakresie. `timeout-minutes: 30` bez zmian (linia 81), uzasadnienie w liniach 79-80. Brak przebiegu CI na nowym kodzie. | CZĘŚCIOWO: etykieta i uzasadnienie OK; nowy limit nie ustawiony (zarzut 4) |
| G6: actionlint, node --test, rust-testy-po-lint, cargo-locked-check, KOD-EN --base, diff --check | actionlint `.github/workflows/tauri-gpu3d.yml`: rc 0. `node --test tools/*.test.mjs tools/i18n/*.test.mjs`: 272 pass, 0 fail. `node tools/rust-testy-po-lint.mjs`: violations=0, rc 0. `node tools/cargo-locked-check.mjs`: naruszeń=0, rc 0. `node tools/i18n/check-new-code-en.mjs --base fa22f255a…`: 0 trafień, 30 dodanych linii w 1 pliku, rc 0. `git diff --check fa22f255a 2c03ed07f`: rc 0. | SPEŁNIONE |
| Granice i allowlista (dispatch, R-PROC-AUTOBOT §9) | Zakres = 4 pliki z allowlisty; brak zmian w gra/, src-tauri/, rust-port/; brak pusha, PR, merge; brak `git add -A`. | SPEŁNIONE |

Kryteria niemierzalne osobno:
- GOAL (zapas ≥10 min na przebiegu CI): wymaga przebiegu CI na nowym kodzie po pushu. Agenci nie pushują i nie uruchamiają rerunów. Przewidywanie: 15,6 min (zakres 14,8-17,1), zapas 12,9-15,2 min. Nasz przelicznik: 15,2 min. Oznaczone PREDICTED.
- G1 (a) i (d): niezmierzone w tej rundzie (koszt pomiaru na obciążonej maszynie).
- Nazwy testów przed i po (`--list` z bazy): niewykonane osobno; zestaw identyczny przez konstrukcję.
- Liczba rdzeni runnera CI i czas user z CI: nieodczytane. Komentarz nie podaje ich; dispatch wymaga obu w raportach.

Uwagi o środowisku: pomiary lokalne na 4 rdzeniach dzielonych z innymi tematami (load ~4,5-5). Build 495 s real nie jest porównywalny z 387 s z komentarza i nie został użyty w przeliczeniu. Nie czytano katalogu raportów poza 00-dispatch.md; treść odpowiedzi pochodzi z zadania.

## Ustalenia do naprawy (dla Obrony r2)

1. `.github/workflows/tauri-gpu3d.yml:26`: „both on fd892f9” jest nieprawdziwe dla 51664312003 (head 772bb221). Poprawka: „on fd892f9 (51666097318) and 772bb221 (51664312003), same workflow, same 296 tests”. Liczby nie zmieniają się.
2. (nit, bez blokady) Komentarz nie podaje liczby rdzeni runnera CI ani czasu user z CI, a dispatch tego wymaga. Dopisać liczbę rdzeni albo zaznaczyć, że nie została odczytana.
3. (nit, tekst odpowiedzi/Obrony) „Stare +37% (373/294)” powinno być +27%; +37% to 403/294.

Decyzja człowieka (nie ustalenie Obrony): `timeout-minutes: 30` (linia 81) zostaje do pierwszego odczytu CI.

## Materiały

Logi i wyniki: `/tmp/claude-0/s/978716030049/scratchpad/fc-r1-ci/` (logi CI: `job-a-fd892f9.log`, `job-b-772bb221.log`; lokalne przebiegi: `/tmp/claude-0/s/978716030049/scratchpad/fc-r1-ci/g4/run1.log`, `run2.log`, `run3.log`; `unit-graph.json`; `list.txt` w `g4/`). Prywatne katalogi cargo usunięte. Worktree 2c03ed07f usunięty.
