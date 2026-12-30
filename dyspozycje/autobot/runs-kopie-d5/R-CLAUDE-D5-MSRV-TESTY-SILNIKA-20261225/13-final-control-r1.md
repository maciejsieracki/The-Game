STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-MSRV-TESTY-SILNIKA-20261225
GOAL: Wszystkie testy silnika kompilują się na wspólnym MSRV 1.88 i pilnuje tego CI.
ZMIANY/COMMIT: przegląd commita c56661e3f6037841d1bbc103b18789b00974ae73 (gałąź claude-wip/d5-msrv-testy). Baza 0af8922ab2c5ad58c7b0aea86437a0cb5537ecbe jest przodkiem (merge-base = baza). `git diff --stat` baza..HEAD = 6 plików: .github/workflows/msrv.yml, rust-port/engine/tests/p6_forced_war_g2.rs, tools/bramki-przed-push.map.json, dyspozycje/autobot/runs/R-CLAUDE-D5-MSRV-TESTY-SILNIKA-20261225/{00-dispatch.md, 10-operator-r1.md, 12-obrona-r1.md}. Zakres mieści się w allowlisty. Brak zmian w src/, tests/suites/, gra/, Cargo.toml, Cargo.lock. Final Control nie zmieniał kodu i nie commitował. Worktree FC: /tmp/claude-0/s/978716030049/scratchpad/fc-V-TESTY-SILNIKA-20261225-r1 (detached na c56661e3f, usunięty po raporcie). Nie czytano katalogu raportów poza istnieniem plików.

TESTY:

A. Tabela kryteriów końca K1 (dispatch M1-M6 oraz wymóg wyniku M1 w tabeli), zmierzona ponownie na c56661e3f:

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| M1 engine: pełna lista błędów 1.88 = 0 | `cd rust-port/engine && cargo +1.88.0 check --locked --all-targets --keep-going`: EXIT 0, 0 error, 0 warning, real 1m17,8 s (zimne zależności w nowym katalogu) | spełnione |
| M1 client | `cd rust-port/client && cargo +1.88.0 check --locked --all-targets`: EXIT 0, real 32,3 s | spełnione |
| M1 view-model | `cd rust-port/view-model && cargo +1.88.0 check --locked --all-targets`: EXIT 0, real 4,8 s | spełnione |
| M1 i18n | `cd rust-port/i18n && cargo +1.88.0 check --locked --all-targets`: EXIT 0, real 2,0 s | spełnione |
| M1 renderer/tools/web_compare/engine_inputs (macierz CI) | `cargo +1.88.0 check --locked --all-targets`: EXIT 0, real 23,5 s | spełnione |
| M1 src-tauri, cechy domyślne | `npm ci` i `npm run build` w src-tauri/frontend-v2 (EXIT 0 obie), potem `cargo +1.88.0 check --locked --all-targets` w src-tauri: EXIT 0, real 1m25,2 s | spełnione |
| M1 src-tauri, gpu3d | `cargo +1.88.0 check --locked --all-targets --features gpu3d`: EXIT 0, real 24,3 s | spełnione |
| M1 wynik w tabeli | Tabela powyżej (FC) oraz tabela M1 w 10-operator-r1.md, sekcja TESTY (7 wierszy danych) | spełnione |
| M2 naprawa minimalna, bez zmiany asercji i liczby testów | `git diff 0af8922ab HEAD -- rust-port/engine/tests/p6_forced_war_g2.rs`: jedna deklaracja `let pf_gate_open;`, domknięcie związane w zmiennej, komentarz po angielsku; liczba `#[test]` w pliku = 3 w bazie i w HEAD | spełnione |
| M2 zmieniony test zielony na 1.100.1 | `cd rust-port/engine && cargo +1.100.1 test --locked --test suite_g05 p6_forced_war_g2`: EXIT 0, 3 passed, 0 failed, 455 filtered out | spełnione |
| M3 engine kompiluje testy | msrv.yml:102-104 `cargo check --locked --all-targets`; krok bridge_contract usunięty, nowy krok go obejmuje (cel bridge_contract wchodzi w --all-targets) | spełnione |
| M3 pozostałe crate'y z --all-targets | libs (msrv.yml:188) i src-tauri (msrv.yml:154, 161) z --all-targets; wszystkie zielone na 1.88 (wiersze M1) | spełnione |
| M3 komentarz o wyłączeniu testów poprawiony | msrv.yml:41-52, 95-101, 151-152, 156-158; msrv.yml:98 wspomina tylko historię (D3 naprawiony), nieblokujące | spełnione |
| M3 limit czasu wg pomiaru | Pomiar FC, zależności ciepłe, `cargo clean -p civ-engine` przed każdym krokiem: nowy krok `cargo +1.88.0 check --locked --all-targets` real 53,9 s / user 1m46,8 s (run 1) i real 51,7 s / user 1m51,2 s (run 2); stary krok (`cargo check --locked` + `--test bridge_contract`) real 27,7 s / user 26,5 s. Limity timeout-minutes: engine 20 (msrv.yml:76), src-tauri 30 (:109), libs 20 (:166), z dużym zapasem | spełnione |
| M4 mapa i jej test | `node --test tools/bramki-przed-push.test.mjs`: 58/58 pass; `node --test tools/msrv-spojnosc.test.mjs`: 24/24 pass; `node tools/msrv-spojnosc.mjs`: OK, EXIT 0 | spełnione |
| M5 mutacja | Kopia pliku, w worktree podmiana na wersję z bazy (`git show 0af8922ab:rust-port/engine/tests/p6_forced_war_g2.rs`). `cargo +1.88.0 check --locked --all-targets`: EXIT 101, error[E0716] w `tests/suites/../p6_forced_war_g2.rs:151:40`. `cargo +1.100.1 test --locked --test suite_g05 p6_forced_war_g2` na tej samej wersji: EXIT 0, 3 passed. Przywrócenie z kopii: cmp OK, `git status` czysty | spełnione |
| M6 actionlint | `actionlint .github/workflows/*.yml`: EXIT 0 | spełnione |
| M6 testy node | `node --test tools/*.test.mjs tools/i18n/*.test.mjs`: 294 pass, 0 fail | spełnione |
| M6 rust-testy-po-lint | `node tools/rust-testy-po-lint.mjs`: jobs=28, test-steps-after-lint=11, violations=0, EXIT 0 | spełnione |
| M6 cargo-locked-check | `node tools/cargo-locked-check.mjs`: naruszeń=0, EXIT 0 | spełnione |
| M6 fmt zmienionego crate'a | `cd rust-port/engine && cargo +1.100.1 fmt --check`: EXIT 0 | spełnione |
| M6 clippy zmienionego crate'a | `cd rust-port/engine && cargo +1.100.1 clippy --locked --all-targets -- -D warnings`: EXIT 0, real 48,8 s | spełnione |
| M6 KOD-EN z --base | `node tools/i18n/check-new-code-en.mjs --mode error --base 0af8922ab2c5ad58c7b0aea86437a0cb5537ecbe --own-branch claude-wip/d5-msrv-testy`: 0 trafień, 32 dodane linie w 2 plikach, EXIT 0 | spełnione |
| M6 git diff --check | `git diff --check 0af8922ab2c5ad58c7b0aea86437a0cb5537ecbe HEAD`: EXIT 2, `dyspozycje/autobot/runs/R-CLAUDE-D5-MSRV-TESTY-SILNIKA-20261225/10-operator-r1.md:6: trailing whitespace` (spacja na końcu linii „Allowlista (3 pliki, 26+/18-): ”) | NIESPEŁNIONE |
| Zakres allowlisty i granice | `git diff --stat` 6 plików (jw.); brak zmian w gra/, src/, tests/suites/ | spełnione |

