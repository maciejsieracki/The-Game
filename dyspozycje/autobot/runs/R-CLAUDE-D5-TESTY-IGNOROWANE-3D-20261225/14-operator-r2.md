# 14-operator-r2 — R-CLAUDE-D5-TESTY-IGNOROWANE-3D-20261225

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
KOREKTA (runda 3, 18-operator-r3.md): G3 nie jest DECISION_REQUIRED, tylko spełnione wariantem z istniejącym plikiem workflow (zarzut 6 Evaluatora r2). Wpisy o merge-tree, KOD-EN, stubie i tabeli G1 poprawiono poniżej.
TEMAT: R-CLAUDE-D5-TESTY-IGNOROWANE-3D-20261225
GOAL: Ręcznie uruchamiany przebieg CI wykonuje wszystkie testy `#[ignore]` gpu3d i renderera, a strona przebiegu mówi, które działają, które nie i jakie wypisały pomiary.

## Zakres tej rundy

Poprawki z listy Final Control r1 (pozycje 1, 4, 5), pomiar G2 (pozycja 3) i ocena pozycji 2 (decyzja człowieka) oraz 6 i 7 (informacyjne). Pozycja 2 nie jest poprawiana przez Operatora. Pozostaje otwarta jako decyzja człowieka.

## ZMIANY/COMMIT

- Commit poprawki: `15041d84fb` (gałąź `claude-wip/d5-ignorowane-3d`, bazowy `08fe7fd55a`).
  - `.github/workflows/tauri-gpu3d.yml` (allowlista: tylko komentarze, bez zmiany wartości):
    - Pozycja 1: komentarz przy `timeout-minutes: 360` podaje sumę najgorszego przypadku. 14 testów × 900 s = 210 min. 4 budowy × 3600 s = 240 min, po jednej na grupę `grupaBudowy` (src-tauri gpu3d lib dev; renderer pick_terrain_accel release; renderer view_frame_objects dev; renderer view_frame_objects dev z feature gpu). Do tego apt, instalacja Rust i checkout bez limitu. Razem 450 min lub więcej, więc 360 nie gwarantuje najgorszego przypadku. Step Summary powstaje dopiero na końcu kroku (`main()` w `tools/ignorowane-testy.mjs`), więc przerwany przebieg go traci. Wybrano wariant „komentarz”, bez zmiany kodu zapisu summary.
    - Pozycja 5: komentarz grupy `concurrency` mówi, że dwa ręczne przebiegi z flagą anulują się nawzajem (grupa `reczny`, `cancel-in-progress: true`).
  - `tools/ignorowane-testy.mjs` (pozycja 4): `ocenWynik` przyjmuje `real`. Kod 137 (SIGKILL po `timeout --kill-after=30`) daje TIMEOUT, gdy `real >= limitSekund`, z przyczyną `limit N s`. Wcześniej dawał FAIL „kod wyjscia 137”. Krótki 137 (np. OOM) pozostaje FAIL.
  - `tools/ignorowane-testy.test.mjs`: nowy test dla 137 (po limicie → TIMEOUT; przed limitem → FAIL „kod wyjscia 137”; bez czasu → FAIL).
- Przed commitem poprawki nie dodano żadnych plików poza powyższymi (`git add` konkretnych plików). Plik `11-evaluator-r1.md` pozostaje nieśledzony i nie jest częścią tego commita.
- Commit tego raportu: zob. pole `commit` w odpowiedzi strukturalnej (raport dodany osobnym commitem po poprawce).

## TESTY

- `node --test tools/ignorowane-testy.test.mjs`: 20/20 zielone (w tym nowy test 137).
- `node --test tools/*.test.mjs tools/i18n/*.test.mjs`: 503/503 zielone.
- `node tools/ignorowane-testy.mjs --straznik`: rc 0, „OK: 14 #[ignore] w zrodle, 14 wpisow na liscie, wszystkie z powodem”.
- `actionlint .github/workflows/tauri-gpu3d.yml`: rc 0.
- `git diff --check`: rc 0.
- `tools/rust-testy-po-lint.mjs`: violations=0. `tools/rust-lint-coverage.mjs`: missing=0, stale=0. `tools/cargo-locked-check.mjs`: naruszeń=0.
- `node --test tools/bramki-przed-push.test.mjs`: 65/65 zielone.
- `node tools/i18n/check-new-code-en.mjs --mode error --base 38e8e9e92670a0f6cf8d06c431334b120f4475d9 ...` (bramka KOD-EN): 0 trafień, 33 ostrzeżenia (niebloková): 19 w `tools/ignorowane-testy.mjs` i 14 w `tools/ignorowane-testy.test.mjs` (korekta: wcześniej podane 24 było błędne, zarzut 9). Wszystkie są w nowych plikach tego tematu, na polskich identyfikatorach i literałach komunikatów (`sprawdz`, `brak`, `wczytaj`); komentarze są po angielsku. `node --test tools/i18n/check-new-code-en.test.mjs`: 112/112.
- `git merge-tree --write-tree` z pozycją 74 (`rust-port-wip/claude-d5-gpu3d-wolne-fc@a0912113f`), zarzut 8: `18c846a038` + `a0912113f` = drzewo `483c60f397267c2dc2f9dd8bbf597347c2b66034` (rc 0, bez konfliktu); `57b592d35a` + `a0912113f` = drzewo `47b0d01063209c155fe693cfbc5aa04a0cf994e0` (rc 0, bez konfliktu). `a0912113f` jest przodkiem `e5fad4d3f`, więc pozycja 74 już jest na gałęzi.
- Mutacje z G7 w tej rundzie nie wykonano. Wcześniej (runda 1) nie były w zakresie Final Control.

