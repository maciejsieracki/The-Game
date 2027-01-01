STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CLEAN-BUILDSCRIPT-CI-20261231
GOAL: Naprawić test "prawdziwy cargo build: proces build-script-build wystartowal" w tools/clean-test-binaries.test.sh (czerwony na ad37b028e5, run 52981838051, Ubuntu 26.04), bez osłabiania asercji; testy zielone w obu układach katalogów build; shellcheck 0.9 i 0.11 czysto.

ZMIANY/COMMIT: allowlista: tools/clean-test-binaries.test.sh oraz katalog runu. Commit w worktree tematu /tmp/claude-0/s/978716030049/scratchpad/wt-cb-ci (gałąź claude-wip/d5-cb-ci), SHA: patrz pole commit w StructuredOutput. Nie pushowano, nie mergowano, gra/ nietknięte, worktree zachowany.

ROZPOZNANIE (potwierdzone odtworzeniem, nie hipotezą):
- Przyczyna: test szukał procesu build-script-build wzorcem "$ROOT/debug/build/.*/build-script-build", czyli zakładał, że katalog build (build/ z build-scriptami) leży w CARGO_TARGET_DIR. Gdy build-dir jest osobny (CARGO_BUILD_BUILD_DIR, albo build.build-dir w konfiguracji cargo runnera), build-script-build leży pod <build-dir>/debug/build, pgrep nie trafia i test czeka 30 s na próżno.
- Odtworzenie PRZED zmianą: CARGO_BUILD_BUILD_DIR=<katalog poza target> bash tools/clean-test-binaries.test.sh -> "== wynik: 84 ok, 1 FAIL", FAIL dokładnie: "prawdziwy cargo build: proces build-script-build wystartowal". Pozostałe asercje T10d zielone. Objaw identyczny z CI.
- Domyślny układ (build w target), PRZED zmianą: 85 ok, 0 FAIL, 0 SKIP.
- Hipoteza "build.rs kompiluje się >30 s" nie potwierdziła się: w obu układach build-script startuje w czasie poniżej limitu.

POPRAWKA (tools/clean-test-binaries.test.sh):
1. Nowe helpery descendants() (rekurencyjnie pgrep -P) i build_script_alive() (szuka cmdline z "build-script-build" wśród potomków CARGO_PID). Wykrywanie niezależne od layoutu katalogów.
2. T10d: wait-loop używa build_script_alive zamiast pgrep po ścieżce. Asercja "wystartowal" nieosłabiona (nadal wymaga bs=1, inaczej FAIL).
3. Diagnostyka przy porażce (wymóg dispatchu): gdy bs=0, wypisuje drzewo procesów cargo/rustc/build-script (pgrep -a -f), wartość CARGO_BUILD_BUILD_DIR i liczbę wpisów w $ROOT/debug/build.
4. stop_cargo: przed SIGKILL cargo zbiera potomków (descendants) i po nim zabija ich SIGKILL-em. Dzięki temu build-script w osobnym build-dir też jest sprzątany (wcześniej sprzątanie szło tylko wzorcem $ROOT/debug/build/ i $LIVE/). CARGO_PATS pozostał bez zmian.
Nie ruszono logiki skryptu testowanego (clean-test-binaries.sh), tylko pliku testu.

TESTY:
- Przed zmianą, domyślny układ (build w target), uid 0: 85 ok / 0 FAIL / 0 SKIP; real 11.7 s, user 6.4 s, sys 1.6 s.
- Przed zmianą, CARGO_BUILD_BUILD_DIR osobny: 84 ok / 1 FAIL (asercja build-script-build), RC=1.
- Po zmianie, domyślny układ: 85 ok / 0 FAIL / 0 SKIP, RC=0; real 12.2 s, user 6.4 s, sys 1.7 s.
- Po zmianie, CARGO_BUILD_BUILD_DIR osobny: 85 ok / 0 FAIL / 0 SKIP, RC=0 (dwa uruchomienia).
- Mutacje (--mutations): zabitych 15 z 15, RC=0 (real 3m19s, user 1m36s). K1 spełnione.
- K2: asercja nie osłabiona; zachowuje czerwień, gdy build.rs nie startuje (dowiedzione przez odtworzenie przed zmianą).
- shellcheck 0.9.0 (systemowy): czysto dla pliku testu. shellcheck 0.11.0 (pobrany pip shellcheck-py==0.11.0.1 do scratchpada, usunięty po użyciu): czysto dla pliku testu i clean-test-binaries.sh.
- git diff --check: czysto.
- Bramki uruchomione jako root (uid 0), cargo 1.97.0, CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usunięty po bramkach. Nie uruchamiano npm, natywnej aplikacji Tauri ani rerunu CI.

BLOKADY:
- Nie odtworzono dokładnej wersji Ubuntu 26.04 ani cargo z runnera CI; odtworzono objaw przez osobny build-dir na cargo 1.97.0. Pewność co do przyczyny oparta na odtworzeniu, nie na logu CI.
- Nie uruchomiono pozostałych testów "tools tests" poza tym plikiem (allowlista obejmuje tylko ten plik).
- Brak potwierdzenia na CI: wymagany rerun po merge/push, którego agenci nie wykonują.

RUNDY: 1/10
NASTĘPNY KROK: Evaluator (weryfikacja diffu, mutacji i odtworzenia przed/po), potem Final Control, potem integracja orkiestratora.
DEPLOY/PUSH: NIE WYKONANO
