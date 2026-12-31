STATUS: PASS
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-TESTY-IGNOROWANE-3D-20261225
GOAL: Ręcznie uruchamiany przebieg CI wykonuje wszystkie testy `#[ignore]` gpu3d i renderera, a strona przebiegu mówi, które działają, które nie i jakie wypisały pomiary.
ZMIANY/COMMIT: poprawki 79cfccc5d49a3207d35f34d18ea0be40dce5024a (baza e1efae258ba9a8e7d55f01b1a151abeccc5d3c19): `.github/workflows/tauri-gpu3d.yml` (1 linia komentarza), `tools/ignorowane-testy-lista.json` (12 linii, same teksty opisów), dodany raport Evaluatora `31-evaluator-r6.md`. Ten raport jest w osobnym commicie. Bez zmian w Rust, Cargo.toml, Cargo.lock i gra/.

## ODPOWIEDZI NA ZARZUTY

1. PRZYJMUJĘ. `tauri-gpu3d.yml:121` brzmi teraz "job ignorowane, up to 360 min, the job timeout)", zgodnie z `timeout-minutes: 360` w jobie `ignorowane`. `actionlint`: exit 0.

2. PRZYJMUJĘ. Wszystkie odnośniki `plik:linia` w liście zastąpione nazwą pliku i funkcji (linie 5-8, 59-60, 80, 148, 164, 167, 200; linie 59-60 poprawione dodatkowo dla spójności). `grep -nE '\.rs:[0-9]' tools/ignorowane-testy-lista.json` nie daje trafień. Nazwy funkcji sprawdzone w źródle: `Gpu::new`, `new_game_move_end_turn_frames`, `init_gpu`, `make_instance`, `try_setup`, `GpuContext::new_headless`, `msaa_env_override`, `sync_antialias`, `thread_main`, `the_end_screen_carries_the_result_of_the_engine`, `Window::new`, `Screen::new`, `Screen::picture`, `measure`. Przy CIV_GPU3D_MSAA dawne "oba w thread_main" było też nieścisłe co do ścieżek: `sync_antialias` wołają również `recovery::recover` (przez `World::sync_antialias`) i testy w `recovery.rs`. Dopisane; wniosek "żaden z 16 testów ich nie woła" bez zmian.

3. PRZYJMUJĘ. T05 uruchomiony bez adaptera (`VK_ICD_FILENAMES=/dev/null WGPU_BACKEND=vulkan`, runner `--uruchom --tylko T05`): OK, real 20.0 s, user 19.9 s, `running 1 test`, `ok. 1 passed`, exit 0. Kontrola dodatnia, T02 w tych samych warunkach: FAIL, kod 101, `NoAdapter("No suitable graphics adapter found; ... vulkan drivers/libraries could not be loaded ...")`. Dopisek w `opis` T05 zmieniony na "potwierdzone przebiegiem bez adaptera".

## TESTY (po poprawkach)
- strażnik `--straznik`: 16 `#[ignore]`, 16 wpisów, exit 0.
- `node --test tools/*.test.mjs tools/i18n/*.test.mjs`: 724 pass, 0 fail, 0 skipped.
- `actionlint`: exit 0.
- `check-new-code-en.mjs --mode error`, bazy 38e8e9e9, 3d6991d6a, 7ba7443d2e: 0 hit, exit 0 (od dwóch pierwszych po 42 ostrzeżenia, nieblokujące).
- `git diff --check` dla tych trzech baz: exit 0.
- rust-testy-po-lint: violations=0; rust-lint-coverage: missing=0, stale=0; cargo-locked-check: 0 naruszeń.
- `git merge-tree` z wip abef54c152 (przed commitem poprawek, HEAD e1efae258b): bez konfliktów.
- Pozostałych 14 testów `#[ignore]` nie uruchamiano ponownie: zmiany to same teksty, przebieg 16/16 OK jest w 31-evaluator-r6.md.
- CARGO_TARGET_DIR usunięty po przebiegu T05/T02.

BLOKADY: brak. Uwaga: ręcznego przebiegu na GitHubie z `testy_ignorowane=true` jeszcze nie było; zgodnie z dopiskiem rundy 2 wykonuje go dział po wypchnięciu gałęzi -fc.
RUNDY: 6/10.
NASTĘPNY KROK: Final Control.
DEPLOY/PUSH: NIE WYKONANO
