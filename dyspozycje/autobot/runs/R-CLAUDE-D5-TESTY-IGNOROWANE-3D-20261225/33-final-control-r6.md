STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-TESTY-IGNOROWANE-3D-20261225
GOAL: Ręcznie uruchamiany przebieg CI wykonuje wszystkie testy `#[ignore]` gpu3d i renderera, a strona przebiegu mówi, które działają, które nie i jakie wypisały pomiary.
ZMIANY/COMMIT: oceniany d0bdd229d90f87119f1aac7dd46e17d6756bd4d8 (claude-wip/d5-ignorowane-3d). Final Control nie poprawiał kodu i nie commitował. Merge-base z `origin/rust-port-wip/civ3-claude-20261220`: 3d6991d6ae4f96140a1916f33f8fe903848aeea1. Diff od merge-base to 29 plików: `.github/workflows/tauri-gpu3d.yml`, `tools/` (mapa bramek, lista, strażnik, testy), katalog runu. Zakres mieści się w allowliście; zero zmian w gra/, kodzie Rust, Cargo.toml, Cargo.lock.

## Orzeczenia per zarzut

1. ODDAL (zarzut był zasadny, wada usunięta w 79cfccc5d4, nic więcej do zrobienia). Komentarz concurrency w `tauri-gpu3d.yml:121` mówi "up to 360 min, the job timeout", a job `ignorowane` ma `timeout-minutes: 360` (wiersz 291). actionlint exit 0.
2. ODDAL (jak wyżej). `grep -nE '\.rs:[0-9]'` na `tools/ignorowane-testy-lista.json` nie ma trafień (rc=1). Przywołane funkcje istnieją: `Gpu::new` (resize_leak_tests.rs), `new_game_move_end_turn_frames`, `init_gpu`, `make_instance`, `try_setup`, `GpuContext::new_headless`, `msaa_env_override`, `sync_antialias`, `thread_main`, `open_gpu`, `recovery::recover`, `Window::new`, `Screen::new`, `Screen::picture`, `measure`, `the_end_screen_carries_the_result_of_the_engine`. Strażnik exit 0. Teza, że `sync_antialias` wołają też `recovery::recover` i testy w recovery.rs, jest prawdziwa (recovery.rs:184 i :402). Drobna nieścisłość w nowym zdaniu opisana w uwadze U-1.
3. ODDAL (jak wyżej). Z `VK_ICD_FILENAMES=/dev/null WGPU_BACKEND=vulkan`: T05 OK, `running 1 test`, `ok. 1 passed`, 21.1 s (user 20.9). Kontrolny T02 w tych samych warunkach: FAIL, kod 101, `NoAdapter`, runner exit 1. Opis T05 ma "potwierdzone przebiegiem bez adaptera". Tak samo potwierdziłem pozostałe wpisy z tym dopiskiem: T04, T06, T07, T08, T10, T15, T16 (wszystkie OK, `ok. 1 passed`).

## Kryteria końca (pomiar na d0bdd229d9)

Środowisko: lavapipe (Mesa 25.2.8), Rust 1.100.1, Node 22.22, `CARGO_BUILD_JOBS=2`, `CARGO_INCREMENTAL=0`, debuginfo wyłączone, `CARGO_PROFILE_TEST_OPT_LEVEL=1` (jak w jobie).