### G2 — pomiar świeży, po jednym teście (runda 2)

Warunki: worktree tematu po commicie `15041d84fb`. Runner `node tools/ignorowane-testy.mjs --uruchom --tylko Txx` (ten sam co CI). Zmienne jak w CI: `CARGO_INCREMENTAL=0`, `CARGO_BUILD_JOBS=2`, `CARGO_PROFILE_DEV_DEBUG=0`, `CARGO_PROFILE_TEST_DEBUG=0`, `CARGO_PROFILE_TEST_OPT_LEVEL=1`, `REQUIRE_GPU=1` (ustawiany przez runner), limit 900 s na test, testy jeden po drugim. Lavapipe z pakietu `lvp_icd.json`. Pusty `src-tauri/frontend-v2/dist/index.html` jako stub dla build.rs Tauri (katalog w `.gitignore`, nie commitowany, usunięty po pomiarze). Target `.target` usunięty po ostatnim teście. Stub `src-tauri/frontend-v2/dist/index.html` użyty w tym pomiarze nie był wymagany: build grupy src-tauri z cechą gpu3d przechodzi bez niego (zarzut 7 Evaluatora r2; zdanie „stub wymagany przez build.rs” jest błędne).

Dysk (`df /`): start 16 GB wolne. Przed T01, T12, T13, T14 powyżej progu 8 GB (12 GB przed T12–T14). Po sprzątaniu 14 GB. Pozycja 3 z Final Control: próg nie został przekroczony w tym przebiegu.

| id | test | grupa budowy | wynik | real s | user s |
|---|---|---|---|---|---|
| T01 | gpu3d::runtime::tests::perf_large_map_frame_times | src-tauri gpu3d lib dev | OK | 85.2 | 128.4 |
| T02 | gpu3d::runtime::tests::perf_window_frame_handoff | src-tauri gpu3d lib dev | OK | 85.3 | 92.4 |
| T03 | gpu3d::resize_leak_tests::battle_over_a_drawn_map_changes_free_gpu_resources | src-tauri gpu3d lib dev | OK | 49.1 | 50.3 |
| T04 | gpu3d::map_ui_tests::map_ui_cost_168x120 | src-tauri gpu3d lib dev | OK | 22.4 | 22.3 |
| T05 | gpu3d::scene::tests::window_decor_cost_168x120 | src-tauri gpu3d lib dev | OK | 22.1 | 22.0 |
| T06 | gpu3d::scene::tests::window_overlay_cost_168x120 | src-tauri gpu3d lib dev | OK | 22.5 | 22.4 |
| T07 | gpu3d::scene::tests::window_unit_owner_cost_168x120 | src-tauri gpu3d lib dev | OK | 34.3 | 33.4 |
| T08 | gpu3d::siege_tests::perf_bars_to_the_camera | src-tauri gpu3d lib dev | OK | 21.4 | 21.1 |
| T09 | gpu3d::siege_tests::perf_siege_step_and_frame | src-tauri gpu3d lib dev | OK | 37.8 | 37.3 |
| T10 | gpu3d::siege_tests::perf_battle_panels | src-tauri gpu3d lib dev | OK | 25.1 | 24.9 |
| T11 | gpu3d::state_event::tests::perf_refresh_reads_on_the_largest_map | src-tauri gpu3d lib dev | OK | 350.5 | 348.3 |
| T12 | pick_timing_168x120 | renderer pick_terrain_accel release | OK | 0.3 | 0.3 |
| T13 | cost_168x120 | renderer view_frame_objects dev | OK | 6.0 | 5.8 |
| T14 | cost_168x120_batches | renderer view_frame_objects dev z gpu | OK | 0.9 | 0.7 |

