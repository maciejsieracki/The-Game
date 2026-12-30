# 15-evaluator-r2 — R-CLAUDE-D5-TESTY-IGNOROWANE-3D-20261225

STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-TESTY-IGNOROWANE-3D-20261225
GOAL: Ręcznie uruchamiany przebieg CI wykonuje wszystkie testy `#[ignore]` gpu3d i renderera, a strona przebiegu mówi, które działają, które nie i jakie wypisały pomiary.

## ZMIANY/COMMIT

Oceniany commit: `18c846a03895fb3b82b54216d642393cf7718bb3` (claude-wip/d5-ignorowane-3d). Zakres diffu liczony względem `e5fad4d3f` (zgodnie z dopiskiem działu w 00-dispatch.md): 9 plików, +1347/−2:

- `.github/workflows/tauri-gpu3d.yml` (paths, input `testy_ignorowane`, grupa concurrency, krok straznika, job `ignorowane`)
- `tools/bramki-przed-push.map.json` (bramki `ignorowane-testy`, `gpu3d-czasy-testy`)
- `tools/ignorowane-testy.mjs`, `tools/ignorowane-testy-lista.json`, `tools/ignorowane-testy.test.mjs` (nowe)
- katalog runu: `00-dispatch.md`, `10-operator-r1.md`, `12-obrona-r1.md`, `14-operator-r2.md`

Allowlista spełniona. Brak zmian w kodzie Rust, Cargo.toml i Cargo.lock. Ocena w świeżym worktree (usunięty po teście). Bez commitów, pushy i zmian w gra/.

## TESTY

Wszystkie wyniki powtórzone własnoręcznie na 18c846a038:

- `node tools/ignorowane-testy.mjs --straznik`: rc 0, „OK: 14 #[ignore] w zrodle, 14 wpisow na liscie”.
- `node --test tools/ignorowane-testy.test.mjs`: 20/20. `node --test tools/gpu3d-czasy.test.mjs`: 22/22. `node --test tools/*.test.mjs tools/i18n/*.test.mjs`: 503/503. `node --test tools/bramki-przed-push.test.mjs`: 65/65.
- `actionlint .github/workflows/tauri-gpu3d.yml`: rc 0. `git diff --check e5fad4d3f 18c846a0`: rc 0.
- `tools/rust-testy-po-lint.mjs`: violations=0. `tools/rust-lint-coverage.mjs`: missing=0, stale=0. `tools/cargo-locked-check.mjs`: naruszeń=0.
- KOD-EN `tools/i18n/check-new-code-en.mjs --mode error --base 38e8e9e9…`: 0 trafień, 24 ostrzeżeń (nieblokujące), rc 0.
- Mutacje G7 (w worktree, przywracane kopią pliku):
  - M1, nowy `#[ignore = "mutacja"]` w `src-tauri/src/gpu3d/mod.rs:1292`: rc 1, nazwany „spoza listy”.
  - M2, usunięty atrybut przy `map_ui_cost_168x120` (`map_ui_tests.rs:622`): rc 1, „T04 … wpis z listy bez #[ignore]”.
  - M3, zmiana nazwy `window_decor_cost_168x120` (`scene.rs:4288`): rc 1, nazwane oba błędy (nowy spoza listy i T05 bez atrybutu).
  - Pusty filtr przez cargo (`running 0 tests`): pokryty testem jednostkowym `ocenWynik`, nieuruchamiany na cargo.
  - Pusty filtr przez `--tylko`: NIEZGODNOŚĆ, patrz finding 1.
- G2, pomiar Evaluatora (świeży worktree, zmienne jak w jobie `ignorowane`, `REQUIRE_GPU=1`, limit 900 s, jeden test na proces, lavapipe `lvp_icd.json`, 4 rdzenie, obciążenie od innych tematów):

