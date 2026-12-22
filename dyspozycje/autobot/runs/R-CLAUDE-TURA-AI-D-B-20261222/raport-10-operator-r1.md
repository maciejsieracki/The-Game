STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-TURA-AI-D-B-20261222
GOAL: czesc B tury AI jak w webie; zakres tej rundy = B1 (marchGuard + powerRank + civAiProfile), reszta jako B2
ZMIANY/COMMIT: dc009442df29786470b77201b5869a9c819b32a3 (galaz claude-wip/tura-ai-db). Nowe: rust-port/engine/src/domain/ai_turn_profile.rs, ai_march_guard.rs, tests/p6_tura_ai_db.rs, p6_tura_ai_db_gen.mjs, p6_tura_ai_db_vectors/vectors.json. Zmienione: ai_turn_core.rs, ai_turn_exec.rs, ai_turn_purchase.rs (owner_difficulty pub(crate)), mod.rs. Bez gra/, mapgen, bridge/commands.
TESTY (PRZED -> PO):
- p6_tura_ai_a 13 -> 13; b 6 -> 6 (PARYTET afford 36/36, epoch 5/5, war 14/14, warrand 20/30 - bez zmian); c 13 -> 13; d 24 -> 24.
- Nowy p6_tura_ai_db: 12 testow. Wektory z kodu weba (esbuild z pinu 07d2fbd72): 122 scenariusze (guard 14, guardrand 28, power 6, powerrand 24, profile 14, profilerand 36) + 45 profili civAiProfileForTyp. Parytet listy komend: bez opcji B1 (stan przed tematem) 87/122; z opcjami B1 122/122. Statystyki strazy web=Rust 41/41.
- lib: 221 -> 232 (11 nowych testow jednostkowych). Inne cele AI (ai_turn, p4_1h, p4_364, p6_kapitulacja, p6_r7k7c*, p6_sesja_ai_c_players, p6_unit_replace_l3_state, p6_victory_wiring, p6_wire_war_*, playable_slice, smoke, p6_repin_b2_production): wszystkie zielone.
- cargo fmt --check OK; clippy -D warnings (lib + p6_tura_ai_a..d, db) OK; git diff --check OK. Pelnego `cargo test` calego silnika (596 celow) nie uruchamiano; zielone cele wyzej to wszystkie dotykajace fazy AI. Znane czerwone sprzed tematu: p6_m00_skeleton, bridge_contract (nie kompiluje sie w sparse checkout).
BLOKADY: brak
ODSTEPSTWA (udokumentowane w naglowkach modulow):
1. Prosby o przemarsz (requestAiMarchPassage) tylko REJESTROWANE (AiOwnerReport.passage_requests), nie wykonywane - propozycje dyplomatyczne naleza do B2.
2. Brak trasy morskiej strazy (seaCostFor = undefined; port nie ma transportu AI), liczone deferred.
3. Okno lask wspolnej walki z barbarzynca (barbarianCooperationGrace) nie istnieje w stanie sesji; zgode daja tylko aktywne umowy/wojna/sojusz/wasal.
4. Moc wlascicieli liczona raz na faze (po badaniach i rekrutacji); brak mocy -> web fallbacki (ranga 1, populacja).
5. Miasta-panstwa w rankingu rozpoznawane z start_plan (simplified/typ_copy); flaga startCityState per miasto nie istnieje.
6. Strazy nie maja cache wskaznikow zablokowanych heksow miedzy wywolaniami (koszt trasy dopasowany adresem RuchHex, bo CostFn nie dostaje wspolrzednych).
7. Brak w porcie celow klastra: aiBypassClusterConsolidation / aiClusterOutsidePenalty sa zaimplementowane i przetestowane, ale planista ich jeszcze nie wola.
RUNDY: 1/5
POZOSTALOSC (B2): obrona domu 4b2 i applyHomeWarPriorities/applyArmySeeksEnemyArmy (to jest przyczyna warrand 20/30), flanking, decideAIDiplomacy, oblezenie/szturm AI, wykonanie requestAiMarchPassage, cele klastra.
NASTEPNY KROK: Evaluator B1; potem B2.
DEPLOY/PUSH: NIE WYKONANO
