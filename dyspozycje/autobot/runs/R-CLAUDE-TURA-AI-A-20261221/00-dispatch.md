# 00-dispatch — R-CLAUDE-TURA-AI-A-20261221 (implementacja część A, SONNET)

GOAL: wg rozpoznania dyspozycje/autobot/runs/R-CLAUDE-TURA-AI-ROZPOZNANIE-*/raport-1*.md (faza AI w playable.rs ok. :2153 jest pusta,
`ai_turn.rs` poza drzewem modułów): po SESJA-AI-C-A (AI są w state.players, merge bca73cb0e) podpiąć turę AI do advance_turn jak web (pin 07d2fbd72):
adapter stanu → wejścia decyzji AI oraz egzekutor podstawowych akcji: budowa w mieście, ruch jednostek, zakładanie miast, koniec tury
(kolejność i RNG 1:1 jak web; najpierw przeczytaj kod weba `git show 07d2fbd72:gra/src/...` wskazany w rozpoznaniu).
Część B (osobno): atak, marsz wojenny, zakup, badania, kolejność dyplomacja→ruch.
Testy: wektory/scenariusze z weba (np. N tur na seedach 11/7/42: liczba miast AI, pozycje jednostek, kolejka budowy) — generator na pinie, porównanie dokładne;
advance_turn nadal Ok; save→load→save bajt w bajt po turach AI.
Allowlista: rust-port/engine/src/** potrzebne dla fazy AI (playable.rs, ai_turn.rs + mod.rs, nowe moduły ai_*), rust-port/engine/tests/p6_tura_ai_a*.rs + wektory, generator.
NIE ruszaj mapgen/*, bridge.rs (poza koniecznym), src-tauri/frontend-v2.
Bramki: pełny cargo test --locked engine (prywatny CARGO_TARGET_DIR jeśli wspólny daje „never executed”), fmt --check, clippy -D warnings, git diff --check.
Env: CARGO_INCREMENTAL=0 CARGO_PROFILE_DEV_DEBUG=0 CARGO_PROFILE_TEST_DEBUG=0; target: /tmp/claude-0/s/652261097068/tura-a-target (usuń po bramkach).
Bez pushu, PR, merge, deploy.