| kryterium | pomiar (polecenie i wynik) | wynik |
|---|---|---|
| G1 spis wszystkich `#[ignore]` | `git grep -E '^\s*#\[ignore' 38e8e9e9` w src-tauri i renderer: 14 (rejestr mówił 9+3). Na d0bdd229d9: 16, lista ma 16 wpisów z polami klucza, powodem, gpu, profilem, środowiskiem i zapisem. Spis z plik:linia na bazie jest w 10-operator-r1.md | spełnione |
| G2 każdy test uruchomiony na lavapipe z limitem i pomiarem | `node tools/ignorowane-testy.mjs --uruchom`: "Wynik: 16 z 16 zielone", EXIT 0, limit 900 s na test. Czasy w tabeli niżej | spełnione |
| G3 job tylko na żądanie, wybór uzasadniony, polecenie `gh api` | `workflow_dispatch.inputs.testy_ignorowane` (default false), job z `if: github.event_name == 'workflow_dispatch' && inputs.testy_ignorowane`, osobna grupa concurrency; uzasadnienie i polecenie w 14-operator-r2.md:93 i 00-dispatch.md (runda 2) | spełnione (z pliku; przebieg na GitHubie niżej) |
| G4 brak adaptera, pominięcie, zero testów czerwienią; jeden padnięty nie zatrzymuje reszty; pomiary w Step Summary bez progów | T02 bez adaptera: FAIL, exit 1; `ocenWynik` dla "running 0 tests" i "SKIPPED" daje FAIL; test `uruchomWszystkie: one failing test does not stop the others` w zielonym zestawie; runner dopisuje do `GITHUB_STEP_SUMMARY` sekcję każdego testu i listę czerwonych (kod `main`, `sekcjaTestu`, `podsumowanieKoncowe`) | spełnione |
| G5 strażnik Node w istniejącym jobie i bramkach lokalnych, powód wymagany | `--straznik` OK; krok w istniejącym jobie (tauri-gpu3d.yml:176), bramka `ignorowane-testy` w mapie; goły `#[ignore]` daje rc=1 "brak powodu" | spełnione |
| G6 niedziałające nie naprawiane ani usuwane, lista z działem | niedziałających 0 z 16; brak zmian w kodzie Rust; każdy wpis ma `dzial` | spełnione |
| G7 mutacje czerwone | na kopii źródeł: nowy `#[ignore]` rc=1; usunięty atrybut testu z listy rc=1; `--tylko T99` i `--tylko` bez id rc=2; "running 0 tests" FAIL | spełnione |
| G8 bramki zielone | actionlint exit 0; `node --test tools/*.test.mjs tools/i18n/*.test.mjs` 724/724; rust-testy-po-lint, rust-lint-coverage, cargo-locked-check exit 0; `bramki-przed-push.test.mjs` 66/66 (w tym K2); KOD-EN `--base 38e8e9e9` 0 hit, 42 ostrzeżenia, exit 0; `git diff --check` exit 0 | spełnione |
| R1 przesunięcie linii nie czerwieni; reszta nadal czerwona | dwie linie wstawione nad testem: rc=0; nowy spoza listy, brak testu, brak powodu, zdublowana nazwa: rc=1 | spełnione |
| R2 `linia` usunięta lub informacyjna, czytelnicy zgodni | lista nie ma pola `linia`; strażnik i runner go z listy nie czytają; testy zielone | spełnione |
| R3 test przesunięcia i mutacje | pomiary jak w R1 i G7; test `a new #[ignore] added above a listed test is still red` w zielonym zestawie | spełnione |
| R4 bramki G8 na bieżącym wip | próbne scalenie z wip 154586494c (commit bez refa, worktree usunięty): 724/724, actionlint, trzy strażniki, KOD-EN 0 hit, diff --check, strażnik ignorowanych exit 0 | spełnione |
| U1 każdy nowy `#[ignore]` na liście | T15 `window_list_cost_168x120`, T16 `perf_battle_layer`, dział D2; 16 w źródle = 16 na liście, także po scaleniu z 154586494c | spełnione |
| U2 dopisane testy uruchomione osobno | w pełnym przebiegu runnera (osobny proces na test): T15 OK 26.7 s (user 26.4), T16 OK 33.0 s (user 32.9) | spełnione |
| U3 strażnik, node --test, actionlint, KOD-EN, diff --check | jak w G8; KOD-EN `--base 3d6991d6a` 0 hit, exit 0 | spełnione |
| U4 komunikat mówi, co dopisać | mutacja: "#[ignore] spoza listy tools/ignorowane-testy-lista.json. Dopisz wpis do tablicy "testy" w tym pliku, pola: id, crate, plik, funkcja, ... opis" | spełnione |

Kryterium niemierzalne tutaj: faktyczny przebieg `workflow_dispatch` na GitHubie (część G3 i strona przebiegu z GOAL). Gałąź nie jest wypchnięta, a etap nie pushuje. Zgodnie z dopiskiem rundy 2 wykonuje to dział po wypchnięciu gałęzi -fc, przed zgłoszeniem do integracji; nie jest to podstawa FAIL.

## Czasy przebiegu G2 (real / user, s)

| id | wynik | real | user |
|---|---|---|---|
| T01 | OK | 29.9 | 30.1 |
| T02 | OK | 72.9 | 83.7 |
| T03 | OK | 48.5 | 49.4 |
| T04 | OK | 19.1 | 19.0 |
| T05 | OK | 22.4 | 22.2 |
| T06 | OK | 19.7 | 19.6 |
| T07 | OK | 21.0 | 20.8 |
| T08 | OK | 22.2 | 22.1 |
| T09 | OK | 39.6 | 41.1 |
| T10 | OK | 26.9 | 26.7 |
| T11 | OK | 464.7 | 462.0 |
| T12 | OK | 0.2 | 0.2 |
| T13 | OK | 5.4 | 5.3 |
| T14 | OK | 0.9 | 0.8 |
| T15 | OK | 26.7 | 26.4 |
| T16 | OK | 33.0 | 32.9 |

## Uwagi (nie wymagają poprawki przed integracją)

- U-1: `tools/ignorowane-testy-lista.json`, wpis CIV_GPU3D_MSAA w `srodowiskoWspolne`: "oba wywoływane z thread_main ... oraz z testów w recovery.rs". Testy w recovery.rs wołają `sync_antialias` (bezpośrednio i przez `recover`), ale nie `init_gpu`, bo używają `open_headless`. Wniosek, że żaden z 16 testów z listy nie czyta zmiennej, pozostaje prawdziwy.
- U-2: wip jest 27 commitów przed merge-base (154586494c). `git merge-tree` bez konfliktów, bramki na próbnym scaleniu zielone. Poz. 74 (a0912113f) jest już przodkiem wip, merge-tree z nią exit 0.
- U-3: do zrobienia przez dział ręczne uruchomienie CI z `testy_ignorowane=true`.

BLOKADY: brak.
RUNDY: 6/10.
NASTĘPNY KROK: dział wypycha gałąź -fc, uruchamia workflow_dispatch z wejściem testy_ignorowane=true, potem zgłoszenie do integracji.
DEPLOY/PUSH: NIE WYKONANO

Porządek po etapie: CARGO_TARGET_DIR (`wt-ignorowane-3d/.target`), worktree `fc-Y-IGNOROWANE-3D-20261225-r6`, próbne scalenie i kopie mutacyjne usunięte.
