# 20-obrona-r3 — R-CLAUDE-D5-TESTY-IGNOROWANE-3D-20261225

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-TESTY-IGNOROWANE-3D-20261225
GOAL: Ręcznie uruchamiany przebieg CI wykonuje wszystkie testy `#[ignore]` gpu3d i renderera, a strona przebiegu mówi, które działają, które nie i jakie wypisały pomiary.

Runda 3/5. Baza zarzutów: Evaluator r3 (`15-evaluator-r2.md` i zarzuty 1–5 z dispatchu rundy 3). Stan wejściowy: `d97d58886d`. Obrona zmienia kod i listę; nie pushuje, nie merguje, nie tworzy PR, nie rusza `gra/`, nie uruchamia natywnej aplikacji Tauri.

## ODPOWIEDZI NA ZARZUTY

1. PRZYJMUJĘ — duplikat nazwy `#[ignore]` w jednym pliku jest czerwony. `tools/ignorowane-testy.mjs`, funkcja `porownaj` (linie 184–220): klucz `plik::nazwa` z duplikatem nie nadpisuje już pierwszego wpisu (linie 200–204: `nazwa testu niejednoznaczna w pliku (drugi #[ignore] o tej samej nazwie, pierwszy w linii N)`); dodatkowo liczba `#[ignore]` z nazwą musi być równa liczbie wpisów (linie 218–220). Dowód:
   - mutacja M9 na kopii prawdziwych źródeł, lista bez zmian: nowy `#[ignore = "mutacja M9"] fn window_decor_cost_168x120() {}` przed oryginałem w `scene.rs` (linia 4287). Wynik rc 1: `scene.rs:4290: window_decor_cost_168x120: nazwa testu niejednoznaczna w pliku (drugi #[ignore] o tej samej nazwie, pierwszy w linii 4287)` oraz `liczba #[ignore] z nazwa w zrodle (15) rozni sie od liczby wpisow na liscie (14)`; T06 i T07 dostają czerwień linii (lista nie była przesunięta);
   - ten sam wariant z przesunięciem linii T05–T07 o +3 (scenariusz zarzutu): rc 1, czerwone są `niejednoznaczna` i liczba, a T05 dostaje `linia na liscie 4290, w kodzie 4287`;
   - po przywróceniu kopii: rc 0, `OK: 14 #[ignore] w zrodle, 14 wpisow na liscie, wszystkie z powodem`;
   - testy jednostkowe `node --test tools/ignorowane-testy.test.mjs`: 39/39 zielone, w tym nowe `porownaj: two #[ignore] fns with one name in one file are red, even when the list line matches the second (round-3 objection 1)` i `porownaj: a duplicate name in another file is not a duplicate (keys are file::name)`. Asercje dwóch starych testów (`spoza listy`, `wpis z listy bez #[ignore]`) rozszerzono o linię liczby, bo teraz każdy taki przypadek zgłasza też niezgodność liczby.
   - M9 dopisana do listy G7.

2. PRZYJMUJĘ — wybrano wariant (a): profil `release` dla T04, T05, T06, T07 i T13 w `tools/ignorowane-testy-lista.json` (linie 75, 93, 111, 129, 241). Dokumentacja tych testów podaje `cargo test --release`: `map_ui_tests.rs:619` (T04), `scene.rs:4284` (T05), `scene.rs:4826` (T06), `scene.rs:5201` (T07), `view_frame_objects.rs:191` (T13). Komentarz limitu joba `ignorowane` w `.github/workflows/tauri-gpu3d.yml` (linie 280–289) przeliczono: 5 budów × 3600 s = 300 min, razem co najmniej 510 min; `timeout-minutes: 360` nadal nie gwarantuje najgorszego przypadku, co komentarz mówi wprost.
   - Sprawdzone dokumentacje bez `--release`, więc zostają `dev`: T08 (`siege_tests.rs:1137`, `--ignored --nocapture`), T10 (`siege_tests.rs:2603`), T11 (`state_event.rs:107`), T14 (doc przed `view_frame_objects.rs:240` bez polecenia). Pozostałe `dev` też bez `--release`: T01 (`runtime.rs:2575`), T02 (`runtime.rs:3157`), T03 (`resize_leak_tests.rs:645–646` mówi o „debug build”), T09 (`siege_tests.rs:1829`).
   - T12 jest `release` od początku (powód w `#[ignore]`: `pick_terrain_accel.rs:252`).
   - Pomiar w nowym profilu: T04–T07 i T13 zielone w `release` (tabela w G2 poniżej).

