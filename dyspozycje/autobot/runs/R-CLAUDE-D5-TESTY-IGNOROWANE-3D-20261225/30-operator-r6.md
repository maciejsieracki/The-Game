STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-TESTY-IGNOROWANE-3D-20261225
GOAL: Ręczny przebieg CI wykonuje wszystkie testy #[ignore] gpu3d i renderera. Runda 6: DOPISEK 2026-12-30, RUNDA 6 (U1–U4) z 00-dispatch.md.
ZMIANY/COMMIT: c43ea0a7b06360c70ae988f21850d5b99d387bd7 na claude-wip/d5-ignorowane-3d (zmiany; ten raport jest w następnym commicie). Zakres od 7ba7443d2e: tools/ignorowane-testy-lista.json, tools/ignorowane-testy.mjs, tools/ignorowane-testy.test.mjs, .github/workflows/tauri-gpu3d.yml (tylko komentarz joba ignorowane). Bez zmian w gra/, kodzie Rust, Cargo.toml, Cargo.lock.

- U1: przed zmianą strażnik czerwony (exit 1, 16 #[ignore] w źródle, 14 wpisów). Dopisane:
  - T15 gpu3d::runtime::tests::window_list_cost_168x120 (runtime.rs), profil release wg komentarza testu, gpu false, dział D2.
  - T16 gpu3d::siege_tests::perf_battle_layer (siege_tests.rs), profil dev, gpu false, dział D2.
  - Dział D2 według właściciela pliku (src-tauri/src/gpu3d/**). T15 wprowadził temat R-CLAUDE-R3D-D1-OKNO-LISTA-PARTII (D1).
  - Zgodnie z liczbą wpisów poprawione "14 testow" na 16 w srodowiskoWspolne oraz wyliczenie w komentarzu joba (16 x 900 s = 240 min, razem 540 min, grupa release obejmuje też T15). Liczba grup budowy (5) i timeout-minutes (360) bez zmian.
- U4: komunikat dla #[ignore] spoza listy mówił tylko, którego pliku listy brakuje. Teraz każe dopisać wpis do tablicy "testy" i wymienia 15 pól (stała POLA_WPISU). Test pilnuje, że to dokładnie pola każdego wpisu na liście.

TESTY:
- U2, lavapipe (VK_ICD_FILENAMES=lvp_icd.json), runner --uruchom --tylko, CARGO_PROFILE_TEST_OPT_LEVEL=1, CARGO_BUILD_JOBS=2:

| id | test | wynik | real s | user s |
|---|---|---|---|---|
| T15 | window_list_cost_168x120 | OK, running 1 test, ok. 1 passed | 22.2 | 22.0 |
| T16 | perf_battle_layer | OK, running 1 test, ok. 1 passed | 25.3 | 25.2 |

  - Powtórka bez ICD (VK_ICD_FILENAMES=/dev/null, WGPU_BACKEND=vulkan): T15 OK 21.6 s, T16 OK 24.9 s. Kod obu testów (DenseFrames::new, Window::new) nie tworzy adaptera. Kontroli, że te zmienne blokują test wymagający GPU, w tej rundzie nie robiono.
  - Pomiar T15, mediany ms: apply improvement 16.868; list improvement 28.626; apply hover 14.727; list hover 2.475; list zoom 2.152; apply fog 15.666; list fog 36.137; list glide 2.287; frame still 0.105; frame moving 0.407.
  - Pomiar T16, mediana/p99 us, "labels and camera": 0.1/0.6, 0.7/1.7, 0.7/1.6 (0, 5, 9 naciśnięć V); "unit under the cursor": 2538.6/3004.2, 2604.5/3454.9, 2640.5/3583.6.
  - Niedziałających wśród dopisanych: brak.
  - Testów T01–T14 w tej rundzie nie uruchamiano.
- U3:
  - node tools/ignorowane-testy.mjs --straznik: OK, 16 w źródle, 16 wpisów, exit 0.
  - node --test tools/*.test.mjs tools/i18n/*.test.mjs: 724 pass, 0 fail.
  - node --test tools/ignorowane-testy.test.mjs: 41 pass.
  - actionlint .github/workflows/*.yml: exit 0.
  - KOD-EN --mode error: --base 7ba7443d2e 0 hit, 0 ostrzeżeń, exit 0; --base 38e8e9e9 0 hit, 42 ostrzeżenia, exit 0.
  - git diff --check (od 7ba7443d2e i od bazy): exit 0.
  - rust-testy-po-lint violations=0; rust-lint-coverage missing=0 stale=0; cargo-locked-check naruszeń=0.
- git merge-tree z bieżącym wip a6750a494d: bez konfliktów (exit 0); wip ma 16 #[ignore = ] w zakresie strażnika.
- CARGO_TARGET_DIR (.target, 1.8 GB) usunięty po każdym teście.

BLOKADY: brak.
UWAGI: numery linii w opisach pól srodowisko starszych wpisów mogą być nieaktualne po zmianach D2 (informacyjne, nie czytane przez strażnika; poza zakresem).
RUNDY: 6/10.
NASTĘPNY KROK: Evaluator rundy 6, potem Final Control. Ręczne uruchomienie CI z testy_ignorowane=true wykonuje dział po wypchnięciu gałęzi -fc.
DEPLOY/PUSH: NIE WYKONANO
