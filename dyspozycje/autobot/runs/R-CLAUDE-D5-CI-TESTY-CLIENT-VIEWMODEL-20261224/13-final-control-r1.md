> Zapis działu D5: agent nie zapisał pliku; dosłowna treść pola report z dziennika Workflow.

# FINAL CONTROL r1: R-CLAUDE-D5-CI-TESTY-CLIENT-VIEWMODEL-20261224

STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-TESTY-CLIENT-VIEWMODEL-20261224
GOAL: każdy push zmieniający client, view-model albo ich zależności uruchamia w CI wszystkie testy obu crate'ów; czerwony test czerwieni CI. Bez zmian kodu innych działów, bez osłabiania testów i bez #[ignore].
ZMIANY/COMMIT: audyt 8d35fa7bf90426ea2297fe6adb2715ea64f0f284 (gałąź claude-wip/d5-testy-client-vm), worktree detached wyizolowany i usunięty po pracy. Baza 6f4bf5193 = merge-base z origin/rust-port-wip/civ3-claude-20261220 (tip 36fc9e5e6, 52 commity dalej). Próbne `git merge-tree` na tip wip: czysto, exit 0. Zakres base..8d35fa7bf = 5 plików, wszystkie w allowliście: .github/workflows/rust-lint.yml, tools/rust-lint-coverage.mjs, tools/rust-lint-coverage.test.mjs (nowy), tools/bramki-przed-push.map.json, dyspozycje/autobot/runs/R-CLAUDE-D5-CI-TESTY-CLIENT-VIEWMODEL-20261224/00-dispatch.md. Zero zmian w rust-port/, src-tauri/ i gra/. `git diff --check` czysty. Dispatch nie ma dopisków rund (RUNDA 1/5), więc kryteria K1 = V1-V8 z KRYTERIA.
TESTY: patrz tabela K1 i sekcja pomiarów poniżej.
BLOKADY: (a) zapis pliku 13-final-control-r1.md NIE WYKONANO: systemowy zakaz zapisu raportów .md; treść w polu report. (b) Nie uruchomiono realnego CI na GitHubie (brak push, zgodnie z zakazem); zgodność z CI oparta o identyczne polecenia lokalnie. (c) Nie ma kryteriów niemierzalnych.
RUNDY: 1/5. Ostatni werdykt: FAIL (pkt F-1 niżej).
NASTĘPNY KROK: Operator r2 (ten sam ID): poprawić F-1 (tools/rust-lint-coverage.mjs:198, '9' -> '44' albo usunąć liczbę), przejść Evaluator i Final Control r2 z ponownym pomiarem K1. Integracja dopiero po PASS/PASS-WITH-NOTES.
DEPLOY/PUSH: NIE WYKONANO

## Pomiary (8d35fa7bf, cargo +1.100.1, --locked, CARGO_INCREMENTAL=0, PROFILE_DEV/TEST_DEBUG=0)

