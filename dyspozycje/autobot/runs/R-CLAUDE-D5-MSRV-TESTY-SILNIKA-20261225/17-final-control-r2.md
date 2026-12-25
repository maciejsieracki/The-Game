> Zapis działu D5: agent nie zapisał pliku; dosłowna treść pola report z dziennika Workflow.

# 17 — Final Control, runda 2

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-MSRV-TESTY-SILNIKA-20261225
GOAL: Wszystkie testy silnika kompilują się na wspólnym MSRV 1.88 i pilnuje tego CI.
ZMIANY/COMMIT: Final Control nie zmienia kodu i nie commituje. Stan mierzony: a58f5d9a43ccc77423590d08941352aa65513320 (gałąź claude-wip/d5-msrv-testy). Baza: 0af8922ab2c5ad58c7b0aea86437a0cb5537ecbe, merge-base zgodny z bazą. Zakres diffu kodu (poza katalogiem runu): `.github/workflows/msrv.yml`, `rust-port/engine/tests/p6_forced_war_g2.rs`, `tools/bramki-przed-push.map.json`. Allowlista zachowana: brak zmian w `src/`, `tests/suites/`, `gra/`, w innych crate'ach i w testach poza p6_forced_war_g2.rs. Zapisany tylko ten raport (untracked).
TESTY: Tabela K1 poniżej.
BLOKADY: Brak blokad technicznych. Nie mierzalne lokalnie (z powodu, nie wynik): (a) czas na runnerze CI ubuntu-latest, bo lokalnie mierzony jest sprzęt współdzielony (4 rdzenie); (b) nazwa wymaganego status checka w ustawieniach GitHub (poza repo). Pełny `cargo test` silnika na 1.100.1 i bridge-contract-cjs nie są kryteriami D5 i nie były uruchamiane (długie bramki, CI).
RUNDY: 2/5
NASTĘPNY KROK: Orkiestrator: (1) decyzja właściciela dla zarzutu 1 (nazwa joba), (2) potwierdzenie przy integracji, że korekta w raportach R1 (zarzut 3) jest zapisana zgodnie z ustaleniem. Integracja i READY_FOR_DEPLOY wykonuje orkiestrator, nie FC.
DEPLOY/PUSH: NIE WYKONANO

## Werdykt per zarzut

1. **DO DECYZJI CZŁOWIEKA.** Fakt zgodny z plikiem: `.github/workflows/msrv.yml:74` ma nazwę `civ-engine on MSRV 1.88 (library and bridge contract target)`, a krok `Check all engine targets` (msrv.yml:102-104) uruchamia `cargo check --locked --all-targets`. Zasięg zweryfikowany: `git grep -n 'civ-engine on MSRV'` trafia w msrv.yml:74 oraz w fixture'y `tools/msrv-spojnosc.test.mjs:48, 170, 209` (własne nazwy testowe) i w raporty runów. Guard `tools/msrv-spojnosc.mjs:106-108` (`isMsrvJob`) rozpoznaje job po słowie „MSRV", więc zmiana nazwy nie zmienia jego wyniku (sprawdzone wynikiem: `node tools/msrv-spojnosc.mjs` OK). Zmiana nazwy może zerwać wymagany status check w GitHub, którego nie da się sprawdzić z repo. Decyzja właściciela: (A) zostawić nazwę albo (B) zmienić ją i równocześnie zaktualizować wymagany check. Nieblokujące.

2. **NAPRAW (zastosowane w a58f5d9a4, zweryfikowane).** Zdanie „Every Rust job below installs exactly that toolchain…" jest teraz `Every Rust job below` (msrv.yml:41-42). Dowody: `grep -n 'dtolnay/rust-toolchain'` → msrv.yml:90, 145, 184 (engine, src-tauri, libs); declaration-guard (msrv.yml:54-71) nie instaluje Rust i ma tylko `node --test` i `node tools/msrv-spojnosc.mjs`. Każdy job Rust ma krok z `--all-targets` (msrv.yml:104, 154, 161, 188). `git diff c0bb2f5f6 a58f5d9a4 -- .github/workflows/msrv.yml` pokazuje dokładnie jedną zmienioną linię komentarza. Uwaga bez wpływu na werdykt: job engine najpierw uruchamia zwykłe `cargo check --locked` (msrv.yml:93), a dopiero krok 104 jest `--all-targets`; zdanie jest prawdziwe, bo każdy job Rust ma krok `--all-targets`.

