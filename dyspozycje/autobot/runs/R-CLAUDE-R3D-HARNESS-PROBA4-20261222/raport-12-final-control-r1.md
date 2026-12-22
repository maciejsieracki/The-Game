STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-R3D-HARNESS-PROBA4-20261222
GOAL: harness natywny gotowy do próby #4 (licznik wejścia mimo Object.freeze(core), WM pod Xvfb, plan próby #4) bez uruchamiania aplikacji
ZMIANY/COMMIT: weryfikowany 1c165f01d; baza f2113c0e3 jest przodkiem (merge-base OK), 1 commit. 7 plików: src-tauri/frontend-v2/tools/native-harness/** (6) + dyspozycje/autobot/runs/<ID>/PLAN-PROBY-4.md — w allowliście; public/map3d nietknięte. FC nic nie zmieniał.
TESTY (świeży worktree detach, usunięty):
- git diff --check f2113c0e3..1c165f01d: czysto.
- node --test tools/native-harness/*.test.mjs: 11/11 pass, 0 fail.
- run-gpu3d-proba.mjs --dry-run rc=0; bez argumentów rc=2.
- CIV_HARNESS_WM=none run-gpu3d-proba.sh --dry-run: jawny komunikat „pomiar fokusu pominięty (NIE_ZMIERZONO)”, wm:null.
- Brak podmiany core.invoke w run-gpu3d-proba.mjs; public/map3d/input.js:51 stats() istnieje.
- PLAN-PROBY-4.md zawiera P1–P4.
- Aplikacja natywna nie uruchamiana; cargo nieużywane (brak zmian Rust).
Tezy Operatora i Evaluatora potwierdzone.
BLOKADY: brak.
UWAGI: (1) licznik Rust = ślad stderr próbkowany (dolna granica); (2) openbox zainstalowany ad hoc, nie w skrypcie środowiska; (3) fokus pod WM sprawdzony na oknie testowym, nie Tauri; (4) kosmetyka: przy CIV_HARNESS_WM=none komunikat „szukano: none”.
RUNDY: 1/5
NASTĘPNY KROK: integracja orkiestratora
DEPLOY/PUSH: NIE WYKONANO
