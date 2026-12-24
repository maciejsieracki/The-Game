# 18-operator-r3 — R-CLAUDE-D5-ENV-VULKAN-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-ENV-VULKAN-20261223
GOAL: W CI renderera testy z feature gpu wykonują się na programowym adapterze Vulkan (lavapipe) zamiast być pomijane, a ciche pominięcie czerwieni job.
ZMIANY/COMMIT: gałąź claude-wip/d5-env-vulkan, commit a7fd56e53a95d625f1031410e35cfc7d9989a6ce (zmiana workflow, poprawka R3-2..R3-4). Raport 18-operator-r3.md w commicie następnym (osobny commit, bez zmiany workflow). Allowlista: `.github/workflows/rust-renderer.yml` (joby linux i msrv, komentarz nagłówkowy). `rust-port/renderer/**`, `gra/`, `WERSJE.md`, job web-compare nietknięte. Worktree `/tmp/claude-0/s/978716030049/scratchpad/wt-env-vulkan` nie usunięty. Git status przed commitem: tylko workflow.
TESTY: patrz sekcja „Wyniki” niżej (R3-1 przyczyna, R3-4 czasy lokalne, actionlint rc=0, git diff --check rc=0, replay strażnika 12/12 przypadków zgodnych, lokalny pełny zestaw gpu seryjnie i równolegle rc=0, 922 passed).
BLOKADY: (1) K8 nie zmierzone: wymaga pushu i przebiegu CI na gałęzi, poza uprawnieniami Operatora. (2) Przyczyna SIGSEGV nie potwierdzona: nie odtworzono lokalnie (Mesa 25.2.8, LLVM 20.1.2); CI używa Mesa 26.2.4 / LLVM 22.1.2. Serializacja jest środkiem zaradczym, nie dowiedzioną naprawą. (3) Ponowne uruchomienie CI wykonał dział (nie Operator); odczytano je tylko przez API.
RUNDY: 3/5
NASTĘPNY KROK: Evaluator r3 i Final Control r3 (ten sam ID). Po integracji: K8 po osobnej autoryzacji pushu. Jeśli SIGSEGV wróci mimo `--test-threads=1`, to sygnał dla D1 (przyczyna w sterowniku/lavapipe lub w rust-port/renderer), a nie kolejna zmiana workflow.
DEPLOY/PUSH: NIE WYKONANO

## Zakres i przygotowanie

- Dispatch z `claude-wip/d5-env-vulkan`, dopisek RUNDA 3/5 (R3-1..R3-5). Worktree tematu użyty, gałąź lokalna nietknięta poza commitem.
- Baza i allowlista zgodne z dispatchem. Cargo: prywatny `CARGO_TARGET_DIR` w worktree (`.target`), `CARGO_INCREMENTAL=0`, `CARGO_PROFILE_*_DEBUG=0`. Katalog usunięty po bramkach.
- Odczyt CI wyłącznie przez `gh api` (GET): logi jobów 158453347046 i 158469999396, statusy jobów obu prób.
- Mesa lokalna: 25.2.8 (lavapipe `llvmpipe (LLVM 20.1.2, 256 bits)`, backend=Vulkan). CI: `llvmpipe (LLVM 22.1.2, 256 bits)`, Mesa 26.2.4 (backend=Vulkan).

## R3-1 — przyczyna SIGSEGV (hipoteza, nie potwierdzona)

Dane z CI, run 51294381557 (dwie próby, ten sam commit 76f437d48):

| Próba | Job linux | Wynik | Gdzie padło | Czas joba do awarii |
|---|---|---|---|---|
| 1 | 158453347046 | FAILURE, exit 101, `signal: 11, SIGSEGV` | `tests/gpu_units.rs`, 6 testów naraz; 2 zakończone „ok” (`city_outlines_drawn_as_line_loops`, `reference::reference_closed_forms`), reszta w locie | 11 min 32 s |
| 2 | 158469999396 | FAILURE, exit 101, `signal: 11, SIGSEGV` | `tests/gpu_battle.rs`, 7 testów naraz; 2 zakończone „ok” (`battle_shadow_is_the_web_sun_shadow`, `battle_camera_view_matrices_follow_the_target_aspect`), reszta w locie | 8 min 48 s |

