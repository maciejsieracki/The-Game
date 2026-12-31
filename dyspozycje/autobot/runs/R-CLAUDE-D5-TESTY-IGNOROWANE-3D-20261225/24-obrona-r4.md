# 24-obrona-r4 — R-CLAUDE-D5-TESTY-IGNOROWANE-3D-20261225

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-TESTY-IGNOROWANE-3D-20261225
GOAL: Odpowiedzieć na zarzuty 1–4 Evaluatora r4 (23-evaluator-r4.md): domknąć G2 pomiarem wszystkich 14 testów na lavapipe, poprawić wpis WGPU_* na liście (zarzut 2), a zarzuty 3 i 4 rozstrzygnąć jawnie, z dowodem, czego nie zmieniam i dlaczego.

ZMIANY/COMMIT:
- tools/ignorowane-testy-lista.json (allowlista): srodowiskoWspolne, wpis „WGPU_*”. Usunięto „3064” z listy odczytów: `runtime.rs:152 i 3064, mod.rs:267, 271, 690` → `runtime.rs:152, mod.rs:267, 271, 690`. Dowód: `grep -c 3064 tools/ignorowane-testy-lista.json` → 0; `src-tauri/src/gpu3d/runtime.rs:3062-3064` to `#[test] fn window_frames_do_not_accumulate_gpu_resources()` bez `#[ignore]`, poza listą.
- dyspozycje/autobot/runs/R-CLAUDE-D5-TESTY-IGNOROWANE-3D-20261225/24-obrona-r4.md (ten raport).
- dyspozycje/autobot/runs/R-CLAUDE-D5-TESTY-IGNOROWANE-3D-20261225/24-g2-pomiar-r4.txt (surowe sekcje Step Summary runnera dla T01–T14, z wierszami libtest i pomiarami).
- Nie zmieniano kodu Rust, Cargo.toml, Cargo.lock, gra/, workflow, WERSJE.md, testów `.mjs` ani rejestru. Pliki untracked z poprzednich rund (11-, 13-, 15-, 23-evaluator/final-control) nie są dodane do commita. Pełny SHA commita jest w polu `commit` wyniku.

ODPOWIEDZI NA ZARZUTY EVALUATORA r4:

