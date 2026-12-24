# RAPORT OBRONY r2: R-CLAUDE-D6-USTAW-ADV-A-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D6-USTAW-ADV-A-20261223 (pozycja 4 D6), runda 2/5, model haiku, effort high
GOAL: victoryMode, `off` dla miast-państw, alias `rivals` i tempo działają w silniku jak w webie (pin 07d2fbd72). Bez zmian względem 00-dispatch.md.
ZMIANY/COMMIT: baza f75a6817, gałąź claude-wip/d6-ustaw-adv-a. Pliki: `rust-port/engine/src/domain/playable.rs`, `rust-port/engine/tests/p6_ustaw_adv_a.rs`, raporty 15 i 16. Bez zmian w gra/, DTO/render, mapgen, gpu3d, victory.rs. SHA: `git log -1` w worktree.

ODPOWIEDZI NA ZARZUTY (numeracja ciągła):
- #9 (BLOKUJE) PRZYJMUJĘ. Deserializery liczb czytają wartość jak web: `cityStatesCount` jako prawdziwa (≠0, `Number()`), `rivals` jako `parseInt(String(rivals))` z ze znakiem (main.ts:44438-44440). Wynik przechodzi przez `clamp_city_states` (floor, 1..9, newGameMapDefaults.ts:539-545). Brak błędu dla liczb spoza u16. Dowód: playable.rs:226 (`city_states_count_or_zero`), :250 (`rivals_or_zero`), :269, :300. Testy: `city_states_count_below_one_or_fractional_is_clamped_like_web` (-1→1, 4.5→4), `rivals_string_with_sign_is_read_like_parse_int` ("-4"→1, "+4"→4), `rivals_negative_and_fractional_numbers_are_clamped_like_web`. Czerwone na f75a6817: 7 FAILED (lista w TESTY).
- #10 PRZYJMUJĘ. Cytat zmieniony na newGameFlow.ts:349-390 (`migrateAdvanced`). main.ts:44499-44502 zostaje tylko dla `??` przy nieobecnym obiekcie `advanced`. Zmiana zachowania: null, nie-string, brak klucza i nieznana wartość tempa dają `normalny` (DEFAULT_ADVANCED, newGameFlow.ts:257-272), nie `niski`. Test: `null_or_non_string_pace_uses_wizard_default_like_migrate_advanced`.
- #11 PRZYJMUJĘ. Tempo sanityzowane jak victoryMode: `pace_or_default` w `normalized_advanced` (playable.rs:469) i w deserializerach `web_pace` (playable.rs:185). Test: `unknown_pace_is_reset_to_wizard_default_like_migrate_advanced` (`szybki` → `normalny`, czerwony na f75a6817).
- #12 PRZYJMUJĘ. Linie: pola tempa playable.rs:96, :103, :110 (wzrost), :117. `human_player_state` na f75a6817 to playable.rs:1961 (nie 1873), bez wołającego w src; wołają go tylko tests/playable_speed_tempo.rs:43 i :53. PlayerState człowieka w sesji nie powstaje (brak odbiorcy).
- #13 PRZYJMUJĘ jako clamp. Guard `rivals > 32` usunięty z `validate` (web go nie ma; web przycina do 9). Test `rivals_above_32_is_rejected_before_resolution` zastąpiony przez `counts_above_max_are_clamped_to_nine_like_web` (40 → 9 dla obu pól).

TESTY (własne uruchomienia, CARGO_BUILD_JOBS=2):
- `p6_ustaw_adv_a`: 33/33 OK (było 28, +5).
- Te same testy na playable.rs z f75a6817: 26 OK, 7 FAILED: city_states_count_below_one_or_fractional, counts_above_max, null_or_non_string_pace, null_pace_game_saves_and_loads, rivals_negative_and_fractional, rivals_string_with_sign, unknown_pace_is_reset. Przywrócono kopią, cmp OK.
- Pełny `cargo test --no-fail-fast` engine: 603 binarki, passed 4864, failed 0, ignored 2, EXIT 0.
- `cargo clippy --all-targets -- -D warnings` (1.97.0): EXIT 0 (po jednej poprawce `manual_range_contains`).
- `rustfmt --check` (2 pliki): EXIT 0. `git diff --check`: OK.
- Clippy na 1.100.1 (CI): NIE_ZMIERZONO.

BLOKADY:
- K4 bez zmian: `wzrostLudnosciPace` nie ma odbiorcy po obu stronach; decyzja orkiestratora (D6 poz. 17). `buildingCostPace` → D6-5. `kosztJednostekPace` odbiorca PlayerState → D6-6.
- `unsupported_features` nadal zawiera `rivals:NOT_IMPLEMENTED` (pin w fixture, D6-7).
- NIE_MODELOWANE: tablice i obiekty w `rivals`/`cityStatesCount` (JS `String([4])`), liczby heksadecymalne w ciągu (`Number("0x10")`). Brak takich wejść z kreatora.

RUNDY: 2/5
NASTĘPNY KROK: Evaluator r3 na tym samym ID i commicie (sprawdzić 7 czerwonych testów na f75a6817 i zmianę domyślnego tempa dla null/brak klucza), potem Final Control r2.
DEPLOY/PUSH: NIE WYKONANO
