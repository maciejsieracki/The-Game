# 16 OBRONA, runda 2: R-CLAUDE-R3D-D3-ULEPSZENIA-BUDOWA-DTO-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D3-ULEPSZENIA-BUDOWA-DTO-20261223
GOAL: render_session niesie dla każdego heksa „wycinka lasu w toku” z `PlayableGame::hex_clearing`, tak żeby 3D (D1) mogło narysować dokładnie to, co web. Nic ponad web.

## Odpowiedzi na zarzuty
1. PRZYJMUJĘ. Na 570ada8998 `npm run harness:mapa-duza` dał rc=1 (`FAIL decodeRenderSession(format 4) == full DTO (deep equality)`). Poprawka: `forestClearing: false` w `defaultHex`, `src-tauri/frontend-v2/tools/dom-harness/run-mapa-duza.mjs:60`. Po poprawce rc=0, ta sama asercja OK, 11/11 asercji OK. Tryb `--mutate` nadal daje rc=1, więc harness nadal wykrywa mutację.
2. PRZYJMUJĘ. Najpierw potwierdziłem brak strażnika: po usunięciu `&& !hex.forest_clearing` z `src-tauri/src/render_payload.rs:285` test `cargo test --lib render` był zielony (9/9). Poprawka: `frame.hex_state[11] = render_payload::default_hex();` przed ustawieniem flagi w `src-tauri/src/lib.rs` (test `compact_payload_round_trips_non_default_hexes_fog_and_rivers`). Ta sama mutacja daje teraz rc=101 (`FAILED`, `panicked at src/lib.rs:692:9: assertion left == right failed`). Po przywróceniu kodu `render` 9/9 zielone.
3. DO DECYZJI CZŁOWIEKA (orkiestratora). Fakt jest prawdziwy: `git diff --numstat 19fb18e793 -- rust-port/renderer` pokazuje 9 plików po `1 0` (`src/session_map/mod.rs` i 8 plików `tests/`), a dispatch wyklucza `rust-port/renderer/src/**`. Wiersz jest mechanicznie konieczny: po jego usunięciu z `mod.rs` `cargo check --lib` w `rust-port/renderer` daje `error[E0063]: missing field forest_clearing in initializer of HexDynDto` (`src/session_map/mod.rs:293`). Kodu nie zmieniałem. Przed integracją potrzebna jest jawna akceptacja. Bez niej temat ma status DECISION_REQUIRED, bo kryterium 1 wymaga pola na hex DTO.

## Sprostowanie raportu 14, kryterium 6
Teza „PRAWDA” była na 570ada8998 fałszywa: harness `mapa-duza` z joba CI `frontend-v2.yml` był czerwony, a nie został uruchomiony (`bramki-przed-push` oznacza go jako „tylko CI”, choć Playwright jest lokalnie w `/opt/node-tools`). Po tej rundzie kryterium 6 jest spełnione w zakresie tabeli TESTY. Bramki, których nie uruchomiono, są wymienione pod tabelą.

## ZMIANY
| Plik | Zmiana |
|---|---|
| `src-tauri/frontend-v2/tools/dom-harness/run-mapa-duza.mjs` | `forestClearing: false` w `defaultHex` (1 wiersz) |
| `src-tauri/src/lib.rs` | tylko test: heks 11 zaczyna od `default_hex()`, więc jego jedyną niedomyślną cechą jest wycinka (2 wiersze, w tym komentarz po angielsku) |

Kod produkcyjny, układ drutu, silnik, renderer, `gra/` i `gpu3d` bez zmian w tej rundzie. Oba pliki mieszczą się w allowliście (dekoder i jego testy, testy modułu `render_payload`).

## TESTY (cargo +1.100.1, drzewo z poprawką)
| Bramka | Przed poprawką | Po poprawce |
|---|---|---|
| `npm run harness:mapa-duza` | rc=1 | rc=0 |
| mutacja `is_default_hex` | przeżywa (9/9) | wykryta (rc=101) |
| `src-tauri cargo test --lib` | 90/0, 13 pominiętych (Evaluator) | 90/0, 13 pominiętych |
| `src-tauri cargo test --lib --features gpu3d` | 386/0, 24 pominięte (Evaluator) | 386/0, 24 pominięte |
| clippy `--all-targets -D warnings` (src-tauri, także gpu3d) | zielone | zielone |
| `cargo fmt --check` (src-tauri) | zielone | zielone |
| front `node --test` (wszystkie `*.test.mjs`) | 821/0, 5 pominiętych | 826: 821/0, 5 pominiętych |
| `npm run typecheck`, `typecheck:harness`, `check` | | rc=0 |
| `harness:i18n`, `harness:i18n:mutate` | | rc=0 |
| `harness:newgame-rust-path`, `harness:newgame` | | rc=0 |
| `node tools/bramki-przed-push.mjs --base 19fb18e793` | | rc=0, 9/9 szybkich zielonych |
| `git diff --check`, `generate.py --check` | | zielone |

Nie uruchomiono w tej rundzie (kod produkcyjny się nie zmienił): pełne testy silnika, renderera i klienta, `payload_limit -- --ignored` (w rundzie 2 Operator i Evaluator: 13/13). Nie uruchomiono też: `bridge_contract.cjs`, `testdata-gen` z `CIV_TESTDATA_EXTERNAL=1`, sonda odczytów `check-frontend-ci-paths`, MSRV 1.88, web_compare, joby Windows i GPU. Aplikacji natywnej nie uruchamiałem.

Pierwszy przebieg `bramki-przed-push` wyszedł rc=2 (dwie bramki frontendu „NIE SPRAWDZONO”), bo wcześniej usunąłem `node_modules`; po `npm ci` pełne ponowienie dało rc=0. `.target` i `node_modules` usunięte.

## Uwaga dla integracji
Evaluator zgłosił konflikty próbnego scalenia z `origin/rust-port-wip/civ3-claude-20261220` (`engine/src/domain/mod.rs`, `tests/suites/`). Tej próby nie powtarzałem. Raport `15-evaluator-r2.md` zostaje w worktree niezacommitowany (nie jest mój).

ZMIANY/COMMIT: bc764b821a327424f2c110274527366ee42164c2 (poprawki) na `claude-wip/d3-wycinka`; ten raport w osobnym commicie.
BLOKADY: brak technicznych; akceptacja 9 plików renderera poza allowlistą (zarzut 3).
RUNDY: 2/10
NASTĘPNY KROK: orkiestrator rozstrzyga zarzut 3, potem Final Control.
DEPLOY/PUSH: NIE WYKONANO
