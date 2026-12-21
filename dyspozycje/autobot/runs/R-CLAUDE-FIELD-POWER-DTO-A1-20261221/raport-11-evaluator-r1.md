STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-FIELD-POWER-DTO-A1-20261221
GOAL: FieldPowerDto + zapytanie mostu (parytet web fieldPower @07d2fbd72), bez terenu/rzek.
ZMIANY/COMMIT: oceniony 9c285acbe; diff vs 19c71abc0 = 6 plików, wszystkie w allowliście (view-model/src/{units,lib,validate}.rs, view-model/tests/field_power_dto.rs, engine/src/bridge.rs, engine/tests/bridge_contract.rs).
TESTY (własny worktree): bridge_contract 31 passed; view-model wszystkie zielone (field_power_dto 4); fmt --check czysto (engine, view-model); clippy --all-targets -D warnings czysto; git diff --check OK.
USTALENIA:
 1. (do naprawy) bridge.rs: wstawiony blok doc `/// R-CLAUDE-FIELD-POWER-DTO-A1...` + fn field_power_for_units między doc-komentarzem `/// R-RUSTPORT-P4-SAVE-LOAD-BRIDGE-Q1: save of a game session...` a `fn save_game_text` - doc save_game_text skleił się z builderem, save_game_text stracił doc. Przenieść builder przed ten komentarz.
 2. (zalecane) Testy nie pokrywają skalowania weterana ani mnożnika trudności AI (tylko Wojownik gracza 10/17/27) - dodać test jednostkowy/kontraktowy (np. unit z battles_survived i owner AI) z wektorem policzonym z weba.
 3. (nota) Duplikacja full_display_def / difficulty_combat_mult z domain/render_frame.rs (jawnie przyznana; dedupe w A2/B). Luka bonusów budynków jawnie udokumentowana. Kształt DTO zgodny z FieldPowerDto w frontend-v2 viewmodel/types.ts:1243. Parytet formuły (fieldPower unit-power.ts:113, skalowanie wg combatPowerFullDisplayDefFor) zweryfikowany z webem.
BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Obrona (pkt 1, 2), potem Final Control
DEPLOY/PUSH: NIE WYKONANO
