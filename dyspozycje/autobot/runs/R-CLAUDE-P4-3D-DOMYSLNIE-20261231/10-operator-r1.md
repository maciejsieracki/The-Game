# Operator, runda 1

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-P4-3D-DOMYSLNIE-20261231
GOAL: zwykły build (bez flag) i instalator Windows z CI zawierają okno 3D, gra otwiera je domyślnie, z przełącznikiem 2D/3D i powrotem do 2D, gdy GPU niedostępne.

## ZMIANY/COMMIT

Commit kodu: `9d9b58aab1a4184e25c6166e92db83b6aac4d7f0` (raport w osobnym, następnym commicie). Baza pomiaru PRZED: `253e3d1e9`.

- `src-tauri/Cargo.toml`: `default = ["gpu3d"]` (komentarz z decyzją właściciela). Build bez okna 3D: `cargo build --no-default-features`.
- `src-tauri/src/gpu3d/mod.rs`: na macOS okno 3D nie jest oferowane (`supported()` na początku `try_setup`, mapa zostaje 2D); `.transparent(true)` tylko poza macOS. Test `the_3d_view_is_not_offered_on_macos`.
- `src-tauri/src/gpu3d/panel_window.rs`: to samo ograniczenie `.transparent(true)`.
- `src-tauri/src/lib.rs`: test `the_3d_window_is_a_default_feature`.
- `.github/workflows/tauri-windows.yml`: `timeout-minutes` 30 -> 45. Komenda budowy bez zmian (już buduje domyślne cechy z `-- --locked`).
- `.github/workflows/tauri-windows-check.yml`: dodane `cargo check --locked` i `--all-targets` z `--no-default-features`.
- `.github/workflows/msrv.yml`: dodany krok `cargo check --locked --all-targets --no-default-features`.
- `.github/workflows/rust-lint.yml`, `tauri-gpu3d.yml`: tylko komentarze (jawne `--features gpu3d` zostaje).
- `src-tauri/frontend-v2/tools/native-harness/README.md`: zwykła binarka harnessu ma teraz okno 3D.
- `Cargo.lock` bez zmian; wszystkie przebiegi cargo z `--locked` przeszły.

Decyzja techniczna (do wpisu w rejestrze przez orkiestratora): **3D na macOS wyłączone**. Przezroczysty webview wymaga tam `macos-private-api` w Tauri, a okna nigdy tam nie uruchomiono. Bez tej poprawki sama zmiana `default` psuła kompilację na macOS (przed zmianą z `--features gpu3d`: 2x `E0599 no method transparent`).

## Powrót do 2D i przełącznik (kryterium „sprawdź, jeśli nie, dodaj”)

Mechanizm już istnieje, niczego nie dodawałem (ocena z kodu i testów, bez uruchamiania aplikacji):

- przełącznik: `settings::MapView::effective` (`src-tauri/src/settings.rs:162`): 3D domyślne, gdy dostępne, inaczej 2D; wybór gracza zapisywany; front dostaje `map-view://changed`;
- Linux bez adaptera: próba `request_adapter` w `try_setup` -> `gpu3d: disabled` (`mod.rs:739`) -> 2D;
- Windows, błąd GPU w wątku renderera: ponowienia (`recovery.rs`, 6 prób) -> `thread_failed` (`mod.rs:351`) -> `switch_to_2d` (`mod.rs:711`), bez zapisu jako wyboru gracza;
- testy (zielone PO): `map_view_status_defaults_to_3d_and_falls_back_without_gpu3d`, `a_failed_render_thread_ends_the_3d_view_of_the_session`, `a_failed_thread_ends_the_3d_view_of_the_session`.

## TESTY

Toolchain 1.100.1 (jak w CI), Linux, Mesa lavapipe, `REQUIRE_GPU=1` dla testów cargo, `CARGO_INCREMENTAL=0`, `DEBUG=0`, `CARGO_PROFILE_TEST_OPT_LEVEL=1`.