3. PRZYJMUJĘ — poprawna liczba ostrzeżeń KOD-EN to 43: 22 w `tools/ignorowane-testy.mjs` i 21 w `tools/ignorowane-testy.test.mjs`. Pomiar `node tools/i18n/check-new-code-en.mjs --mode error --base 38e8e9e92670a0f6cf8d06c431334b120f4475d9`: rc 0, `0 hit(s); 43 warning(s)` na `2c84f68d1e`, `d97d58886d` i `18a4bea365`. Poprawiono w `18-operator-r3.md` (pozycja KOD-EN oraz pomiar w sekcji TESTY). Liczba 33 była błędna, a poprawka tej rundy nie zmieniła liczby ostrzeżeń.

4. PRZYJMUJĘ — głębsze łańcuchy sprawdzono systematycznie. Lista nie wymaga zmiany. Metoda: wszystkie odczyty zmiennych środowiskowych w `src-tauri/src` (32 miejsca, wszystkie w `gpu3d/` i w `render_payload.rs`), w `rust-port/renderer/src` (0), w `rust-port/engine/src` (1: `rust-port/engine/src/domain/mapgen/rivers_a/profile.rs:40`, `CIV_RIVER_PROFILE`), z funkcją otaczającą i wywołującymi:
   - T03: `REQUIRE_GPU` w `Gpu::new` (`resize_leak_tests.rs:219`), wpisane;
   - T09: `CIV_GPU3D_E2E_DIR` w `picture` (`siege_tests.rs:514`), wołane z `median` (`siege_tests.rs:1854`), wpisane; T09 nie wywołuje innych odczytów;
   - T11: `CIV_STATE_EVENT_DUMP` w `measure` (`state_event.rs:153`), wpisane;
   - T08: `perf_bars_to_the_camera` (`siege_tests.rs:1140`) nie woła `picture`; `picture` z `bars_face_the_camera_through_a_whole_storm` to inny test spoza listy. `srodowisko: []` poprawne;
   - T10: `perf_battle_panels` (`siege_tests.rs:2607`) nie woła `picture`; odczyty `siege_tests.rs:2343/2350` należą do `the_panels_show_what_the_web_counts`, spoza listy. `srodowisko: []` poprawne;
   - T04: `map_ui_cost_168x120` nie woła `the_state_of_main_changes_the_picture` (odczyt `map_ui_tests.rs:351`, spoza listy). `[]` poprawne;
   - T05, T06, T07: odczyty `scene.rs:4426` i `scene.rs:4808` należą do `window_frame_shows_the_decor_and_wonders` i `window_frame_shows_the_map_overlays`, które nie mają wołających (0 wywołań). `[]` poprawne;
   - T01, T02: `msaa_env_override` (`runtime.rs:190`) wołane tylko z `init_gpu` (`runtime.rs:147`, wołane tylko z `thread_main` przez `runtime.rs:1326`) i z `sync_antialias` (`runtime.rs:214`, wołane tylko z `thread_main` przez `runtime.rs:1443`); `thread_main` jest tylko w `spawn` (`runtime.rs:131`), a `spawn` wołane jest z konfiguracji aplikacji (`mod.rs:341`), nie z testów. `[]` poprawne;
   - odczyty produkcyjne w `mod.rs` (`attempt_surface` 423, `accept_input` 518, `try_setup` 660–664) wołane tylko z konfiguracji aplikacji (`mod.rs:619, 652, 734`), nie z testów;
   - `build_ghost.rs:956` (`picture`): wołane tylko z testów `build_ghost.rs` spoza listy;
   - T12, T13, T14: w `rust-port/renderer/src` brak odczytów; pliki `pick_terrain_accel.rs` i `view_frame_objects.rs` też nie czytają zmiennych. `[]` poprawne;
   - `river_profile_hook` (engine) nie ma wołających poza testem `p6_m07a_grow.rs`, więc `CIV_RIVER_PROFILE` nie jest osiągalne z listy.

5. PRZYJMUJĘ — G2 zamknięte w tej rundzie dla wszystkich 14 testów. Każdy uruchomiony osobno przez `node tools/ignorowane-testy.mjs --uruchom --tylko <ID>` na lavapipe (`REQUIRE_GPU=1`), z limitem 900 s. Każdy ma w logu wiersze `running 1 test` i `test result: ok. 1 passed; 0 failed`, bez SKIPPED:

