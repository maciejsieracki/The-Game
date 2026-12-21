# 00-dispatch — R-CLAUDE-CI-UNICODE-B-20261221 (rozpoznanie tylko do odczytu, SONNET)

GOAL: Odczytać przebieg CI (rust-engine.yml, frontend-v2.yml, tauri-windows.yml jeśli uruchomiony) dla bieżącego HEAD gałęzi
`rust-port-wip/civ3-claude-20261220` (po merge CI-UNICODE-A c3fd59791 lub nowszym) i ustalić: czy Linux i Windows są zielone,
czy test strip_diacritics (p6_1d_civ_bonuses) przechodzi na stable CI, jakie kroki/testy jeszcze padają i dlaczego.

Narzędzie: wyłącznie `gh api` REST (repos/maciejsieracki/The-Game/actions/runs?branch=..., .../jobs, logi jobów). Bez GraphQL.
Jeśli przebieg jeszcze trwa — poczekaj rozsądnie (max ~30 min, sleep w pętli co 2-3 min), potem raportuj stan.
Allowlista: brak zmian w repo. Raport do runDir: wyniki jobów (nazwa, conclusion), dokładne błędy (fragment logu), propozycja tematów naprawczych (ID, plik:linia).
Bez pushu, PR, merge, deploy.
