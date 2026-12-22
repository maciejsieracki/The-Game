STATUS: PASS
DOMAIN: GAME
TEMAT: R-CLAUDE-TURA-AI-D-B-20261222
GOAL: czesc B tury AI jak web (B1: marchGuard + powerRank + civAiProfile); runda 2 = naprawa ustalen Evaluatora r1
ZMIANY/COMMIT: 6cda367593a711abe461df6731865331415bb971 (claude-wip/tura-ai-db, baza dc009442d). Pliki: rust-port/engine/src/domain/ai_march_guard.rs, rust-port/engine/tests/p6_tura_ai_db.rs.
1. for_owner liczy wojne tylko z graczami posiadajacymi miasto w state.cities (web atWarWithCivFor, main.ts:35014); test straz_marszu_ignoruje_wojne_z_graczem_bez_miast (g01: ze strazA -> po usunieciu miast przeciwnikow w wojnie brak straznika).
2. Usuniety martwy kod `known` i `let _ = &known;`.
3. Test faza_sesji_liczy_ranga_moc_i_profil_z_realnego_stanu: AiPhaseInputs::new na stanie g01 -> power Some, power_rank w 1..=n, opts_for zgodne (rank, tablica mocy, profil == owner_ai_profile).
4. Naglowek modulu: odstepstwo 5 (blad engine_territory_nodes po cichu wylacza straznika) + opis reguly wojny z wlascicielem miast.
TESTY: cargo fmt --check OK; clippy -D warnings --lib + --test p6_tura_ai_db OK; p6_tura_ai_db 14/14 (w tym 2 nowe; parytet 122/122 bez zmian); lib ai_march 5/5; p6_tura_ai_a 13, b 6, c 13, d 24 zielone; git diff --check OK. NIE_ZMIERZONO: clippy --tests dla calego silnika (bridge_contract nie kompiluje sie w sparse-worktree: brak src-tauri/src/lib.rs, srodowiskowe, niezwiazane ze zmiana); pelny cargo test.
BLOKADY: brak
RUNDY: 2/5
NASTEPNY KROK: Evaluator/Final Control; potem B2
DEPLOY/PUSH: NIE WYKONANO
