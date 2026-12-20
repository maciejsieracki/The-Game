STATUS: PASS
DOMAIN: PROCESS
TEMAT: R-CLAUDE-NATIVE-HARNESS-A-20261220
GOAL: harness natywnej próby „Nowa gra” jako narzędzie w repo (run-newgame.mjs + run.sh + README.md)
ZMIANY/COMMIT: src-tauri/frontend-v2/tools/native-harness/{run-newgame.mjs,run.sh,README.md}, package.json (harness:native), README.md (sekcja). Branch claude-wip/native-harness-a.
TESTY: node --check OK; bash -n OK; run.sh bez NATIVE_APP -> "brak binarki", rc=2; z nieistniejącą binarką -> rc=2 (też przez npm run harness:native i bezpośrednio run-newgame.mjs); pgrep Xvfb/tauri-driver przed i po: puste; npm run check rc=0; git diff --check rc=0. Próba natywna NIE uruchamiana (zakaz).
BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Evaluator
DEPLOY/PUSH: NIE WYKONANO
