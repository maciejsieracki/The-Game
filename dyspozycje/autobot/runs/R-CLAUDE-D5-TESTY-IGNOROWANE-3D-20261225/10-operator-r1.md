# 10-operator-r1 — R-CLAUDE-D5-TESTY-IGNOROWANE-3D-20261225

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-TESTY-IGNOROWANE-3D-20261225
GOAL: Reczny przebieg CI wykonuje wszystkie testy `#[ignore]` gpu3d i renderera; strona przebiegu mowi, ktore dzialaja, ktore nie i jakie wypisaly pomiary.
ZMIANY/COMMIT: gałąź `claude-wip/d5-ignorowane-3d` (worktree `/tmp/claude-0/s/978716030049/scratchpad/wt-ignorowane-3d`), baza 38e8e9e92670a0f6cf8d06c431334b120f4475d9.
- `69b84f572250acefd06296ac40326039497a3af5` — kod, lista, workflow, mapa bramek.
- Commit z tym raportem (SHA w polu `commit` zwrotki) — dokladaja sie wylacznie `tools/ignorowane-testy-lista.json` (poprawka opisu) i ten plik.
- Allowlista: `.github/workflows/tauri-gpu3d.yml`, `tools/bramki-przed-push.map.json`, `tools/ignorowane-testy.mjs`, `tools/ignorowane-testy.test.mjs`, `tools/ignorowane-testy-lista.json`, katalog runu. Bez zmian w kodzie Rust, `Cargo.toml`, `Cargo.lock`, `gra/`. Nowe komentarze po angielsku (KOD-EN: 0 trafien).
- Nie usunieto worktree tematu. Katalog `.target` (4,0 GB) usuniety po bramkach.

## G1 — spis (policzony z zrodla, nie z rejestru)

Rejestr (ZADANIA-DZIALOW poz. 84) podaje 9 + 3 = 12. Zrodlo ma **11** `#[ignore]` w `src-tauri/src/gpu3d` i **3** w `rust-port/renderer/tests`, razem **14**. Rejestr cytuje `runtime.rs:2498`; faktycznie sa to `runtime.rs:2579` (`perf_large_map_frame_times`) i `runtime.rs:3161` (`perf_window_frame_handoff`).

| id | plik:linia | test | powod (z atrybutu) | GPU | profil | zapis | dzial |
|---|---|---|---|---|---|---|---|
| T01 | src-tauri/src/gpu3d/runtime.rs:2579 | perf_large_map_frame_times | measurement (llvmpipe), run on demand | tak | dev | nie | D2 |
| T02 | src-tauri/src/gpu3d/runtime.rs:3161 | perf_window_frame_handoff | measurement (llvmpipe), run on demand | tak (expect) | dev | nie | D2 |
| T03 | src-tauri/src/gpu3d/resize_leak_tests.rs:648 | battle_over_a_drawn_map_changes_free_gpu_resources | slow, run on demand | tak (REQUIRE_GPU) | dev | nie | D2 |
| T04 | src-tauri/src/gpu3d/map_ui_tests.rs:622 | map_ui_cost_168x120 | measurement | nie (CPU) | dev | nie | D2 |
| T05 | src-tauri/src/gpu3d/scene.rs:4287 | window_decor_cost_168x120 | measurement | nie (CPU) | dev | nie | D2 |
| T06 | src-tauri/src/gpu3d/scene.rs:4829 | window_overlay_cost_168x120 | measurement | nie (CPU) | dev | nie | D2 |
| T07 | src-tauri/src/gpu3d/scene.rs:5204 | window_unit_owner_cost_168x120 | measurement | nie (CPU) | dev | nie | D2 |
| T08 | src-tauri/src/gpu3d/siege_tests.rs:1122 | perf_bars_to_the_camera | measurement | nie (CPU) | dev | nie | D2 |
| T09 | src-tauri/src/gpu3d/siege_tests.rs:1815 | perf_siege_step_and_frame | measurement | tak (Screen::new) | dev | nie | D2 |
| T10 | src-tauri/src/gpu3d/siege_tests.rs:2590 | perf_battle_panels | measurement | nie (CPU) | dev | nie | D2 |
| T11 | src-tauri/src/gpu3d/state_event.rs:111 | perf_refresh_reads_on_the_largest_map | measurement, run on demand | nie (CPU) | dev | tak, tylko przy `CIV_STATE_EVENT_DUMP` | D2 |
| T12 | rust-port/renderer/tests/pick_terrain_accel.rs:252 | pick_timing_168x120 | timing, run with --release | nie (CPU) | release (wg komentarza) | nie | D1 |
| T13 | rust-port/renderer/tests/view_frame_objects.rs:193 | cost_168x120 | measurement | nie (CPU) | dev | nie | D1 |
| T14 | rust-port/renderer/tests/view_frame_objects.rs:240 | cost_168x120_batches | measurement (za `cfg(feature = "gpu")`) | nie (CPU) | dev | nie | D1 |

