# 00-dispatch — R-CLAUDE-CI-ODCZYT-3-20261221 (odczyt CI, tylko do odczytu, SONNET)

GOAL: po merge CI-NORM-TERRAIN-A odczytać przez `gh api` REST przebiegi rust-engine.yml (Linux + Windows) i frontend-v2.yml dla HEAD
gałęzi rust-port-wip/civ3-claude-20261220 lub nowszego. Czekaj do zakończenia (pętla co 5 min, max ~120 min; jeśli nowy push anuluje przebieg,
przejdź na najnowszy). Ustal: wynik i czas każdego kroku (All engine targets, Clippy, Benchmark compile, smoke), dokładne błędy (FAILED/panic/clippy:
fragment logu, plik:linia), czy CI jest wreszcie zielone. Propozycje tematów naprawczych z ID. Bez zmian w repo, bez pushu, PR, merge, deploy.
