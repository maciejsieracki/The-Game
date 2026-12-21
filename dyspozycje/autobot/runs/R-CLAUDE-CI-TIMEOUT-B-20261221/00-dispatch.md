# 00-dispatch — R-CLAUDE-CI-TIMEOUT-B-20261221 (odczyt CI, część B, tylko do odczytu, SONNET)

GOAL: po merge CI-TIMEOUT-A (timeout 90 min) odczytać przez `gh api` REST przebieg rust-engine.yml (Linux + Windows) dla HEAD gałęzi
rust-port-wip/civ3-claude-20261220 lub nowszego. Czekaj do zakończenia (pętla co 5 min, max ~120 min; przy anulowaniu przez nowy push przejdź na najnowszy).
Ustal: czas trwania i wynik każdego kroku (All engine targets, Clippy, benchmark, smoke), dokładne błędy (FAILED, panic, clippy — fragment logu, plik:linia),
propozycje tematów naprawczych. Bez zmian w repo, bez pushu, PR, merge, deploy.
