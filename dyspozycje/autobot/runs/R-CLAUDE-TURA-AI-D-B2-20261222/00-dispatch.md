# DISPATCH R-CLAUDE-TURA-AI-D-B2-20261222 (nie-3D: SONNET high wszystkie etapy)
GOAL: B2 tury AI jak web (z raportu TURA-AI-D-B): obrona domu 4b2, applyHomeWarPriorities/applyArmySeeksEnemyArmy (przyczyna warrand 20/30), flanking, decideAIDiplomacy, oblężenie/szturm AI, wykonanie requestAiMarchPassage, cele klastra. Jeśli za duże: B2a = 4b2 + priorytety wojny + flanking, reszta B2b opisana.
ALLOWLISTA: rust-port/engine/src/** (moduły AI), rust-port/engine/tests/**, runs/<ID>/. NIE sesja/playable new, NIE mapgen, NIE render DTO.
ZROBIONE: TURA-AI-A..D-A, D-B1 (6cda36759).
CARGO_TARGET_DIR prywatny w worktree, usuwany po bramce. Nowy kod po angielsku. Parytet 1:1 z webem (pin 07d2fbd72): najpierw kod web, odstępstwa tylko udokumentowane.
BRAMKI: cargo test engine pełny, clippy, fmt, diff --check; testy porównawcze z webem.
