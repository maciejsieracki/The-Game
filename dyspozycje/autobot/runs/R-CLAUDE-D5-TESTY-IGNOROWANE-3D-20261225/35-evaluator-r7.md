STATUS: PASS
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-TESTY-IGNOROWANE-3D-20261225
GOAL: Ręcznie uruchamiany przebieg CI wykonuje wszystkie testy `#[ignore]` gpu3d i renderera, a strona przebiegu mówi, które działają, które nie i jakie wypisały pomiary. Runda 7: DOPISEK RUNDA 7.
ZMIANY/COMMIT: oceniany 00e17c4b64ed084309b0e9d38070fe3d918e9278. Evaluator niczego nie poprawiał i nie commitował (ten plik jest niezacommitowany).

## Zakres
- Diff rundy (od ec1b6dbb11), przeczytany w całości: tools/ignorowane-testy-lista.json (wpis T17, "16" na "17"), komentarz joba ignorowane w tauri-gpu3d.yml (17 x 900 s = 255 min, razem 555 min), dopisek w 00-dispatch.md i raport 34. Tylko allowlista.
- Cały temat względem wip 62a2ddbdf: tauri-gpu3d.yml, tools/ (strażnik, lista, testy, mapa bramek), katalog runu. Brak zmian w gra/, src-tauri, rust-port, Cargo.*.

## Kryteria (zmierzone we własnym worktree)
- G1 i dopisek r7: grep po src-tauri i rust-port/renderer daje 17 atrybutów #[ignore]; strażnik OK, 17/17. Wpis T17 zgodny z kodem (resize_leak_tests.rs:735-759): lib, gpu3d, dev (komentarz testu nie żąda --release), "measurement", bez plików i własnych zmiennych, gpu true. Dział D2 zgodny z commitem a710d97918 (temat R-CLAUDE-R3D-D2).
- G2 (T17) na lavapipe, runner --uruchom --tylko T17, OPT_LEVEL=1, CARGO_BUILD_JOBS=2: OK, exit 0, "running 1 test", "ok. 1 passed; 0 failed; ... 411 filtered out", real 72.9 s, user 81.0 s.
  Mediany ms (skala 1; 1.5; 2): [853.9, 843.1]; [792.2, 861.5]; [762.5, 827.7]. Maszyna współdzielona, więc liczby bezwzględne różnią się od raportu Operatora i nie nadają się do porównań.
- G4: bez adaptera (VK_ICD_FILENAMES=/dev/null, WGPU_BACKEND=vulkan) T17 FAIL, exit 1, NoAdapter; runner nazywa test i dział. --tylko T99 jest odrzucane.
- G7 na kopii drzewa: nowy #[ignore] spoza listy exit 1; zmieniona nazwa testu z listy exit 1; wstawiona linia nad testami exit 0 (R1/R3).
- Czas joba: 360 min to maksimum runnera. Liczby 17, 255 i 555 policzone poprawnie, liczba grup budowy bez zmian (T17 należy do grupy gpu3d lib dev). Najgorszy przypadek z limitów nadal się nie mieści, co komentarz mówi wprost.
- G3, G5, G6: bez zmian w tej rundzie (poza komentarzem joba).

## Bramki (G8)
- node --test tools/*.test.mjs tools/i18n/*.test.mjs: 756/756. ignorowane-testy.test.mjs: 41/41.
- actionlint: exit 0. rust-testy-po-lint violations=0; rust-lint-coverage missing=0 stale=0; cargo-locked-check naruszeń=0.
- KOD-EN --mode error od ec1b6dbb11, 38e8e9e9 i 62a2ddbdf: 0 hit (od dwóch ostatnich po 42 ostrzeżenia, nieblokujące).
- git diff --check od tych trzech baz: exit 0.
- merge-tree z bieżącym wip 7a13ba2c2b: bez konfliktów; strażnik na scalonym drzewie (tools, src-tauri/src, rust-port/renderer) OK, 17/17.

TESTY: jak wyżej. T01-T16 nie były uruchamiane w tej ewaluacji (bez zmian w ich wpisach w tej rundzie). Pierwsza próba T17 została zatrzymana limitem czasu zadania w tle (600 s) w trakcie budowy; powtórzona z dłuższym limitem do końca. Raportowana przez Operatora suma czasów około 805 s nie była przeliczana.
BLOKADY: brak. Uwaga, nie podstawa FAIL (dopisek r2): ręczny przebieg na GitHubie z testy_ignorowane=true wykonuje dział po wypchnięciu gałęzi -fc.
RUNDY: 7/10.
NASTĘPNY KROK: Final Control rundy 7.
DEPLOY/PUSH: NIE WYKONANO

Ewaluacyjny worktree (z .target) i logi pomocnicze usunięte.