Feature: T01–T11 `--features gpu3d` (modul `gpu3d` za `#[cfg(feature = "gpu3d")]` w `src-tauri/src/lib.rs:13`); T13, T14 `--features gpu`; T12 bez cech. Pliki i zmienne srodowiskowe: `CIV_STATE_EVENT_DUMP` (T11, tylko zapis), `REQUIRE_GPU` (ustawiany przez runner dla kazdego testu).

Korekta w trakcie pracy: pierwsza wersja listy oznaczala T04, T06, T07, T08, T10 jako GPU (na podstawie nazw `Window::new`). Czytanie kodu i przebieg bez adaptera pokazaly, ze to pomiary CPU (`Window::new` / `OverlayWindow::new` nie tworza kontekstu wgpu). Lista poprawiona przed commitem.

## G2 — przebieg lokalny na lavapipe (PRZED i PO)

Srodowisko: adapter `llvmpipe (LLVM 20.1.2, 256 bits)`, backend Vulkan, Mesa 25.2.8 (lavapipe), Rust 1.100.1 (`RUSTUP_TOOLCHAIN`), `--locked`, `CARGO_BUILD_JOBS=2`, `CARGO_INCREMENTAL=0`, `CARGO_PROFILE_{DEV,TEST}_DEBUG=0`, `REQUIRE_GPU=1`. Kazdy test osobno (`cargo test --exact <nazwa> -- --ignored --nocapture --test-threads=1`), limit 900 s na test, wszystkie testy uruchamiane mimo czerwieni. Profil testowy: domyslny dev (opt-level 0). Uwaga: CI ustawia `CARGO_PROFILE_TEST_OPT_LEVEL=1`, wiec liczby lokalne nie sa porownywalne z CI. T12 jest w release, bo jego komentarz tak mowi.

Czasy real / user w sekundach.

| id | test | PRZED wynik | PRZED real / user | PO wynik | PO real / user |
|---|---|---|---|---|---|
| T01 | perf_large_map_frame_times | OK | 32.4 / 32.5 | OK | 33.0 / 33.1 |
| T02 | perf_window_frame_handoff | OK | 655.2 / 656.9 | OK | 575.5 / 581.9 |
| T03 | battle_over_a_drawn_map_changes_free_gpu_resources | OK | 138.9 / 140.0 | OK | 139.3 / 140.8 |
| T04 | map_ui_cost_168x120 | OK | 23.2 / 23.0 | OK | 25.6 / 25.0 |
| T05 | window_decor_cost_168x120 | OK | 20.5 / 20.4 | OK | 25.7 / 24.9 |
| T06 | window_overlay_cost_168x120 | OK | 24.6 / 24.4 | OK | 35.3 / 34.4 |
| T07 | window_unit_owner_cost_168x120 | OK | 50.1 / 49.3 | OK | 54.4 / 52.7 |
| T08 | perf_bars_to_the_camera | OK | 21.1 / 20.9 | OK | 16.1 / 16.0 |
| T09 | perf_siege_step_and_frame | OK | 61.9 / 62.1 | OK | 69.9 / 70.6 |
| T10 | perf_battle_panels | OK | 17.7 / 17.5 | OK | 17.1 / 17.0 |
| T11 | perf_refresh_reads_on_the_largest_map | OK | 410.2 / 406.6 | OK | 361.9 / 360.1 |
| T12 | pick_timing_168x120 (release) | OK | 0.2 / 0.2 | OK | 0.2 / 0.2 |
| T13 | cost_168x120 | OK | 15.1 / 15.0 | OK | 16.2 / 15.9 |
| T14 | cost_168x120_batches | OK | 1.8 / 1.7 | OK | 1.8 / 1.6 |

