STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-SESJA-AI-A-20261220
GOAL: Start sesji jak w webie (pin 07d2fbd72): new bez stolicy/jednostek, plan klastra w stanie, rejestr AI (id +1), relacje startowe, zapis/odczyt.
ZMIANY/COMMIT: 2780afed11ed65f2351ea00de28662779f10780a (gałąź claude-wip/sesja-ai-a, baza 31e19e7a9)
 Nowe: engine/src/domain/start_diplomacy.rs, start_city_names.rs, tests/p6_sesja_ai_a.rs (12 testów).
 Zmienione: domain/mod.rs, playable.rs (start_plan, PlayableStartPlan, new_with_founded_start_city), playable_map_gen.rs (generate_session_map_with_clusters, build_session_cluster_start_plan, OWNER_ID_SHIFT=1), 13 istniejących testów zaadaptowanych (zakładały stolicę po new).
 Odniesienia web: diplomacy-layers.ts:60-77,:93-113,:166-175; diplomacy-credibility.ts:665-686; civ-ai-data.ts:205-216; cluster-start.ts:380-404,:195-230; main.ts:10842,:10980-11001,:45176; setup.ts:476-480; cluster-spawn.ts:212,:248.
 Decyzje: AI w start_plan.ai_owners (nie w state.players); bridge.rs/frontend/src-tauri bez zmian; helper new_with_founded_start_city to rusztowanie do czasu komendy "załóż miasto" z części B.
TESTY: Podzbiór testów dotykających sesji (--lib + 45 plików test, w tym p6_sesja_ai_a): PRZED (baza 31e19e7a9) 747 passed / 0 failed; PO 767 passed / 0 failed. Po pierwszej zmianie było 68 FAILED (testy zakładały stolicę) - zaadaptowane. rustfmt/git diff --check czyste.
 NIE_ZMIERZONO: pełny cargo test silnika (~568 plików; 24 znane porażki bazy) - zmierzono tylko podzbiór; testy rust-port/client i src-tauri (używają PlayableGame/CreateSession; sesja natywna nie ma teraz stolicy/jednostki do części B) - nieuruchomione, ryzyko.
BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Evaluator; część B (komenda założenia miasta, spawn AI/miast-państw, front, flagi NOT_IMPLEMENTED, Q27).
DEPLOY/PUSH: NIE WYKONANO
