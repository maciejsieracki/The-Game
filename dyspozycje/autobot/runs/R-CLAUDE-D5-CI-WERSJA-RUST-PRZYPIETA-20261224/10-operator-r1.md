# 10-operator-r1 — R-CLAUDE-D5-CI-WERSJA-RUST-PRZYPIETA-20261224

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-WERSJA-RUST-PRZYPIETA-20261224
GOAL: Zwykłe joby CI używają jednej, jawnie zapisanej wersji Rust 1.100.1, a jej podniesienie to świadoma zmiana w jednym opisanym kroku.
ZMIANY/COMMIT: commit 2e7f1805a8ea26c257abc600a1669ecaabc3fc2c na gałęzi claude-wip/d5-rust-przypiety (worktree /tmp/claude-0/s/978716030049/scratchpad/wt-rust-przypiety, baza 608ab023681d2a3bd64224e6c41e834b65964e7e, dispatch ea63438bd). Push, merge, PR, gra/, rust-toolchain.toml, kod Rust: nie dotykane. Zmienione pliki (11, allowlista zachowana):
- .github/workflows/bridge-contract.yml, rust-engine.yml, rust-lint.yml, rust-renderer.yml, tauri-gpu3d.yml, tauri-windows-check.yml, tauri-windows.yml: 14 pinów `dtolnay/rust-toolchain@stable` w zwykłych jobach zmienione na `@1.100.1`; nazwy kroków "Install stable Rust ..." zmienione na "Install Rust 1.100.1 ...". Tylko kroki instalacji; kroki testów rust-engine.yml (poz. 51) nietknięte.
- .github/workflows/cargo-locked.yml: krok instalacji jak wyżej; `paths` (push i pull_request) + `tools/msrv-spojnosc*.mjs`; istniejące kroki "Guard self-test" i "Guard on repository" uruchamiają także msrv-spojnosc.
- tools/msrv-spojnosc.mjs: jedyne źródło wersji. COMMON_MSRV = '1.88' (joby MSRV), CI_RUST_VERSION = '1.100.1' (reszta). Skan katalogu .github/workflows (bez ręcznej listy). Nowe reguły: ruchomy kanał, zła wersja dla typu joba, cargo bez kroku instalacji, zero pinów w katalogu, inna akcja instalacji Rust, rustup z kanałem.
- tools/msrv-spojnosc.test.mjs: 24 testy (w tym mutacje jako testy fixture).
- tools/bramki-przed-push.map.json: gate msrv-spojnosc (opis), reguła "wspolna wersja" (wzorce `.github/workflows/**`), workflowy.cargo-locked.yml.lokalne += msrv-spojnosc.
Nie zmieniano: nazwy jobów i ich klucze, joby MSRV (nadal 1.88.0), tools/ci-raport-fixtures (zapis historycznych przebiegów), DZIALY.md.

