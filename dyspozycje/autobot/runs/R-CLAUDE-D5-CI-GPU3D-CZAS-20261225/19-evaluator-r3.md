STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-GPU3D-CZAS-20261225
RUNDA: 3/5 (Evaluator, runda 3)
GOAL: job(y) gpu3d w CI z zapasem co najmniej 10 min do limitu 30 min, ten sam zestaw testów, ta sama surowość (REQUIRE_GPU=1, --test-threads=1, strażnik po testach). Stan: zapas PRZEWIDYWANY (ok. 14,4 min), nie zmierzony w CI; wszystkie kryteria weryfikowalne bez pushu spełnione.
ZMIANY/COMMIT: oceniany commit 61acea5dcb403c504e8e7eea840b06bb71e946e7 (tip claude-wip/d5-gpu3d-czas), baza fa22f255a. Diff względem bazy: wyłącznie .github/workflows/tauri-gpu3d.yml (3 linie env CARGO_PROFILE_DEV_DEBUG=0, CARGO_PROFILE_TEST_DEBUG=0, CARGO_PROFILE_TEST_OPT_LEVEL=1 oraz komentarze, w tym blok Timing i komentarz nad timeout-minutes: 30) i katalog runu (00-dispatch, 10, 12, 14, 18). Poza allowlistą: nic. Brak zmian w src-tauri/, rust-port/, gra/, tools/, Cargo.toml. Kroki, strażnik i timeout-minutes: 30 bez zmian (sprawdzone w diffie, nie tylko w komentarzach).

TESTY (Evaluator, świeży worktree /tmp/claude-0/s/978716030049/scratchpad/eval-5-CI-GPU3D-CZAS-20261225-r3 na 61acea5dc; worktree usunięty po ocenie, CARGO_TARGET_DIR usunięty):

1. Odczyt CI (gh api, tylko odczyt), zgodne z komentarzem Timing:
   - 159706850953 (run 51666097318, head fd892f9): job 21:02:01 -> 21:28:31 = 26,5 min; kroki: checkout 39 s, apt 25 s, Rust 8 s, testy 21:03:15 -> 21:28:27 = 1512 s; kompilacja 6m13s (373 s), testy „287 passed; 0 failed; 9 ignored”, finished in 1138.78 s.
   - 159700890937 (run 51664312003, head 772bb221): job 20:50:16 -> 21:16:57 = 26,7 min; kompilacja 6m10s; „287 passed; 0 failed; 9 ignored”, finished in 1123.48 s.
   - Blob tauri-gpu3d.yml 7c98317f2 identyczny w fd892f9 i 772bb221. Uwaga do wiedzy: baza fa22f255a ma blob 44f140a01, różniący się tylko `id: rust` i warunkiem `if:` strażnika (bez wpływu na czas kroków). Baza CI ma 296 testów (drzewo fd892f9); bieżące drzewo ma 318.
   - Runner: ubuntu-latest; liczba vCPU i czas user z CI nieodczytane (zgodnie z komentarzem).

2. Lokalna kompilacja z konfiguracją z workflow (cold, Rust 1.100.1, CARGO_BUILD_JOBS=2, CARGO_INCREMENTAL=0, `cargo test --locked --features gpu3d --no-run --message-format=json`): real 7m54s (474 s), user 13m50s (830 s), sys 38 s. Maszyna współdzielona (load 5-8), więc czasy zawyżone względem pomiaru Operatora (403 s / 720 s). Z JSON-a kompilacji: civ_engine opt-level 2 (zachowane z [profile.dev.package.civ-engine]); wgpu, tauri, tokio i crate'y workspace (civ_client, civ_i18n, civ_renderer, civ_view_model, civ_desktop_lib) opt-level 1; 285 artefaktów opt-level 0 to build-scripty i build-dependencies. Potwierdza to, że zmienna zmienia zależności i crate'y workspace, z wyjątkiem build-scriptów.

3. G2 (lista testów): `cargo test --features gpu3d -- --list` = 318 testów (plik r3-list.txt, 322 linie z nagłówkami). Lista zgodna z pomiarem Operatora (318). Drzewo źródłowe między bazą a oceniany commitem nie zmieniło się (git diff puste poza workflow), więc zestaw testów jest identyczny z bazą; brak nowych #[ignore] i osłabień; REQUIRE_GPU=1 zostaje w workflow (linia 132).

4. G4 (stabilność, 3 przebiegi lokalne na lavapipe, `cargo test --locked --features gpu3d -- --test-threads=1`, REQUIRE_GPU=1, ten sam env co w workflow):
   - run 1: real 6m41s (401 s), user 6m31s; „308 passed; 0 failed; 10 ignored”, finished in 400.29 s; rc 0.
   - run 2: real 6m18s (378 s), user 6m14s; „308 passed; 0 failed; 10 ignored”, finished in 377.48 s; rc 0.
   - run 3: real 6m19s (379 s), user 6m11s; „308 passed; 0 failed; 10 ignored”, finished in 378.05 s; rc 0.
   - 0 SKIPPED, 0 FAILED, 0 panic; adapter: llvmpipe (LLVM 20.1.2), Mesa 25.2.8.
   - Zakres testów w logach mieści się w pomiarach Operatora (336-448 s). Test step jest jednowątkowy: user ~ real.
   - Ograniczenie: lavapipe lokalnie to LLVM 20.1.2 / Mesa 25.2.8, a CI ma LLVM 22.1.2 / Mesa 26.2.4 (log CI). Wynik float-owy to dowód lokalny, nie CI.

