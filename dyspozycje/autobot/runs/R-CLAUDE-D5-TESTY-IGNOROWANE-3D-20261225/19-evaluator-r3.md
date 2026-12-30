# 19-evaluator-r3 — R-CLAUDE-D5-TESTY-IGNOROWANE-3D-20261225

STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-TESTY-IGNOROWANE-3D-20261225
GOAL: Ręcznie uruchamiany przebieg CI wykonuje wszystkie testy `#[ignore]` gpu3d i renderera, a strona przebiegu mówi, które działają, które nie i jakie wypisały pomiary.

## ZAKRES OCENY

- Oceniany commit: `d97d58886d34f1d47ec64fbfd543aa3c647b63f7` (gałąź `claude-wip/d5-ignorowane-3d`), runda 3/5.
- Baza diffu: `e5fad4d3f` (wg dopisku działu r2). Diff: 11 plików: `.github/workflows/tauri-gpu3d.yml`, `tools/bramki-przed-push.map.json`, `tools/ignorowane-testy.mjs`, `tools/ignorowane-testy.test.mjs`, `tools/ignorowane-testy-lista.json` oraz pliki katalogu runu. Przeczytano cały diff kodu i workflow. Commity rundy 3: `2c84f68d1e` (kod i lista) i `d97d58886d` (raport operatora i korekta 14-operator-r2). Zakres mieści się w allowliście. Nie znaleziono zmian w `gra/`, `Cargo.toml`, `Cargo.lock` ani w kodzie Rust.
- Świeży worktree oceny: `/tmp/claude-0/s/978716030049/scratchpad/eval-Y-IGNOROWANE-3D-20261225-r3` (detach `d97d588`), usunięty po ocenie. Ślad w repo: tylko ten plik raportu. Nie wykonano commitów, pushy ani merge.

## USTALENIA

1. Ważne (G5, G7): straznik nie wykrywa `#[ignore]` o tej samej nazwie funkcji w tym samym pliku. `tools/ignorowane-testy.mjs:183-200` (`porownaj`) kluczuje kod po `plik::nazwa` i robi `wKodzie.set(klucz, z)` (linia 196) bez sprawdzenia duplikatu. Drugi `#[ignore]` o tej samej nazwie w tym samym pliku nadpisuje pierwszy w mapie. Reprodukcja (kopia w scratchpadzie, nie w repo): do `src-tauri/src/gpu3d/scene.rs` dopisano `mod` z `#[ignore = "..."] fn window_decor_cost_168x120()` PRZED oryginałem i przesunięto `linia` wpisów T05–T07 o +5. Wynik: `OK: 15 #[ignore] w zrodle, 14 wpisow na liscie, wszystkie z powodem`, rc 0. Nowy `#[ignore]` jest poza listą, a straznik jest zielony. Poprawka: w `porownaj` wykryć duplikat klucza w `znalezione` (problem „nazwa testu niejednoznaczna w pliku”) albo kluczować po `plik::linia`, a także porównywać liczbę `#[ignore]` w źródle z liczbą wpisów. Dodać test w `tools/ignorowane-testy.test.mjs` na ten przypadek i mutację M9 do listy G7. Uwaga: gdy duplikat stoi PO oryginale, straznik jest czerwony, ale komunikat („linia na liscie 4287, w kodzie 5253”) myli przyczynę; poprawka powinna też to naprawić.

2. Ważne (G1, G2): kolumna `profil` jest sprzeczna z instrukcją uruchomienia w źródle. Wpisy `profil: "dev"` dla T04, T05, T06, T07 i T13 w `tools/ignorowane-testy-lista.json` (wpisy od linii 66, 84, 102, 120, 232). Dokumentacja tych testów podaje `cargo test --release`: `src-tauri/src/gpu3d/map_ui_tests.rs:619-620` (T04), `src-tauri/src/gpu3d/scene.rs:4284-4285` (T05), `scene.rs:4826-4827` (T06), `scene.rs:5201-5202` (T07), `rust-port/renderer/tests/view_frame_objects.rs:191` (T13). Runner (`argumentyCargo`, profil dev) i job `ignorowane` (`CARGO_PROFILE_TEST_OPT_LEVEL: 1`) mierzą je w profilu dev z test opt-level 1. Pomiary G2 nie odpowiadają więc reżimowi, który test sam podaje, a lista i nagłówek Step Summary tego nie mówią. Oczekiwana poprawka, jedna z dwóch: (a) ustawić `profil: "release"` dla tych wpisów (wtedy grupy budowy release, i trzeba przeliczyć komentarz `timeout-minutes` w `tauri-gpu3d.yml` przy jobie `ignorowane`), albo (b) dodać pole/opis odchylenia i napisać w nagłówku Step Summary oraz w raporcie, że pomiar jest w dev z `CARGO_PROFILE_TEST_OPT_LEVEL=1`, a nie w release jak w dokumentacji testu. Dodatkowo: wpis T08, T10 i T11 — grep nie wykazał w ich dokumentacji `--release`; sprawdzić to przy poprawce.