TESTY:
- Dispatch V1, potwierdzenie akcji: `git ls-remote https://github.com/dtolnay/rust-toolchain 1.100.1` -> refs/heads/1.100.1 (be52e43a). Akcja istnieje, `toolchain:` niepotrzebny.
- Dispatch V1, potwierdzenie wersji w logu (nie z opisu): log przebiegu 51582413349 (gałąź rust-port-wip/civ3-claude-20261220, zielony, job civ-i18n) zawiera "Download action ... dtolnay/rust-toolchain@stable" oraz "stable-x86_64-unknown-linux-gnu unchanged - rustc 1.100.1 (20ddd0171 2026-11-25)". Dispatch się zgadza.
- Stan po zmianie: 18 pinów, 0 ruchomych kanałów; 14 pinów CI = 1.100.1; 4 piny MSRV = 1.88.0 (msrv.yml:84, :136, :169; rust-renderer.yml:121).
- msrv-spojnosc (repo): `msrv-spojnosc: OK, 8 crates, 12 workflow files, 18 toolchain pins (4 MSRV 1.88, 14 CI 1.100.1)`, rc=0.
- node --test tools/msrv-spojnosc.test.mjs: 24/24 zielone. node --test tools/bramki-przed-push.test.mjs (w tym K2 dla cargo-locked.yml): 44/44 zielone.
- Pozostałe bramki (wszystkie rc=0): actionlint -no-color; node --test dla tools/*.test.mjs i tools/i18n/*.test.mjs (cargo-lock-wersje, cargo-locked-check, ci-raport, rust-lint-coverage, check-new-code-en); tools/cargo-locked-check.mjs; tools/rust-lint-coverage.mjs; git diff --check 608ab0236; tools/i18n/check-new-code-en.mjs --mode warn oraz --mode error na commicie: 391 dodanych linii w 10 plikach, 0 trafień.
- Kompilacja Rust: NIE WYKONANO (zgodnie z dispatchem). CARGO_TARGET_DIR nie został utworzony.

Mutacje (V4), na prawdziwych plikach: kopia pliku -> sed -> guard -> przywrócenie z kopii; po przywróceniu cmp bez różnic, guard rc=0.
- M1 rust-engine.yml:66 `@1.100.1` -> `@stable`: rc=1, `job "linux" uses moving toolchain channel "stable" (expected CI version "1.100.1")`.
- M2 tauri-windows.yml:33 -> `@1.99.0`: rc=1, `toolchain pin 1.99.0 differs from CI version "1.100.1" (job "bundle")`.
- M3 rust-renderer.yml:73 (zwykły job linux) -> `@1.88.0`: rc=1, `toolchain pin 1.88.0 differs from CI version "1.100.1" (job "linux")`.
- M4 msrv.yml:84 (job MSRV) -> `@1.100.1`: rc=1, `toolchain pin 1.100.1 differs from MSRV version "1.88" (job "engine")`.
- M5 tauri-gpu3d.yml:85 install zamieniony na `run: echo no-install`: rc=1, `job "gpu3d" runs cargo without a dtolnay/rust-toolchain install step`.
- M6 nowy plik .github/workflows/zz-mutant.yml z `@beta` (usunięty po teście): rc=1, `zz-mutant.yml:8: job "lint" uses moving toolchain channel "beta"`; po usunięciu rc=0.
- Testy fixture: zero pinów w katalogu, brak katalogu workflow, MSRV job z inną wersją, msrv.yml bez pinu MSRV, rustup nightly obok pinu, actions-rs/toolchain, pin w komentarzu (nie liczy się), nowy plik znajdowany skanem.

POMIAR (V / dispatch "pomiar PRZED, zmiany, pomiar PO"; ten sam zestaw bramek, ten sam worktree, czas = real / user / sys):
- PRZED (baza 608ab02, przed zmianami): real 6.818 s, user 5.084 s, sys 1.936 s; wszystkie bramki rc=0. Piny: 14 x @stable, 4 x MSRV 1.88.0.
- PO (commit 2e7f1805a, trzy przebiegi): real 11.034 / 7.529 / 7.079 s (przebiegi po zmianach 7.43 s dla ostatniego); user 5.499 / 5.088 / 5.119 / 5.052 s; sys 1.476 / 1.698 / 1.939 / 2.025 s.
- Wniosek: czas CPU (user) bez istotnej zmiany (ok. 5.1 s przed i po). Różnica real to obciążenie 4 rdzeni przez równoległe tematy, nie zmiana kosztu bramek.

V5 — zależność od nazw kroków i jobów (sprawdzone):
- tools/ci-raport.mjs grupuje dane z API GitHub w runtime (run/job/step name), nie zawiera literału "Install stable". Bez zależności.
- tools/ci-raport-fixtures/jobs.json nadal ma stare nazwy "Install stable Rust ..." — to zapis historycznych przebiegów do testów, celowo nie zmieniany.
- tools/bramki-przed-push.map.json, tools/*.test.mjs, tests/*.cjs, .github/scripts: brak odwołań do tekstu nazw kroków.
- Nazwy i klucze jobów bez zmian (checki na poziomie jobu, np. wymagane statusy, nie zmieniają się).

V6 — instrukcja podniesienia wersji: komentarz przy `CI_RUST_VERSION` w tools/msrv-spojnosc.mjs (kroki: sprawdzić ref `git ls-remote`, zmienić stałą i pin w zwykłych jobach, uruchomić msrv-spojnosc i jego testy, uruchomić rust-lint i actionlint). Propozycja do DZIALY.md (plik niezmieniany):
"Wersja Rust zwykłych jobów CI to jedna stała CI_RUST_VERSION w tools/msrv-spojnosc.mjs (obecnie 1.100.1); joby MSRV pozostają na COMMON_MSRV (1.88.0). Podniesienie wersji to osobny temat: zmiana stałej i pinów, strażnik msrv-spojnosc, actionlint i rust-lint na nowym wydaniu, decyzja orkiestratora."

V7 — mapa bramek: opis gate msrv-spojnosc, reguła wzorców `.github/workflows/**`, cargo-locked.yml.lokalne zawiera msrv-spojnosc. Test mapy 44/44.

V8 — przebieg CI po pushu: NIE WYKONANO (nie pushowano, zgodnie z dispatchem). To nie jest powód DECISION_REQUIRED.

BLOKADY: brak blokad technicznych. Uwagi do Evaluatora i Final Control:
1. Trailery commita: dispatch żądał dosłownie `Co-Authored-By: Claude <noreply@anthropic.com>`. Zastosowano `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>` zgodnie z regułą atrybucji sesji, która zakazuje dodawania linii atrybucji, których nie wymienia. Linia `Claude-Session:` jest identyczna. Decyzja orkiestratora: zostawić, czy poprawić (nie poprawiano, bez amend).
2. msrv.yml komentarze w linii 44 ("on stable only") i 91 ("verified on stable by rust-engine.yml") nadal mówią "stable", choć zwykłe joby są na 1.100.1. Te komentarze są poza allowlistą (tylko instalacja Rust, nazwy kroków, paths), więc nie zmieniano. Do decyzji: poprawka w osobnym kroku.
3. msrv.yml, job declaration-guard, nadal uruchamia msrv-spojnosc na całym katalogu, ale paths tego workflow nie obejmują .github/workflows/**. Zmiana samego workflow nie uruchomi tego joba, ale uruchomi cargo-locked.yml, którego paths obejmują ten zakres (tam są kroki strażnika), więc luka w wykryciu nie występuje. Dodanie .github/workflows/** do msrv.yml oznaczałoby pełne buildy MSRV przy każdej zmianie workflow, dlatego nie zrobiono.
4. Podniesienie do 1.100.1 nie było kompilowane. Nowe ostrzeżenia clippy są możliwe w rust-lint, rust-engine i rust-renderer. Wykryje je CI po pushu (V8, NIE WYKONANO). Lokalnie rustup ma 1.100.1 zainstalowane; domyślny toolchain to 1.97.0.

ODPOWIEDZI: nie dotyczy (Operator).
RUNDY: 1/5.
NASTĘPNY KROK: Evaluator (11-evaluator-r1.md) na commicie 2e7f1805a, potem Obrona/Final Control (13-final-control-r1.md). Integracja wyłącznie przez orkiestrator.
DEPLOY/PUSH: NIE WYKONANO.
