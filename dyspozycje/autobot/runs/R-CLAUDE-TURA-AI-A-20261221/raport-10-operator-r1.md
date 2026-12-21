STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-TURA-AI-A-20261221
GOAL: Faza AI w advance_turn jak w webie (pin 07d2fbd72): adapter stanu -> wejscie decyzji AI + egzekutor podstawowych akcji (build, ruch, zakladanie miast, koniec tury).
ZMIANY/COMMIT: c1a8175b8b75de3a57bec80437bab0aca1218cef (galaz claude-wip/tura-ai-a, baza bc4170556).
  rust-port/engine: src/lib.rs, src/domain/mod.rs, src/domain/ai_turn.rs, src/domain/ai_turn_exec.rs (nowy), src/domain/playable.rs,
  tests/p6_tura_ai_a.rs, tests/p6_tura_ai_a_gen.mjs, tests/p6_tura_ai_a_vectors/vectors.json. Poza allowlista: brak.
  - ai_turn.rs wlaczony do drzewa modulow (extern crate self as civ_engine); Terrain::Forest; plan_city_founding (max 1/ture, krok 1b webu).
  - ai_turn_exec.rs: ai_owner_list (jak main.ts:40378), build_ai_turn_input, exec_build/exec_move/exec_found_city, run_ai_phase + AiPhaseReport.
  - playable.rs: PlayableGame::last_ai_phase; w advance_turn przy TurnPhase::Ai -> run_ai_phase; rollback units/cities/city_prod przy bledzie kolejki.
TESTY:
  PRZED (HEAD, kopia git archive): 579 wynikow, 4595 passed, 1 failed, 2 ignored. Jedyny fail p6_siege_tactics_loop_body_pin
    (dir_mutant_selftest...) = artefakt kopii bez .git (git show na pinie) - srodowiskowy, nie regresja.
  PO (galaz tematu, cargo test --locked --no-fail-fast): 580 wynikow, 4608 passed, 0 failed, 2 ignored (+13 przejsc = 12 nowych testow + siege w repo z .git).
  p6_tura_ai_a: 12/12. cargo fmt --check OK, cargo clippy --locked --all-targets -D warnings OK, git diff --check OK.
  PARYTET Z WEBEM (zmierzony na wektorach z pinu, 7 scenariuszy): pelna zgodnosc listy komend 0/7; zgodny tylko Attack/EndTurn w scenariuszu c.
BLOKADY: brak blokujacych. Uwagi (NIE blokady):
  1. Planer ai_turn.rs jest uproszczony (v0.1) - web buduje Zwiadowce/spichlerz i wysyla Move z celem wielokrokowym; port buduje Lucznika/Wojownika i daje Move = 1. krok. Parytet 1:1 wymaga przepisania planera (zakres wiekszy niz A).
  2. NIE_ZMIERZONO: zgodnosc wyboru heksa zalozenia vs findCityFoundingHex, katalog produkcji vs availableProduction, tie-break vs LCG.
  3. Na pinie nie ma jednostek Osadnik/Robotnik: miasta zakladane bezposrednio (foundCityAt, Praca 20 + 1 pop; zrodlo pop>=3).
  4. Atak, zakup jednostek, badania, dyplomacja->ruch (w Rust Diplomacy(2) przed Ai(5), w webie wewnatrz) - czesc B. Brak wpisu REJESTR-RUST.md (poza allowlista).
RUNDY: 1/5
NASTEPNY KROK: Evaluator; potem TURA-AI-B (atak, marsz wojenny, zakup, badania, kolejnosc dyplomacji) i przepisanie planera pod parytet.
DEPLOY/PUSH: NIE WYKONANO
