STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-TURA-AI-B-20261221
GOAL: tura AI w advance_turn zbliżona do weba (pin 07d2fbd72): canAfford, epoka, wojna (atak/wejście/marsz)
ZMIANY/COMMIT: 8d584d1d6f483eed6d6e1c18b8e92f89d778c54d (gałąź claude-wip/tura-ai-b). Pliki: engine/src/domain/ai_turn_core.rs, ai_turn_exec.rs, playable.rs (POZA allowlistą ai_turn*.rs: jedna linia, run_ai_phase -> run_ai_phase_session), tests/p6_tura_ai_b.rs, p6_tura_ai_b_gen.mjs, p6_tura_ai_b_vectors/vectors.json.
TESTY: PRZED (31 scenariuszy ręcznych): afford 5/12, epoch 2/5, war 3/14 = 10/31. PO: 12/12, 5/5, 14/14 = 31/31. Zestaw rozszerzony 85 scenariuszy: afford 34/36 (2 znane luki: mury_kamienne, galąź obrony), epoch 5/5, war 14/14, warrand (30 losowych) 20/30 (mierzone, próg >=20). p6_tura_ai_a 13/13. p6_tura_ai_b 6/6. Pełny cargo test --locked --no-fail-fast: 586 wyników, 4642 passed, 0 failed, 2 ignored. fmt OK, clippy -D warnings OK, git diff --check OK.
BLOKADY: brak. NIE zrealizowane (luki, z linią weba): badania AI (ai.ts:859; stan bez punktów badań), zakup jednostek (main.ts, ai_zakup_jednostki.rs niepodpięty), wykonanie Attack i zdobycie miasta (egzekutor: Attack deferred, Move na miasto wroga odrzucany), activeMarchGuard/marchGuard (ai.ts:994/1021), powerRank (ai.ts:1976), civAiProfile, visibleHexes, obrona domu 4b2 (ai.ts ~4055-4100), flanking, koncentracja armii, forcedWar/warAllIn, wodzowie, kolejność faz dyplomacja->ruch (Rust: Diplomacy przed Ai), epoka per właściciel = epoka startu.
RUNDY: 1/5
NASTĘPNY KROK: Evaluator; potem runda B2 na luki (badania, zakup, egzekucja ataku, obrona domu).
DEPLOY/PUSH: NIE WYKONANO
Decyzje techniczne (do REJESTR-RUST): API dwuwariantowe (decide_ai_turn_core/run_ai_phase = harness A bez canAfford; decide_ai_turn_session/run_ai_phase_session = produkcja w advance_turn); canAfford z economy.city_stock (suma po miastach właściciela); wojna = relacja War w state.war.diplomacy; w wojnie rally do stolicy wyłączony (web consolidationPeace=false).