Wynik: 14 z 14 zielone, 0 niedziałających, 0 SKIPPED, 0 przebiegów z „running 0 tests”. Zielony wynik każdego testu pochodzi z runnera, który wymaga w stdout „running 1 test” i „test result: ok. 1 passed; 0 failed”. Sumy: real ≈ 761 s, user ≈ 808 s, bez budów (budowy poza tabelą, w czasie pierwszego testu każdej grupy).

Uwaga o porównywalności: pomiary wykonano na 4 rdzeniach, przy możliwym obciążeniu od innych tematów, których nie kontrolowałem. Różnice w stosunku do przebiegu Evaluatora r1 (T01 107.6 s, T11 504.9 s) są w tej samej skali i mogą wynikać z obciążenia. Czasy traktować jako orientacyjne. Wynik OK nie zależy od czasu.

### Pozostałe bramki G-i

- G1: spis 14 wpisów sprawdzony przez `--straznik` (rc 0). Tabela poniżej jest zgodna z `tools/ignorowane-testy-lista.json` po poprawkach 1–2 (runda 3): pole `srodowisko` (zmienne i pliki) dodane do wszystkich 14 wpisów, `zapisuje` T09 poprawione, `linia` zweryfikowane przez strażnik.
- G3 (pozycja 2): spełnione. Wybrany wariant: istniejący plik `.github/workflows/tauri-gpu3d.yml` z `workflow_dispatch` i wejściem `testy_ignorowane` (zarzut 6). Patrz BLOKADY pkt 1.

#### Tabela G1 (zgodna z listą po poprawkach 1–2)

| id | plik:linia | funkcja | crate | feature | cel | profil | GPU | zapisuje | srodowisko | powod | dzial |
|---|---|---|---|---|---|---|---|---|---|---|---|
| T01 | src-tauri/src/gpu3d/runtime.rs:2577 | perf_large_map_frame_times | src-tauri | gpu3d | lib | dev | tak | nie | - | measurement (llvmpipe), run on demand | D2 |
| T02 | src-tauri/src/gpu3d/runtime.rs:3159 | perf_window_frame_handoff | src-tauri | gpu3d | lib | dev | tak | nie | - | measurement (llvmpipe), run on demand | D2 |
| T03 | src-tauri/src/gpu3d/resize_leak_tests.rs:648 | battle_over_a_drawn_map_changes_free_gpu_resources | src-tauri | gpu3d | lib | dev | tak | nie | REQUIRE_GPU (odczyt w Gpu::new, resize_leak_tests.rs:219) | slow, run on demand | D2 |
| T04 | src-tauri/src/gpu3d/map_ui_tests.rs:622 | map_ui_cost_168x120 | src-tauri | gpu3d | lib | dev | nie | nie | - | measurement | D2 |
| T05 | src-tauri/src/gpu3d/scene.rs:4287 | window_decor_cost_168x120 | src-tauri | gpu3d | lib | dev | nie | nie | - | measurement | D2 |
| T06 | src-tauri/src/gpu3d/scene.rs:4829 | window_overlay_cost_168x120 | src-tauri | gpu3d | lib | dev | nie | nie | - | measurement | D2 |
| T07 | src-tauri/src/gpu3d/scene.rs:5204 | window_unit_owner_cost_168x120 | src-tauri | gpu3d | lib | dev | nie | nie | - | measurement | D2 |
| T08 | src-tauri/src/gpu3d/siege_tests.rs:1139 | perf_bars_to_the_camera | src-tauri | gpu3d | lib | dev | nie | nie | - | measurement | D2 |
| T09 | src-tauri/src/gpu3d/siege_tests.rs:1832 | perf_siege_step_and_frame | src-tauri | gpu3d | lib | dev | tak | tak, tylko gdy ustawiono CIV_GPU3D_E2E_DIR (siege-perf.png) | CIV_GPU3D_E2E_DIR (zapis siege-perf.png, siege_tests.rs:514) | measurement | D2 |
| T10 | src-tauri/src/gpu3d/siege_tests.rs:2606 | perf_battle_panels | src-tauri | gpu3d | lib | dev | nie | nie | - | measurement | D2 |
| T11 | src-tauri/src/gpu3d/state_event.rs:111 | perf_refresh_reads_on_the_largest_map | src-tauri | gpu3d | lib | dev | nie | tak, tylko gdy ustawiono CIV_STATE_EVENT_DUMP (state.json, render.json) | CIV_STATE_EVENT_DUMP (zapis state.json, render.json, state_event.rs:153) | measurement, run on demand | D2 |
| T12 | rust-port/renderer/tests/pick_terrain_accel.rs:252 | pick_timing_168x120 | rust-port/renderer | - | test:pick_terrain_accel | release | nie | nie | - | timing, run with --release --ignored --nocapture | D1 |
| T13 | rust-port/renderer/tests/view_frame_objects.rs:193 | cost_168x120 | rust-port/renderer | - | test:view_frame_objects | dev | nie | nie | - | measurement | D1 |
| T14 | rust-port/renderer/tests/view_frame_objects.rs:240 | cost_168x120_batches | rust-port/renderer | gpu | test:view_frame_objects | dev | nie | nie | - | measurement | D1 |

