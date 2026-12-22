STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-R3D-HARNESS-PROBA4-20261222
GOAL: harness natywny gotowy do próby #4 (licznik wejścia mimo Object.freeze(core), WM pod Xvfb do pomiaru fokusu, plan próby #4) — bez uruchamiania aplikacji
ZMIANY/COMMIT: 1c165f01dea1f6b9920937c1b880fbaff1522b93 (gałąź claude-wip/r3d-harness4, baza f2113c0e3). Pliki:
- src-tauri/frontend-v2/tools/native-harness/gpu3d-proba-lib.mjs (nowy): READ_INPUT_STATS / readInputStats (civMap3dInput.stats()), parseLoopStatsTrace (LoopStats.inputs_accepted/rejected ze śladu `gpu3d: trace: input #n from "..." accepted|rejected`, CIV_GPU3D_TRACE — LoopStats nie ma komendy IPC, a Rust poza allowlistą; ślad próbkowany = dolna granica), deltaStats, p2Verdict (z powodami), p1Verdict (fokus tylko z WM, inaczej NIE_ZMIERZONO bez obniżania werdyktu), pickWindowManager.
- run-gpu3d-proba.mjs: usunięta podmiana core.invoke (dawna l.68); odczyt stats() przed/po gestach + LoopStats z APP_STDERR; p1 z WM; p4 zapisuje LoopStats; tryb --dry-run (rc=0), brak argumentów rc=2.
- run-gpu3d-proba.sh: wybór i start WM (openbox, matchbox-window-manager, fluxbox, icewm, twm; CIV_HARNESS_WM=<nazwa>|none), wm.log, komunikat „brak WM … NIE_ZMIERZONO”, przekazanie APP_STDERR/CIV_HARNESS_WM, --dry-run.
- gpu3d-x11.py: tops() schodzi do nazwanego klienta w ramce WM (pozycja bezwzględna przez translate_coords), focus_top zwraca okno z listy.
- README.md harnessu: sekcja próby gpu3d.
- dyspozycje/autobot/runs/R-CLAUDE-R3D-HARNESS-PROBA4-20261222/PLAN-PROBY-4.md: P1–P4 z próby #3, oczekiwane wartości, teren (51f437acb) i rzeki (9ed28d5f3) — oba w bazie (merge-base OK), także c8d6d3907.
Środowisko: zainstalowano openbox (apt-get install -y openbox, rc=0) — nie jest w repo; do skryptu środowiska (temat ENV) warto dopisać.
TESTY:
- PRZED: node --test detect-devurl.test.mjs 3/3 pass; `node run-gpu3d-proba.mjs --dry-run` → „BŁĄD: TypeError: fetch failed” (brak trybu suchego); stary gpu3d-x11.py pod Xvfb+openbox z oknem testowym „Civ The Game - 3D map” zwraca tylko okno „Openbox” (map3d niewidoczne w ramce WM).
- PO: `node --test tools/native-harness/*.test.mjs` 11/11 pass (w tym: zamrożony core + prawdziwy public/map3d/input.js — stary wrapper liczy 0, stats() liczy sent=ok=liczba wywołań; err przy odrzuceniu; parsowanie śladu; werdykty; wybór WM; suche uruchomienie .mjs i .sh). `bash -n`, `node --check` OK; `run-gpu3d-proba.sh --dry-run` → „WM: openbox” + plan JSON. Nowy gpu3d-x11.py pod Xvfb :93 z oknem testowym python-xlib: bez WM i z openbox znajduje okno map3d (openbox: x=250,y=207 w ramce) i focus = id okna (dowód: scratchpad/h4/x11-smoke.txt). `git diff --cached --check` czysto.
- Aplikacja natywna NIE uruchamiana; cargo nie używane (brak zmian Rust), brak .target do usunięcia.
BLOKADY: brak. Uwagi: (1) allowlista mówi tools/native-harness/** — faktyczna ścieżka src-tauri/frontend-v2/tools/native-harness/; (2) licznik Rust = ślad stderr, nie bezpośredni odczyt LoopStats (wymagałby komendy w src-tauri, poza allowlistą); (3) fokus pod openbox zweryfikowany na oknie testowym, nie na oknie Tauri.
RUNDY: 1/5
NASTĘPNY KROK: Evaluator
DEPLOY/PUSH: NIE WYKONANO