| id | test | wynik | real s | user s | uwaga |
|---|---|---|---|---|---|
| T01 | gpu3d::runtime::tests::perf_large_map_frame_times | OK | 97.7 | 142.7 | w kroku czasowanym cargo przekompilował civ-desktop (64 s), patrz finding 3 |
| T02 | gpu3d::runtime::tests::perf_window_frame_handoff | OK | 99.1 | 103.7 | |
| T03 | gpu3d::resize_leak_tests::battle_over_a_drawn_map_changes_free_gpu_resources | OK | 54.2 | 56.0 | |
| T04 | gpu3d::map_ui_tests::map_ui_cost_168x120 | OK | 24.7 | 24.6 | |
| T05 | gpu3d::scene::tests::window_decor_cost_168x120 | OK | 25.2 | 25.0 | |
| T06 | gpu3d::scene::tests::window_overlay_cost_168x120 | OK | 32.5 | 32.1 | |
| T07 | gpu3d::scene::tests::window_unit_owner_cost_168x120 | OK | 38.0 | 37.1 | |
| T08 | gpu3d::siege_tests::perf_bars_to_the_camera | OK | 24.3 | 24.1 | |
| T09 | gpu3d::siege_tests::perf_siege_step_and_frame | OK | 33.9 | 34.3 | |
| T10 | gpu3d::siege_tests::perf_battle_panels | OK | 22.4 | 22.2 | |
| T11 | gpu3d::state_event::tests::perf_refresh_reads_on_the_largest_map | OK | 356.7 | 355.0 | |
| T12 | pick_timing_168x120 (release) | OK | 0.3 | 0.3 | |
| T13 | cost_168x120 (dev) | OK | 5.5 | 5.4 | |
| T14 | cost_168x120_batches (dev, feature gpu) | NIE SPRAWDZONO | - | - | dysk 6 GB przed budową, próg 8 GB |

Wynik Evaluatora: 13 z 14 zielone, bez SKIPPED, bez „running 0 tests”, każdy zielony wynik z wierszami „running 1 test” i „test result: ok. 1 passed; 0 failed”. Logi: `/tmp/claude-0/s/978716030049/scratchpad/eval-r2-out/` (`Txx.stdout.txt`, `Txx.stderr.txt`, `results.jsonl`).