Wynik: PRZED 14/14 zielone, PO 14/14 zielone, zero linii SKIPPED. Zadnego testu nie uznano za „nie sprawdzono”. Zmiany po PRZED dotycza tylko narzedzi i workflow, nie kodu Rust, wiec wynik PO jest zgodny z PRZED. Dowod adaptera: wyjscie testow zawiera `llvmpipe` (lavapipe), np. T02 wypisuje `adapter: ...`, a testy renderu `render ... name="llvmpipe"`.

Pomiary (bez progow) sa w Step Summary przebiegu (`tools/ignorowane-testy.mjs --uruchom` wypisuje je na stdout). Przykład T01: `| start | Low | legacy | 2.6 | 353.7 | 544 | 544 | 443852 |` (kolumny: kadr, preset, sciezka, CPU batche ms, CPU+GPU klatka ms, ...).

### Kontrola bez adaptera (G4)

Przebieg z `VK_ICD_FILENAMES=/nonexistent WGPU_BACKEND=vulkan` (brak adaptera):
- wynik calego runu: 10 zielonych, 4 czerwone, kazdy czerwony nazwany:
  - T01 `perf_large_map_frame_times`: FAIL, `SKIPPED w wyjsciu (brak adaptera GPU)`;
  - T02 `perf_window_frame_handoff`: FAIL, kod 101 (`expect("adapter")`, `NoAdapter`);
  - T03 `battle_over_a_drawn_map_changes_free_gpu_resources`: FAIL, kod 101 (`REQUIRE_GPU=1`: „GPU adapter required”);
  - T09 `perf_siege_step_and_frame`: FAIL, `SKIPPED`;
- testy CPU (T04–T08, T10–T14) przeszly bez adaptera, co potwierdza kolumne GPU.

Obserwacja srodowiskowa (nie zmieniam): bez `WGPU_BACKEND=vulkan` wgpu przy braku Vulkan przechodzi na GL (llvmpipe przez GL) i T01–T03 padaja na walidacji shadera („WGSL `textureLoad` from depth textures is not supported in GLSL”), a nie na braku adaptera. Job dalej jest czerwony, wiec nie jest to ciche przejscie. W CI lavapipe udostepnia Vulkan (`mesa-vulkan-drivers`), wiec wgpu nie powinien przechodzic na GL; tego nie sprawdzono na runnerze.

## G3 — uruchamianie na zadanie, bez blokowania push

Wybor: nowy job `ignorowane` w istniejacym `.github/workflows/tauri-gpu3d.yml`, z wejsciem `testy_ignorowane` (`workflow_dispatch`, boolean, domyslnie false). Uzasadnienie: plik juz ma `workflow_dispatch` i juz byl uruchamiany w CI (runy 51666097318, 51664312003 wymienione w jego naglowku), wiec GitHub zna workflow i da sie go wywolac z galezi. Nowy plik z samym `workflow_dispatch` nie dalby sie uruchomic przed pierwszym przebiegiem.

Job ma `if: github.event_name == 'workflow_dispatch' && inputs.testy_ignorowane`, wiec nie uruchamia sie przy push ani PR. Gotowe polecenie po wypchnieciu galezi przez wlasciciela (NIE WYKONANO):

```
gh api -X POST repos/maciejsieracki/The-Game/actions/workflows/tauri-gpu3d.yml/dispatches -f ref=claude-wip/d5-ignorowane-3d -F inputs[testy_ignorowane]=true
```

