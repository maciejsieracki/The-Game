# 00-dispatch — R-CLAUDE-D5-CI-GPU3D-CZAS-20261225

TEMAT: R-CLAUDE-D5-CI-GPU3D-CZAS-20261225 (niezmienne przez wszystkie rundy)
RUNDA: 1/5
DATA: 2026-12-25
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/high (rejestr, sekcja D5)
BAZA: fa22f255a14f12b18d7274d37764c2d2595c98cc
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-gpu3d-czas, gałąź claude-wip/d5-gpu3d-czas

## WYZWALACZ
Rejestr D5 poz. 73. Job Tauri gpu3d trwał 26 min przy limicie 30 min (przebiegi 51666097318 i 51664312003), a testów przybywa.

## GOAL
Job (albo joby) testów gpu3d w CI kończą się z co najmniej 10 min zapasu do swojego limitu, przy tym samym zestawie testów i tej samej surowości.

## STAN (zmierzony przez dział na 51666097318)
- Kompilacja 6 min 13 s, testy 1139 s (287 testów, seryjnie, --test-threads=1), checkout 39 s, pakiety 25 s.
- Najwolniejsze (przybliżenie z odstępów w logu): window_frames_do_not_accumulate_gpu_resources 157 s, a_drag_of_the_map_goes_on_under_a_battle_like_the_web 68 s, fog_payload_size_on_continents_… 63 s, frontend_fixtures_match_encoder 59 s.
- Testy biegną seryjnie, bo lavapipe wywracał się (SIGSEGV), gdy kilka testów jednego procesu działało równolegle (komentarz w rust-renderer.yml). Równoległe osobne procesy to inny przypadek: sprawdź.

## KRYTERIA
- G1: warianty zmierzone na tej maszynie i odczytane z CI (gh api, tylko odczyt): (a) podział testów na 2 procesy lub 2 joby, (b) kompilacja bez debuginfo (CARGO_PROFILE_TEST_DEBUG=0, jak w rust-engine.yml), (c) poziom optymalizacji testów i zależności przez zmienne CARGO_PROFILE_* w CI, bez zmiany Cargo.toml, (d) inne tanie. Dla każdego: czas kompilacji i testów, real i user. Wybierz najprostszy, który spełnia cel; podziel na joby tylko, gdy reszta nie wystarcza.
- G2: zestaw testów identyczny: lista nazw przed i po (`--list`) taka sama, każdy test wykonany dokładnie raz; strażnik w CI sprawdza sumę, więc nowy test nie może wypaść z podziału. Brak #[ignore], osłabień i pominięć; REQUIRE_GPU=1 zostaje.
- G3: strażnik po testach (adapter, e2e, SKIPPED, „test result: ok”) działa dalej w każdym jobie lub procesie.
- G4: stabilność: wybrany wariant uruchomiony lokalnie na lavapipe co najmniej 3 razy bez awarii (wyniki w raporcie). Zmiana optymalizacji nie może zmienić wyniku testów porównujących liczby zmiennoprzecinkowe.
- G5: nowy limit czasu i komentarz w workflow oparte na pomiarze; przewidywany czas CI oznaczony jako przewidywany.
- G6: actionlint, `node --test tools/*.test.mjs tools/i18n/*.test.mjs`, `node tools/rust-testy-po-lint.mjs`, `node tools/cargo-locked-check.mjs`, kontrola KOD-EN z `--base <BAZA>`, `git diff --check` zielone.

## ALLOWLISTA
.github/workflows/tauri-gpu3d.yml, jeden skrypt pomocniczy w .github/scripts/ lub tools/ z testem (tylko gdy potrzebny), tools/bramki-przed-push.map.json i jego test, katalog runu. Bez zmian w src-tauri/ i rust-port/: kod testów należy do D2 i D3. Komentarze po angielsku.

## PLAN TESTÓW
G4, G6. Cargo w tle, prywatny CARGO_TARGET_DIR usuwany po bramkach; sprawdź wolne miejsce (df) przed drugim katalogiem kompilacji i nie trzymaj dwóch naraz bez potrzeby.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Nie pisz „CI trwa X min” bez przebiegu CI. Skrócenie na tej maszynie, dzielonej z innymi tematami, nie jest dowodem skrócenia w CI: podawaj też czas user i liczbę rdzeni runnera.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 5 rundach LIMIT-5-EXCEEDED.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Zanim zgłosisz pytanie lub DECISION_REQUIRED, sprawdź web (pin 07d2fbd72: git show/git grep gra/src, gra/data). Jeśli web rozstrzyga, zrób jak w webie i zapisz w raporcie plik:linia; pytanie „czy jak w webie” jest zakazane, także w uwagach „decyzja człowieka”. DECISION_REQUIRED tylko, gdy web nie rozstrzyga albo sprawa jest spoza gry (limit rund, uprawnienia, środowisko, zmiana progu). Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout.