5. G3 (strażnik): wyciągnąłem blok `run:` strażnika z workflow w oceniany commit (sed/awk) i uruchomiłem na każdym z 3 logów: rc 0 we wszystkich. Krok strażnika nie został zmieniony.

6. G6 (lint, w worktree na 61acea5dc):
   - actionlint .github/workflows/tauri-gpu3d.yml: rc 0.
   - node --test tools/*.test.mjs tools/i18n/*.test.mjs: 272 pass, 0 fail, rc 0.
   - node tools/rust-testy-po-lint.mjs: jobs=26, test-steps-after-lint=11, violations=0, rc 0.
   - node tools/cargo-locked-check.mjs: workflow=12, komend-cargo=49, Cargo.lock=8, naruszeń=0, rc 0.
   - node tools/i18n/check-new-code-en.mjs --base fa22f255a14f12b18d7274d37764c2d2595c98cc: 0 hit, 0 warning, 50 linii w zakresie, mode=error, rc 0. Komentarze w bloku Timing i w env są po angielsku.
   - git diff --check fa22f255a 61acea5dc: rc 0.

7. Weryfikacja predykcji (PREDICTED, nie CI):
   - Arytmetyka komentarza: 78 s narzutu + 373 x 387/362 (= 399 s) + 1139 x 318/296 x 374/995 (= 460 s) = 937 s = 15,6 min. Zgadza się.
   - Wrażliwość: próg 10 min zapasu = 1200 s całego joba. Podstawiając mój pomiar kompilacji (474 s) jako stosunek do 362 s (1,31 zamiast 1,07): 78 + 489 + 460 = 1026 s = 17,1 min, zapas 12,9 min, nadal powyżej progu. Próg zostaje złamany dopiero przy stosunku kompilacji ok. 1,78 albo stosunku testów ok. 0,59 (zmierzone 0,34-0,45).
   - Słabe punkty predykcji: liniowość po liczbie testów (zakładana, nie zmierzona; testy w CI są nierówne, najwolniejszy 157 s), stosunek czasów testów z innego runnera (LLVM 20 vs 22), obciążenie maszyny. Komentarz to oznacza jako PREDICTED, co jest zgodne z regułą anty-samooszukiwania.

USTALENIA (Evaluator r3):
- Brak wad blokujących w zakresie tematu. Allowlista, bramki, G2, G3, G4, G6 spełnione zgodnie z pomiarem.
- Limit 30 min pozostaje bez zmiany. G5 wymaga „nowego limitu czasu opartego na pomiarze”. Operator nie ustawił nowego progu, bo nie ma przebiegu CI na tym kodzie, a zmiana progu jest w dispatchu wymieniona jako sprawa do decyzji właściciela. Traktuję to jako decyzję do podjęcia przez właściciela albo Final Control, nie jako wadę Obrony. Zostaje na 30 min do pierwszego odczytu CI.
- G1 jest spełnione częściowo: (c) zmierzone lokalnie i wybrane; (b) nie wyizolowane (porównanie między sesjami); (a) i (d) nie zmierzone (w (a) tylko przewidywanie 11,8 min). Dispatch każe wybrać najprostszy wariant spełniający cel, więc pominięcie (a) jest uzasadnione przewidywanym zapasem. Dispatch jednak wymaga też odczytu wariantów z CI, a to jest niemożliwe bez pushu, który jest zakazany. To ograniczenie procesu, nie błąd Operatora.
- Predykcja 15,6 min nie jest zweryfikowana w CI. Jedyny sposób to przebieg CI po integracji (poza tym tematem, bez pushu przez agentów).

BLOKADY:
1. Czas nowej konfiguracji w CI nie jest zmierzony (wymaga przebiegu CI na tym kodzie, a agenci nie pushują). Przewidywanie 15,6 min (14,8-17,1).
2. G1: warianty (a) i (d) nie zmierzone, (b) nie wyizolowane; odczyt wariantów z CI niemożliwy bez pushu.
3. Limit timeout-minutes: 30 do decyzji właściciela/Final Control (zmiana progu).
4. Lavapipe lokalny (LLVM 20.1.2) różni się od CI (LLVM 22.1.2); G4 nie jest dowodem na wariancie CI.

NIEBLOKUJĄCE UWAGI (bez wymogu poprawki przed FC):
- Komentarz workflow linie 109-111: „The test profile opt-level 1 applies to dependencies and workspace crates” jest nieprecyzyjny. Build-scripty i build-dependencies zostają na opt-level 0 (285 artefaktów z JSON-a). Doprecyzowanie: „normal dependencies and workspace crates”.

RUNDY: 3/5 (Evaluator r3)
NASTĘPNY KROK: Final Control r3 (decyzja o limicie 30 min i o uznaniu G1 za częściowe), potem integracja przez orkiestrator. Po integracji jeden przebieg CI tauri-gpu3d (odczyt przez gh api: czas joba, czas kroku testów, liczba vCPU jeśli dostępna, wersja lavapipe z logu). Jeśli zapas < 10 min, kandydat: wariant (a).
DEPLOY/PUSH: NIE WYKONANO
