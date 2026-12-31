> Zapis działu D5: agent nie zapisał pliku; dosłowna treść pola report z dziennika Workflow.

# 19-evaluator-r3 — R-CLAUDE-D5-TESTY-IGNOROWANE-3D-20261225

STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-TESTY-IGNOROWANE-3D-20261225
GOAL: Ręcznie uruchamiany przebieg CI wykonuje wszystkie testy `#[ignore]` gpu3d i renderera, a strona przebiegu mówi, które działają, które nie i jakie wypisały pomiary.

## ZAKRES OCENY

- Oceniany commit: `d97d58886d34f1d47ec64fbfd543aa3c647b63f7` (gałąź `claude-wip/d5-ignorowane-3d`), runda 3/5.
- Baza diffu: `e5fad4d3f` (wg dopisku działu r2). Diff: 11 plików: `.github/workflows/tauri-gpu3d.yml`, `tools/bramki-przed-push.map.json`, `tools/ignorowane-testy.mjs`, `tools/ignorowane-testy.test.mjs`, `tools/ignorowane-testy-lista.json` oraz pliki katalogu runu. Przeczytano cały diff kodu i workflow. Commity rundy 3: `2c84f68d1e` (kod i lista) i `d97d58886d` (raport operatora i korekta 14-operator-r2). Zakres mieści się w allowliście. Nie znaleziono zmian w `gra/`, `Cargo.toml`, `Cargo.lock` ani w kodzie Rust.
- Świeży worktree oceny (detach `d97d588`) usunięto po ocenie. Ślad w repo: tylko ten plik raportu. Nie wykonano commitów, pushy ani merge.

## USTALENIA

1. Ważne (G5, G7): straznik nie wykrywa `#[ignore]` o tej samej nazwie funkcji w tym samym pliku. `tools/ignorowane-testy.mjs:183-200` (`porownaj`) kluczuje kod po `plik::nazwa` i robi `wKodzie.set(klucz, z)` (linia 196) bez sprawdzenia duplikatu. Reprodukcja (kopia, nie repo): do `src-tauri/src/gpu3d/scene.rs` dopisano `mod` z `#[ignore = "..."] fn window_decor_cost_168x120()` PRZED oryginałem i przesunięto `linia` wpisów T05–T07 o +5. Wynik: `OK: 15 #[ignore] w zrodle, 14 wpisow na liscie`, rc 0. Poprawka: w `porownaj` wykryć duplikat klucza w `znalezione` albo kluczować po `plik::linia`, plus porównanie liczby `#[ignore]` z liczbą wpisów; test w `tools/ignorowane-testy.test.mjs`; mutacja M9 do listy G7.

2. Ważne (G1, G2): kolumna `profil` jest sprzeczna z instrukcją uruchomienia w źródle. Wpisy `profil: "dev"` dla T04, T05, T06, T07 i T13 w `tools/ignorowane-testy-lista.json`. Dokumentacja tych testów podaje `cargo test --release`: `src-tauri/src/gpu3d/map_ui_tests.rs:619-620` (T04), `src-tauri/src/gpu3d/scene.rs:4284-4285` (T05), `scene.rs:4826-4827` (T06), `scene.rs:5201-5202` (T07), `rust-port/renderer/tests/view_frame_objects.rs:191` (T13). Runner (profil dev) i job `ignorowane` (`CARGO_PROFILE_TEST_OPT_LEVEL: 1`) mierzą je w dev. Poprawka, jedna z dwóch: (a) `profil: "release"` dla tych wpisów, z przeliczeniem komentarza `timeout-minutes` przy jobie `ignorowane`; albo (b) jawne pole/opis odchylenia w liście, w nagłówku Step Summary i w raporcie. Sprawdzić też T08, T10, T11.

3. Nit (raport, G8): liczba ostrzeżeń KOD-EN w `18-operator-r3.md` jest błędna. Raport podaje „0 hit(s); 33 warning(s) (19 + 14)”. Pomiar daje na `d97d588` ORAZ na `2c84f68`: `0 hit(s); 43 warning(s)`, z tego 22 w `tools/ignorowane-testy.mjs` i 21 w `tools/ignorowane-testy.test.mjs`. Bramka w trybie error jest zielona (rc 0), G8 spełnione. Poprawić liczby.

4. Nit (weryfikacja G1): kontrola wywołań jednego poziomu potwierdza listę `srodowisko`: T03 `REQUIRE_GPU` (`resize_leak_tests.rs:219`), T09 `CIV_GPU3D_E2E_DIR` (przez `picture`, `siege_tests.rs:514`), T11 `CIV_STATE_EVENT_DUMP` (`state_event.rs:153`). `CIV_GPU3D_MSAA` czyta tylko `msaa_env_override` (`runtime.rs:190`), którego żaden test z listy nie wywołuje. Głębsze łańcuchy nie były sprawdzane systematycznie.

## DOWODY SPRAWDZONE (zielone)

