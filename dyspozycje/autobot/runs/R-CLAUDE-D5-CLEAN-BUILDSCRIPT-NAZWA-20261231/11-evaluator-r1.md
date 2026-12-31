STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CLEAN-BUILDSCRIPT-NAZWA-20261231
GOAL: Wykrywanie procesu build-script niezależnie od nazwy (build-script-build albo build_script_build); usunięty szum "No such file" w pętli wykrywania; test 85/0/0 jako root; mutacje 15/15; shellcheck 0.9 i >=0.11; git diff --check.
ZMIANY/COMMIT: Oceniany commit 218d9016a4 (gałąź claude-wip/d5-cb2), baza 9186633870 (dispatch). Diff własny commita: tylko tools/clean-test-binaries.test.sh (+5/-2, funkcja build_script_alive). Allowlista zachowana; gra/ nietknięte; skrypt tools/clean-test-binaries.sh nie zmieniony. Dispatch i raport operatora w katalogu runu (niezacommitowane). Evaluator nic nie commitował ani nie zmieniał w kodzie.
TESTY (wykonane przez Evaluatora we własnym worktree /tmp/claude-0/s/978716030049/scratchpad/eval-ILDSCRIPT-NAZWA-20261231-r1, detached 218d9016a4, usunięty po bramkach):
  - bash tools/clean-test-binaries.test.sh jako root (uid 0), cargo 1.97.0: "== wynik: 85 ok, 0 FAIL, 0 SKIP", rc=0, real 11,7 s, user 6,9 s. Test cargo build nie był pominięty (0 SKIP).
  - bash tools/clean-test-binaries.test.sh --mutations: "mutacje: zabitych 15 z 15", rc=0, real 3 min 19 s, user 1 min 54 s.
  - shellcheck 0.9.0 (lokalnie): tools/clean-test-binaries.test.sh i tools/clean-test-binaries.sh, rc=0, bez uwag.
  - shellcheck 0.11.0 (wheel shellcheck-py 0.11.0.1 z PyPI, rozpakowany do własnego katalogu, uruchomiony bezpośrednio): oba pliki rc=0, bez uwag.
  - git diff --check 14f628afb0 218d9016a4: rc=0.
  - Funkcja build_script_alive wyizolowana z pliku (sed) i uruchomiona na atrapach: proces o nazwie build_script_build -> ALIVE (dopasowany); build-script-build -> ALIVE; kontrola inna nazwa -> brak dopasowania. Potwierdza nową regex 'build[-_]script[-_]build'.
  - Baza (14f628afb0 / 9186633870) vs commit: w bazie build_script_alive używa "tr ... <file 2>/dev/null | grep -q 'build-script-build'" (przekierowanie stderr po "<", komunikat "No such file" nie jest tłumiony); w commicie 2>/dev/null stoi przed "<" i regex obejmuje oba warianty. diag_cargo_tree i stop_cargo w bazie już miały poprawną kolejność przekierowań i nie wymagały zmiany; stop_cargo dopasowuje po PID-ach i CARGO_PATS, nie po nazwie, więc obie nazwy obsługuje bez zmian.
  - Lokalny cargo 1.97.0 nazywa proces build-script-build (z myślnikami), zatem prawdziwy wariant z podkreślnikami nie został odtworzony na tym runnerze; odtworzenie jest atrapą (zgodnie z K1 dopuszczalne).
BLOKADY: brak. Uwaga (nie blokada): suita nie zawiera stałego testu dla nazwy z podkreślnikami i żadna z 15 mutacji nie cofa regexa do wersji tylko z myślnikami, więc regresja tej nazwy nie jest wykrywana przez suitę. Zgodne z K2 (85/0/0), ale dodanie atrapy dałoby 86 ok i wymagałoby decyzji o liczbie w K2.
RUNDY: 1/10
NASTĘPNY KROK: Final Control (bez zmian w kodzie). Opcjonalnie, poza zakresem K2: osobny test atrapy build_script_build oraz mutacja cofająca regex do 'build-script-build'.
DEPLOY/PUSH: NIE WYKONANO

Ustalenia (wszystkie niskiego priorytetu, nie blokują werdyktu):
1. tools/clean-test-binaries.test.sh:104 i :108 — komentarze nadal mówią wyłącznie o "build-script-build"; do ujednolicenia z nową nazwą (nit, bez wpływu na wynik).
2. tools/clean-test-binaries.test.sh:446 — etykieta testu "prawdziwy cargo build: proces build-script-build wystartowal" pozostała przy starej nazwie; na toolchainie z podkreślnikami etykieta byłaby myląca (nit).
3. Brak stałego testu regresji dla build_script_build w suicie oraz brak mutacji cofającej regex (pokrycie, nie błąd działania); decyzja o liczbie testów (85 vs 86) należy do właściciela/dispatchu.