1. PRZYJMUJĘ — G2 domknięte, zmierzone 14 z 14 testów.
   - Sposób: 14 osobnych wywołań `node tools/ignorowane-testy.mjs --uruchom --tylko Txx`, kolejno T01–T14, każde z limitem 900 s na test (`limitSekund` z listy). Budowa grupy odbywa się w kroku `zbuduj` runnera (`uruchomPrawdziwie`, `cargo test --no-run --message-format=json`) przed zegarem testu; real/user pochodzą z `time` w kroku `uruchomTest`, czyli tylko z czasu binarki testu.
   - Warunki: `CARGO_INCREMENTAL=0`, `CARGO_BUILD_JOBS=2`, `CARGO_PROFILE_DEV_DEBUG=0`, `CARGO_PROFILE_TEST_DEBUG=0`, `CARGO_PROFILE_TEST_OPT_LEVEL=1` (jak w jobie CI `ignorowane`, tauri-gpu3d.yml:292-298; dispatch tego nie wymieniał, Operator r2 używał tak samo), `RUSTUP_TOOLCHAIN=1.100.1` (toolchain CI), `VK_ICD_FILENAMES=/usr/share/vulkan/icd.d/lvp_icd.json`, `REQUIRE_GPU=1` ustawiany przez runner. Mesa 25.2.8 (lavapipe).
   - Dowód lavapipe: T02, T03 i T09 wypisują `adapter: name="llvmpipe (LLVM 20.1.2, 256 bits)" backend=Vulkan` (`24-g2-pomiar-r4.txt`, wiersze 69 i dalej). T01 nie wypisuje wiersza adaptera w swojej sekcji, ale działa z tym samym `VK_ICD_FILENAMES` i `REQUIRE_GPU=1`, a test bez adaptera dałby `SKIPPED` i czerwony wynik (`ocenWynik`), więc jego zielony wynik oznacza, że adapter był.
   - Dowód przebiegu: w każdej sekcji `running 1 test` i `test result: ok. 1 passed; 0 failed`, zero wierszy `SKIPPED`, zero `running 0 tests`.
   - Miejsce na dysku: `df -h /` przed pierwszą budową 18,9 GB wolne, najniżej 14 GB (próg 8 GB nieprzekroczony; skrypt sprawdzał przed każdym testem). `.target` usunięty po ostatnim teście.
   - Obciążenie: `uptime` na starcie 0,06; obciążenia innych tematów w trakcie nie monitorowano. Czasy są lokalne, nie są porównywalne z CI.

   Wynik G2 (lavapipe, real i user w sekundach, wszystkie OK, bez progów):

   | ID | test | wynik | real s | user s | dowód |
   |---|---|---|---|---|---|
   | T01 | gpu3d::runtime::tests::perf_large_map_frame_times | OK | 32,0 | 31,8 | running 1 test; ok. 1 passed |
   | T02 | gpu3d::runtime::tests::perf_window_frame_handoff | OK | 86,3 | 95,4 | running 1 test; ok. 1 passed; adapter llvmpipe |
   | T03 | gpu3d::resize_leak_tests::battle_over_a_drawn_map_changes_free_gpu_resources | OK | 49,2 | 51,2 | running 1 test; ok. 1 passed; adapter llvmpipe |
   | T04 | gpu3d::map_ui_tests::map_ui_cost_168x120 | OK | 19,3 | 19,2 | running 1 test; ok. 1 passed |
   | T05 | gpu3d::scene::tests::window_decor_cost_168x120 | OK | 19,8 | 19,7 | running 1 test; ok. 1 passed |
   | T06 | gpu3d::scene::tests::window_overlay_cost_168x120 | OK | 19,6 | 19,6 | running 1 test; ok. 1 passed |
   | T07 | gpu3d::scene::tests::window_unit_owner_cost_168x120 | OK | 30,5 | 29,9 | running 1 test; ok. 1 passed |
   | T08 | gpu3d::siege_tests::perf_bars_to_the_camera | OK | 20,1 | 20,0 | running 1 test; ok. 1 passed |
   | T09 | gpu3d::siege_tests::perf_siege_step_and_frame | OK | 30,4 | 31,2 | running 1 test; ok. 1 passed; adapter llvmpipe |
   | T10 | gpu3d::siege_tests::perf_battle_panels | OK | 22,1 | 22,1 | running 1 test; ok. 1 passed |
   | T11 | gpu3d::state_event::tests::perf_refresh_reads_on_the_largest_map | OK | 355,5 | 354,8 | running 1 test; ok. 1 passed |
   | T12 | pick_timing_168x120 (renderer, test:pick_terrain_accel) | OK | 0,2 | 0,2 | running 1 test; ok. 1 passed |
   | T13 | cost_168x120 (renderer, test:view_frame_objects) | OK | 4,9 | 4,8 | running 1 test; ok. 1 passed |
   | T14 | cost_168x120_batches (renderer, test:view_frame_objects, feature gpu) | OK | 0,8 | 0,6 | running 1 test; ok. 1 passed |

   Wynik: 14 z 14 zielone, niedziałających 0. Wall czasu jednej invocacji (z budową grupy, która nie jest w czasie testu): T01 559 s, T04 558 s (budowy grup dev i release), pozostałe 5–356 s. Wynik T04 (19,3 s) jest zgodny z pomiarem Ewaluatora r4 (20,0 s) w granicach rozrzutu.

2. PRZYJMUJĘ — poprawione w tej rundzie. Wpis „WGPU_*” nie wymienia już `runtime.rs:3064` jako czytającego z listy, bo ten odczyt jest w teście spoza listy (`window_frames_do_not_accumulate_gpu_resources`, `#[test]` bez `#[ignore]`). Dowód: `git diff -- tools/ignorowane-testy-lista.json` pokazuje jedną zmienioną linię (srodowiskoWspolne, WGPU_*); `grep -c 3064` → 0; `node tools/ignorowane-testy.mjs --straznik` → `OK: 14 #[ignore] w zrodle, 14 wpisow na liscie, wszystkie z powodem`; `JSON.parse` listy poprawny.