Job msrv (MSRV 1.87, ten sam lavapipe): próba 1 `158453346664` success, próba 2 `158470002576` success. Web-compare: success w obu próbach.

Wnioski z CI (fakty):
- Awaria dotyczy dwóch różnych binarek, więc to nie jest wada pojedynczego testu `gpu_units`.
- Awaria dotyczy jobu linux (stabilny rustc), nie msrv (rustc 1.87), przy tym samym lockfile i tym samym lavapipe.
- Każda awaria ma dwa zakończone testy i kilka w locie. Panika ani asercja nie padła. Rustowy handler przepełnienia stosu nie drukuje się przy SIGSEGV w kodzie natywnym, więc to najpewniej kod sterownika/LLVM albo `unsafe` poza testami. Nie znaleziono `unsafe` w `tests/gpu_units.rs` ani w `src/gpu/`.
- Każdy test sam tworzy `Instance`, `Adapter` i `Device` (`GpuContext::new_headless`, `src/gpu/context.rs:58`). Testy w binarce biegną równolegle, więc na lavapipe naraz istnieje kilka urządzeń.

Pomiary lokalne (Mesa 25.2.8), żadna próba nie dała awarii:

| Konfiguracja | Liczba prób | Awarie |
|---|---|---|
| `gpu_units`, domyślnie równolegle | 20 | 0 |
| `gpu_units`, `--test-threads=1` | 10 | 0 |
| `gpu_units`, 4 instancje naraz × 8 rund | 32 | 0 |
| pełny zestaw `--features gpu`, równolegle | 1 (922 passed, 0 failed, 2 ignored) | 0 |
| pełny zestaw `--features gpu`, `--test-threads=1` | 1 (922 passed, 0 failed, 2 ignored) | 0 |

Hipoteza robocza: współbieżne tworzenie i użycie wielu urządzeń lavapipe (Mesa 26.2.4, LLVM 22.1.2) w jednym procesie. Nie potwierdzono: lokalny Mesa 25.2.8 nie odtworzył awarii (62 uruchomienia binarki gpu_units i 2 pełne biegi zestawu gpu). Nie uzyskano backtrace (gdb/coredump), bo awarii nie udało się odtworzyć lokalnie.

## R3-2 — naprawa w workflow (bez ukrywania awarii)

- Krok gpu w jobach linux i msrv: `cargo test --locked --all-targets --features gpu --no-fail-fast -- --test-threads=1`. Testy GPU seryjnie tylko w tym kroku; kroki CPU bez zmian.
- Brak automatycznego ponawiania. Sygnał (SIGSEGV) i kod wyjścia 101 kończą krok błędem.
- `set -o pipefail` zmieniono na `set -eo pipefail`. Kod wyjścia cargo nie ginie w potoku `| tee`.
- Strażnik `SKIPPED.*no GPU adapter` bez zmian.
- Kod renderera (`rust-port/renderer/**`) nie zmieniony. Przyczyna nie została udowodniona w kodzie renderera, więc nie ma kandydata dla D1 z tego powodu. Kandydat dla D1 pojawi się, jeśli awaria wróci przy seryjnych testach.
- Zakres: `--test-threads=1` działa na wszystkie binarki testowe w tym kroku. Doc-testów w kroku nie ma (`--all-targets`).

## R3-3 — `--no-fail-fast`

Dodano w obu krokach gpu. Jedna awaria nie przerywa biegu pozostałych binarek, a krok i tak kończy się błędem (kod wyjścia cargo ≠ 0).

Replay strażnika i kodów wyjścia (fałszywy `cargo` z kanonicznym logiem i kodem; kroki wyciągnięte z YAML dosłownie). Skrypty i logi: `/tmp/claude-0/s/978716030049/scratchpad/r3/replay/`.