| ID | test | profil | wynik | real s | user s |
|---|---|---|---|---|---|
| T01 | perf_large_map_frame_times | dev | OK | 28.7 | 29.2 |
| T02 | perf_window_frame_handoff | dev | OK | 80.2 | 88.8 |
| T03 | battle_over_a_drawn_map_changes_free_gpu_resources | dev | OK | 49.2 | 51.2 |
| T04 | map_ui_cost_168x120 | release | OK | 20.2 | 20.2 |
| T05 | window_decor_cost_168x120 | release | OK | 20.4 | 20.3 |
| T06 | window_overlay_cost_168x120 | release | OK | 23.9 | 23.9 |
| T07 | window_unit_owner_cost_168x120 | release | OK | 31.6 | 31.1 |
| T08 | perf_bars_to_the_camera | dev | OK | 19.7 | 19.7 |
| T09 | perf_siege_step_and_frame | dev | OK | 30.3 | 31.1 |
| T10 | perf_battle_panels | dev | OK | 21.2 | 21.2 |
| T11 | perf_refresh_reads_on_the_largest_map | dev | OK | 350.6 | 349.9 |
| T12 | pick_timing_168x120 | release | OK | 0.2 | 0.2 |
| T13 | cost_168x120 | release | OK | 4.7 | 4.6 |
| T14 | cost_168x120_batches | dev | OK | 0.8 | 0.7 |

   - Logi (katalog): `/tmp/claude-0/s/978716030049/scratchpad/obrona-r3-logs/` — `t04-release.log`, `T05-release.log`, `T06-release.log`, `T07-release.log`, `T13-release.log` (ta partia), oraz `T01-run.log`, `T02-run.log`, `T03-run.log`, `T08-run.log`, `T09-run.log`, `T10-run.log`, `T11-run.log`, `T12-run.log`, `T14-run.log` (partia `batch2`, postęp w `batch2-progress.txt`).
   - Czasy mierzone przy obciążeniu 0.4–1.7 na 4 rdzeniach (inne tematy równolegle). Czas real/user dotyczy procesu testu; kompilacja jest poza zegarem.
   - Pomiar T04 z Evaluatora r3 (dev, 22.7 s) jest nieaktualny, bo T04 jest teraz w `release`. Pomiary Evaluatora T14 (1.2 s) i moje (0.8 s) są w dev.
   - Ta tabela zastępuje pomiary G2 z `14-operator-r2.md`, które były metodycznie nieważne (kompilacja w czasie pomiaru).

## ZMIANY/COMMIT

- `18a4bea365` — poprawka kodu i listy (4 pliki): `tools/ignorowane-testy.mjs`, `tools/ignorowane-testy.test.mjs`, `tools/ignorowane-testy-lista.json` (profil release dla T04–T07 i T13), `.github/workflows/tauri-gpu3d.yml` (tylko komentarz limitu joba `ignorowane`; `timeout-minutes` i kroki bez zmian).
- Commit tego raportu: ostatni commit gałęzi `claude-wip/d5-ignorowane-3d` (SHA w polu `commit` odpowiedzi strukturalnej). Zawiera `20-obrona-r3.md` i poprawkę liczb KOD-EN w `18-operator-r3.md`.
- Nie dodano plików Evaluatora i Final Control (`11-evaluator-r1.md`, `13-final-control-r1.md`, `15-evaluator-r2.md`): są nieśledzone, cudze, i zostają nietknięte. Użyto `git add` tylko konkretnych plików.

## TESTY

- `node --test tools/ignorowane-testy.test.mjs`: 39/39 zielone (było 37; dodane 2).
- `node --test tools/*.test.mjs tools/i18n/*.test.mjs`: 522/522 zielone, rc 0.
- `node tools/ignorowane-testy.mjs --straznik`: rc 0, `OK: 14 #[ignore] w zrodle, 14 wpisow na liscie, wszystkie z powodem`.
- Mutacje G7 na kopii źródeł (ta runda):
  - M1 (nowy `#[ignore = "mutacja M1"]` poza listą w `mod.rs`): rc 1, `spoza listy`;
  - M2 (zdjęty `#[ignore]` z T11 `state_event.rs:111`): rc 1, `T11: … wpis z listy bez #[ignore] w kodzie`;
  - M3 (`#[ignore]` bez powodu w `view_frame_objects.rs:193`): rc 1, `brak powodu w #[ignore = "..."]`;
  - M9 (duplikat nazwy, opis w odpowiedzi 1): rc 1 w obu wariantach; po przywróceniu rc 0.
  - Pusty filtr przez prawdziwy cargo nie był powtórzony w tej rundzie (wymaga ponownej budowy; klasyfikację pokrywa test jednostkowy `ocenWynik: an empty filter (running 0 tests) is red`).
