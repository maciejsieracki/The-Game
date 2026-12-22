# DISPATCH R-CLAUDE-R3D-HARNESS-PROBA4-20261222 (3D: OPUS low wszystkie etapy)
GOAL: przygotować harness natywny do próby #4 (próba wymaga osobnej zgody — NIE uruchamiać natywnej aplikacji):
1. tools/native-harness/run-gpu3d-proba.mjs:68 — licznik gpu3d_input działa mimo Object.freeze(core) w tauri 2.11.5: czytać window.civMap3dInput.stats() (WEJSCIE-DIAG c8d6d3907) i LoopStats.inputs_accepted/rejected zamiast podmiany invoke.
2. Menedżer okien pod Xvfb (np. lekki WM z apt, dostępny w środowisku) uruchamiany przez harness, by mierzyć fokus okna (P1 z próby #3 = NIE_ZMIERZONO); jeśli WM niedostępny — czytelny komunikat i pomiar pominięty jawnie.
3. Plan próby #4 jako plik w runs/<ID>/ (punkty P1–P4 z próby #3, oczekiwane wartości, teren widoczny po TEREN-NATYWNY, rzeki po RZEKI-OKNO-LOD).
DOWÓD: testy node harnessu (np. symulowany zamrożony core) + suche uruchomienie skryptów bez budowy aplikacji (--dry-run lub test jednostkowy).
ALLOWLISTA: tools/native-harness/**, src-tauri/frontend-v2/public/map3d/** (tylko odczyt stats), runs/<ID>/.
BRAMKI: node --test harnessu, diff --check, istniejące testy harnessu zielone.