Niesprawdzone na GitHubie: brak push, wiec workflow nie byl uruchomiony. Sprawdzone tylko lokalnie: `actionlint` exit 0, skladnia i gate K2 mapy.

Ograniczenia: grupa `concurrency` w tym pliku ma `cancel-in-progress: true`, wiec push na ta sama galez anuluje trwajacy reczny przebieg. Limit joba 240 min; Step Summary powstaje dopiero na koncu kroku, wiec przy przekroczeniu limitu raportu nie bedzie. `timeout` zabija `cargo`, nie zawsze proces testu; w przebiegach nie zaobserwowano osieroconych procesow.

## G4 — czerwien dla braku adaptera i dla pominiec

- Runner ustawia `REQUIRE_GPU=1` i traktuje kazde `SKIPPED` w wyjsciu jako czerwien (nie tylko `SKIPPED ... no GPU adapter`, bo czesc komunikatow ma inna tresc).
- Zielony test wymaga linii `running 1 test` i `test result: ok. 1 passed; 0 failed`. Filtr bez dopasowania (`running 0 tests`) jest czerwony.
- Kazdy czerwony test jest nazwany w logu (`CZERWONY Txx ...`) i w tabeli Step Summary; jeden czerwony nie przerywa pozostalych (test jednostkowy z wstrzyknietymi bledami + pelny przebieg bez adaptera powyzej).
- Pomiary trafiaja do Step Summary bez progow (w tym pomiary z `eprintln!`).

## G5 — straznik listy

- `tools/ignorowane-testy.mjs --straznik` (bez builda): kazdy `#[ignore]` w `src-tauri/src` i `rust-port/renderer` ma powod (`#[ignore = "..."]`) i wpis na liscie `tools/ignorowane-testy-lista.json`; kazdy wpis ma `#[ignore]` w kodzie.
- Wpiety w job `gpu3d` (kroki po Checkout, Node 22) — uruchamia sie przy push i PR, a takze w nowym jobie `ignorowane`.
- Wpiety w bramki lokalne: bramka `ignorowane-testy` w `tools/bramki-przed-push.map.json` (testy + `--straznik`), regula dla sciezek workflow i zrodel Rust, `workflowy."tauri-gpu3d.yml".lokalne`.

## G7 — mutacje

Na kopii zrodel (bez ruszania worktree, wiec bez przebudowy):
- M1: nowy goly `#[ignore]` bez wpisu na liscie → exit 1; `brak powodu` i `spoza listy`; `T11` wskazany jako wpis bez atrybutu (bo funkcja zmienila nazwe).
- M2: atrybut `#[ignore]` usuniety z testu z lista → exit 1 (`wpis z listy bez #[ignore] w kodzie`).
- M3: `#[ignore]` bez powodu → exit 1.
- Po przywroceniu kopii: `cmp` identyczny, guard zielony.

Na worktree (lista podmieniona na czas jednego przebiegu, potem przywrocona z kopii, `cmp` zgodny):
- M4: pusty filtr (nazwa `cost_168x120_NIEMA`) → FAIL „zero testow uruchomionych (zly filtr)”, job czerwony.

Testy jednostkowe (`tools/ignorowane-testy.test.mjs`): 17/17 zielone, w tym mutacje M1–M4 na danych i test „lista zgodna ze zrodlem”.

## G8 — bramki

