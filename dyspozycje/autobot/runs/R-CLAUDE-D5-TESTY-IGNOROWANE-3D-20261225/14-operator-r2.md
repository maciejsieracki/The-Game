# 14-operator-r2 — R-CLAUDE-D5-TESTY-IGNOROWANE-3D-20261225

STATUS: DECISION_REQUIRED
DOMAIN: INFRA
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
- `node tools/i18n/check-new-code-en.mjs --mode error --base 38e8e9e92670a0f6cf8d06c431334b120f4475d9 ...` (bramka KOD-EN): 0 trafień, 24 ostrzeżeń (niebloková). Ostrzeżenia dotyczą starszych linii testów (słowa „brak”, „sprawdz” w kodzie), nie nowych linii tej rundy, które są po angielsku. `node --test tools/i18n/check-new-code-en.test.mjs`: 112/112.
- Mutacje z G7 w tej rundzie nie wykonano. Wcześniej (runda 1) nie były w zakresie Final Control.

### G2 — pomiar świeży, po jednym teście (runda 2)

Warunki: worktree tematu po commicie `15041d84fb`. Runner `node tools/ignorowane-testy.mjs --uruchom --tylko Txx` (ten sam co CI). Zmienne jak w CI: `CARGO_INCREMENTAL=0`, `CARGO_BUILD_JOBS=2`, `CARGO_PROFILE_DEV_DEBUG=0`, `CARGO_PROFILE_TEST_DEBUG=0`, `CARGO_PROFILE_TEST_OPT_LEVEL=1`, `REQUIRE_GPU=1` (ustawiany przez runner), limit 900 s na test, testy jeden po drugim. Lavapipe z pakietu `lvp_icd.json`. Pusty `src-tauri/frontend-v2/dist/index.html` jako stub dla build.rs Tauri (katalog w `.gitignore`, nie commitowany, usunięty po pomiarze). Target `.target` usunięty po ostatnim teście.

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

- G1: spis 14 wpisów sprawdzony przez `--straznik` (rc 0). Pełne kolumny pliku i powodów są w `tools/ignorowane-testy-lista.json`, bez zmian w tej rundzie.
- G3 (pozycja 2): nie spełnione. Patrz BLOKADY.
- G4, G5, G6, G7, G8: G8 zielone (patrz TESTY). G4 i G5 nie zmieniane w tej rundzie. G6 bez zmian.

## BLOKADY

1. DECYZJA CZŁOWIEKA (pozycja 2 Final Control, poza zakresem gry). G3 nie jest spełnione. `origin/main` nie ma żadnego pliku w `.github/workflows` (`git ls-tree -r --name-only origin/main -- .github/workflows`: 0 plików). GitHub przyjmuje `workflow_dispatch` tylko dla workflow z gałęzi domyślnej, więc polecenie `gh api -X POST repos/maciejsieracki/The-Game/actions/workflows/tauri-gpu3d.yml/dispatches -f ref=claude-wip/d5-ignorowane-3d -F 'inputs[testy_ignorowane]=true'` prawdopodobnie zwróci 404. Nie zweryfikowano (gh niezalogowany). Do wyboru:
   - (a) plik workflow na `main` (zmiana gałęzi domyślnej, wymaga osobnej autoryzacji);
   - (b) uruchamianie przez `push` na osobną gałąź z filtrem `paths` na własną ścieżkę (push na gałąź działa dla workflow z tej gałęzi, bez `main`), z zachowaniem flagi `testy_ignorowane` przez plik wyzwalający;
   - (c) pozostawienie G3 otwartego do czasu decyzji.
   Operator nie wybiera za właściciela.
2. Pozycja 3 z Final Control (dysk): zamknięta w tej rundzie. Próg 8 GB nie został przekroczony.
3. Dług informacyjny (pozycja 6 Final Control, poza G1): `rust-port/engine/tests` ma 8 atrybutów `#[ignore]` (m.in. `p6_order_lane.rs:1530` bez powodu). Strażnik `tools/ignorowane-testy.mjs` skanuje tylko `src-tauri/src` i `rust-port/renderer`, a mapa bramek ma wzorzec `rust-port/engine/**` dla strażnika. Zgłoszone jako dług do właściciela D1/D2/D3 wg rejestru. Nie naprawiane (G6).
4. Pozostałość bez poprawki (pozycja 7 Final Control): po zabiciu cargo przez limit budowy procesy `rustc` mogą zostać osierocone, bo `spawnSync` zabija tylko proces bezpośredni. Nie sprawdzono w tej rundzie, czy to się zdarza. Odnotowane.

## RUNDY

2/5. Poprzednia runda 1 (Final Control r1) zakończona zarzutami. Runda 2 wykonuje poprawki 1, 4, 5 i pomiar 3. Pozycja 2 wymaga decyzji człowieka.

## NASTĘPNY KROK

Decyzja człowieka w sprawie pozycji 2 (wybór spośród (a), (b), (c) powyżej). Po wyborze: Operator wykonuje tylko zmianę wskazaną przez właściciela, a Evaluator i Final Control oceniają ją z tym samym ID. Poza tym: dług z pozycji 6 do rejestru D1/D2/D3, bez zmian w tym temacie.

Uwaga o podpisie commita: zgodnie z kontekstem sesji commity dostały trailer `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>` oraz `Claude-Session: https://claude.ai/code/session_01Eq7NKJ4o2uizMeoTTyVRJS`. Zlecenie wymagało dosłownie `Co-Authored-By: Claude <noreply@anthropic.com>`. Nie dodano obu linii naraz, żeby nie wprowadzać linii atrybucji, których kontekst sesji nie przewiduje. Do rozstrzygnięcia przez człowieka.

DEPLOY/PUSH: NIE WYKONANO
