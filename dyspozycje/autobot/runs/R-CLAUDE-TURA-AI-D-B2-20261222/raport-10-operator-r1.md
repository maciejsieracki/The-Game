STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-TURA-AI-D-B2-20261222
GOAL: B2 tury AI jak web (pin 07d2fbd72). Dostarczony zakres: B2a (dispatch dopuszcza podział), czyli obrona domu 4b2, priorytety wojny, "armia szuka armii", flanking; dodatkowo koncentracja i łączenie frontów w czasie wojny. B2b opisane niżej.

ZMIANY/COMMIT: 498d6473a243c8c9bc1b5a8e6332fae5de139724 (worktree /tmp/claude-0/s/652261097068/op-taidb2-wt, gałąź claude-wip/tura-ai-db2, baza e84ec2d56)

Kod (rust-port/engine/src/domain):
- ai_war_rules.rs (nowy): obrona domu 4b2, jednostki flankujące, siła jednostki, koncentracja i łączenie frontów.
- ai_home_war.rs (nowy): port planHomeWar (ai-war-home-defense.ts) z histerezą (atak/trzymaj/zwolniony, odbicie miasta).
- ai_army_seeks_army.rs (nowy): port planArmySeeksArmy.
- ai_turn_core/overlays.rs (nowy): applyHomeWarPriorities i applyArmySeeksEnemyArmy, wykonanie rozkazów.
- ai_turn_core.rs: 4b2, flanking, koncentracja wojenna, wywołanie obu nakładek po endTurn.
- ai_turn_profile.rs: AiTurnOpts.territory_nodes i home_war_memory.
- ai_turn_exec.rs: zapis pamięci obrony domu do stanu po decyzji właściciela.
- playable.rs: nowe pole PlayableStores.ai_home_war_memory_by_owner (serde default, pomijane gdy puste).
- ai_turn_attack.rs: unit_record pub(crate). mod.rs: rejestracja modułów.

Testy (rust-port/engine/tests):
- p6_tura_ai_db2.rs, p6_tura_ai_db2_gen.mjs, p6_tura_ai_db2_vectors/vectors.json (nowe; wektory z wykonania kodu weba: 563 kroki).
- p6_tura_ai_b.rs: losowe scenariusze wojenne asertowane 1:1 (30/30) zamiast progu >= 20.
- p6_tura_ai_b_gen.mjs, p6_tura_ai_db_gen.mjs: reset pamięci obrony domu przed każdym scenariuszem.
- p6_tura_ai_db.rs: ..AiTurnOpts::default() (nowe pola).

Uwagi do oceny:
1. playable.rs wychodzi poza ścisłe "moduły AI" (ten sam wzorzec co ai_research_current_by_owner z D-A). Sesji/playable new, mapgen i render DTO nie ruszano.
2. Świadome odstępstwo: web nie zapisuje pamięci obrony domu w sejwie, port ją zapisuje, żeby wczytanie nie zmieniało następnej decyzji AI.
3. Zmienione 2 wektory części B (wr10, wr11). Stare były artefaktem generatora: pamięć modułu weba (memoryByOwner) przechodziła między niezależnymi scenariuszami. Po resecie web daje ruch identyczny jak Rust. Wektory B przed zmianą odtwarzały się bajt w bajt ze starego generatora; po zmianie różnią się tylko te 2 (i nic w DB).
4. Port nie ma foundedBy: scenariusze ze zdobytym miastem w generatorze mają foundedByOwner=false. Flagi seaRaider / isGeneral nie istnieją w stanie sesji.

TESTY:
PRZED (HEAD e84ec2d56):
- cargo test --lib + p6_tura_ai_{a,b,c,d,db}: lib 232, a 13, b 6, c 13, d 24, db 14, wszystko OK; parytet B: warrand 20/30 (razem 75/85); db 122/122.
- Nowe wektory db2 na starym planiście (tymczasowa kopia HEAD, bez pamięci i terytorium, bo tych opcji nie było): 139/563 (defense 3/4, flank 1/4, muster 1/4, homewar 2/8, seek 3/6, sequence 9/17, rand 120/520).
PO:
- parytet B: warrand 30/30, razem 85/85; db 122/122; db2 563/563 (9 testów, w tym zapis pamięci w fazie AI i serde).
- pełny cargo test --no-fail-fast (engine): 4785 passed, 1 failed, 2 ignored, 600 zestawów.
  Jedyny FAIL: bridge_contract::tauri_shell_wires_the_same_command_and_event_contract (6 wobec oczekiwanych 2 wystąpień #[tauri::command] w src-tauri/src/lib.rs). Błąd istnieje na bazie: oba pliki są niezmienione przez ten temat, a HEAD ma 6 wystąpień.
- cargo clippy --all-targets -- -D warnings: exit 0.
- cargo fmt --check: exit 0.
- git diff --check (indeks, z nowymi plikami): OK.
- Po pełnym przebiegu zmieniono jeszcze tylko komentarze i pole "source" generatora db2; wektory przegenerowane z czystego archiwum pinu, p6_tura_ai_{b,db,db2} ponownie OK; wektory B i DB odtwarzają się bajt w bajt.
- Pełne testy i clippy wymagają src-tauri/src w sparse-checkout (include_str w bridge_contract.rs). Dodano tymczasowo i cofnięto do "dyspozycje, rust-port".
- CARGO_TARGET_DIR (.target) i kopie weba usunięte.

BLOKADY: brak dla tego tematu. Osobno: istniejący FAIL bridge_contract (liczba komend Tauri) wymaga własnego tematu lub jest już w kolejce; prawdopodobnie czerwieni CI (NIE_ZMIERZONO w CI).

POZOSTAŁE B2b (nieprzeportowane):
- decideAIDiplomacy (ai.ts ok. 6159-7487);
- oblężenie i szturm AI (w tym targetCityId w komendzie ruchu, której egzekutor portu nie ma);
- wykonanie requestAiMarchPassage;
- cele klastra;
- all-in na stolicę (warAllInCapital.ts, w grze włączony przez main.ts);
- kampania wodza, forty, ulepszenia;
- mgła AI, wioski, rememberedTargets (brak danych w stanie sesji).

RUNDY: 1/5
NASTĘPNY KROK: Evaluator (commit 498d6473a), potem Final Control; B2b jako osobny dispatch.
DEPLOY/PUSH: NIE WYKONANO