- `actionlint .github/workflows/tauri-gpu3d.yml` — exit 0.
- `node --test tools/*.test.mjs tools/i18n/*.test.mjs` — 389/389 zielone.
- `node --test tools/bramki-przed-push.test.mjs` — 63/63 zielone (w tym K2: sciezki workflow, bramki i rozbieznosc `cargo test --locked --features gpu3d`).
- `tools/rust-testy-po-lint.mjs`, `tools/rust-lint-coverage.mjs`, `tools/cargo-locked-check.mjs`, `tools/cargo-lock-wersje.mjs`, `tools/msrv-spojnosc.mjs`, `tools/ignorowane-testy.mjs --straznik` — exit 0 (wraz z ich testami).
- `node tools/i18n/check-new-code-en.mjs --mode error --base 38e8e9e92670a0f6cf8d06c431334b120f4475d9 ...` — exit 0, 0 trafien. 24 ostrzezen (nie blokuja): polskie nazwy funkcji i identyfikatory (`sprawdz`, `wczytaj`, `usun`) oraz komunikaty wypisywane po polsku (`brak`). Komentarze sa po angielsku.
- `git diff --check 38e8e9e9...HEAD` — exit 0.


## Wpis 74 (niescalona gałąź `rust-port-wip/claude-d5-gpu3d-wolne-fc@a0912113f`)

`git merge-tree --write-tree HEAD origin/rust-port-wip/claude-d5-gpu3d-wolne-fc` → **KONFLIKT (content) w `.github/workflows/tauri-gpu3d.yml`**. Obie galezie zmieniaja ten sam plik w sasiednich blokach: naglowek komentarzy, listy `paths:` w `pull_request` i `push` (po `.github/scripts/apt-install.sh`) oraz kroki jobu `gpu3d` po `Checkout`. Nie rozwiazywalem: poza zakresem (allowlista tematu, a kolejnosc scalania to decyzja orkiestratora). Przed pierwszym przebiegiem trzeba wybrac kolejnosc: scalic jedno z drugim i poprawic konflikt w tych trzech blokach.

Wczesniejszy `merge-tree` (z baza przed commitem) byl czysty; konflikt powstaje dopiero po dodaniu zmian w tym pliku.

## Uwagi dla wlascicieli (G6, nie naprawiam)

- Lokalnie wszystkie 14 testow dziala na lavapipe; zadnego testu niedzialajacego nie ma. Testy T01–T03 i T09 wymagaja adaptera (D2, D2, D2, D2), reszta jest CPU.
- Progi w tresci testow (nie wlasciwosc tego tematu, decyzja poza tematem): `pick_timing_168x120` (`rust-port/renderer/tests/pick_terrain_accel.rs:295`) asertuje `avg < 1 ms && p99 < 1 ms` (przechodzi, ale jest progiem czasu); `view_frame_objects.rs` asertuje poprawnosc liczb (`:210`, `:215`, `:260`); `scene.rs:4360` asertuje liczbe dekoracji.
- Pominiecie bez adaptera: w `resize_leak_tests.rs` (`Gpu::new`, linie 215-223) bez `REQUIRE_GPU=1` test wypisuje `SKIPPED` i konczy sie zielono. Runner ustawia `REQUIRE_GPU=1` (assert, czyli czerwien), a guard przebiegu traktuje kazde `SKIPPED` jako czerwien. Zwykly `cargo test` bez tych zabezpieczen moze wiec pokazac zielone przy pominietym tescie.

## Pozostale notatki

- Rejestr: 14 zamiast 12 testow (11 w gpu3d zamiast 9); sprawdzic opis poz. 84 w ZADANIA-DZIALOW.
- Dyspozycja podawala trailer `Co-Authored-By: Claude <noreply@anthropic.com>`; commit ma `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>` zgodnie z instrukcja systemowa dotyczaca atrybucji, ktora ma pierwszenstwo nad tekstem zadania. Linia `Claude-Session` jest ta sama.
- Brak push, merge, PR, zmian w `gra/`, brak uruchomienia natywnej aplikacji Tauri. Worktree tematu zostal.

## RUNDY

1/5 (runda 1, brak FAIL do naprawy; nie zuzyto rund limitu).

## NASTĘPNY KROK

Evaluator galezi `claude-wip/d5-ignorowane-3d` (uwzgledniajac konflikt z poz. 74 jako decyzje orkiestratora o kolejnosci scalania). Po push przez wlasciciela: polecenie `gh api ... dispatches` z sekcji G3.

## DEPLOY/PUSH: NIE WYKONANO
