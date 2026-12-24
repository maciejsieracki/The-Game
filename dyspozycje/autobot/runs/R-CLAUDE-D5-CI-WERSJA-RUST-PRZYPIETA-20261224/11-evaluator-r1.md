# 11-evaluator-r1 — R-CLAUDE-D5-CI-WERSJA-RUST-PRZYPIETA-20261224

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-WERSJA-RUST-PRZYPIETA-20261224
GOAL: Zwykłe joby CI używają jednej, jawnie zapisanej wersji Rust 1.100.1, a jej podniesienie to świadoma zmiana w jednym opisanym kroku.
ZMIANY/COMMIT: oceniany commit 2e7f1805a8ea26c257abc600a1669ecaabc3fc2c (gałąź claude-wip/d5-rust-przypiety, baza 608ab023681d2a3bd64224e6c41e834b65964e7e, dispatch ea63438bd). Diff 11 plików, 395 wstawień, 73 usunięć. Zakres = allowlista:
- .github/workflows/{bridge-contract,cargo-locked,rust-engine,rust-lint,rust-renderer,tauri-gpu3d,tauri-windows-check,tauri-windows}.yml: piny i nazwy kroków instalacji; w cargo-locked.yml także `paths` i kroki strażnika.
- tools/msrv-spojnosc.mjs i tools/msrv-spojnosc.test.mjs.
- tools/bramki-przed-push.map.json.
Brak zmian w gra/, Cargo.toml, rust-toolchain.toml, kodzie Rust i w joba MSRV (msrv.yml oraz rust-renderer.yml:120-121 bez zmian). Brak push, merge, PR, deployu.

TESTY (worktree własny, /tmp/claude-0/s/978716030049/scratchpad/eval--RUST-PRZYPIETA-20261224-r1 na 2e7f1805a, usunięty po bramkach; Rust nie kompilowany, CARGO_TARGET_DIR nie powstał):
- V1, akcja: `git ls-remote https://github.com/dtolnay/rust-toolchain refs/heads/1.100.1` zwraca be52e43a. Pobrany action.yml dla 1.100.1 nie ma wejścia `toolchain`, więc wersję określa wyłącznie ref. Brak potrzeby `toolchain:`.
- V1, log: `gh run view 51582413349 --log` (civ-i18n) zawiera "stable-x86_64-unknown-linux-gnu unchanged - rustc 1.100.1 (20ddd0171 2026-11-25)". Wersja potwierdzona z logu.
- V1, piny po zmianie (grep): 14 pinów CI = @1.100.1; 4 piny MSRV = @1.88.0 (msrv.yml:84, :136, :169; rust-renderer.yml:121). Zero `@stable`, `@beta`, `@nightly`, `@master` w .github/. Nazwy kroków i jobów bez "stable" (jedyne "stable" w .github/ to komentarze w msrv.yml:44 i :91, patrz finding 1).
- msrv-spojnosc.mjs (repo): `msrv-spojnosc: OK, 8 crates, 12 workflow files, 18 toolchain pins (4 MSRV 1.88, 14 CI 1.100.1)`, rc=0.
- node --test tools/msrv-spojnosc.test.mjs: 24/24 pass. node --test tools/*.test.mjs: 132/132 pass. tools/bramki-przed-push.test.mjs: 44/44 pass. tools/ci-raport.test.mjs: 24/24 pass.
- tools/cargo-locked-check.mjs: `workflow=12 komend-cargo=49 Cargo.lock=8 naruszeń=0`, rc=0.
- tools/rust-lint-coverage.mjs: `pokryte=7 wyjatki=1 brak=0 nieaktualne=0`, rc=0.
- actionlint 1.7.12 (`-no-color`) na .github/workflows/*.yml: rc=0, bez komunikatów.
- git diff --check ea63438bd 2e7f1805a: czysto.
- tools/i18n/check-new-code-en.mjs --base 608ab023681d2a3bd64224e6c41e834b65964e7e: 0 trafień, 391 dodanych linii w 10 plikach, rc=0.
- V3: cargo-locked.yml ma `paths` z `.github/workflows/**`, `**/Cargo.toml` i `tools/msrv-spojnosc*.mjs`. Krok "Guard on repository" uruchamia msrv-spojnosc.mjs. Strażnik działa w istniejącym kroku strażnika.
- V4, mutacje na prawdziwych plikach (kopia, sed, guard, przywrócenie z kopii; git status czysty po przywróceniu):
  M1 tauri-windows.yml:33 `@stable` -> rc=1, "uses moving toolchain channel "stable"".
  M2 rust-lint.yml:78 `@1.100.0` -> rc=1, "toolchain pin 1.100.0 differs from CI version "1.100.1" (job "view-model")".
  M3 tauri-gpu3d.yml:85 `@1.88.0` -> rc=1, "toolchain pin 1.88.0 differs from CI version".
  M4 msrv.yml:84 `@1.87.0` -> rc=1, "differs from MSRV version "1.88"".
  M5 msrv.yml wszystkie piny MSRV na 1.100.1 -> rc=1, 3 naruszenia.
  M6 tauri-windows-check.yml: usunięty krok instalacji przy cargo w jobie -> rc=1, "runs cargo without a dtolnay/rust-toolchain install step".
  M7 tauri-windows.yml:33 `@beta` -> rc=1.
  M8 rust-engine.yml:66 `@1.100.2` -> rc=1.
  M9 dodany `rustup default stable` w rust-lint -> rc=1, 4 naruszenia.
  M10 nowy workflow z cargo bez instalacji -> rc=1.
  Wszystkie mutacje czerwone z lokalizacją plik:linia, po przywróceniu rc=0.
- V5 (sprawdzone samodzielnie): tools/ci-raport.mjs nie zawiera literału nazwy kroku; tools/ci-raport-fixtures/jobs.json ma stare nazwy "Install stable Rust ..." (10 miejsc), to zapis historycznych przebiegów, żaden kod nie porównuje tych nazw. Skrypt dom-harness newgame-rust-path nie wywołuje cargo. Poza workflow napisy "stable Rust" występują także w rust-port/renderer/tools/web_compare/README.md:412 (proza).
- Ograniczenie wykrywania (nie regresja tej zmiany): guard widzi cargo tylko w tekście danego joba. Cargo wywołane pośrednio przez skrypt (np. `npm run ...`, które odpala cargo) nie zostaje wykryte. W obecnym repo takiego przypadku nie znalazłem (sprawdzone joby bez pina: actionlint, new-code-en, frontend-v2, declaration-guard, coverage-guard, shared-deps-guard).

BLOKADY: brak blokad technicznych.

Ustalenia i notatki: patrz pole findings w StructuredOutput (zgodne z tą treścią).
- Raport operatora 10-operator-r1.md istnieje, ale jest niezacommitowany w worktree operatora (`??`). Nie jest częścią commita; zapis w runs/ wymaga decyzji orkiestratora przy integracji.
- Wartości V5 i V6 z raportu operatora (lista zależności, komentarz przy CI_RUST_VERSION, dwa zdania do DZIALY.md) potwierdzone w kodzie.

RUNDY: 1/5.
NASTĘPNY KROK: Obrona (12-obrona-r1.md) decyduje o komentarzach msrv.yml:44 i :91 (poprawka wymaga rozszerzenia allowlisty albo osobnego kroku) oraz o README web_compare:412. Potem Final Control (13-final-control-r1.md). Integracja wyłącznie przez orkiestrator.
DEPLOY/PUSH: NIE WYKONANO.