3. Nit (raport, G8): liczba ostrzeżeń KOD-EN w `18-operator-r3.md` jest błędna. Raport podaje „0 hit(s); 33 warning(s) (19 + 14)”. Pomiar `node tools/i18n/check-new-code-en.mjs --mode error --base 38e8e9e92670a0f6cf8d06c431334b120f4475d9` daje na `d97d588` ORAZ na `2c84f68` (ta sama treść kodu): `0 hit(s); 43 warning(s)`, z tego 22 w `tools/ignorowane-testy.mjs` i 21 w `tools/ignorowane-testy.test.mjs`. Bramka w trybie error jest zielona (rc 0), więc G8 jest spełnione. Poprawić liczby w raporcie.

4. Nit (weryfikacja G1 nie jest pełna): kontrola wywołań jednego poziomu (funkcja testu → helper z odczytem env) potwierdza listę `srodowisko`: T03 `REQUIRE_GPU` (`resize_leak_tests.rs:219`, w `new` z linii 211), T09 `CIV_GPU3D_E2E_DIR` (przez `picture`, `siege_tests.rs:514`), T11 `CIV_STATE_EVENT_DUMP` (`state_event.rs:153`, w `measure`). `CIV_GPU3D_MSAA` czyta tylko `msaa_env_override` (`runtime.rs:190`), którego żaden test z listy nie wywołuje. Głębsze łańcuchy wywołań nie były sprawdzane systematycznie.

## DOWODY SPRAWDZONE (zielone)

- Spis G1: w `src-tauri/src/gpu3d` jest 11 `#[ignore]`, w `rust-port/renderer/tests` 3 (`gpu_offscreen.rs:8` to komentarz). Razem 14, zgodnie z listą (14 wpisów, każdy z powodem). Rejestr podaje 9 i 3; liczba z kodu to 14 (rozbieżność z rejestrem nie była rozstrzygana w tej rundzie). `rust-port/engine/tests` (7 `#[ignore]`) jest poza zakresem G1.
- Straznik na świeżym worktree: `--straznik` rc 0, `OK: 14 ... 14 ...`.
- Mutacje G7 (na kopii, przywrócone po każdej): M1 nowy `#[ignore = "..."]` poza listą → rc 1 (`spoza listy`); M2 usunięty atrybut T05 → rc 1; M3 goły `#[ignore]` → rc 1 (`brak powodu`); M4 `#[ignore = ""]` → rc 1; M5 `#[cfg_attr(..., ignore)]` → rc 1; M6 przesunięta linia (T04) → rc 1; M7 zmieniona nazwa funkcji T13 → rc 1; M8 usunięty `#[ignore]` z T13 → rc 1; przywrócenie → rc 0. Pusty filtr: `--uruchom --tylko T99` rc 2; `--tylko` bez id rc 2. Wszystkie czerwone ścieżki bez uruchamiania cargo.
- Testy: `node --test tools/*.test.mjs tools/i18n/*.test.mjs` 520/520 rc 0; `tools/ignorowane-testy.test.mjs` 37/37; `tools/gpu3d-czasy.test.mjs` 22/22; `tools/bramki-przed-push.test.mjs` 65/65 (w tym testy K2 mapy i workflow); `tools/rust-testy-po-lint.mjs` rc 0 (29 jobów, 0 naruszeń); `tools/rust-lint-coverage.mjs` rc 0 (pokryte 7, wyjątek 1); `tools/cargo-locked-check.mjs` rc 0 (naruszeń 0) i jego testy 18/18.
- `actionlint .github/workflows/tauri-gpu3d.yml` rc 0. `git diff --check e5fad4d3f d97d588 -- tools .github` rc 0.
- Merge z poz. 74: `git merge-tree --write-tree d97d588 a0912113f` rc 0 (drzewo `b438fd4d07a4491c9366a1dee3dd9738ed4d88d1`, różnica względem `2c84f68` to tylko plik raportu). `2c84f68` + `a0912113f` → `3b6666623a3c27bc5eb958bd4e9f6681506033fd`, rc 0, zgodnie z raportem. `a0912113f` jest przodkiem `e5fad4d3f`.
- G3 (przez `gh api`, odczyt): `tauri-gpu3d.yml` ma stan active; przebiegi `workflow_dispatch` `tauri-windows.yml` zakończone sukcesem na `rust-port-wip/claude-d5-cargo-lock-fc` i `rust-port-wip/civ3-claude-20261220`, czyli GitHub uruchamia workflow spoza main po jego pierwszym przebiegu. Wybrany wariant (istniejący plik z wejściem `testy_ignorowane`, linie 111, 113, job `ignorowane` na linii 276, `if` na 278) jest zgodny z G3. Polecenie `gh api -X POST …/dispatches` z raportu jest poprawne co do składni.
- G4: `ocenWynik` czerwieni SKIPPED, zero testów (`running 0 tests`), brak `running 1 test` i brak `ok. 1 passed`; `uruchomWszystkie` nie przerywa po czerwonym teście; nazwy czerwonych są w logu i w podsumowaniu. Pomiary bez progów.
- Brak mojego zastrzeżenia do workflow: `concurrency` rozdziela grupy `auto` i `reczny`, job `gpu3d` nie ma `if` (przebiega też przy ręcznym uruchomieniu z flagą; nie jest to błąd, tylko koszt).