Wspólne dla wszystkich: `REQUIRE_GPU=1` (ustawia runner). `CIV_GPU3D_MSAA` nie jest czytany przez żaden z 14 testów (odczyt tylko w `init_gpu`/`sync_antialias`, wołanych z `thread_main`, runtime.rs:1312, którego testy nie wołają). T02 wywołuje `world.render` (runtime.rs:3184), bez odczytu zmiennych.
- G4, G5, G6, G7, G8: G8 zielone (patrz TESTY). G4 i G5 nie zmieniane w tej rundzie. G6 bez zmian.

## BLOKADY

1. G3 spełnione (pozycja 2 Final Control r1; zarzut 6 Evaluatora r2; nie jest to DECISION_REQUIRED). `origin/main` nie ma plików w `.github/workflows`, ale GitHub zna workflow po jego pierwszym przebiegu, a `tauri-gpu3d.yml` ma już przebiegi (stan active). Dowód z odczytu API przez Evaluatora r2: `gh api repos/maciejsieracki/The-Game/actions/runs?event=workflow_dispatch` pokazuje sukcesy `tauri-windows.yml` na gałęziach spoza main (`rust-port-wip/civ3-claude-20261220`, `rust-port-wip/claude-d5-cargo-lock-fc`). Wybrany wariant: istniejący plik `.github/workflows/tauri-gpu3d.yml` z `workflow_dispatch` i wejściem `testy_ignorowane` (wiersze 111–113), job `ignorowane` tylko dla `workflow_dispatch && inputs.testy_ignorowane` (wiersz 278). Polecenie ręcznego uruchomienia, do wykonania przez dział po wypchnięciu gałęzi `-fc` (Operator nie pushuje): `gh api -X POST repos/maciejsieracki/The-Game/actions/workflows/tauri-gpu3d.yml/dispatches -f ref=<wypchnięta gałąź -fc> -F 'inputs[testy_ignorowane]=true'`. Brak przebiegu na GitHubie nie jest podstawą FAIL ani DECISION_REQUIRED, tylko uwagą (dopisek działu, runda 2).
2. Pozycja 3 z Final Control (dysk): zamknięta w tej rundzie. Próg 8 GB nie został przekroczony.
3. Dług informacyjny (pozycja 6 Final Control, poza G1): `rust-port/engine/tests` ma 8 atrybutów `#[ignore]` (m.in. `p6_order_lane.rs:1530` bez powodu). Strażnik `tools/ignorowane-testy.mjs` skanuje tylko `src-tauri/src` i `rust-port/renderer`, a mapa bramek ma wzorzec `rust-port/engine/**` dla strażnika. Zgłoszone jako dług do właściciela D1/D2/D3 wg rejestru. Nie naprawiane (G6).
4. Pozostałość bez poprawki (pozycja 7 Final Control): po zabiciu cargo przez limit budowy procesy `rustc` mogą zostać osierocone, bo `spawnSync` zabija tylko proces bezpośredni. Nie sprawdzono w tej rundzie, czy to się zdarza. Odnotowane.

## RUNDY

2/5. Poprzednia runda 1 (Final Control r1) zakończona zarzutami. Runda 2 wykonuje poprawki 1, 4, 5 i pomiar 3. Pozycja 2 wymaga decyzji człowieka.

## NASTĘPNY KROK

G3 nie wymaga już decyzji człowieka (korekta). Dalsze kroki: runda 3 (`18-operator-r3.md`), a po niej Evaluator i Final Control. Dług z pozycji 6 do rejestru D1/D2/D3, bez zmian w tym temacie.

Uwaga o podpisie commita: zgodnie z kontekstem sesji commity dostały trailer `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>` oraz `Claude-Session: https://claude.ai/code/session_01Eq7NKJ4o2uizMeoTTyVRJS`. Zlecenie wymagało dosłownie `Co-Authored-By: Claude <noreply@anthropic.com>`. Nie dodano obu linii naraz, żeby nie wprowadzać linii atrybucji, których kontekst sesji nie przewiduje. Do rozstrzygnięcia przez człowieka.

DEPLOY/PUSH: NIE WYKONANO
