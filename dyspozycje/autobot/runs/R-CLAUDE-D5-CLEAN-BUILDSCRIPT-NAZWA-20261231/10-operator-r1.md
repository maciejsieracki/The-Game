STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CLEAN-BUILDSCRIPT-NAZWA-20261231
GOAL: Test tools/clean-test-binaries.test.sh wykrywa proces build-script niezależnie od nazwy (build-script-build albo build_script_build); usunięty szum "No such file" w pętli wykrywania; 85/0/0; mutacje 15/15; shellcheck i git diff --check.
ZMIANY/COMMIT: commit 218d9016a4 na gałęzi claude-wip/d5-cb2 (worktree /tmp/claude-0/s/978716030049/scratchpad/wt-cb2). Allowlista: tools/clean-test-binaries.test.sh (5 wstawień, 2 usunięcia, funkcja build_script_alive). Skrypt tools/clean-test-binaries.sh nie zmieniony. gra/ nietknięte. Raport nie został dodany do commita (plik niezacommitowany w katalogu runu).
  Zmiana 1: wzorzec 'build-script-build' zastąpiony przez grep -Eq 'build[-_]script[-_]build' (linia ~127).
  Zmiana 2: 2>/dev/null przeniesione przed "<" w tr (linia ~125), usuwa "No such file" przy znikającym procesie.
  stop_cargo: nie dopasowuje po nazwie, tylko po PID-ach potomków i wzorcu ścieżki CARGO_PATS, więc obsługuje obie nazwy bez zmian. diag_cargo_tree już miał poprawne przekierowanie.
TESTY:
  PRZED (baza 9186633870): tools/clean-test-binaries.test.sh: 85 ok, 0 FAIL, 0 SKIP; real 29,5 s, user 8,1 s (uruchomienie jako root, cargo 1.97.0). Lokalnie test przeszedł, bo cargo tutaj nazywa proces z myślnikami; błąd CI dotyczy wariantu z podkreślnikami. Szum "No such file": 0 linii w logu (nie wystąpił w tym przebiegu, ale defekt jest w kodzie: sprawdzone osobno na /proc/999999/cmdline, wariant bez 2>/dev/null przed "<" wypisuje błąd, wariant poprawiony nie).
  PO (commit 218d9016a4): 85 ok, 0 FAIL, 0 SKIP, rc=0; real 12,6 s, user 7,5 s (ponowny przebieg, bez narzutu mutacji). Szum "No such file": 0.
  K1 odtworzenie (atrapa, poza suitą): kopia bash o nazwie .../debug/build/livecrate/x/out/build_script_build jako potomek wrappera bash (bez exec), build_script_alive: przed poprawką NIE WYKRYTO, po poprawce ALIVE. Prawdziwy cargo z podkreślnikami na tym runnerze nie był dostępny (cargo 1.97 daje myślniki), więc odtworzenie na atrapie.
  Mutacje: --mutations: zabitych 15 z 15 (rc=0), real 4 min 6 s, user 1 min 52 s.
  shellcheck 0.9.0 (lokalnie): tools/clean-test-binaries.test.sh i tools/clean-test-binaries.sh, rc=0, bez uwag.
  shellcheck >=0.11: NIE WYKONANO - w środowisku brak takiej wersji i nie instaluję narzędzi bez zgody.
  git diff --check: rc=0.
  Uwaga do liczby testów: dispatch wymaga 85/0/0 (K2), więc nie dodawałem stałego sprawdzenia dla atrapy build_script_build. Regresja tej nazwy nie jest więc chroniona przez suitę; dodanie takiego sprawdzenia dałoby 86 ok i wymaga osobnej decyzji (poza K2).
BLOKADY:
  - shellcheck >=0.11 niedostępny lokalnie (K1/K3: wymagane "shellcheck 0.9 i >=0.11"). Do wykonania przez CI albo po zainstalowaniu.
  - Brak stałego testu regresji dla nazwy z podkreślnikami w suitcie (zgodnie z K2 85/0/0).
  - Brak prawdziwego cargo z podkreślnikami w nazwie procesu lokalnie; odtworzenie na atrapie.
RUNDY: 1/10
NASTĘPNY KROK: Evaluator: sprawdzić commit 218d9016a4 (diff tools/clean-test-binaries.test.sh), powtórzyć odtworzenie atrapy, shellcheck >=0.11 na CI lub lokalnie. Potem Final Control.
DEPLOY/PUSH: NIE WYKONANO

Dodatkowo (dla orkiestratora): zgodnie z dispatchem nie usuwałem worktree tematu. Katalog CARGO_TARGET_DIR (.target w worktree) usunięty po bramkach. Tymczasowy katalog atrapy w scratchpadzie usunięty.