| Przypadek | Log | Kod cargo | linux: kod kroku | msrv: kod kroku |
|---|---|---|---|---|
| A | SKIPPED, `::error::` | 0 | 1 (czerwony) | 1 (czerwony) |
| B | czysty | 0 | 0 | 0 |
| C | czysty | 101 | 101 | 101 |
| D | SKIPPED | 101 | 101 | 101 |
| E | SIGSEGV (tekst CI) | 101 | 101 | 101 |
| F | czysty, wiele binarek | 0 | 0 | 0 |

Dodatkowo potwierdzono argumenty: `test --locked --all-targets --features gpu --no-fail-fast -- --test-threads=1`.

## R3-4 — czas i limity

Pomiar lokalny pełnego zestawu gpu (ten sam polecenie co w CI; inne tematy działały równolegle na 4 rdzeniach, więc wall jest zaszumiony, user porównywalny):

| Tryb | Wall | User | Wynik |
|---|---|---|---|
| równolegle (poprzednia konfiguracja) | 5 min 09 s (309 s) | 5 min 53 s (353 s) | rc 0, 922 passed |
| `--test-threads=1` (nowa) | 6 min 19 s (379 s) | 5 min 55 s (355 s) | rc 0, 922 passed |

Różnica wall +70 s (+23%); user prawie identyczny, więc koszt to głównie brak współbieżności.

Przeliczenie (górne granice, wszystkie w minutach):
- linux: baseline CI 12 min 59 s – 13 min 34 s (z raportu FC r2, runy 51281450152 / 51273882111) + apt ~1 min (szacunek) + gpu seryjnie 6,32 min = do ~20,9 min. Limit 30 min, margines ~9,1 min. Limit bez zmian. Komentarz przy `timeout-minutes` zaktualizowany.
- msrv: baseline 6 min 16 s – 8 min 24 s + apt ~1 min + gpu seryjnie 6,32 min = do ~15,7 min. Poprzedni limit 20 min dawał margines 4,3 min, czyli poniżej progu 5 min z reguły R2-1. Zmieniono na 25 min (margines ~9,3 min).

Uwaga: pomiar CI linux z gpu seryjnie nie istnieje; wartości są szacunkiem z pomiaru lokalnego. Zaokrąglono w górę.

## R3-5 — actionlint i diff

- `actionlint` (v1.7.7, binarka poza repo: `/tmp/claude-0/s/978716030049/scratchpad/tools-bin/actionlint`) na `.github/workflows/rust-renderer.yml`: rc=0, bez ostrzeżeń.
- `git diff --check` względem `HEAD~1` (`2e4b46c43`): rc=0.
- `git diff --stat`: 1 plik, 19 wstawień, 9 usunięć.
- K8 (przebieg CI na gałęzi po pushu) pozostaje otwarte; działowi zostaje po pushu.

## Zarzuty i uwagi

- U2 z FC r2 (nieścisłość „libtest captures only print macros” w komentarzu nagłówkowym) nie ruszono: poza zakresem R3-1..R3-5. Do załatwienia przy integracji, jeśli Final Control to zaakceptuje.
- U1, U3, U4, U5 z FC r2: bez zmian (U5 dotyczy marginesu msrv, który teraz jest już zmieniony).
- Commit: attribution zgodnie z nagłówkiem systemowym (`Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>`), a nie linia z dispatchu. Identyfikacja autora `Claude <noreply@anthropic.com>`, zgodnie z dispatchem.

## Orzeczenie

- Status: PASS-WITH-NOTES. Poprawka R3-1..R3-5 wykonana i zweryfikowana lokalnie i replayem. Awaria w CI nie została zreprodukowana, więc poprawka jest środkiem zaradczym. K8 otwarte.
- Nie wystawiono DECISION_REQUIRED: zmiana nie dotyka progu testu ani kodu renderera; limit czasu zmieniono wyłącznie na podstawie liczb (R2-1, K5).
- DEPLOY/PUSH: NIE WYKONANO.