## G2: POMIARY NA LAVAPIPE (świeży worktree, `--uruchom --tylko`, `VK_ICD_FILENAMES=lvp_icd.json`, zmienne jak w CI)

- T04 `map_ui_cost_168x120` (src-tauri, gpu3d, dev): OK. Wiersz `| OK | 22.7 | 22.7 | - |` (real i user w sekundach). W sekcji dowód libtest: `running 1 test` i `test result: ok. 1 passed; 0 failed; 0 ignored; 0 measured; 374 filtered out; finished in 22.70s`. Całe wywołanie runnera (kompilacja cargo w grupie, poza zegarem testu) 10 min 26 s. Ścieżka sekcji: `/tmp/claude-0/s/978716030049/scratchpad/eval-r3-T04-run.log` i `/tmp/claude-0/s/978716030049/scratchpad/eval-Y-IGNOROWANE-3D-20261225-r3-summary.md`.
- T14 `cost_168x120_batches` (renderer, feature gpu, dev): OK. Wiersz `| OK | 1.2 | 1.1 | - |`. Dowód: `running 1 test` i `test result: ok. 1 passed; 0 failed; 0 ignored; 0 measured; 2 filtered out; finished in 1.21s`. Całe wywołanie 2 min 14 s. Log: `/tmp/claude-0/s/978716030049/scratchpad/eval-r3-T14-run.log`.
- Pozostałe 12 testów (T01–T03, T05–T13) NIE sprawdzono przez Evaluatora r3. Powód: każda grupa budowy to kilka do kilkunastu minut, a testy mają limit 900 s każdy; pełny przebieg nie mieścił się w tej rundzie. To nie jest „działa”. Zakres zlecony przez Operatora r3 (T04 i T14) jest zmierzony. Pełny G2 wymaga osobnego przebiegu (poza tą rundą).
- Pomiary Operatora r2 (T01 85.2/128.4 itd.) są nieważne, zgodnie z 16-obrona-r2.md; tego nie zmieniam.

## ZASTRZEŻENIA DO PRACY POZA TYM PRZEGLĄDEM

- Nie sprawdzono dział D1/D2/D3 w rejestrze (G6). Lista podaje `dzial` D2 dla testów src-tauri i D1 dla renderera; tego nie weryfikowano z rejestrem.
- Operator r3 nie wykonał nowego przebiegu G7 dla zmienionego straznika poza testami jednostkowymi; mutacje wykonałem ja (wyżej). Mutacja „duplikat nazwy” (ustalenie 1) nie została uwzględniona w raporcie operatora.

## TESTY

Zob. sekcja „DOWODY SPRAWDZONE” i „G2”. Nie uruchomiono pełnego `cargo test`. Nie ma zmian w repo. Worktree oceny usunięto po ocenie.

## BLOKADY

- Brak blokad technicznych dla weryfikacji tej rundy.
- Atrybucja commitów: bez zmian, to nie dotyczy tego raportu (nie wykonano commitu).

## RUNDY

3/5. Ta ocena: FAIL z dwoma ustaleniami ważnymi (1 i 2). Limit 5 rund nieosiągnięty.

## NASTĘPNY KROK

Operator, runda 4, to samo ID: naprawić ustalenie 1 (kolizja kluczy w `porownaj`, test jednostkowy, mutacja M9) i ustalenie 2 (wybrać wariant a albo b, zapisać w liście i raporcie), poprawić liczby KOD-EN (ustalenie 3). Po tym: ponowna ocena Evaluatora r4. Pełny przebieg G2 (12 pozostałych testów) zaplanować osobno.

DEPLOY/PUSH: NIE WYKONANO
