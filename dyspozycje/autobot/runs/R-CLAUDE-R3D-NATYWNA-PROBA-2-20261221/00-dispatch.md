# DISPATCH R-CLAUDE-R3D-NATYWNA-PROBA-2-20261221 (3D: OPUS low wszystkie etapy)
ZGODA WŁAŚCICIELA: ABC=A (2026-12-21) — DOKŁADNIE JEDNO natywne uruchomienie aplikacji Tauri pod Xvfb (llvmpipe).
GOAL: po naprawie df06fe283 (show przed create_surface na Linux) sprawdzić natywnie 4 punkty z próby #1 (runs/R-CLAUDE-R3D-NATYWNA-PROBA-20261221): (1) show/hide/focus okna map3d i przełącznik 2D/3D, (2) przezroczysty webview przyjmuje wejście (drag/kółko → gpu3d_input → zmiana kamery/klatki), (3) format powierzchni GpuCopy czy Readback (log), (4) gpu3d_input z pustą capability (odrzucenie).
Narzędzia: harness src-tauri/frontend-v2/tools/native-harness/run-gpu3d-proba.{sh,mjs}, gpu3d-x11.py (z próby #1; contractVersion już dodany). Build release z features gpu3d + tauri/custom-protocol; CARGO_TARGET_DIR prywatny w worktree, usunąć po próbie.
ALLOWLISTA: harness (poprawki tylko instrumentacji), runs/<ID>/ (raport, dowody: log, wynik.json, zrzuty PNG, stderr jako .txt). BEZ zmian kodu gry; gdy wada — opisz i zaproponuj temat naprawczy.
Wynik per punkt: PASS/FAIL/NIE_ZMIERZONO z dowodem (md5 zrzutów, linie logu).
