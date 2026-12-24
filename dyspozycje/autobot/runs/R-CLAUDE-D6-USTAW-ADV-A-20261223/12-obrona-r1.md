# RAPORT OBRONY r1: R-CLAUDE-D6-USTAW-ADV-A-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D6-USTAW-ADV-A-20261223 (pozycja 4 D6), runda 1/5, model haiku, effort high
GOAL: victoryMode, `off` dla miast-państw, alias `rivals` i tempo działają w silniku jak w webie (pin 07d2fbd72).
ZMIANY/COMMIT: baza kodu 93079268 (ocenione). Zmienione: `rust-port/engine/src/domain/playable.rs`, `rust-port/engine/src/domain/victory.rs`, `rust-port/engine/tests/p6_ustaw_adv_a.rs`, raporty 11 i 12. Bez zmian w gra/, DTO/render, mapgen, gpu3d. SHA: w odpowiedzi zwrotnej po commicie.

ODPOWIEDZI NA ZARZUTY:
1. PRZYJMUJĘ (sanitizer), ODRZUCAM dopisanie legacy. Web: wizard zapisuje tylko 3 wartości (newGameFlow.ts:1750), `migrateAdvanced` (349-390) sanityzuje do DEFAULT (260); `_menuAdvanced` (main.ts:44503) jest już zmigrowany. Silnik: `victory_mode_sanitized` (victory.rs:88) w decyzji (playable.rs ~2849) i `normalized_advanced` (playable.rs:265). Testy przemianowane: `unknown_victory_mode_falls_back_to_default_like_web_sanitizer`, `save_with_unknown_victory_mode_still_grants_default_dominance`. Legacy `victoryPowerAndDominance` (newGameFlow.ts:385-388) żyje tylko w prefs UI; engine dostaje wartość po migracji, więc pole nie jest dopisane (drugie źródło prawdy).
2. PRZYJMUJĘ. `victory_mode_or_default` (playable.rs:123), null → default. Testy: `null_victory_mode_in_new_game_uses_default_like_web`, `save_with_null_victory_mode_loads_with_default_mode_like_web`.
3. PRZYJMUJĘ jako dokumentację (BLOKADY niżej). Odbiorca `wzrostLudnosciPace`: brak czytnika w silniku (grep `population_growth_pace` w src: tylko playable.rs:94 i :111). Nie dodano sztucznego odbiorcy.
4. PRZYJMUJĘ jako wpis w BLOKADY.
5. PRZYJMUJĘ. `rivals` = rozwiązana wartość (playable.rs:256, web main.ts:44441). `validate` przeniesiony przed `normalized` w obu konstruktorach (playable.rs:1629, 1715), więc `rivals > 32` nadal odrzucane na surowym wejściu. Testy: `rivals_alias_carries_resolved_count_like_web`, `rivals_above_32_is_rejected_before_resolution`.
6. PRZYJMUJĘ jako adnotację, bez testu. W `victory_turn_decision_for_mode` (playable.rs:2844) `wszystkie_tech_zbadane` i `rakieta_wystrzelona` są stałe `false` (2857-2858), więc nauka jest nieosiągalna w każdym trybie. Test gałęzi nauki w tym miejscu byłby pusty. Gałąź nauki jest asertowana w tests/p6_victory.rs:272-294.

TESTY:
- `p6_ustaw_adv_a`: 20/20 OK (było 16; +4 nowe testy).
- Czerwone na bazie (podmiana playable.rs i victory.rs na wersję HEAD 93079268, potem przywrócenie kopią, cmp OK): 5 FAILED: null_victory_mode_in_new_game, rivals_alias_carries_resolved_count, unknown_victory_mode_falls_back, save_with_unknown_victory_mode_still_grants, save_with_null_victory_mode_loads. Guard `rivals_above_32` zielony na obu.
- Pełny `cargo test --no-fail-fast` engine (CARGO_BUILD_JOBS=2): 602 binarki z "Running", passed 4851, failed 0, ignored 2, EXIT=0. Zgodne z 4831 z operatora + 20 nowych.
- `cargo clippy --all-targets -- -D warnings`: EXIT 0, bez ostrzeżeń.
- `rustfmt --check` (3 pliki): OK. `git diff --check`: OK.

BLOKADY:
- K4 (tempo, linia / temat):
  - victoryMode: czytany w `victory_turn_decision_for_mode` (playable.rs:2553-2555). PODŁĄCZONE.
  - off: `city_states_count` (playable.rs:275, 256) → generator (playable.rs:1641). PODŁĄCZONE.
  - buildingCostPace: pole playable.rs:90 (default :109) i player.rs:300-301. Brak czytnika w silniku (ai_turn_exec.rs:408 bez tempa). Temat: D6-5 USTAW-ADV-B ("koszty").
  - kosztJednostekPace: czytnik ai_turn_purchase.rs:219. Pole PlayerState człowieka (player.rs:302-303) nie jest budowane z params (`human_player_state`, playable.rs:1873, tylko speed). Temat: odbiorca PlayerState: D6-6 USTAW-SZYBKOSC-TRUDNOSC-B (propozycja, do potwierdzenia przez orkiestratora).
  - wzrostLudnosciPace: brak czytnika, pole player.rs:304-305. Web czytnik: population-growth-tempo.ts. Temat: NIE PRZYPISANO w ZADANIA-DZIALOW (ADV-B to koszty i ruch). Wymaga decyzji orkiestratora.
  - ruchSwiataPace: czytniki first_city.rs:124, ai_auto_siege.rs:511, ai_turn_purchase.rs:~562. PODŁĄCZONE dla AI.
- `unsupported_features` nadal zawiera `rivals:NOT_IMPLEMENTED` (playable.rs:233). Pin `p6_unit_replace_l3_state` (fixture) blokuje usunięcie. Temat: D6-7 USTAW-JAKOSC-B.
- Poza zarzutem 2: `null` w pozostałych polach typu `String`/`u16` (np. `cityStatesCount: null`) nadal daje błąd deserializacji. Web traktuje je jak brak. Do rozpatrzenia w D6-7.

RUNDY: 1/5
NASTĘPNY KROK: Evaluator r2 na tym samym ID i commicie. Orkiestrator: przypisać temat dla wzrostLudnosciPace (K4).
DEPLOY/PUSH: NIE WYKONANO
