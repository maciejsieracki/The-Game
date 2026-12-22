# DISPATCH R-CLAUDE-TURA-AI-D-B-20261222 (nie-3D: SONNET high wszystkie etapy)
GOAL: część B tury AI jak web: marchGuard, powerRank, civAiProfile, flanking 4b2 (warrand), decideAIDiplomacy, oblężenie/szturm AI — wg rozpoznania runs/R-CLAUDE-TURA-AI-ROZPOZNANIE-20261220 i raportów TURA-AI-A..D-A. Jeśli za duże: B1 = marchGuard+powerRank+civAiProfile, reszta opisana jako B2.
ALLOWLISTA: rust-port/engine/src/** (moduły tury AI), rust-port/engine/tests/**, runs/<ID>/. NIE mapgen, NIE bridge/commands.
ZROBIONE: TURA-AI-A, B, C, D-A (pula Nauki, zakupy; 0fe580ed8).
CARGO_TARGET_DIR prywatny w worktree, usuwany po bramce. Nowy kod po angielsku. Parytet 1:1 z webem (pin 07d2fbd72): najpierw kod web (git show/grep), odstępstwa tylko udokumentowane.
BRAMKI: cargo test engine pełny, clippy -D warnings, fmt, diff --check; testy porównawcze z webem.
