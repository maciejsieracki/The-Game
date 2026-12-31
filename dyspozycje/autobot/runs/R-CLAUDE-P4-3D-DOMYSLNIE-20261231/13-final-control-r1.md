STATUS: PASS-WITH-NOTES
DOMAIN: GAME (P4.6)
TEMAT: R-CLAUDE-P4-3D-DOMYSLNIE-20261231
GOAL: Zwykły build (bez flag) i instalator Windows z CI zawierają okno 3D, a gra otwiera je domyślnie, z przełącznikiem 2D/3D i powrotem do 2D, gdy GPU jest niedostępne.
RUNDY: 1/10

# Final Control, runda 1

## ZMIANY/COMMIT
- Oceniony stan: `64ec4e6bc45e6821e1be1a013f9b56431ae170ad`. Baza: `a1175ba4c`, `git merge-base` = `a1175ba4c`.
- Commity: `253e3d1e9` (dispatch), `9d9b58aab` (kod), `64ec4e6bc` (raport).
- `git diff --stat a1175ba4c..64ec4e6bc`: 12 plików, +188/-23. Wszystkie w allowliście (`src-tauri/**`, `.github/workflows/**`, katalog runu). `gra/` bez zmian.
- `git diff --check`: exit 0.
- Ja nie zmieniałem kodu i nie commitowałem. Dodałem tylko ten plik.

## Zarzuty
Brak zarzutów do rozstrzygnięcia (nic do NAPRAW / ODDAL / DO DECYZJI CZŁOWIEKA).

## Kryteria końca (zmierzone na 64ec4e6bc, świeży worktree)
| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| `default = ["gpu3d"]` | `src-tauri/Cargo.toml:21`; test `the_3d_window_is_a_default_feature` ok | spełnione |
| Build bez GPU możliwy (`--no-default-features`) i sprawdzony | `cargo test --locked --no-fail-fast --no-default-features`: exit 0, 86 passed. `cargo check --all-targets --no-default-features`: exit 0. `cargo tree --no-default-features --target all`: brak `wgpu` i `pollster` (`civ-renderer` zostaje jako zależność bez cechy `gpu`) | spełnione |
| `tauri-windows.yml` buduje z 3D (cechy domyślne) | `:65` `cargo tauri build --bundles msi,nsis --ci -- --locked`, bez flag cech; `tauri.conf.json` nie ma `build.features` | spełnione (konfiguracja; sam instalator NIE_ZMIERZONO) |
| `Cargo.lock` spójny z `--locked` | wszystkie biegi cargo z `--locked` exit 0; lock bez zmian; `cargo-locked-check.mjs` naruszeń 0; `cargo-lock-wersje.mjs` rozjazdów 0 | spełnione |
| Inne workflowy sprawdzone (zależności systemowe, limity czasu) | patrz sekcja „Workflowy”; `actionlint` exit 0 | spełnione (czasy na GitHub NIE_ZMIERZONO) |
| `cargo fmt` | `cargo fmt --check`: exit 0 | spełnione |
| `cargo test --no-fail-fast`, cechy domyślne | exit 0: 401 passed, 0 failed, 14 ignored; e2e na llvmpipe (Vulkan), 0 linii „SKIPPED no GPU adapter” | spełnione |
| `cargo test --no-fail-fast --no-default-features` | exit 0: 86 passed, 0 failed | spełnione |
| `node --test tools/*.test.mjs` | 593/593; z podkatalogami (`tools/**`, 16 plików) 715/715 | spełnione |
| Testy frontend-v2 (dotknięty tylko README harnessu; uruchomione, bo CI reaguje na `lib.rs` i `gpu3d/**`) | `node --test` na 93 plikach: 888 testów, 882 pass, 0 fail, 6 skipped | spełnione |
| GOAL: 3D otwierane domyślnie, przełącznik, powrót do 2D bez GPU | kod i testy, szczegóły niżej | spełnione w kodzie i testach; na żywo NIE_ZMIERZONO |
| Windows/WebView2 i prawdziwe GPU jawnie NIE_ZMIERZONO | niniejszy raport | spełnione |

