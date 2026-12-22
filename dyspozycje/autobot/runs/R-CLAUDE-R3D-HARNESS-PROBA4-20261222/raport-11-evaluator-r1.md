STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-R3D-HARNESS-PROBA4-20261222
GOAL: harness natywny gotowy do próby #4 (licznik wejścia mimo Object.freeze(core), WM pod Xvfb, plan próby #4) bez uruchamiania aplikacji
ZMIANY/COMMIT: oceniany 1c165f01d (baza f2113c0e3, 1 commit). Diff 7 plików, wszystkie w src-tauri/frontend-v2/tools/native-harness/** oraz dyspozycje/autobot/runs/<ID>/PLAN-PROBY-4.md — zgodne z allowlistą (public/map3d nietknięte). Evaluator nic nie zmieniał.
TESTY (własny świeży worktree, usunięty):
- git diff --check f2113c0e..1c165f01: czysto.
- node --test tools/native-harness/*.test.mjs: 11/11 pass.
- run-gpu3d-proba.mjs --dry-run rc=0 (plan JSON); bez argumentów rc=2.
- run-gpu3d-proba.sh --dry-run → "WM: openbox"; CIV_HARNESS_WM=none → jawny komunikat NIE_ZMIERZONO.
- Weryfikacja krzyżowa: public/map3d/input.js ma stats() (l.51); regex śladu zgodny z src-tauri/src/gpu3d/mod.rs:373/403-407 (`input #{count} from {sender:?} accepted|rejected`), count = osobna suma accepted/rejected w LoopStats (count_input l.383) — parser poprawny.
- Podmiana core.invoke usunięta (dawna l.68). Plan P1–P4 z oczekiwanymi wartościami, teren 51f437acb, rzeki 9ed28d5f3 obecny.
- Aplikacji natywnej nie uruchamiano; cargo nieużywane (brak zmian Rust).
BLOKADY: brak.
UWAGI (nie blokują): (1) ślad próbkowany (pierwsze 20, potem co 100) — delta inputs_accepted może dać fałszywe 0, jeśli licznik przed gestami >20 a po <kolejnej wielokrotności 100; plan to opisuje jako dolną granicę, przy próbie z zimnego startu nieistotne. (2) openbox zainstalowany w środowisku ad hoc, nie w skrypcie środowiska. (3) fokus pod WM zweryfikowany na oknie testowym, nie Tauri.
RUNDY: 1/5
NASTĘPNY KROK: Final Control
DEPLOY/PUSH: NIE WYKONANO
