# RAPORT EWALUATORA r2: R-CLAUDE-D6-USTAW-ADV-A-20261223

STATUS: FAIL
DOMAIN: GAME
TEMAT: R-CLAUDE-D6-USTAW-ADV-A-20261223 (pozycja 4 D6), runda 2/5, model haiku, effort high
GOAL: victoryMode, `off` dla miast-państw, alias `rivals` i tempo działają w silniku jak w webie (pin 07d2fbd72).
ZMIANY/COMMIT: oceniany commit f75a6817, baza 78785842. Diff od bazy: `playable.rs`, `victory.rs`, `tests/p6_ustaw_adv_a.rs`, raporty runu. Brak zmian w gra/, DTO/render, mapgen, gpu3d. Guard startowy: HEAD f75a6817, status czysty. Ewaluator nie zmienił kodu; probe i mutacja usunięte/przywrócone (sha256 zgodne, `git status` czysty).

TESTY (własne uruchomienia):
- `p6_ustaw_adv_a` na f75a6817: 28/28 OK.
- Ten sam test z `playable.rs` z 3be3ce72 (przed r2): 20 OK, 8 FAILED: non_string_victory_mode_uses_default_like_web, null_advanced_uses_defaults_like_web, null_city_states_count_falls_through_like_missing, null_or_non_string_pace_uses_web_defaults, null_pace_game_saves_and_loads_with_default_pace, null_rivals_is_missing_like_web, rivals_non_numeric_string_is_missing_like_web, rivals_numeric_string_is_read_like_parse_int. Zgodne z raportem operatora.
- Pełny `cargo test --no-fail-fast` engine na f75a6817: EXIT 0, 602 binarki + doc-testy, passed 4859, failed 0, ignored 2. Dwa wcześniejsze przebiegi w tle przerwano poza testem (proces zniknął); wynik pochodzi z przebiegu zakończonego EXIT 0.
- `cargo clippy --all-targets -- -D warnings` (1.97.0): EXIT 0. Clippy na 1.100.1 (CI): NIE_ZMIERZONO.
- `rustfmt --check --edition 2021` (3 pliki): EXIT 0. `git diff --check` 78785842..f75a6817: OK.
- Probe tymczasowy (plik usunięty): cityStatesCount -1 i 4.5 → błąd deserializacji; rivals -1 → błąd; rivals "-4" i "+4" → 6 (domyślne); cityStatesCount 40 → 9; rivals 40 → "rivals must be at most 32"; kosztJednostekPace 7 → "niski"; ruchSwiataPace "szybki" → zachowane.

BLOKADY / ZARZUTY (numeracja ciągła z r1):
- #9 BLOKUJE: `playable.rs:173-198` (`count_or_zero`, `leading_decimal_count`), `resolved_city_states_count` ok. l. 363. Web `main.ts:44440` (`cityStatesCount || parseInt(String(rivals),10) || default`) i `clampMiastaPanstwaCount` (`newGameMapDefaults.ts:539-544`, floor, min 1 przy allowZero=false, max `MAX_MIAST_PANSTWA`=9 wg `:528`) daje dla -1 → 1, 4.5 → 4, "-4" → 1, "+4" → 4. Rust daje błąd albo 6. K5 wymaga zachowania jak w webie dla nieznanej wartości; Operator r2 odłożył to do D6-7 bez decyzji właściciela. Poprawka: nie wiązać liczb w deserializerze do u16; zachować prawdziwość web (≠0 truthy, parseInt ze znakiem) i zastosować floor oraz clamp 1..9 w normalized. Testy: -1→1, 4.5→4, "-4"→1, "+4"→4, czerwone na f75a6817.
- #10 DROBNE: `tests/p6_ustaw_adv_a.rs:400` (`null_or_non_string_pace_uses_web_defaults`) i raport r2 cytują main.ts:44499-44502 dla „nie-string → domyślna”. Te linie realizują tylko `??` (null/undefined); web zachowuje 7. Zgodne z web jest mapowanie z `migrateAdvanced` (`newGameFlow.ts:349-390`: tempo ustawiane tylko dla dozwolonych wartości, inaczej domyślne). Poprawka: zacytować newGameFlow.ts:349-390.
- #11 DROBNE: `playable.rs:353-360` sanityzuje nieznany victoryMode, ale nie nieznane wartości tempa (probe: ruchSwiataPace "szybki" zachowane). `migrateAdvanced` resetuje każde niedozwolone tempo; main.ts:44499-44502 zachowuje surową wartość (NaN w `building_costs.rs:432-440` i `recruitment.rs:1360`). Brak testu i brak wskazania, która ścieżka web jest wzorcem. Poprawka: wpisać wzorzec do BLOKADY i dodać test albo sanityzację jak dla victoryMode.
- #12 DROBNE: raport r2, punkt K4: „playable.rs:1873” wskazuje w f75a6817 na podsumowanie nowej gry; `human_player_state` jest w `playable.rs:1961` i nie ma wołającego w src. „playable.rs:94” dla wzrostLudnosciPace to kosztJednostekPace; wzrost jest w `playable.rs:98`. Poprawka: poprawić linie i napisać, że PlayerState człowieka nie powstaje w sesji (brak wołającego).
- #13 DROBNE: `tests/p6_ustaw_adv_a.rs:199` nadal opisuje próg 32 jako „web-range guard”. Web nie ma takiego progu (przycina do 9). Żądanie FC r1 #8 nie zostało wykonane. Poprawka: poprawić komentarz albo zmienić na clamp razem z #9.
- Bez zmian względem r1: `rivals:NOT_IMPLEMENTED` i gałąź nauki (zgodnie z raportem; D6-7).

RUNDY: 2/5
NASTĘPNY KROK: Operator r3 na tym samym ID: #9 (BLOKUJE) z testami czerwonymi na f75a6817; #10-#13 wpisać lub poprawić. Potem Evaluator r3 i Final Control r2.
DEPLOY/PUSH: NIE WYKONANO