Kryteria, których nie da się zmierzyć tutaj (osobno, z powodem):
- Czasy kroków na runnerze CI GitHub: brak dostępu. Pomiary wyłącznie lokalne (host współdzielony, 4 rdzenie, obciążenie innymi tematami nie zmierzone).
- Zimny cache czasów CI: nie mierzony, zgodnie z komentarzem w msrv.yml.
- Nazwa joba jako wymagany status check w ustawieniach GitHub: poza repo (zarzut 1).
- Natywna aplikacja Tauri: nie uruchamiana (zgodnie z dispatchem, nie jest kryterium).

B. Ocena zarzutów (numer = numer zarzutu z dispatchu):

1. DO DECYZJI CZŁOWIEKA. Teza zarzutu jest prawdziwa: nazwa joba `civ-engine on MSRV 1.88 (library and bridge contract target)` nie opisuje już zakresu. Odpowiedź podaje numer linii z bazy (msrv.yml:70); w HEAD nazwa jest w msrv.yml:74, a krok `cargo check --locked --all-targets` w msrv.yml:102-104 (odpowiedź: „linia 100”). Potwierdzone: `git grep` w .github zwraca tylko msrv.yml:74; fixture'y z nazwą w tools/msrv-spojnosc.test.mjs:48, 170, 209 nie są plikiem produkcyjnym. Guard tools/msrv-spojnosc.mjs rozpoznaje job MSRV po słowie w nazwie (isMsrvJob, linie 106-108), zmiana nazwy nie zmienia jego werdyktu (potwierdzone: guard zielony z obecną nazwą; zmiana nieuruchomiona). Wymagany status check jest poza repo. Decyzja właściciela, nieblokujące. Wymagana tylko korekta numerów linii (patrz F2).

2. NAPRAW (wykonane w c56661e3f). Komentarz „Timeouts” w msrv.yml:46-52 jest zgodny z pomiarami FC: engine `--all-targets` ok. 52-54 s real, stary krok ok. 27 s, biblioteki 2-32 s (FC), engine_inputs ok. 23 s, src-tauri default 1 min 25 s (FC, cache częściowo zimny; komentarz podaje 1 min 50 s z pomiaru Operatora, opisanego jako lokalny), gpu3d ok. 24-30 s. Wartość 81 s Operatora nie była odtwarzalna przy spokojniejszym obciążeniu i jest w komentarzu oznaczona jako pomiar pod obciążeniem w nocie raportu 10. Zarzut przyjęty.

