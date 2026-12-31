STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CLEAN-BINARIES-CI-20261231
GOAL: Naprawić czerwony krok "Test clean-test-binaries.sh (as root)" w jobie "Tools tests" (run 52967370443, baza 99b3709d27, ubuntu26) bez wyłączania i bez osłabiania testów.
ZMIANY/COMMIT: allowlista: tools/clean-test-binaries.test.sh, .github/workflows/tools-testy.yml, raport tematu. Commit w gałęzi claude-wip/d5-clean-ci (worktree /tmp/claude-0/s/978716030049/scratchpad/wt-clean-ci), SHA: patrz pole commit w wyniku. Brak zmian w gra/, brak push, brak PR.

## Przyczyna 1: multicall coreutils (uutils) i proces trzymający binarkę
- Test kopiował /bin/sleep jako held-cccccccccccccccc (oraz outsider, dowiązania). Na Ubuntu 26.04 /bin/sleep to uutils: applet wybierany z argv[0], więc kopia o nazwie held-... kończy się od razu.
- Odtworzenie (scratchpad: /tmp/claude-0/s/978716030049/scratchpad/d5/mc.c, skrypt w logu poniżej): symulacja multicall z tą samą logiką argv[0] daje "held-cccccccccccccccc: unknown applet", proces martwy po 0,3 s, a "kill: (PID) - No such process". Kontrola: kopia GNU sleep żyje, kopia bash pod nazwą held-... żyje i ma exe = kopia.
- Poprawka w tools/clean-test-binaries.test.sh:
  - Nowe helpery (po mkaux): HOLD_SRC=bash (readlink -f), mkhold() kopiuje bash, start_hold() uruchamia kopię w tle z `read -r -t 600 _ <&9` na FIFO HOLDFIFO (9<>, bez blokowania), ustawia HELD_PID.
  - Zastąpione 4 miejsca: build_fixture (held-cccc, dawniej cp /bin/sleep), T12b (outsider), T12c (przez alias), wywołanie held-cccc w build_fixture. Proces nadal trzyma binarkę w /proc/PID/exe, ma limit 600 s i jest sprzątany przez stop_held.
  - Nie osłabiono żadnego sprawdzenia: asercje "w uzyciu", "proces held nadal zyje", T11, T12, T12b, T12c są bez zmian.

## Przyczyna 2: sudo-rs i -E
- Log: "sudo: preserving the entire environment is not supported, '-E' is ignored". Bez -E zanikają HOME, CARGO_HOME, RUSTUP_HOME; rustup szuka w /root, a toolchain runnera jest w /home/runner.
- Poprawka w .github/workflows/tools-testy.yml, krok "Test clean-test-binaries.sh (as root...)":
  sudo env "PATH=$PATH" "HOME=$HOME" "CARGO_HOME=${CARGO_HOME:-$HOME/.cargo}" "RUSTUP_HOME=${RUSTUP_HOME:-$HOME/.rustup}" bash tools/clean-test-binaries.test.sh
  Komentarz nad krokiem zaktualizowany (zamiast "-E keeps..."). Bez zmiany kroku SKIP-guard (grep '^  SKIP').
- Sprawdzenie: sudo (1.9.15p5, tu nie sudo-rs) z env przekazuje wszystkie trzy zmienne (log: scratchpad/d5/sudo-env.txt, cargo 1.97.0 działa).

## Pomiar PRZED (ta maszyna, Ubuntu 24.04, root, GNU sleep 9.4)
- Log: scratchpad/d5/before-run.txt: 85 ok, 0 FAIL, 0 SKIP, 13,8 s wall, user 7,6 s, sys 2,2 s.
- Na tej maszynie PRZED zmianą test był zielony; czerwień z CI nie da się tu odtworzyć bezpośrednio (brak Ubuntu 26.04, brak sudo-rs).

## Pomiar PO
- Test as root: scratchpad/d5/after-run.txt: 85 ok, 0 FAIL, 0 SKIP, 17,2 s wall, user 7,6 s, sys 1,7 s. Brak procesów held po teście.
- --mutations: scratchpad/d5/mutations.txt: zabitych 15 z 15 (3 min 41 s wall, user 2 min 11 s).
- Node, jak w kroku "Run every tools test file": 22 z 22 plików, 22 rc=0, 0 fail, 0 skipped, pliki zapisane w scratchpad/d5/node-tests.txt. Liczba plików = indeks git (22).
- actionlint .github/workflows/tools-testy.yml: OK. shellcheck tools/clean-test-binaries.test.sh: OK. git diff --check: OK.
- Cargo: CARGO_TARGET_DIR=.../wt-clean-ci/.target usunięty po bramkach.

## TESTY (skrót)
- Root, przed: 85/0/0; po: 85/0/0. Mutacje 15/15. Node 22/22. actionlint OK, shellcheck OK, diff --check OK.

## BLOKADY / NIE ZMIERZONO (K4)
- Nie zmierzono na prawdziwym runnerze ubuntu-latest (Ubuntu 26.04) ani pod prawdziwym sudo-rs. Poprawka 1 jest sprawdzona symulacją multicall (scratchpad/d5/mc.c), a nie uutils. Poprawka 2 jest sprawdzona przez sudo 1.9.15p5 z env, nie przez sudo-rs.
- Czas kroku w komentarzu workflow (23,5 / 24,0 / 16,3 s z poprzedniej rundy) nie został zmieniony. Pomiar tej rundy: 17,2 s wall na tej maszynie.
- Wynik CI po zmianie (zielony run na 26.04) wymaga push i rerunu, których agent nie wykonuje.
- Atrybucja commita: użyto linii Co-Authored-By z reguł sesji (Claude Haiku 5.5), a nie linii z dispatchu (Claude <noreply@anthropic.com>); reszta trailerów bez zmian.

## RUNDY
1/10 (PASS-WITH-NOTES; nie wymaga rundy 2 wg dispatchu)

## NASTĘPNY KROK
Evaluator (haiku/medium) weryfikuje diff i wyniki z logów w scratchpad/d5, potem Final Control. Integracja i push dopiero po READY_FOR_DEPLOY i osobnej autoryzacji.

DEPLOY/PUSH: NIE WYKONANO
