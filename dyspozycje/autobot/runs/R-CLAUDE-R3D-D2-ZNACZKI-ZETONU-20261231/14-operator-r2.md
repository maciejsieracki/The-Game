STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-ZNACZKI-ZETONU-20261231
GOAL: Okno map3d pokazuje znaczki żetonu 1:1 jak web.

ZMIANY/COMMIT:
Runda 2 naprawia ustalenie 1 Final Control (po scaleniu z wip strażnik `verify-repin-render3-scope` był czerwony).
- `f53a565c3c`: scalenie wip `6ed99fdee8` do gałęzi `claude-wip/d2-znaczki`. Konflikt tylko w dwóch `use` w `src-tauri/src/gpu3d/scene.rs`; zostały oba (`siege_labels` przed `sign_list`).
- `b980087535`: poprawka strażnika w `src-tauri/frontend-v2/tools/repin-render3-scope.json` i `verify-repin-render3-scope.mjs`.
- Trzeci commit: ten raport.
- Różnica `6ed99fdee8..b980087535` to wyłącznie temat (pliki z rundy 1 i dwa pliki strażnika). Kod okna bez zmian względem rundy 1, poza rozwiązaniem konfliktu.

Odtworzenie przed poprawką (na drzewie po scaleniu): `FAIL C3: L3 ODLOZONA, but src-tauri/src/gpu3d/scene.rs references "small_part_cutoff"`, kod 1.

Poprawka (wpis L3):
- Status zostaje `ODLOZONA`, lista `wiringCalls` bez zmian (`small_part_cutoff`, `unit_batches_lod`, `city_batches_lod`).
- Nowe pole `wired` dopuszcza dokładnie jedno podpięcie: `small_part_cutoff` w `gpu3d/scene.rs`. Warunki (złamanie któregokolwiek = FAIL):
  - `self.sign_cutoff = Some(small_part_cutoff(` stoi za `pub fn set_sign_lod(`;
  - w pliku są dokładnie 2 referencje (import i wywołanie);
  - `gpu3d/runtime.rs` woła `scene.set_sign_lod(`.
- `unit_batches_lod` i `city_batches_lod` nadal są zakazane wszędzie, także w `scene.rs`. `small_part_cutoff` jest zakazany w każdym innym pliku produkcyjnym.
- Strażnika nie obchodziłem: w `scene.rs` nie ma kopii wzoru ani zmiany nazwy.
- Web: `gra/src/main.ts:44291` (LOD drobnych części jednostek, także gwiazdek). `:44294` (miasta) i LOD modeli żetonów pozostają niepodpięte.
- Self-test: 12 nowych mutacji i 1 nowy przypadek negatywny. Wyłączenie po kolei nowych reguł (liczba referencji, treść `then`, wywołujący, `wiringCalls`, zakres wyjątku) daje czerwony self-test. Reguła obecności po `set_sign_lod` początkowo nie miała własnej mutacji (łapała ją liczba referencji), więc dodałem „call moved out of set_sign_lod”; po jej wyłączeniu self-test jest czerwony.

TESTY (na `b980087535`, Rust 1.100.1, pod blokadą cargo; `.target` usunięty po bramkach):

| Bramka | Wynik |
| --- | --- |
| `node tools/verify-repin-render3-scope.mjs` | OK (9 plików webu, 3 kotwice), kod 0 |
| `node tools/verify-repin-render3-scope.mjs --self-test` | 42/42 mutacji zabitych, negatywy 7/7, kod 0 |
| `cargo test --locked --features gpu3d --lib` | 460 passed, 0 failed, 14 ignored, bez SKIPPED |
| `cargo clippy --locked --all-targets -- -D warnings` z `gpu3d` i bez | oba kod 0 |
| `cargo fmt --check`, `git diff --check 6ed99fdee8 HEAD` | kod 0 |
| `check-new-code-en.mjs` z bazą `c2de6edf82` i z bazą `6ed99fdee8` | 0 trafień, kod 0 |
| `typecheck`, `typecheck:harness`, `check`, `harness:i18n`, `harness:i18n:mutate` | kod 0 |
| `node --test` frontend-v2 (105 plików, jawna lista) | 1022 testy: 1014 pass, 1 fail, 7 skipped |
| `node tools/bramki-przed-push.mjs --base 6ed99fdee8` (bez `--pelne`) | **kod 1**: czerwony tylko `frontend-v2-testy-node`, reszta uruchomionych zielona |

- Czerwień w `node --test` i w `bramki-przed-push`: `src/i18n/perf-report-pl-en.test.mjs:68` wymaga dwucyfrowego dnia, a dziś jest `1.01.2027`. Plik jest taki sam jak na wip. Przy `TZ=Etc/GMT+11` (tam jeszcze 31.12) przechodzi 4/4, domyślnie 3/4. Nie ruszałem go (poza tematem i allowlistą).
- `bridge_contract` silnika: nie dotyczy (temat nie zmienia `lib.rs`).
- `web_compare`, mutacje testów okna z rundy 1, bramki długie i tylko CI: NIE URUCHOMIONO w tej rundzie (renderer i logika okna bez zmian).
- Próbne scalenia (`git merge-tree`, tekstowo) bez konfliktów: wip `3bfbbe31b1`, `claude-wip/d2-ladowanie@b3d343eef9`, `claude-wip/d2-kursor@451e4a9492`, `claude-wip/d2-adapter-r6@db400775b6`, `claude-d2-bitwa-dzwieki-fc@24d5ab54b8`. Żaden nie dodaje referencji do funkcji LOD poza `scene.rs`/`runtime.rs`.

UWAGI:
1. Dwa pliki z `src-tauri/frontend-v2/tools/` są poza allowlistą z dispatchu `a67cba18cb`. Zmieniłem je na podstawie zlecenia rundy 2. Orkiestrator powinien dopisać je do allowlisty w dispatchu.
2. Zdalny wip przesunął się w trakcie na `3bfbbe31b1` (rejestry, silnik, `i18n-parity.test.mjs`). Scaliłem `6ed99fdee8`, wskazany i zmierzony przez Final Control.
3. `dyspozycje/rust-port/p5/P5-REPIN-WEB-RENDER-3.md` nadal opisuje L3 jako w całości odroczone. Plik poza allowlistą, nie zmieniony.
4. Test daty z punktu TESTY będzie czerwony, także w CI, w dniach 1-9 każdego miesiąca. Potrzebne osobne zadanie, zanim push ma przejść na zielono.
5. Raporty `11-evaluator-r1.md` i `13-final-control-r1.md` leżą w worktree jako nieśledzone; nie commitowałem cudzych raportów.

BLOKADY: brak. Natywne okno i Windows: NIE_ZMIERZONO.
RUNDY: 2/10
NASTĘPNY KROK: Evaluator, potem Final Control.
DEPLOY/PUSH: NIE WYKONANO