- `node tools/ignorowane-testy.mjs --uruchom --tylko T99`: rc 2 (pusty filtr nie jest zielony; wcześniej potwierdzone w rundzie 2).
- `actionlint .github/workflows/tauri-gpu3d.yml`: rc 0.
- Strażniki: `rust-testy-po-lint.mjs` rc 0 (jobs=29, violations=0); `rust-lint-coverage.mjs` rc 0 (tests total covered=6 exceptions=1 missing=0 stale=0); `cargo-locked-check.mjs` rc 0 (naruszeń=0).
- `node tools/bramki-przed-push.mjs`: rc 2, wynik NIEPELNY, bo lista zawiera bramki tylko-CI (`frontend-v2-testy-node`, `tauri-gpu3d.yml`) i 190 plików bez bramki kodowej. Bramki tematu są zielone: `ignorowane-testy` ZIELONA, `gpu3d-czasy-testy` ZIELONA. Status NIEPELNY nie wynika z tej zmiany.
- `merge-tree` z pozycją 74 (`a0912113f`): `18a4bea365` + `a0912113f` → drzewo `f5a73d15f9d21cd979793d2e9672fbe59f4bddd7`, rc 0. Dla `2c84f68d1e` drzewo `3b6666623a3c27bc5eb958bd4e9f6681506033fd`, rc 0 (zgodne z rundą 2).
- `git diff --check` (ostatni commit i `38e8e9e9..HEAD` w `tools/`, `.github/`): rc 0.
- KOD-EN: 43 ostrzeżenia, rc 0 (patrz odpowiedź 3).
- `.target` (katalog cargo tematu) usunięto po wszystkich bramkach z cargo; nie ma go w worktree.

## BLOKADY

- Brak blokad technicznych tej rundy.
- G3 (przebieg na GitHubie): nie wykonano. Zgodnie z dopiskiem działu rundy 2, uruchomienie `workflow_dispatch` z `testy_ignorowane=true` wykona dział po wypchnięciu gałęzi `-fc`. To nie jest podstawa FAIL ani DECISION_REQUIRED.
- Atrybucja commitów: dispatch zlecał dosłownie `Co-Authored-By: Claude <noreply@anthropic.com>`. Atrybucja z kontekstu sesji wymaga `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>` i linii `Claude-Session`. Zastosowano linie z kontekstu sesji. Wpis do rozstrzygnięcia przez właściciela, jeśli ma być inaczej.
- `.gitignore` nie zawiera wzorca `.target`: w czasie budowy katalog pojawia się jako nieśledzony w `git status`. Nie dodawano go do commitu. To obserwacja, nie zmiana w tym temacie.
- Pozostają z rundy 2 bez zmian: dług `rust-port/engine/tests` (pozycja 6 Final Control, poza G1 i G6), osierocone `rustc` po limicie budowy (pozycja 7, nie sprawdzono w tej rundzie).

## RUNDY

3/5. Odpowiedzi 1–5 wykonane; poprawki 1–2 w kodzie, 3 w raporcie, 4 weryfikacja pogłębiona bez zmiany listy, 5 pomiary wszystkich 14 testów.

## NASTĘPNY KROK

Evaluator, runda 3, to samo ID: sprawdzić commit `18a4bea365` (kod, lista, komentarz workflow) i commit raportu (ostatni w gałęzi). Zweryfikować M9 w wariancie bez przesunięcia listy i z przesunięciem (`/tmp/claude-0/s/978716030049/scratchpad/obrona-r3-logs/` zawiera wyjścia, ale kopie źródeł usunięto). Sprawdzić wiersze dowodu w logach G2. Po zielonym werdykcie: Final Control; READY_FOR_DEPLOY dopiero po integracji orkiestratora.

DEPLOY/PUSH: NIE WYKONANO