3. DO DECYZJI CZŁOWIEKA — fakt zgodny z zarzutem, ale poprawka leży poza allowlistą tematu.
   - Fakt: rejestr `dyspozycje/autobot/workflow/ZADANIA-DZIALOW.md:398` (poz. 84) podaje „gpu3d (9) i renderera (3)”. W źródle są 11 atrybutów w gpu3d i 3 w renderer, razem 14 (guard: „14 #[ignore] w zrodle”).
   - Nie poprawiam w tej rundzie: plik rejestru nie jest na allowlistie tematu (dispatch: `.github/workflows/tauri-gpu3d.yml`, `rust-renderer.yml`, `tools/`, katalog runu). Dispatch też mówi „policz sam” i wskazuje, że rejestr to sprawa działu. Czy i kto poprawia rejestr, a także zakres zmian w tym temacie, rozstrzyga orkiestrator lub człowiek.

4. DO DECYZJI CZŁOWIEKA — fakt zgodny (43 ostrzeżenia), ale zero ostrzeżeń to decyzja polityki językowej, nie błąd w teście.
   - Wynik bramki G8: `node tools/i18n/check-new-code-en.mjs --mode error --base 38e8e9e92670a0f6cf8d06c431334b120f4475d9` → `0 hit(s); 43 warning(s)`, rc 0. Dispatch G8 wymaga zielonej bramki, czyli zera trafień; to jest spełnione.
   - Zgodnie z własnym opisem narzędzia (`tools/i18n/check-new-code-en.mjs:57-60`) nieakcentowane słowa w kodzie, literałach i komunikatach to kategoria „warn”, która zawsze kończy się kodem 0, a nie blokuje.
   - Asercje `ignorowane-testy.test.mjs:341` i `:420` sprawdzają polskie komunikaty, które runner sam wypisuje do Step Summary (`sekcjaTestu`: „(brak wierszy "running" i "test result" w wyjsciu testu)”, `ignorowane-testy.mjs:413`, `:428`). Zmiana samej asercji rozsypałaby test; zmiana komunikatu zmieniałaby wyjście dla działu w języku polskim.
   - Nazwy eksportowane `sprawdzListe`, `wczytajListe` i inne (np. `ignorowane-testy.mjs:485`, `:499`) są używane w całym pliku i w testach; ich zmiana to refaktor poza zakresem.
   - Nie zmieniam. Czy KOD-EN ma mieć zero ostrzeżeń (i wtedy osobny temat z zakresem obejmującym cały tools/ oraz komunikaty runnera) — decyzja właściciela.

Uwaga do trailera commita: sesja wymaga `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>`, dispatch podaje `Co-Authored-By: Claude <noreply@anthropic.com>`. Użyto wariantu z sesji (jak w Operatorze r4). Jeśli orkiestrator chce wariant z dispatchu, trzeba go zmienić przed integracją.

TESTY:
- Pomiar G2: 14 z 14 OK, tabela wyżej, surowe sekcje w `24-g2-pomiar-r4.txt`.
- `node tools/ignorowane-testy.mjs --straznik` → rc 0, `OK: 14 #[ignore] w zrodle, 14 wpisow na liscie, wszystkie z powodem`.
- `node --test tools/*.test.mjs tools/i18n/*.test.mjs` → tests 522, pass 522, fail 0.
- `node tools/i18n/check-new-code-en.mjs --mode error --base 38e8e9e92670a0f6cf8d06c431334b120f4475d9` → 0 hit(s), 43 warning(s), rc 0 (zarzut 4).
- `actionlint .github/workflows/tauri-gpu3d.yml` → OK (plik nie zmieniony w tej rundzie).
- Strażniki `rust-testy-po-lint.mjs`, `rust-lint-coverage.mjs`, `cargo-locked-check.mjs` → rc 0 każdy.
- `git diff --check` → czysto.
- Mutacje G7 nie powtarzano: zmiana tej rundy dotyczy wyłącznie tekstu `srodowiskoWspolne`, a straznik nie waliduje jego treści (Operator r4, uwagi).

BLOKADY:
- Brak blokady technicznej. G2 zamknięte.
- Poza zakresem tej rundy, do decyzji (zarzuty 3 i 4): zmiana rejestru działu (ZADANIA-DZIALOW.md, poz. 84) i polityka zera ostrzeżeń KOD-EN.
- Nie wykonano ręcznego przebiegu joba `ignorowane` na GitHubie (G3): zgodnie z dopiskiem działu to krok po wypchnięciu przez dział, nie podstawa FAIL.
- Nie wykonano pushu, merge'a ani PR (zgodnie z dispatchem).

RUNDY: 4/5 (ta runda: Obrona r4). Po r5 limit; jeśli Evaluator nie zamknie G2 i nie zaakceptuje odpowiedzi 1–4, temat wymaga decyzji właściciela (LIMIT-5-EXCEEDED).

NASTĘPNY KROK: Evaluator (weryfikacja tabeli G2 z `24-g2-pomiar-r4.txt` i odpowiedzi 1–4 na commicie wynikowym), potem Final Control. Zarzuty 3 i 4 trafiają do orkiestratora jako decyzje, nie jako poprawki Obrony.

DEPLOY/PUSH: NIE WYKONANO
