STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-SURFACE-UKRYTE-OKNO-A-20261221
GOAL: gpu3d nie wyłącza się na Linux/GTK przez create_surface na ukrytym oknie map3d.
ZMIANY/COMMIT: df06fe2835220c34df1b3d1d7292f1e0e80fe5d6 (claude-wip/r3d-surface), baza ce7786e3e jest przodkiem (merge-base OK).
- diff --stat: 2 pliki (gpu3d/mod.rs +28/-3, native-harness/run-gpu3d-proba.mjs 1 linia) - w allowliście; git diff --check czysto.
- Kod zweryfikowany: show() przed create_surface tylko dla Linux+SeparateWindow, hide() przy błędzie powierzchni, apply_view (l.423) ustawia końcową widoczność; Windows/macOS ścieżka bez zmian (cfg!). Tezy Operatora/Evaluatora co do logiki potwierdzone.
TESTY (świeży worktree fc-...-r1):
- node --check harnessu: OK.
- cargo test --features gpu3d --lib gpu3d: NIE_ZMIERZONO w FC - kompilacja padła na "No space left on device" (dysk / 100%, 499 MB wolne). Wynik 36 passed opiera się na raportach Operatora i Evaluatora (dwa niezależne pomiary); nowy test czysto logiczny, przeczytany.
- clippy: NIE_ZMIERZONO w FC (jw.).
BLOKADY: INFRA - brak miejsca na dysku (civ3-target). Uwagi niekrytyczne: okno może zostać widoczne, gdy błąd po create_surface a przed apply_view; błysk okna przy starcie 2D na Linuksie; skuteczność na żywym GTK NIE_ZMIERZONO.
RUNDY: 1/5
NASTĘPNY KROK: orkiestrator - zwolnić dysk; opcjonalnie powtórzyć cargo test przed integracją; integracja.
DEPLOY/PUSH: NIE WYKONANO
