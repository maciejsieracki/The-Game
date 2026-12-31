STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-TESTY-IGNOROWANE-3D-20261225
GOAL: Ręcznie uruchamiany przebieg CI wykonuje wszystkie testy `#[ignore]` gpu3d i renderera, a strona przebiegu mówi, które działają, które nie i jakie wypisały pomiary. Runda 7: DOPISEK 2026-12-30, RUNDA 7 z 00-dispatch.md.
ZMIANY/COMMIT: 995a617624df227b1d996afc79bfc0768698eb76 na claude-wip/d5-ignorowane-3d (zmiany; ten raport jest w następnym commicie). Zakres od ec1b6dbb11 (poza dopiskiem działu w 00-dispatch.md): tools/ignorowane-testy-lista.json i .github/workflows/tauri-gpu3d.yml (tylko komentarz joba ignorowane). Bez zmian w gra/, kodzie Rust, Cargo.toml, Cargo.lock.

- Przed zmianą strażnik czerwony (exit 1): resize_leak_tests.rs:737 perf_battle_frame_over_a_distant_map spoza listy, 17 w źródle, 16 wpisów.
- Dopisany wpis T17 gpu3d::resize_leak_tests::perf_battle_frame_over_a_distant_map: cel lib, feature gpu3d, profil dev (komentarz testu nie wymaga --release), powód "measurement", dział D2 (src-tauri/src/gpu3d/**; test dodał commit a710d97918, temat R-CLAUDE-R3D-D2-BITWA-PIXELRATIO-20261225), gpu true, nic nie zapisuje, limit 900 s.
- Liczby: "16 testów" na 17 w srodowiskoWspolne listy; w komentarzu joba 17 x 900 s = 255 min, razem 555 min.
- Czas joba: timeout-minutes 360 bez zmian (to maksimum runnera GitHub). Suma zmierzonych czasów real testów to około 805 s, czyli około 13,4 min (T01–T14 z r4, T15–T16 z r6, T17 z tej rundy; różne rundy, lokalna maszyna, więc to szacunek). Liczba grup budowy (5) się nie zmienia. Zapas na budowy i instalację jest duży. Najgorszy przypadek liczony z limitów (555 min i więcej) nie mieści się w 360 min, tak jak przed rundą; częściowe wyniki zostają wtedy w Step Summary.

TESTY:
- T17 na lavapipe (VK_ICD_FILENAMES=lvp_icd.json), runner --uruchom --tylko T17, OPT_LEVEL=1, CARGO_BUILD_JOBS=2: OK, "running 1 test", "ok. 1 passed; 411 filtered out", real 66.6 s, user 89.8 s.
  - Pomiar (skala; rozmiary mapy i bitwy; mediany ms): 1 | 1440x810, 1920x1080 | 688.3, 630.2; 1.5 | 960x540, 1920x1080 | 810.7, 696.1; 2 | 720x405, 1920x1080 | 824.3, 720.3.
  - Równolegle działały buildy innych tematów, więc czasy nie nadają się do porównań.
- Kontrola bez adaptera (VK_ICD_FILENAMES=/dev/null, WGPU_BACKEND=vulkan): T17 FAIL, exit 1, NoAdapter. Potwierdza gpu true i czerwień joba przy braku adaptera.
- Pierwsza próba T17 przerwana moim zewnętrznym limitem 590 s w trakcie budowy (exit 124, test nie ruszył); powtórzona w tle do końca.
- node tools/ignorowane-testy.mjs --straznik: OK, 17 w źródle, 17 wpisów, exit 0.
- node --test tools/*.test.mjs tools/i18n/*.test.mjs: 756 pass, 0 fail. node --test tools/ignorowane-testy.test.mjs: 41 pass.
- actionlint .github/workflows/*.yml: exit 0.
- rust-testy-po-lint violations=0; rust-lint-coverage missing=0 stale=0; cargo-locked-check naruszeń=0.
- KOD-EN --mode error: od ec1b6dbb11 0 hit; od 38e8e9e9 i 62a2ddbdf 0 hit, po 42 ostrzeżenia (nieblokujące).
- git diff --check od tych trzech baz: exit 0.
- git merge-tree z bieżącym wip 7a13ba2c2b: bez konfliktów; strażnik na scalonym drzewie OK (17/17).
- Testów T01–T16 w tej rundzie nie uruchamiano.
- CARGO_TARGET_DIR (.target, 1.8 GB) usunięty.

BLOKADY: brak.
RUNDY: 7/10.
NASTĘPNY KROK: Evaluator rundy 7, potem Final Control. Ręczne uruchomienie CI z testy_ignorowane=true wykonuje dział po wypchnięciu gałęzi -fc.
DEPLOY/PUSH: NIE WYKONANO