## Powrót do 2D (sprawdzony w kodzie)
- Domyślnie 3D: `gpu3d/mod.rs:863` (`MapView::effective(stored, true)`) i `:865` (`apply_view`).
- Linux, brak adaptera: `mod.rs:790` zwraca błąd `request_adapter`, `setup` (`:737`) go loguje i gra startuje bez 3D. `gpu3d_available` = false, widok 2D.
- Windows (powierzchnia tworzona od razu), błąd adaptera w wątku renderującym: `run_guarded` -> `thread_failed` (`mod.rs:351`) -> `switch_to_2d`. Wybór gracza nie jest nadpisywany.
- Dostęp do stanu zarządzanego po nieudanym setupie idzie przez `try_state` (w tym `panel_window`), więc nie znalazłem ścieżki paniki bez GPU.
- Zamknięcie `main` kończy aplikację mimo ukrytego okna 3D (`lib.rs:496`).
- Testy ok: `map_view_status_defaults_to_3d_and_falls_back_without_gpu3d`, `only_the_player_stores_2d`, `failures_are_not_reported_as_a_choice_of_the_player`, `a_failed_render_thread_ends_the_3d_view_of_the_session`, `the_3d_view_is_not_offered_on_macos`.

## Workflowy
- `bridge-contract.yml` (nie zmieniony, ale dotknięty zmianą domyślnej: sonda kompiluje teraz wgpu). Lokalnie `node tests/bridge_contract.cjs`: exit 0, 1693 s przy obciążeniu ok. 14 na 4 rdzeniach. Ostatnie przebiegi na GitHub: ok. 11-15 min, limit 45 min. Lista pakietów apt zawiera `libwebkit2gtk-4.1-dev`.
- `msrv.yml`: na toolchainie 1.88.0 `cargo check --locked --all-targets` domyślnie, z `--features gpu3d` i z `--no-default-features`: trzy razy exit 0.
- `rust-lint.yml`: clippy 1.100.1 `-D warnings`, trzy warianty, exit 0.
- `tauri-windows-check.yml`: dodane dwa kroki `--no-default-features`; limit 60 min, ostatni przebieg joba na innej gałęzi ok. 5 min (run 52920576529, z `gpu3d` zielony).
- `tauri-gpu3d.yml`: tylko komentarz.
- `tauri-windows.yml`: limit 30 -> 45 min.
- `code-language`: `check-new-code-en.mjs --base a1175ba4c --mode error`: 0 trafień. `rust-lint-coverage.mjs` i `msrv-spojnosc.mjs`: czyste.

## Uwagi (nie wymagają poprawki przed integracją)
1. `try_setup` pokazuje i fokusuje okno `map3d` już przy starcie, przed utworzeniem sesji (`mod.rs:857-866`). To wcześniejszy projekt cechy (baza), który teraz trafia do każdego gracza. Czy przy pierwszym uruchomieniu puste okno 3D nie zasłania menu i czy „Nowa gra” działa z otwartym 3D: NIE_ZMIERZONO (README harnessu też to mówi). Przed oddaniem instalatora zalecam próbę natywną.
2. macOS: okno 3D wyłączone (`supported`, `transparent` pod `cfg`). Kompilacja domyślna na macOS: NIE_ZMIERZONO (cross-check z Linuksa pada na kompilatorze C w `objc2-exception-helper`, bez SDK). To decyzja techniczna; warto ją dopisać do `REJESTR-RUST.md` przy integracji.
3. CI nie ma clippy dla `--no-default-features` (tak mówi komentarz w `rust-lint.yml`); lokalnie ten clippy przechodzi.

## NIE_ZMIERZONO
- Windows/WebView2: uruchomienie, przezroczystość okna `map3d` i okna paneli, instalatory MSI/NSIS.
- Prawdziwe GPU i zachowanie na programowym adapterze Windows (WARP).
- Powrót do 2D na żywej aplikacji bez GPU (zakaz uruchamiania natywnej aplikacji).
- Żaden workflow CI nie biegł na kodzie tego tematu (na zdalnej gałęzi wip jest tylko dispatch `253e3d1e9`), więc czasy z nową domyślną cechą na GitHub, zwłaszcza `tauri-windows.yml`, są nieznane.
- Scalenie z bieżącą gałęzią integracyjną (cel integracji nie jest podany w dispatchu).

## TESTY
Jak w tabeli kryteriów i sekcji „Workflowy”. Sprzątanie: usunięte `.target`, `.target-bridge`, worktree FC oraz doinstalowane na czas pomiaru toolchain 1.88.0 i target `aarch64-apple-darwin`.

BLOKADY: brak
NASTĘPNY KROK: integracja przez orkiestratora; potem przebieg CI Windows (check i instalator) i próba natywna pierwszego uruchomienia.
DEPLOY/PUSH: NIE WYKONANO
