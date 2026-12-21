# 00-dispatch — R-CLAUDE-CI-ODCZYT-2-20261221 (rozpoznanie tylko do odczytu, SONNET)

GOAL: po merge CI-WIN-WORKDIR odczytać przez `gh api` REST przebiegi rust-engine.yml (Linux i Windows) oraz frontend-v2.yml
dla HEAD gałęzi rust-port-wip/civ3-claude-20261220 (ten commit lub nowszy). Czekaj na zakończenie (pętla co 3 min, max ~60 min;
jeśli kolejny push anuluje przebieg, przejdź na najnowszy). Ustal: wynik każdego kroku (Windows: czy testy ruszyły; Linux: All engine targets, Clippy),
dokładne błędy z logów (fragment), propozycje tematów naprawczych (ID, plik:linia). Bez zmian w repo, bez pushu, PR, merge, deploy.
