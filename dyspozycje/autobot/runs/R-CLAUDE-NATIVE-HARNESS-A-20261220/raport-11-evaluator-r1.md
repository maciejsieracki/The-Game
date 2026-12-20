STATUS: PASS-WITH-NOTES
DOMAIN: PROCESS
TEMAT: R-CLAUDE-NATIVE-HARNESS-A-20261220
GOAL: harness natywnej próby „Nowa gra” jako narzędzie w repo
ZMIANY/COMMIT: 1c4f2d28c; diff vs 04bf0b28d = 5 plików (+174): tools/native-harness/{run-newgame.mjs,run.sh,README.md}, package.json (harness:native), README.md frontend-v2 (sekcja). Wszystko w allowliście; gra/ nietknięte; autor Claude <noreply@anthropic.com>, ostatnia linia Claude-Session OK.
TESTY (własny świeży worktree): diff run-newgame4.mjs vs run-newgame.mjs = tylko nagłówek, parametryzacja (argv/env, kod 2), verdict + process.exit; logika oceny bez zmian. Brak ścieżek absolutnych. node --check rc=0; bash -n rc=0; run.sh bez NATIVE_APP rc=2 „brak binarki"; z nieistniejącą/niewykonywalną binarką rc=2 (run.sh, npm run harness:native, node bezpośrednio, bez argumentów); pgrep Xvfb/tauri-driver przed i po: puste; npm run check rc=0; git diff --check rc=0. Próby natywnej nie uruchamiano (zakaz).
BLOKADY: brak
UWAGI (nie blokujące): (1) domyślny katalog wyjścia $PWD/out-<czas> bez wpisu w .gitignore — przy uruchomieniu z frontend-v2 zaśmieca drzewo; (2) run.sh nie weryfikuje startu Xvfb/tauri-driver poza czekaniem na /status (udokumentowane w README); (3) trap INT/TERM nie robi exit (EXIT trap i tak sprząta). Ścieżki sukcesu (PASS/FAIL na realnej binarce) nieprzetestowane — zakaz.
RUNDY: 1/5
NASTĘPNY KROK: Final Control
DEPLOY/PUSH: NIE WYKONANO
