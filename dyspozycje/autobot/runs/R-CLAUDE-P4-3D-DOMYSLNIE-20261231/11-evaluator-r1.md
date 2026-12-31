# Evaluator, runda 1

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-P4-3D-DOMYSLNIE-20261231
GOAL: zwykły build (bez flag) i instalator Windows z CI zawierają okno 3D, gra otwiera je domyślnie, z przełącznikiem 2D/3D i powrotem do 2D, gdy GPU niedostępne.

## ZMIANY/COMMIT

Oceniany commit `64ec4e6bc45e6821e1be1a013f9b56431ae170ad` (kod w `9d9b58aab`), baza `a1175ba4c`. Evaluator nie zmieniał kodu i nie commitował.

Zakres diffu: 12 plików, wszystkie w allowliście (`src-tauri/**`, `.github/workflows/**`, katalog runu). Przeczytany w całości. `Cargo.lock` bez zmian, `gra/` bez zmian.

## Kryteria

| Kryterium | Wynik |
|---|---|
| `default = ["gpu3d"]` | spełnione (`src-tauri/Cargo.toml:21`); `cargo tree -i wgpu`: wgpu 30.0.1 |
| build bez GPU (`--no-default-features`) | spełnione; `wgpu` nie występuje w drzewie, testy i clippy zielone, `cargo check` dla MSVC OK |
| instalator z 3D, `--locked` | komenda w `tauri-windows.yml` buduje cechy domyślne z `-- --locked`; samej budowy instalatora NIE_ZMIERZONO |
| inne workflowy | sprawdzone, patrz niżej |
| 3D domyślnie, przełącznik, powrót do 2D | mechanizm istnieje (`MapView::effective`, `switch_to_2d`, `thread_failed`, ponowienia w `recovery.rs`); testy zielone; aplikacji nie uruchamiano |
| Windows/WebView2, prawdziwe GPU | NIE_ZMIERZONO, raport Operatora mówi to jawnie |

## TESTY (własny świeży worktree, toolchain 1.100.1, Linux, lavapipe)

| Bramka | Wynik |
|---|---|
| `cargo fmt --all -- --check` | rc=0 |
| `cargo test --locked --no-fail-fast` (domyślne, `REQUIRE_GPU=1`) | 401 passed, 0 failed, 14 ignored; 0 SKIPPED |
| `cargo test --locked --no-fail-fast --no-default-features` | 86 passed, 0 failed |
| `clippy --all-targets -D warnings`, domyślne i bez domyślnych | rc=0, rc=0 |
| `cargo check --all-targets --target x86_64-pc-windows-msvc`, obie konfiguracje | rc=0, rc=0 |
| `cargo check --all-targets --target aarch64-apple-darwin` (atrapa kompilatora C), domyślne | rc=0 |
| `node --test tools/*.test.mjs` | 593/593 |
| `frontend-v2`: wszystkie `*.test.mjs` z `src/` i `tools/` (jak w CI) | bieg 1: 779, 768 pass, 5 skipped, 6 plików czerwonych z braku `gra/data` w sparse checkout Evaluatora; po dodaniu `gra/data` i `gra/src` te 6 plików: 115, 114 pass, 0 fail, 1 skipped |
| `actionlint`, `git diff --check`, `check-new-code-en`, `msrv-spojnosc`, `cargo-locked-check` | rc=0 / rc=0 / 0 trafień / OK / 0 naruszeń |
| `tests/bridge_contract.cjs` | patrz niżej |

Liczby Operatora (401, 86, 593) się zgadzają. Liczb PRZED (85, 399, błąd E0599 na macOS) nie mierzyłem ponownie.

### bridge_contract

- Pierwsza próba została przerwana limitem zadania w tle (czekała na wcześniejsze bramki).
- Druga, sam skrypt: test silnika 66 passed, kontrakt frontendu PASS, sonda powłoki skompilowała się w 19 min 47 s i jej test przeszedł, ale całe polecenie przekroczyło limit 20 min na pojedyncze wywołanie (`spawnSync cargo ETIMEDOUT`), rc=1. Obciążenie maszyny ok. 15-20 na 4 rdzeniach.
- Trzecia, tymczasowa kopia skryptu tylko z sondą i dłuższym limitem (usunięta po biegu): `tauri shell behavioral probe: PASS (registration/event mutation controls)`, rc=0.
- Porównanie kosztu kompilacji sondy (`-j 1`, oba buildy równolegle): z 3D CPU 742 s (ściana 2249 s), bez 3D CPU 676 s (ściana 2178 s), czyli ok. +10% CPU. Czerwień lokalna wynika z obciążenia, nie ze zmiany: bez 3D też przekroczyłby 20 min.

### Limity czasu w CI (odczyt przebiegów przez `gh api`)

- `bridge-contract.yml` (45 min, 20 min na wywołanie): ostatnie przebiegi 11-16 min, faza sondy ok. 6,5-9 min. Z przyrostem ok. 10% zapas wystarcza. Raport Operatora tego workflow nie omawia pod kątem czasu.
- `msrv.yml` (30 min): ostatnie przebiegi 4-12 min. `rust-lint.yml` (45 min): 10-17 min.
- `tauri-windows.yml`: przebiegi 51320144112 i 50624195667 trwały 1388 s i 1427 s, zgodnie z raportem Operatora; limit 45 min uzasadniony. Czas z 3D na Windows NIE_ZMIERZONO.

## Uwagi (nie wymagają Obrony)

1. Test `the_3d_view_is_not_offered_on_macos` (`src-tauri/src/gpu3d/mod.rs:948`) sprawdza tylko `supported(bool)`; usunięcie wywołania z `try_setup` (`:755`) nie zaczerwieni żadnego testu.
2. Raport Operatora podaje dla `frontend-v2` tylko `tools/**` (301 testów), a CI uruchamia też `src/**`. Sprawdziłem całość: 0 porażek.
3. Komentarz `src-tauri/Cargo.toml:17` mówi "Without a GPU the game stays in 2D". Ściślej: bez adaptera graficznego; adapter programowy (llvmpipe, na Windows prawdopodobnie WARP) liczy się jako adapter. Zachowanie na WARP: NIE_ZMIERZONO, automatyczne 2D byłoby osobną decyzją.
4. Do pierwszej próby na Windows: `try_setup` przy widoku 3D pokazuje okno `map3d` i daje mu fokus (`mod.rs:865`, `apply_view`) jeszcze przed utworzeniem sesji; może zasłonić okno `main` z menu nowej gry. To zachowanie sprzed tej zmiany, teraz trafia do instalatora. NIE_ZMIERZONO.
5. `run-newgame.mjs` (harness natywny) przy dwóch webview: NIE_ZMIERZONO, README mówi to jawnie.
6. Wyłączenie 3D na macOS to decyzja techniczna do wpisu w `dyspozycje/rust-port/REJESTR-RUST.md` przez orkiestratora. Domyślny build macOS zachowuje się jak przed zmianą (2D).

BLOKADY: brak.
RUNDY: 1/10.
NASTĘPNY KROK: Final Control.
DEPLOY/PUSH: NIE WYKONANO.
