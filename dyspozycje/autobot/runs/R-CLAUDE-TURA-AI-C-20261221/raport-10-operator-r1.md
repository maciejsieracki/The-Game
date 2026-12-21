STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-TURA-AI-C-20261221
GOAL: dokonczyc ture AI jak web (pin 07d2fbd72): Attack + zdobycie miasta, badania, zakup, straz marszu/powerRank/profil/4b2/flankowanie, kolejnosc faz, luki parytetu (mury_kamienne, warrand).

ZMIANY/COMMIT:
- NOWE `rust-port/engine/src/domain/ai_turn_attack.rs`: wykonanie `Attack` (sklady `collectBattleRoster`, `rosterFieldPowerM`/`effectiveDefenderM`, `resolveAutoBattleByPower`, straty HP `floor(hp*(1-min(1,loss*waga linii)))`, zgon przy hp<=0) oraz zdobycie pustego, nieufortyfikowanego miasta wroga w stanie wojny ruchem sasiedniej jednostki wojskowej (`executeAiCityMove`/`canAiEnterEmptyEnemyCity`) przez `apply_storm_capture` na kopii stanu.
- `ai_turn_exec.rs`: `Attack` -> `exec_ai_attack` (liczniki `attacked`/`rejected`/`deferred`), `Move` na miasto wroga -> `try_capture_empty_city` (licznik `captured`), reszta ruchow bez zmian.
- `ai_turn_core.rs`: premia fortyfikacji pod zagrozeniem (web ai.ts:2132-2143, +180 dla mury/mury_kamienne/fort/baszta, `under_threat`).
- `domain/mod.rs`: `pub mod ai_turn_attack;` (POZA allowlista; uzasadnienie: rejestracja nowego modulu, jedyna zmiana).
- TESTY: `tests/p6_tura_ai_c.rs` (10 testow), `tests/p6_tura_ai_c_gen.mjs`, `tests/p6_tura_ai_c_vectors/resolve.json` (18 wektorow z KODU weba pinu 07d2fbd72, wykonanych esbuildem).

TESTY:
- PRZED: p6_tura_ai_a 13/13, p6_tura_ai_b 6/6; parytet B: afford 34/36, epoch 5/5, war 14/14, warrand 20/30, razem 73/85.
- PO: p6_tura_ai_a 13/13, p6_tura_ai_b 6/6, p6_tura_ai_c 10/10. Parytet planisty B bez zmian 73/85 (zmiana wykonawcy nie dotyka planisty; premia fortyfikacji nie zmienia wynikow wektorow, bo wektory nie maja zagrozen tego rodzaju poza mury_kamienne; NIE_ZMIERZONO wektorow dla scenariuszy z zagrozeniem).
- Pelny `cargo test --locked --no-fail-fast` (engine): 4655 passed, 1 failed = `bridge_contract::tauri_shell_wires_the_same_command_and_event_contract` (asercja szuka `generate_handler![engine_command, render_session]` w jednej linii; w src-tauri/src/lib.rs:301 makro jest wielolinijkowe; test nie dotyka AI, blad niezalezny od tej zmiany; NIE sprawdzono na czystej bazie). Worktree jest sparse - dodano `src-tauri/src` do sparse-checkout, zeby test sie skompilowal.
- `cargo fmt --check` OK; `cargo +1.100.1 clippy --locked --lib --test p6_tura_ai_a --test p6_tura_ai_b --test p6_tura_ai_c -- -D warnings` czysty (pelne `--all-targets` NIE uruchomione w calosci, bo bridge_contract wymaga src-tauri); `git diff --check` OK.

WYNIKI wg punktow dispatchu:
1. Attack + zdobycie: ZROBIONE (zakres jak wyzej). Walka na miescie z murem/szturm: `deferred`.
2. Badania AI: NIE ZROBIONE - stan nie ma puli nauki AI (web main.ts:34906 `runAiResearchForOwner`, ai.ts:859 `chooseAIResearch`); -> D.
3. Zakup jednostek za zloto: NIE ZROBIONE -> D (`ai_zakup_jednostki.rs` niepodpiete).
4. activeMarchGuard (ai.ts:994/1021), powerRank (:1976), civAiProfile, obrona domu 4b2 (~:4055-4100, nadpisanie `applyHomeWarPriorities`), flankowanie: NIE ZROBIONE -> D. Z 4b2 i flankowania wynikaja rozbieznosci warrand wr02,03,04,07,10,11,16,21,24,27 (tez kolejnosc przetwarzania jednostek i Attack przed Move w wr07).
5. Kolejnosc faz: web `runDiplomacyTurnTick` (main.ts:24229, wolany :38214) dziala PRZED faza AI (:40305), wiec Diplomacja->AI w Rust jest zgodna; brak tylko per-wlasciciel `decideAIDiplomacy` (main.ts:41787) -> D. Bez zmiany kodu.
6. Luki: mury_kamienne (afr13/afr19, 34/36): przyczyna = dryf danych: `engine/data/buildings.json` ma 43 budynki (pin 638e90bea) i NIE ma `mury_kamienne`; pin 07d2fbd72 ma 44. Probowalem podmienic dane - lamie testy przypiete do 43 (data_compliance.rs:70, derived_values.rs:363/503, p6_repin_ekonomia_ceramika_web.rs) -> cofniete; wymaga osobnego repinu danych (DECISION/D). warrand 20/30: przyczyny j.w. (4b2/overlay/flankowanie), nie naprawione.

ODSTEPSTWA od weba (w naglowku ai_turn_attack.rs): mgla/widocznosc, bonusy struktur obronnych, maszyny obleznicze, premia fortyfikacji polowej i trudnosci, kredyt dyplomacji, lupy, odwrot, wejscie zwyciezcy na heks, awans weterana, `upset` deterministyczny (splitmix zamiast Math.random), zdobycie AI<->AI (D-ZMA-7: odrzucone, stan bez zmian), zdobycie miast z murem (szturm `scanAutoSiegesAfterAiTurn` main.ts:18040, `executeSilentSiegeStorm` :36730), premia border-city (potrzebuje territoryNodes).

DECYZJE TECHNICZNE do REJESTR-RUST: (a) zdobycie miasta przez AI idzie ruchem, nie Attack (jak web: allowCityCapture nieustawione dla AI); (b) RNG upset ziarnowany (tura, atakujacy, cel); (c) zdobycie na kopii stanu, commit tylko przy sukcesie.

BLOKADY: brak (luki jako TURA-AI-D: badania, zakup, straz marszu, powerRank, profil, 4b2, flankowanie, decideAIDiplomacy, oblezenie AI, repin danych budynkow).
RUNDY: 1/5
NASTEPNY KROK: Evaluator
DEPLOY/PUSH: NIE WYKONANO
