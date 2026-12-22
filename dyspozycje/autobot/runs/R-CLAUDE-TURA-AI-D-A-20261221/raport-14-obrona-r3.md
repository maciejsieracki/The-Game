STATUS: PASS
DOMAIN: GAME
TEMAT: R-CLAUDE-TURA-AI-D-A-20261221
GOAL: zakup jednostek za zloto i dokonczenie rekrutacji w turze AI jak web
ZMIANY/COMMIT: rust-port/engine/src/domain/ai_turn_purchase.rs, rust-port/engine/tests/p6_tura_ai_d.rs; commit po bazie 3798fda39 (SHA w odpowiedzi strukturalnej)
 1. owner_difficulty: tylko typ_city_copy_owners (web effectiveGameDifficultyForOwnerPure); usunieto simplified_diplomacy_owners i pending_same_type_rival_owner_ids. Test only_type_copy_owner_pays_city_state_difficulty (easy/normal/hard; na starym kodzie pada: 5 vs 10).
 2. civ_manpower_mults(None) -> owner_manpower_mults = civ_manpower_matrix_mults(None, Some((macierz, civ_key))) (2 miejsca).
 3. Naglowek modulu: dopisano luke stockPaid przy spawnie jednostki.
TESTY: fmt OK; diff --check OK; clippy -D warnings (lib + p6_tura_ai_d) OK; p6_tura_ai_d 24/24; lib 221/221; p6_tura_ai_a 13/13; _b 6/6; _c 13/13; p6_r7k7c 7/7.
BLOKADY: brak
RUNDY: 3/5
NASTEPNY KROK: Evaluator / Final Control
DEPLOY/PUSH: NIE WYKONANO
