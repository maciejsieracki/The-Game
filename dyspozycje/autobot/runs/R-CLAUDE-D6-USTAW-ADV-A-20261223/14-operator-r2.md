# RAPORT OPERATORA r2: R-CLAUDE-D6-USTAW-ADV-A-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D6-USTAW-ADV-A-20261223 (pozycja 4 D6), runda 2/5
GOAL: bez zmian: victoryMode, `off` dla miast-państw, alias `rivals` i tempo działają w silniku jak w webie (pin 07d2fbd72).
ZMIANY/COMMIT: baza 3be3ce72, gałąź claude-wip/d6-ustaw-adv-a. Allowlista: `rust-port/engine/src/domain/playable.rs`, `rust-port/engine/tests/p6_ustaw_adv_a.rs`, raporty runu (13, 14). Bez zmian w victory.rs, gra/, DTO/render, mapgen, gpu3d. SHA commita: w odpowiedzi zwrotnej (git log -1).

Poprawki (punkty zarzutów Final Control r1):
- #7 (null i zły typ, K5): `playable.rs` dostał deserializery z zachowaniem web:
  - `string_or_default`: victoryMode, buildingCostPace, kosztJednostekPace, wzrostLudnosciPace, ruchSwiataPace. Null i nie-string dają domyślną wartość (moc_i_dominacja, niski, niski, wysoki, krotki), main.ts:43479, 44499-44502.
  - `count_or_zero`: cityStatesCount i rivals. Null i nie-liczba to brak (0). Ciąg cyfr czytany jak `parseInt(String(rivals))`, main.ts:44440. Odchylenie od literalnej poprawki: rivals "4" daje 4, a nie domyślną wartość, bo web daje 4. Liczby spoza u16 nadal dają błąd, jak dotąd.
  - `advanced_or_default`: null lub nie-obiekt to domyślne opcje, main.ts:44503.
  - Poprawka mówi o pięciu polach pace. Struktura ma cztery (buildingCostPace, kosztJednostekPace, wzrostLudnosciPace, ruchSwiataPace), piątego nie znaleziono; objęte są cztery.
- #3 (K4, dokumentacja odbiorcy wzrostLudnosciPace): kod bez zmian, bo nie ma odbiorcy po obu stronach (szczegóły niżej).

TESTY:
- Czerwone na HEAD 3be3ce72 (nowe testy przed zmianą kodu): `p6_ustaw_adv_a` 20 passed, 8 failed. Failed: null_city_states_count_falls_through_like_missing, null_rivals_is_missing_like_web, rivals_numeric_string_is_read_like_parse_int, rivals_non_numeric_string_is_missing_like_web, non_string_victory_mode_uses_default_like_web, null_advanced_uses_defaults_like_web, null_or_non_string_pace_uses_web_defaults, null_pace_game_saves_and_loads_with_default_pace. Powód: błąd deserializacji.
- Zielone po zmianie: `p6_ustaw_adv_a` 28 passed, 0 failed.
- Pełny `cargo test --no-fail-fast` w rust-port/engine: 603 binarki, passed 4859, failed 0, ignored 2, EXIT 0 (r1 4847 plus 12 nowych testów).
- `cargo clippy --all-targets -- -D warnings`: EXIT 0, bez ostrzeżeń (toolchain 1.97.0). Clippy na 1.100.1 (CI): NIE_ZMIERZONO.
- `rustfmt --check --edition 2021` (2 pliki): EXIT 0. `git diff --check`: OK.

BLOKADY:
- K4, odbiorcy tempa (stan po obu stronach):
  - wzrostLudnosciPace: brak odbiorcy po obu stronach, zgodnie z web. Web: zapis main.ts:44501. Getter main.ts:9393 jest podpięty do cityPanel (ui/cityPanel.ts:623), ale nic go nie wywołuje. main.ts:38360 przekazuje wartość do advanceCityEconomy (turn-economy.ts:2367), którego ciało nie czyta parametru. growthFoodThreshold i growthFoodStorageCap (turn-economy.ts:1058, 1073) nie mają wołających w gra/src. applyGrowthThresholdPace (population-growth-tempo.ts:35) też nie ma wołających, więc komentarz w population-growth-tempo.ts:8 jest nieprawdziwy. Rust: playable.rs:94, potem player.rs:305 i 389, bez czytnika w src. PlayerState człowieka budowany jest tylko z speed (playable.rs:1873). Temat: D6 poz. 17 ZASADY-PRODUKCJA-PARYTET (wzrost miast vs web). Decyzja orkiestratora, czy pole ma mieć skutek. Odbiorcy nie dodaję. Odsyłacz web z raportu 12 (population-growth-tempo.ts jako czytnik) skorygowany tutaj.
  - buildingCostPace: bez czytnika w sesji, D6-5 USTAW-ADV-B. kosztJednostekPace: czytnik ai_turn_purchase.rs:219, PlayerState człowieka do D6-6. ruchSwiataPace: podłączony (first_city.rs:124, ai_auto_siege.rs:511, ai_turn_purchase.rs:562).
- `unsupported_features` nadal zawiera `rivals:NOT_IMPLEMENTED` (playable.rs). Pin w fixture p6_unit_replace_l3_state, D6-7.
- Poza tą rundą: komentarz testu `rivals_above_32_is_rejected_before_resolution` (zarzut #8, nit) nadal nazywa próg „web-range guard". Nie poprawiany, bo runda obejmuje tylko dwa punkty.
- Poza listą poprawek: null lub zły typ w innych polach (np. landFractionPercent) i liczby spoza u16 dla cityStatesCount i rivals (np. -1, 4.5) nadal dają błąd deserializacji. Do D6-7.

RUNDY: 2/5
NASTĘPNY KROK: Evaluator r2 na tym samym ID i commicie. Sprawdzić 8 testów czerwonych na HEAD i zielonych po zmianie, decyzję o parsowaniu ciągu rivals oraz K4 dla wzrostLudnosciPace (poz. 17 D6 do potwierdzenia przez orkiestratora).
DEPLOY/PUSH: NIE WYKONANO