3. **NAPRAW (fakt potwierdzony; korekta w raportach nie zweryfikowana przez FC).** `git show a58f5d9a4:dyspozycje/autobot/runs/R-CLAUDE-D5-MSRV-TESTY-SILNIKA-20261225/00-dispatch.md | grep -n -i 'co-authored\|claude-session\|stopk\|footer'` → brak trafień (EXIT 1). Teza „dispatch wymaga stopki" nie ma oparcia w dispatchu, więc zarzut jest trafny. Defensywa deklaruje korektę w 10-operator-r1.md:58 i 12-obrona-r1.md:34. Zgodnie z zakresem FC nie czytałem katalogu raportów, więc tej korekty nie zweryfikowałem. Nie wpływa na kod. Orkiestrator potwierdza ją przy integracji.

## Tabela K1: kryteria końca (M1-M6) zmierzone na a58f5d9a43ccc77423590d08941352aa65513320 (M1 także na bazie 0af8922ab)

Toolchain: `cargo +1.88.0` (1.88.0) i `cargo +1.100.1`. Cargo: `--locked`, `CARGO_INCREMENTAL=0`, `CARGO_PROFILE_DEV_DEBUG=0`, `CARGO_PROFILE_TEST_DEBUG=0`, prywatny CARGO_TARGET_DIR poza worktree, usunięty po pomiarach. Czasy real są na współdzielonych 4 rdzeniach, przy zimnym targetcie.

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| M1 engine, baza 0af8922ab: pełna lista błędów | `cargo +1.88.0 check --locked --all-targets --keep-going` w rust-port/engine → rc=101. Jeden błąd: `error[E0716]` tests/suites/../p6_forced_war_g2.rs:151:40 (test „suite_g05"). JSON: 51 test targets, 50 skompilowanych OK, niekompilowany tylko suite_g05. Lista błędów pełna: 1 | spełnione (pomiar: 1 błąd, E0716) |
| M1 client, baza | `cargo +1.88.0 check --locked --all-targets --keep-going` → rc=0 | spełnione (0 błędów) |
| M1 view-model, baza | rc=0 (po `cargo clean -p civ-view-model` i ponownym sprawdzeniu, rc=0) | spełnione (0 błędów) |
| M1 i18n, baza | rc=0 (po `cargo clean -p civ-i18n`, rc=0) | spełnione (0 błędów) |
| M1 src-tauri default, baza | `cargo +1.88.0 check --locked --all-targets --keep-going` w src-tauri (po `npm ci && npm run build` w frontend-v2) → rc=0 | spełnione (0 błędów) |
| M1 src-tauri gpu3d, baza | `... --features gpu3d` → rc=0 | spełnione (0 błędów) |
| M1 dodatkowo: engine_inputs (w libs matrix CI), baza | rc=0 | spełnione (0 błędów) |
| M2 engine, głowa: `--all-targets` na 1.88 | `cargo +1.88.0 check --locked --all-targets --keep-going` w rust-port/engine → rc=0 (90 s real, 166 s user) | spełnione |
| M2 client / view-model / i18n / engine_inputs / src-tauri default / src-tauri gpu3d, głowa, 1.88 | wszystkie rc=0 | spełnione |
| M2 zmieniony test zielony na 1.100.1 | Zmieniony plik to moduł `p6_forced_war_g2` włączony w `tests/suites/g05.rs:26-27` (nie ma osobnego targetu). `cargo +1.100.1 test --locked --test suite_g05` → `458 passed; 0 failed`, rc=0 | spełnione |
| M2 bez zmiany asercji i liczby testów | `grep -c '#\[test\]'` = 3 w bazie i w głowie; `grep -c assert` = 6 w obu; diff zmienia tylko linie 135-155 (deklaracja `pf_gate_open` i zamknięcie w zmiennej) | spełnione |
| M3 msrv.yml kompiluje testy silnika (`--all-targets`) | msrv.yml:104 `cargo check --locked --all-targets` (krok „Check all engine targets", obejmuje bridge_contract) | spełnione |
| M3 osobny krok bridge_contract usunięty tylko, gdy nowy krok go zawiera | diff: stary `cargo check --locked --test bridge_contract` usunięty, nowy krok z `--all-targets` obejmuje bridge_contract | spełnione |
| M3 inne crate'y z `--all-targets`, bo M1 zielone po naprawie | msrv.yml:154, 161 (src-tauri), 188 (libs, matrix) — wszystkie zielone na 1.88 w głowie | spełnione |
| M3 komentarz o wyłączeniu testów poprawiony | msrv.yml:95-101 opisuje cały zakres i usunięcie wyłączenia E0716 | spełnione |
| M3 limit czasu wg pomiaru | timeout-minutes engine=20, src-tauri=30, libs=20. Pomiar głowy: krok engine 90 s real (zimny target, współdzielone CPU). Komentarz podaje ~55 s przy częściowo ciepłym cache i zaznacza, że zimny cache nie był mierzony. Różnica mieści się w limicie 20 min z dużym zapasem | spełnione (uwaga o warunkach pomiaru) |
| M4 mapa bramek zgodna ze zmianą workflow | tools/bramki-przed-push.map.json:521 `tylkoCI` opisuje `--all-targets`; `node --test tools/bramki-przed-push.test.mjs` → 58/58 pass | spełnione |
| M4 tools/msrv-spojnosc.mjs zielony | `node tools/msrv-spojnosc.mjs` → EXIT 0 („OK, 8 crates, 12 workflow files, 20 toolchain pins"); `node --test tools/msrv-spojnosc.test.mjs` → 24/24 pass | spełnione |
| M5 mutacja: stary kod w p6_forced_war_g2.rs czerwieni CI na 1.88 | W osobnym worktree a58f5d9a4 przywrócono plik z 0af8922ab. `cargo +1.88.0 check --locked --all-targets --keep-going` → rc=101, `error[E0716]` p6_forced_war_g2.rs:151:40 | spełnione |
| M5 mutacja przechodzi na 1.100.1 | ten sam mutant: `cargo +1.100.1 test --locked --test suite_g05` → `458 passed`, rc=0 | spełnione |
| M6 actionlint | `actionlint .github/workflows/msrv.yml` → EXIT 0; `actionlint -no-color` (całe repo) → EXIT 0 | spełnione |
| M6 `node --test tools/*.test.mjs tools/i18n/*.test.mjs` | 294 tests, 294 pass, 0 fail, EXIT 0 | spełnione |
| M6 rust-testy-po-lint | `node --test tools/rust-testy-po-lint.test.mjs` 23/23; `node tools/rust-testy-po-lint.mjs` → jobs=28, test-steps-after-lint=11, violations=0 | spełnione |
| M6 cargo-locked-check | `node --test tools/cargo-locked-check.test.mjs` 18/18; `node tools/cargo-locked-check.mjs` → naruszeń=0, EXIT 0 | spełnione |
| M6 fmt zmienionego crate'a na 1.100.1 | `cargo +1.100.1 fmt --all -- --check` w rust-port/engine → rc=0 | spełnione |
| M6 clippy zmienionego crate'a na 1.100.1 | `cargo +1.100.1 clippy --locked --all-targets -- -D warnings` w rust-port/engine → rc=0 | spełnione |
| M6 KOD-EN z `--base <BAZA>` | `node tools/i18n/check-new-code-en.mjs --base 0af8922ab --mode error` → 0 hit, 33 dodanych linii w 2 plikach, EXIT 0; wariant `--push` też 0 hit, EXIT 0 | spełnione |
| M6 git diff --check | `git diff --check 0af8922ab a58f5d9a4` → EXIT 0 | spełnione |

Dodatkowe, poza listą M: `cargo +1.100.1 test --locked --test bridge_contract` → 66 passed, rc=0 (bramka bridge-contract-engine z planu); w `cargo test` na 1.100.1 pierwsza próba `--test p6_forced_war_g2` dała rc=101 („no test target"), bo to błąd mojego wywołania (moduł, nie target); poprawiono na suite_g05. Kryteria niemierzalne lokalnie: patrz BLOKADY.

## Uwagi bez wpływu na werdykt

- Pomiar czasu engine (90 s real, zimny target, współdzielone CPU) różni się od komentarza (~55 s, ciepły cache). Komentarz zaznacza warunki, a limit 20 min jest daleko. Opcjonalnie można dopisać „zimny cache: 90 s" w komentarzu.
- Pełna lista błędów bazy (M1) jest jedna: E0716. Po naprawie na 1.88 cały `--all-targets` jest zielony, więc regułę „brak innych błędów" z dispatchu spełniono po zielonym `--all-targets`.
- Plik p6_forced_war_g2.rs nie ma osobnego targetu; zmieniony kod jest testowany przez suite_g05. Test w CI musi być uruchamiany przez suite_g05, a nie przez `--test p6_forced_war_g2`.

## Ustalenia do naprawy przed integracją

Brak. Werdykt PASS-WITH-NOTES, defenseNeeded=false. Nic nie wymaga kolejnej rundy obrony.