Pozostałe sprawdzenia: spis 11 testów w src-tauri i 3 w renderze potwierdzony grepem na 18c846a0 (rejestr podaje 9 i 3, rejestr jest nieaktualny). Właściciele (D2 dla src-tauri/src/gpu3d/**, D1 dla rust-port/renderer/**) zgodne z ZADANIA-DZIALOW.md. Bramka concurrency na push daje grupę `auto`, a na ręcznym przebiegu z flagą `reczny`.

Sprawdzenie G3 (wykonane przez odczyt API, bez zmian na GitHubie): `gh api repos/maciejsieracki/The-Game/actions/runs?event=workflow_dispatch` pokazuje sukcesy `tauri-windows.yml` na gałęziach spoza main (`rust-port-wip/civ3-claude-20261220`, 2026-12-20; `rust-port-wip/claude-d5-cargo-lock-fc`, 2026-12-23). `origin/main` nie ma żadnego pliku w `.github/workflows`. Wybrany wariant (istniejący plik z wejściem) spełnia G3.

## BLOKADY

- Nie wykonano: G2 dla T14 (dysk spadł z 11 GB do 6 GB w trakcie przebiegu; próg 8 GB z dispatchu). Operator r2 zmierzył T14 na tym samym kodzie (15041d84fb i 18c846a038 różnią się tylko plikami runu): OK, real 0.9 s. Niezależne potwierdzenie wymaga ≥8 GB wolnego miejsca.
- Brak blokad technicznych poza powyższym.

## FINDINGS (defenseNeeded)

1. [G7, G4 — ważne] `tools/ignorowane-testy.mjs:413-420` (main) i `:352-353` (uruchomPrawdziwie): `--tylko <id spoza listy>` daje pusty zestaw testów. Reprodukcja: `node tools/ignorowane-testy.mjs --uruchom --tylko T99` → rc 0, „Wynik: 0 z 0 zielone”, „Niedzialajacych testow: 0.”. Poprawka: gdy po filtrze lista jest pusta, zwrócić rc 2 z komunikatem i dodać test w `tools/ignorowane-testy.test.mjs`. CI nie używa `--tylko`, więc defekt jest ukryty, ale łamie zasadę „pusty filtr czerwieni”.

2. [G4, G2 — ważne przy przerwaniu joba] `.github/workflows/tauri-gpu3d.yml:289` (`timeout-minutes: 360`) i `tools/ignorowane-testy.mjs:415-417`: Step Summary powstaje dopiero po wszystkich testach. Gdy GitHub przerwie job przy 360 min (komentarz przyznaje 450 min w najgorszym przypadku), strona nie zawiera żadnej nazwy niedziałającego testu ani pomiaru. Poprawka: dopisywać wiersz wyniku i pomiary do `$GITHUB_STEP_SUMMARY` po każdym teście (callback w `uruchomWszystkie`), z testem na to. Sama zmiana komentarza nie wystarcza.

3. [G2 — pomiar] `tools/ignorowane-testy.mjs:352-391` (zbuduj i uruchomTest): kompilacja może wpaść w krok czasowany. W przebiegu Evaluatora T01 `T01.stderr.txt` zawiera „Compiling civ-desktop … Finished test profile in 1m 04s” przed „TIME real 97.663 user 142.678”, a libtest podaje „finished in 33.51s”. Real i user T01 są zawyżone o ok. 64 s i 110 s. Operator r2 ma tę samą cechę (T01 85.2/128.4). Poprawka: po `zbuduj` wykonać ponowny `cargo test --no-run` przed startem zegara, albo uruchamiać binarkę wskazaną w `--message-format=json`. Alternatywnie wykryć „Compiling” i oznaczyć wynik w Step Summary.

4. [G1 — spis] `tools/ignorowane-testy-lista.json` (wpisy T01–T14): brak pola plik:linia. Linie na 18c846a0: T01 `runtime.rs:2577`, T02 `runtime.rs:3159`, T03 `resize_leak_tests.rs:648`, T04 `map_ui_tests.rs:622`, T05 `scene.rs:4287`, T06 `scene.rs:4829`, T07 `scene.rs:5204`, T08 `siege_tests.rs:1139`, T09 `siege_tests.rs:1832`, T10 `siege_tests.rs:2606`, T11 `state_event.rs:111`, T12 `pick_terrain_accel.rs:252`, T13 `view_frame_objects.rs:193`, T14 `view_frame_objects.rs:240`. Poprawka: dodać pole `linia` do każdego wpisu i sprawdzać je w `porownaj()`, albo podać tabelę G1 w raporcie.

5. [G5 — nit] `tools/ignorowane-testy.mjs:56` i `:78`: strażnik nie widzi `#[ignore]` w tej samej linii co inny atrybut (`#[test] #[ignore = "x"]`) ani `#[cfg_attr(…, ignore)]` (probe: `znajdzIgnorowane` zwraca []). W repo dziś tych form nie ma (14 trafień, każdy w osobnej linii). Poprawka: dopasowanie tokenowe lub test negatywny z udokumentowanym ograniczeniem.

6. [raport — ważne dla decyzji] `14-operator-r2.md`, STATUS i BLOKADY pkt 1: G3 oznaczone jako DECISION_REQUIRED i „prawdopodobnie 404”. To sprzeczne z dopiskiem działu w `00-dispatch.md` (runda 2) i z odczytem API (patrz wyżej). Poprawka raportu: G3 spełnione, wybrany wariant z plikiem istniejącego workflow i wejściem, polecenie `gh api -X POST repos/maciejsieracki/The-Game/actions/workflows/tauri-gpu3d.yml/dispatches -f ref=… -F 'inputs[testy_ignorowane]=true'`, bez DECISION_REQUIRED.

7. [raport — błędne twierdzenie] `14-operator-r2.md`, sekcja ZMIANY: stub `src-tauri/frontend-v2/dist/index.html` rzekomo wymagany przez build.rs. W świeżym worktree build grupy src-tauri z cechą gpu3d przeszedł (kod 0) bez tego katalogu. Poprawka: skorygować raport, nie opisywać stubu jako wymogu.

8. [raport — brak wymaganego wyniku] `14-operator-r2.md` nie podaje `git merge-tree` z poz. 74 (rust-port-wip/claude-d5-gpu3d-wolne-fc@a0912113f), a dispatch to wymaga. Wynik Evaluatora: `git merge-tree --write-tree 18c846a038 a0912113f`, rc 0, czysto (drzewo 483c60f3…). `a0912113f` jest przodkiem `e5fad4d3f`, więc poz. 74 już jest na wip. Poprawka: dopisać wynik do raportu.

9. [raport — dokładność KOD-EN] `14-operator-r2.md` twierdzi, że 24 ostrzeżenia dotyczą starszych linii. Wszystkie 24 są w nowych plikach tego tematu: `tools/ignorowane-testy.mjs` (14) i `tools/ignorowane-testy.test.mjs` (10), np. `sprawdzListe`, `porownaj`, `ocenWynik`. Bramka nieblokująca. Komentarze są po angielsku, zgodnie z dispatchem. Poprawka: skorygować opis; polskie identyfikatory to nit.

## RUNDY

2/5. Wynik FAIL (techniczny). Finding 1 i 2 dotyczą kodu w zakresie tematu. Findings 3–5 to poprawki kodu i testów. Findings 6–9 to poprawki raportu.

## NASTĘPNY KROK

Operator, runda 3, to samo ID: poprawki 1–5 w `tools/ignorowane-testy.mjs`, `tools/ignorowane-testy.test.mjs`, `tools/ignorowane-testy-lista.json` oraz komentarz/krok w `.github/workflows/tauri-gpu3d.yml` (tylko zakres poprawki), korekta raportu 14-operator-r2 (findings 6–9). Potem Evaluator r3 ponownie zmierzy T14 po zwolnieniu dysku do ≥8 GB i powtórzy mutację z finding 1.

DEPLOY/PUSH: NIE WYKONANO