- view-model: `cargo test --locked --all-targets --no-fail-fast`: 160 passed, 0 failed, 0 ignored, 20 binarek (lib 0 testów + 19 integracyjnych). real 9,99 s, user 20,91 s (wliczona kompilacja civ-view-model).
- client: ta sama komenda: 293 passed, 0 failed, 0 ignored, 9 binarek (lib 0 testów + 8 integracyjnych). real 677,78 s (11 min 18 s), user 875,85 s (14 min 36 s). Kompilacja 1 min 05 s, zależności częściowo z poprzedniego przebiegu (target nie był w pełni zimny). Komentarz w workflow podaje 11 min 20 s / 14 min 12 s user: różnica wall 2 s, user +24 s (obciążenie wspólnego hosta).
- Uzgodnienie liczby testów (REGUŁA PRZECIW SAMOOSZUKIWANIU): client: 83 #[test] w śledzonych plikach + 6 binarek włączających engine/src/bridge.rs przez #[path] x 35 #[test] w bridge.rs = 83 + 210 = 293. Per binarka: advance_turn_cpu_snapshot 1+35=36, bunt_oblezenie_silnik 4+35=39, decor_hidden_improvements 6, empty_map_frame_rejection 1, engine_bridge_renderer 27+35=62, r3d_bitwa_dto_playback 3+35=38, save_load_client 7+35=42, siege_battle_client 34+35=69; suma 293. view-model: 160 #[test] = 160 wykonanych.
- Czerwone: brak. Pominięte: brak (0 ignored; brak #[ignore]; brak bramek cfg lub env w testach; renderer default features = [], gpu wyłączone, więc testy nie wymagają adaptera GPU). Zależność od pinu weba lub historii Git w czasie testów: brak (pin_vectors czyta wygenerowany fixture z kontrolą SHA-256; w testach client i view-model nie ma Command::new ani wywołań git).
- Zależności wejściowe (V3): client graph = civ-engine, civ-renderer, civ-view-model (cargo tree; brak civ-i18n). view-model graph = tylko on sam. Testy czytają dane engine/data (include_str, w rust-port/engine/**), zasoby renderer/assets (include_bytes, w rust-port/renderer/**), .cargo/config.toml (w client/** i renderer/**), Cargo.lock każdego crate'a (w jego katalogu, objęty paths przez client/** i view-model/**).
- node --test tools/*.test.mjs tools/i18n/*.test.mjs: 251 pass, 0 fail.
- node tools/rust-lint-coverage.mjs: exit 0 (fmt: pokryte 7, wyjątek 1, brak 0; tests: covered 6, exceptions 1, missing 0, stale 0). node --test tools/rust-lint-coverage.test.mjs: 24/24.
- actionlint (wszystkie workflow): exit 0. node tools/cargo-locked-check.mjs: naruszeń 0. node tools/msrv-spojnosc.mjs: OK. KOD-EN: node tools/i18n/check-new-code-en.mjs --mode error (z argumentami z map.json): 0 trafień, 289 dodanych linii w 3 plikach, exit 0; jego test 94/94.
- Mutacje (V7): (a) usunięty krok testów client-tests: guard exit 1, 'TESTS MISS rust-port/client/Cargo.toml'. (b) usunięte oba kroki: exit 1, MISS dla client i view-model; po przywróceniu exit 0. (c) view-model, kopia crate z dopisanym czerwonym testem: `cargo test` exit 101 (FAILED). (d) client, dopisany czerwony test w tests/decor_hidden_improvements.rs (przywrócony, git status czysty): pełna komenda CI exit 101 (FAILED, 293 pozostałych testów zielonych).
- Trial merge na wip tip 36fc9e5e6: czysto. Wip zmienił w tych plikach tylko tools/bramki-przed-push.map.json; wpisów view-model-testy/client-testy na wip jeszcze nie ma.

## Tabela K1 (kryteria końca z dispatchu, V1-V8, plus allowlista i reguła samooszukiwania)

| kryterium | pomiar (polecenie i wynik) | wynik |
|---|---|---|
| V1 pomiar: cargo test --locked --all-targets w obu crate'ach, liczba, czas real/user, czerwone z przyczyną, pomijane, zależność od GPU/pinu/historii Git | view-model: 160 passed, 0 failed, real 9,99 s, user 20,91 s; client: 293 passed, 0 failed, real 677,78 s, user 875,85 s; czerwone brak; pominięte brak; GPU wyłączone (renderer default = []); brak zależności od git/pinu w czasie testów. Rust-sources base..8d35fa7bf identyczne (diff pusty), więc pomiar na celu = pomiar na bazie | spełnione |
| V2 kroki CI obu crate'ów, miejsce uzasadnione, --locked, wersja Rust, timeout z zapasem, brak cichych pominięć | rust-lint.yml: job view-model-tests (linia 124, timeout 20 min, pomiar 10 s) i client-tests (linia 150, timeout 45 min, pomiar 11 min 18 s), `cargo test --locked --all-targets --no-fail-fast`, dtolnay/rust-toolchain@1.100.1 jak w innych jobach; actionlint exit 0; 0 ignored. Uwaga N-3: uzasadnienie osobnego joba to równoległość, bez pomiaru porównawczego | spełnione (z uwagą N-3) |
| V3 paths push i pull_request, obejmują wszystko, co testy czytają i kompilują | paths identyczne w push i pull_request (linie 5-15 i 17-27): rust-port/engine/**, renderer/**, view-model/**, client/**, src-tauri/**, **/Cargo.toml, tools/rust-lint-coverage*.mjs, workflow, apt-install.sh. Wejścia testów (engine/data, renderer/assets, .cargo, Cargo.lock) mieszczą się w tych katalogach. locales/** i rust-port/i18n nie wchodzą w graf kompilacji client/view-model (cargo tree), żaden test nie czyta locales/ | spełnione (locales: ODDAL z pomiarem) |
| V4 bez zmian w cudzym kodzie, bez osłabiania i #[ignore] | git diff base..8d35fa7bf: brak plików w rust-port/ i src-tauri/; 0 ignored w wykonaniu | spełnione |
| V5 tools/bramki-przed-push.map.json: wpisy testów obu crate'ów, szybka tylko gdy pomiar pozwala, wpis dla kroków workflow | view-model-testy (szybka: true, 10 s) i client-testy (szybka: false, 11 min); rust-lint.yml lokalne zawiera oba; node --test tools/bramki-przed-push.test.mjs w puli 251/251 | spełnione |
| V6 strażnik: test czerwieni się, gdy śledzony crate z testami nie jest testowany w żadnym workflow; wyjątki jawne z powodem | node tools/rust-lint-coverage.mjs exit 0 (tests covered 6, exceptions 1, missing 0, stale 0); node --test 24/24; mutacje a-b dają exit 1. Błąd: powód wyjątku spike ma fałszywą liczbę '9' (patrz F-1) | niespełnione (F-1) |
| V7 mutacje: zepsuty test w client i view-model czerwieni komendę CI; usunięcie kroku czerwieni strażnika | mutacje a-d wyżej: exit 1 dla strażnika, exit 101 dla cargo test w obu crate'ach | spełnione |
| V8 actionlint, node --test tools/*.test.mjs tools/i18n/*.test.mjs, cargo-locked-check, msrv-spojnosc, KOD-EN, git diff --check | actionlint 0; node tests 251/251; cargo-locked-check naruszeń 0; msrv-spojnosc OK; KOD-EN 0 trafień, exit 0; git diff --check exit 0 | spełnione |
| ALLOWLISTA (dispatch) | 5 plików: rust-lint.yml, rust-lint-coverage.mjs, jego test, bramki map.json, katalog runu | spełnione |
| REGUŁA PRZECIW SAMOOSZUKIWANIU (liczba wykonanych vs #[test]) | client 293 = 83 + 6 x 35 (dokładnie, per binarka); view-model 160 = 160 | spełnione |

Kryteriów niemierzalnych nie ma. Realny CI na GitHubie nie był uruchamiany (brak push).

## Zarzuty (numer = numer zarzutu)

1. NAPRAW. Nazwa workflow w linii 1 to "Rust lint (fmt, clippy, tests: view-model, client, src-tauri; straznik pokrycia)". Nazwy jobów bez zmian: coverage-guard 48, view-model 67, client 94, view-model-tests 124, client-tests 150, web-compare-engine-inputs 174, src-tauri 201. Uwaga N-2: job coverage-guard nadal nazywa się "Straznik pokrycia fmt/clippy", choć strażnik sprawdza też testy; zgodnie z dispatchem nazw jobów nie zmieniamy.
2. NAPRAW. Komentarz nagłówkowy rust-lint.yml, linie 37-46, opisuje regułę testów: krok `cargo ... test` w katalogu każdego śledzonego crate'a z #[test], w dowolnym jobie, wyjątki w TEST_EXCEPTIONS. Zgodne z kodem: TEST_EXCEPTIONS tools/rust-lint-coverage.mjs:193, checkTestCoverage :206. Zarzut 2 jest zrealizowany, z zastrzeżeniem F-1 (liczba w powodzie wyjątku).

## Ustalenia do naprawy (defekty)

F-1 (ważne, przed integracją). tools/rust-lint-coverage.mjs:198, powód wyjątku TEST_EXCEPTIONS dla rust-port/spike-gpu-embed/Cargo.toml: 'no workflow runs its 9 tests'. Liczba jest fałszywa. Śledzone pliki crate'a zawierają 44 atrybuty #[test] (report.rs 9, memory.rs 8, regions.rs 6, stats.rs 5, clock.rs 4, protocol.rs 4, gpu.rs 3, log.rs 3, tests/x11_surface.rs 2), bez #[ignore] i bez bramek cfg na tych funkcjach. Liczba 9 odpowiada tylko jednemu plikowi. Poprawka: '44' albo bez liczby. Po poprawce: node --test tools/rust-lint-coverage.test.mjs (24/24) i node tools/rust-lint-coverage.mjs (exit 0). Dlaczego FAIL: powód wyjątku to teza w deliverable, a dispatch wymaga precyzji liczb (REGUŁA PRZECIW SAMOOSZUKIWANIU). Poza tym nie ma wady funkcjonalnej.

## Uwagi nie blokujące (nie wymagają poprawki przed integracją)

- N-1: komentarz workflow "293 tests passed in 8 test binaries, 11 min 20 s wall, 14 min 12 s user". Potwierdzone: 293 testów w 8 binarkach integracyjnych (plus lib bez testów); wall 11 min 18 s, user 14 min 36 s. Różnica user to obciążenie hosta. Opcjonalnie zaktualizować liczby.
- N-2: tools/rust-lint-coverage.mjs linia 2 nadal mówi tylko o "fmt + clippy"; linie 4-5 dodają regułę testów. Opcjonalna korekta nagłówka.
- N-3: dispatch V2 prosi o uzasadnienie wyboru miejsca (osobne joby) pomiarem. Komentarz podaje tylko równoległość, bez pomiaru porównawczego same-job vs osobny job. Konsekwencja niewielka.
- N-4: strażnik sprawdza tylko obecność tekstu `cargo ... test` w katalogu crate'a, nie to, czy job jest aktywny (np. `if: false`). Ograniczenie projektu, poza dispatchem; warto odnotować.
- N-5: map.json podaje 10,7 s dla view-model-testy; zmierzone 9,99 s. Zgodne w granicach szumu.
- N-6: wpis locales (V3) jest ODDAL: nie wchodzi w graf kompilacji ani odczytu testów client/view-model. Gdyby kiedyś graf to zmienił, paths trzeba będzie rozszerzyć.

## Dyscyplina przebiegu

Worktree /tmp/claude-0/s/978716030049/scratchpad/fc-LIENT-VIEWMODEL-20261224-r1 usunięty (git worktree remove, prune). Katalogi targetów i kopie mutacji usunięte. Logi zostają w /tmp/claude-0/s/978716030049/scratchpad/fc-r1-logs. Żadnych push, merge, PR, zmian w gra/. Fetch wykonano wyłącznie dla origin/rust-port-wip/civ3-claude-20261220.