| Bramka | PRZED | PO |
|---|---|---|
| `cargo fmt --all -- --check` | rc=0 | rc=0 |
| `cargo tree -i wgpu`, domyślne cechy | brak wgpu | wgpu 30.0.1 |
| `cargo tree -i wgpu --no-default-features` | nie dotyczy | brak wgpu |
| `cargo test --no-fail-fast`, domyślne | 85 pass, 0 fail (bez 3D) | 401 pass, 0 fail, 14 ignored (z 3D) |
| `cargo test --no-fail-fast --features gpu3d` | 399 pass, 0 fail, 14 ignored | nie uruchamiane osobno (ten sam zestaw cech co domyślne) |
| `cargo test --no-fail-fast --no-default-features` | = domyślne PRZED (85) | 86 pass, 0 fail |
| `clippy --all-targets -D warnings`: domyślne, `gpu3d`, bez domyślnych | NIE_ZMIERZONO | 3x rc=0 |
| `node --test tools/*.test.mjs` | 593/593 | 593/593 |
| testy node `frontend-v2` (`tools/*.test.mjs`, `tools/dom-harness/*.test.mjs`) | NIE_ZMIERZONO | 301: 296 pass, 0 fail, 5 skipped |
| `node tests/bridge_contract.cjs` (sonda kompiluje teraz powłokę z 3D) | NIE_ZMIERZONO | PASS |
| `cargo check --target x86_64-pc-windows-msvc` (cross, z `--all-targets`; obie konfiguracje) | NIE_ZMIERZONO | OK |
| `cargo check --target aarch64-apple-darwin` (cross, atrapa kompilatora C) | domyślne OK, `gpu3d` 2x E0599 | domyślne, bez domyślnych i `--all-targets` OK |
| `actionlint` 1.7.12 | NIE_ZMIERZONO | rc=0 |
| `check-new-code-en`, `msrv-spojnosc`, `cargo-locked-check`, `git diff --check` | - | 0 trafień / OK / 0 naruszeń / OK |

W trakcie: próba dodania kroku clippy bez domyślnych cech do `rust-lint.yml` dała 592/593 (test K2 wymaga wpisu w `tools/bramki-przed-push.map.json`, a `tools/**` jest poza allowlistą), więc krok cofnąłem.

### Czas budowy release (uzasadnienie limitu 45 min)

Lokalnie, Linux, `--release`, 4 zadania, maszyna obciążona (load ok. 17-21):

| Konfiguracja | czas zegarowy | CPU user | binarka |
|---|---|---|---|
| `--no-default-features` | 23 min 09 s | 17 min 39 s | 40 210 224 B |
| domyślna (z 3D) | 29 min 57 s | 21 min 24 s | 51 752 640 B |

CI bez 3D (przebiegi 51320144112, 50624195667): cały job 23-24 min przy limicie 30, z czego instalacja tauri-cli ok. 11 min i budowa instalatorów ok. 11 min. Z przyrostem 20-30% budowy zapas do 30 min byłby za mały. Czas z 3D na runnerze Windows: NIE_ZMIERZONO.

## NIE_ZMIERZONO

- Windows/WebView2 i prawdziwe GPU (brak maszyny).
- Linkowanie na Windows (MSVC) i budowa MSI/NSIS z 3D: tylko `cargo check`.
- Przebiegi CI zmienionych workflowów (brak pusha).
- MSRV 1.88 lokalnie (toolchain niezainstalowany).
- Prawdziwy build macOS (tylko `cargo check` z atrapą kompilatora C).
- Uruchomienie natywnej aplikacji z 3D (zakazane w zadaniu).

## Uwagi

1. Windows bez sprzętowego GPU: wgpu prawdopodobnie wybierze adapter programowy WARP, więc 3D ruszy wolno zamiast spaść do 2D (gracz może przełączyć na 2D). Ocena z kodu, NIE_ZMIERZONO. Automatyczne 2D na adapterze CPU to osobna decyzja; nie zmieniałem.
2. Windows bez żadnego adaptera: okno 3D jest chowane dopiero po wyczerpaniu ponowień (ok. 8 s). Zachowanie istniejące, ocena z kodu, NIE_ZMIERZONO.
3. CI nie ma clippy dla `--no-default-features` (jest `cargo check` w `msrv.yml` i `tauri-windows-check.yml`). Dodanie wymaga też wpisu w `tools/bramki-przed-push.map.json` (poza allowlistą).
4. `tauri-windows.yml` uruchamia się tylko przy pushu na `autobot/real24-staging` lub ręcznie (`workflow_dispatch`). Instalator z 3D powstanie dopiero po takim przebiegu.
5. Do sparse checkout worktree tematu dodałem `locales/` i `tests/` (potrzebne do kompilacji i `bridge_contract`); to lokalne ustawienie, nie ma go w commicie.

BLOKADY: brak.
RUNDY: 1/10.
NASTĘPNY KROK: Evaluator.
DEPLOY/PUSH: NIE WYKONANO.