3. NAPRAW (wykonane). Potwierdzone: 00-dispatch.md linia 9 podaje `BAZA: 0af8922ab2c5ad58c7b0aea86437a0cb5537ecbe`; `git rev-parse 0af8922ab` daje pełne ID zgodne z dispatchem; `git cat-file -e 0af8922ab2c5ab58c7b0aea86437a0cb5537ecbe` → brak obiektu. Nota 2 w 10-operator-r1.md:57 jest poprawna i oznaczona jako korekta. Zarzut przyjęty.

4. NAPRAW (a i b wykonane, c to zadanie integracji). (a) Wynik M1 w 10-operator-r1.md jest tabelą (sekcja TESTY, wiersze 16-24); odpowiedź mówi o 6 wierszach, a są 7 wierszy danych (civ-engine plus 6 pozostałych celów). (b) Potwierdzone: `git log --oneline -- …/10-operator-r1.md` = c56661e3f, raport 10 jest śledzony w commicie; nota 6 zaktualizowana. (c) Potwierdzone: `git log --all -- …/11-*` puste, plik 11 nie istnieje w worktree tematu, w gałęziach ani w origin/rust-port/claude-d5-msrv-fc. Uwaga do integracji: w katalogu runu w głównym checkoutcie /home/user/The-Game istnieje nieśledzony plik 11-evaluator-r1.md. Final Control go nie czytał (zgodnie z zasadą nieczytania katalogu raportów), odnotowuje tylko jego istnienie poza gałęzią. Zebranie raportu 11 do katalogu runu należy do orkiestratora przy integracji; nie jest to wada kodu.

C. Ustalenia Final Control (poza zarzutami):

F1 (ważne, blokuje PASS). `git diff --check 0af8922ab2c5ad58c7b0aea86437a0cb5537ecbe HEAD` kończy się EXIT 2: spacja na końcu w 10-operator-r1.md:6. Kryterium M6 („git diff --check zielone”) nie jest spełnione na HEAD. Równocześnie raport 10 (M6, linia 50: „`git diff --check 0af8922ab HEAD`: OK”) i Obrona (TESTY, „git diff --check: EXIT 0”) twierdzą wynik, który na HEAD jest nieprawdziwy. To fałszywa teza w raporcie.

F2 (nit). Numery linii w odpowiedzi 1 i w nocie 1 Obrony: msrv.yml:70 należy do msrv.yml:74, „krok linia 100” do msrv.yml:102-104. Dotyczy 12-obrona-r1.md, odpowiedź 1.

F3 (nit). W odpowiedzi 4(a) Obrony liczba wierszy tabeli M1 to 7, nie 6.

F4 (proces, nieblokujące, decyzja orkiestratora). Stopki commitów a81639ea2 i c56661e3f mają `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>`, a dispatch wymaga `Co-Authored-By: Claude <noreply@anthropic.com>`. Nie jest to kryterium K1. Obrona prosi o potwierdzenie; wybór formy należy do orkiestratora.

Pomiary dodatkowe (lokalne, dla porównania z komentarzem msrv.yml): patrz wiersz „M3 limit czasu” w tabeli A.

Wynik verdictu: FAIL. Podstawa: kryterium M6 (git diff --check) niespełnione na HEAD oraz fałszywa teza w raporcie 10 i Obronie. Pozostałe kryteria M1-M6 spełnione z pomiarem na c56661e3f.

NASTĘPNY KROK: Obrona R2 na tym samym ID i tej samej gałęzi, nowy commit: (1) usunąć spację na końcu 10-operator-r1.md:6, uruchomić `git diff --check 0af8922ab2c5ad58c7b0aea86437a0cb5537ecbe HEAD` i wpisać rzeczywisty wynik; (2) skorygować w 10-operator-r1.md (M6, linia 50) i w 12-obrona-r1.md (TESTY) twierdzenia o `git diff --check`; (3) poprawić numery linii msrv.yml w odpowiedzi 1 (74, 102-104) i liczbę wierszy tabeli w odpowiedzi 4(a) (7). Potem Evaluator R2 i Final Control R2 na nowym SHA. Zarzut 1 (nazwa joba) pozostaje do decyzji właściciela. Integracja orkiestratora dopiero po PASS; raport 11 dostarcza orkiestrator.

BLOKADY: F1 (git diff --check na HEAD, EXIT 2) blokuje PASS. Zarzut 1 wymaga decyzji właściciela (nieblokujące dla kodu). Brak blokad technicznych po naprawie F1.
RUNDY: 1/5 (Final Control R1; po poprawce F1-F3 wymagana kolejna runda Obrony, Evaluatora i Final Control).
NASTĘPNY KROK: Obrona R2 (poprawki F1-F3 na tym samym ID i gałęzi), potem Evaluator R2 i Final Control R2 na nowym SHA. Bez integracji, push, PR i deployu w tej rundzie.
DEPLOY/PUSH: NIE WYKONANO
