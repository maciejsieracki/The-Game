STATUS: DECISION_REQUIRED
DOMAIN: GAME
TEMAT: R-CLAUDE-SESJA-MAPA-A-20261222
GOAL: sesja (PlayableGame::new / first_city) na wiernym generatorze mapgen::generate zamiast generate_map_opts.
ZMIANY/COMMIT: brak zmian; HEAD worktree bez zmian = d325ff1613a6901e07dd7021697fcce349a38457 (claude-wip/sesja-mapa-a). Lista ustaleń do naprawy w zadaniu Obrony rundy 1 była PUSTA (brak raportu Evaluatora w scratchpad/sm; jest tylko 10-operator-r1.md z DECISION_REQUIRED).
TESTY: nie uruchamiano (brak zmian kodu). Stan z raportu Operatora: fmt/clippy/diff --check OK; lib 232 ok, ale 3063 s zamiast 10 s; pełny cargo test engine NIE_ZMIERZONO; bridge_contract.rs:1522 FAILED już przed zmianą.
BLOKADY: decyzja orkiestratora o wydajności wiernego generatora w testach (A: opt-level profilu test/dev w engine/Cargo.toml - poza allowlistą; B: mniejsza mapa/cache w testach sesji; C: osobny temat optymalizacji mapgen). Obrona nie wybiera progu/zakresu sama i nie rozszerza allowlisty.
RUNDY: 1/5
NASTĘPNY KROK: orkiestrator rozstrzyga A/B/C (dopisek w 00-dispatch.md), potem runda 2 Operatora/Obrony z pełnym cargo test engine i Evaluator.
DEPLOY/PUSH: NIE WYKONANO
