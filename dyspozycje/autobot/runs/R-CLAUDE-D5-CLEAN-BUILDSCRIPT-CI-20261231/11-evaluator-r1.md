STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CLEAN-BUILDSCRIPT-CI-20261231
GOAL: Naprawić test "prawdziwy cargo build: proces build-script-build wystartowal" w tools/clean-test-binaries.test.sh (czerwony na ad37b028e5, run 52981838051, Ubuntu 26.04), bez osłabiania asercji; testy zielone w obu układach katalogów build; shellcheck 0.9 i 0.11 czysto.
ZMIANY/COMMIT: ocenia commit 6f7419f7feabfe3ee00bc6080d4786477ffe3edd (gałąź claude-wip/d5-cb-ci, parent 30266d70fb, baza dispatchu 6d91bd9568). Diff względem bazy: 3 pliki, wszystkie w allowliście: tools/clean-test-binaries.test.sh (+32/-2), dyspozycje/autobot/runs/R-CLAUDE-D5-CLEAN-BUILDSCRIPT-CI-20261231/00-dispatch.md, .../10-operator-r1.md. Brak zmian w gra/ i w tools/clean-test-binaries.sh. git diff --check 6d91bd9568 6f7419f7fe: czysto (rc 0). Evaluator nie commitował; worktree oceny usunięty.
TESTY:
- Świeży worktree --detach na 6f7419f7fe, uid 0, cargo 1.97.0, CARGO_INCREMENTAL=0, CARGO_PROFILE_DEV_DEBUG=0, CARGO_PROFILE_TEST_DEBUG=0.
- K1, układ domyślny (build-dir w target): bash tools/clean-test-binaries.test.sh -> 85 ok, 0 FAIL, 0 SKIP, RC=0 (real 10.6 s, user 6.2 s, sys 1.6 s).
- K1, osobny build-dir (CARGO_BUILD_BUILD_DIR=poza target): 85 ok, 0 FAIL, 0 SKIP, RC=0 (real 10.6 s, user 6.1 s, sys 1.7 s).
- Kontrola reprodukcji: plik testu z bazy 6d91bd9568 uruchomiony przy osobnym CARGO_BUILD_BUILD_DIR -> 84 ok, 1 FAIL "prawdziwy cargo build: proces build-script-build wystartowal", RC=1. Czyli bug odtworzony niezależnie i naprawiony przez commit.
- K1 mutacje: bash tools/clean-test-binaries.test.sh --mutations -> zabitych 15 z 15, RC=0 (real 5m26s, user 1m41s; operator podał 3m19s, różnica to obciążenie wspólnej maszyny).
- K2: asercja "wystartowal" nie osłabiona (nadal wymaga bs=1). Kontrola: kopia pliku testu z build_script_alive() { return 1; } -> FAIL tej asercji, RC=1. Asercja czerwieni, gdy build.rs nie startuje.
- K3, shellcheck 0.9.0 (/usr/bin/shellcheck): tools/clean-test-binaries.test.sh i tools/clean-test-binaries.sh czysto, rc 0.
- K3, shellcheck 0.11.0 (pip shellcheck-py==0.11.0.1 do scratchpada, usunięte po użyciu): oba pliki czysto, rc 0.
- Sprzątanie: worktree oceny usunięty (git worktree remove --force), katalogi scratchpad eval-bd-r1 i eval-sc11 usunięte, brak wpisów eval-- w git worktree list.
BLOKADY:
- Brak potwierdzenia na CI (wymagany rerun po push/merge; agenci nie pushują i nie uruchamiają rerunów). Przyczyna potwierdzona lokalnie na cargo 1.97.0 z osobnym build-dir, nie na wersji Ubuntu 26.04 ani cargo z runnera.
- Diagnostyka przy porażce nie jest zgodna z dispatchem (patrz ustalenie 1); jej wyjście nie zostało przetestowane poza kontrolą wymuszającą porażkę.
- Pozostałe testy "tools tests" poza tym plikiem nie były uruchamiane (allowlista obejmuje tylko ten plik).
RUNDY: 1/10
NASTĘPNY KROK: Final Control, po nim integracja orkiestratora (rerun CI po osobnej autoryzacji push). Opcjonalnie operator może poprawić diagnostykę wg ustalenia 1 (w tej samej rundzie lub jako nota przy FC).
DEPLOY/PUSH: NIE WYKONANO

USTALENIA EWALUATORA
1. tools/clean-test-binaries.test.sh:428-433 (blok diag, gdy bs=0). Dispatch wymaga "diagnostyki (ps drzewa cargo)". Implementacja wypisuje płaską listę `pgrep -a -f 'cargo|rustc|build-script|build_script' | head -20`, czyli: (a) nie pokazuje drzewa potomków $CARGO_PID, więc nie widać, czy build-script jest pod cargo; (b) łapie procesy spoza testu (wspólny runner, inne tematy, powłoka agenta z długą linią cmdline); (c) head -20 może ucinać właściwe procesy na obciążonej maszynie. Wymuszona porażka (build_script_alive -> return 1) pokazała cargo pid 27679 i build-script 27729, ale wśród ~30 niezwiązanych linii. Oczekiwana poprawka: wypisywać tylko potomków CARGO_PID, np. przez istniejącą funkcję descendants() z podaniem pid, ppid i cmdline (np. `for p in $(descendants "$CARGO_PID"); do echo "diag    $p $(tr '\0' ' ' </proc/$p/cmdline)"; done`), zachowując linię o katalogach build. Ustalenie nie osłabia asercji, więc nie blokuje PASS; wymaga poprawki zgodnej z dispatchem lub jawnej noty w FC.
2. Nie stwierdzono błędów w stop_cargo (kill -KILL potomków zebranych przed zabiciem cargo; guard na pusty $kids) ani w build_script_alive (wyszukiwanie tylko wśród potomków CARGO_PID). Zmiana zakresu jest ograniczona do pliku testu, zgodnie z allowlistą.
