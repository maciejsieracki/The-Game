# DISPATCH R-CLAUDE-TURA-AI-D-A-20261221 (nie-3D: SONNET high wszystkie etapy)
GOAL: część A dalszej tury AI jak web (pin 07d2fbd72, gra/src AI): pula Nauki AI i zakup (gold purchase) AI w advance_turn, wg rozpoznania runs/R-CLAUDE-TURA-AI-ROZPOZNANIE-20261220 i raportów TURA-AI-A/B/C.
NAJPIERW czytaj web (git show 07d2fbd72:gra/src/...), potem port 1:1. Odstępstwa tylko udokumentowane w raporcie.
ZAKRES A: (1) pula Nauki AI (akumulacja i ukończenie badań jak web), (2) zakup jednostek/budynków przez AI jak web. Reszta (marchGuard, powerRank, civAiProfile, flanking, decideAIDiplomacy, oblężenie) = część B, NIE robić.
ALLOWLISTA: rust-port/engine/src/** (moduły tury AI i ich testy), rust-port/engine/tests/**, runs/<ID>/. NIE: rust-port/renderer, src-tauri, dane JSON budynków (trwa DATA-REPIN-BUDYNKI-B).
ZROBIONE (nie powtarzać): TURA-AI-A (adapter/egzekutor), B, C (atak/zdobycie, wybór badań, atak na człowieka odroczony).
CARGO_TARGET_DIR prywatny w worktree, usuwany po bramce. Nowy kod po angielsku.
BRAMKI: cargo test engine (pełny), clippy -D warnings, fmt, diff --check; testy porównawcze z webem dla obu mechanik.