- Spis G1: w `src-tauri/src/gpu3d` jest 11 `#[ignore]`, w `rust-port/renderer/tests` 3 (`gpu_offscreen.rs:8` to komentarz). Razem 14, zgodnie z listą (14 wpisów, każdy z powodem). Rejestr podaje 9 i 3; rozbieżność nie była rozstrzygana w tej rundzie. `rust-port/engine/tests` jest poza zakresem G1.
- Straznik na świeżym worktree: `--straznik` rc 0.
- Mutacje G7 (na kopii, przywrócone po każdej): M1 nowy `#[ignore = "..."]` poza listą → rc 1; M2 usunięty atrybut T05 → rc 1; M3 goły `#[ignore]` → rc 1; M4 `#[ignore = ""]` → rc 1; M5 `#[cfg_attr(..., ignore)]` → rc 1; M6 przesunięta linia (T04) → rc 1; M7 zmieniona nazwa funkcji T13 → rc 1; M8 usunięty `#[ignore]` z T13 → rc 1; przywrócenie → rc 0. Pusty filtr: `--uruchom --tylko T99` rc 2; `--tylko` bez id rc 2.
- Testy: `node --test tools/*.test.mjs tools/i18n/*.test.mjs` 520/520 rc 0; `tools/ignorowane-testy.test.mjs` 37/37; `tools/gpu3d-czasy.test.mjs` 22/22; `tools/bramki-przed-push.test.mjs` 65/65 (w tym testy K2); `tools/rust-testy-po-lint.mjs` rc 0 (29 jobów, 0 naruszeń); `tools/rust-lint-coverage.mjs` rc 0; `tools/cargo-locked-check.mjs` rc 0 (naruszeń 0).
- `actionlint .github/workflows/tauri-gpu3d.yml` rc 0. `git diff --check e5fad4d3f d97d588 -- tools .github` rc 0.
- Merge z poz. 74: `git merge-tree --write-tree d97d588 a0912113f` rc 0 (drzewo `b438fd4d07a4491c9366a1dee3dd9738ed4d88d1`). `2c84f68` + `a0912113f` → `3b6666623a3c27bc5eb958bd4e9f6681506033fd`, rc 0, zgodnie z raportem.
- G3 (przez `gh api`, odczyt): `tauri-gpu3d.yml` active; przebiegi `workflow_dispatch` `tauri-windows.yml` zakończone sukcesem na gałęziach spoza main. Wybrany wariant (plik z wejściem `testy_ignorowane`, linie 111, 113, job `ignorowane` na linii 276, `if` na 278) jest zgodny z G3.
- G4: `ocenWynik` czerwieni SKIPPED, zero testów i brak `ok. 1 passed`; `uruchomWszystkie` nie przerywa po czerwonym teście; nazwy czerwonych są w logu i w podsumowaniu.

## G2: POMIARY NA LAVAPIPE (świeży worktree, `--uruchom --tylko`, `VK_ICD_FILENAMES=lvp_icd.json`, zmienne jak w CI)

- T04 `map_ui_cost_168x120` (src-tauri, gpu3d, dev): OK. Wiersz `| OK | 22.7 | 22.7 | - |` (real i user w sekundach). Dowód libtest: `running 1 test` i `test result: ok. 1 passed; 0 failed; 0 ignored; 0 measured; 374 filtered out; finished in 22.70s`. Całe wywołanie runnera (kompilacja poza zegarem testu) 10 min 26 s.
- T14 `cost_168x120_batches` (renderer, feature gpu, dev): OK. Wiersz `| OK | 1.2 | 1.1 | - |`. Dowód: `running 1 test` i `test result: ok. 1 passed; 0 failed; 0 ignored; 0 measured; 2 filtered out; finished in 1.21s`. Całe wywołanie 2 min 14 s.
- Pozostałe 12 testów (T01–T03, T05–T13) NIE sprawdzono przez Evaluatora r3. Powód: każda grupa budowy to kilka do kilkunastu minut, a testy mają limit 900 s każdy. To nie jest „działa”. Pełny G2 wymaga osobnego przebiegu.

## BLOKADY

- Brak blokad technicznych dla weryfikacji tej rundy.
- Nie wykonano pełnego G2 (12 testów), patrz wyżej.

## RUNDY

3/5. Ta ocena: FAIL z dwoma ustaleniami ważnymi (1 i 2). Limit 5 rund nieosiągnięty.

## NASTĘPNY KROK

Operator, runda 4, to samo ID: naprawić ustalenie 1 (kolizja kluczy w `porownaj`, test jednostkowy, mutacja M9) i ustalenie 2 (wariant a albo b, zapisany w liście i raporcie), poprawić liczby KOD-EN (ustalenie 3). Po tym: ponowna ocena Evaluatora r4. Pełny przebieg G2 (12 pozostałych testów) zaplanować osobno.

DEPLOY/PUSH: NIE WYKONANO
