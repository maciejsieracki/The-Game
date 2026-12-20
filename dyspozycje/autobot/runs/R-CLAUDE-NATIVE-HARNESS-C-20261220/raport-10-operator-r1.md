STATUS: PASS
DOMAIN: PROCESS
TEMAT: R-CLAUDE-NATIVE-HARNESS-C-20261220
GOAL: instrukcja harnessu natywnego prowadzi do działającej próby za pierwszym razem (build z custom-protocol, detekcja devUrl, uwagi FC A)
ZMIANY/COMMIT: worktree /tmp/claude-0/s/652261097068/op-nc-wt, gałąź claude-wip/native-harness-c. Pliki: src-tauri/frontend-v2/{.gitignore,README.md}, tools/native-harness/{README.md,run.sh,run-newgame.mjs,detect-devurl.mjs (nowy),detect-devurl.test.mjs (nowy)}. SHA w odpowiedzi strukturalnej.
 - README: sekcja „Budowa binarki do próby” (npx vite build -> cargo build --locked --features tauri/custom-protocol albo cargo tauri build; ścieżka <target>/debug/civ-desktop); wzmianka w README frontend-v2.
 - run-newgame.mjs: detekcja strony „Could not connect to 127.0.0.1” w pętli oczekiwania i po niej -> rc=1 z komunikatem „binarka ładuje devUrl — zbuduj z custom-protocol”; funkcja isDevUrlFailure wydzielona.
 - run.sh: sprawdzenie, że Xvfb żyje po starcie (inaczej komunikat + rc=1), trap EXIT + INT/TERM z exit 130/143.
 - .gitignore: out-*/.
TESTY: PRZED: bez NATIVE_APP rc=2, z /nonexistent rc=2, npm run check rc=0, pgrep brak procesów. PO: node --check (2 pliki) i bash -n OK; node --test detect-devurl.test.mjs 3/3 pass; dry-run bez binarki rc=2, /nonexistent rc=2; npm run check rc=0; git diff --check rc=0; pgrep (Xvfb/tauri-driver/WebKit) brak. Nie uruchamiano aplikacji natywnej ani Xvfb; ścieżka „Xvfb nie wystartował” i traps nieprzetestowane wykonawczo (NIE_ZMIERZONO).
BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Evaluator
DEPLOY/PUSH: NIE WYKONANO
