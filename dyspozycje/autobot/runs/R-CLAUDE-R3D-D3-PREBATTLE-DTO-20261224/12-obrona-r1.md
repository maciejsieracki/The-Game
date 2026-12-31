STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D3-PREBATTLE-DTO-20261224
GOAL: Przed bitwą front dostaje z silnika szanse, składy i warunki obrony z wartościami jak w webie; „Auto” rozstrzyga regułą zgodną z webem; oddział wodza niesie nazwę jak w webie. Czego silnik nie zna, jest nazwane.

Wynik: wszystkie cztery zarzuty przyjęte i naprawione. Zmiana zachowania jest jedna (zarzut 1); zarzuty 2-4 to brakujące testy, kod reguł był poprawny.

## Odpowiedzi

1. PRZYJMUJĘ — podgląd jednostki stojącej w mieście jest teraz odmową.
   - `rust-port/engine/src/domain/pre_battle_view.rs:1009-1021`: po sprawdzeniu sąsiedztwa cel na heksie miasta daje `PreBattleError::TargetInCity` („unit 21 stands in city 900: the city is the target”). Wyjątek: cel zapisany w `march_attack_targets` tej jednostki.
   - Potwierdzenie z wykonanego kodu weba: generator zapisuje pole `cityClick`, czyli wynik `resolveEnemyCityClick` (`map/map-attack-city.ts:106`). Miasto z murem: `attack_choice`, bez muru: `field_battle`. Web działa więc na mieście, nie na jednostce.
   - Scenariusze `cel-w-miescie-*` mają teraz `marched: true` i przechodzą przez webowe `tryLaunchMarchAttack` (`main.ts:31132`). Wartości wektorów się nie zmieniły.
   - Test przez most `a_unit_inside_a_foreign_city_is_not_a_field_target` (`tests/pre_battle_view.rs:545`): dwa miasta z murem (w tym `szturm-garnizon-i-milicja`) i jedno bez. Bez muru cel `city` odmawia tym samym błędem co `StartSiegeStorm`. Marsz na inny cel nie otwiera miasta, marsz na ten cel tak.
   - Odmowa dotyczy każdego miasta, także własnego: w webie klik we własne miasto też nie uruchamia ataku na jednostkę (`main.ts:32573-32577`).
2. PRZYJMUJĘ — test `the_human_without_an_owner_label_is_named_by_the_civilization` (`tests/pre_battle_view.rs:600`). Najpierw sprawdza, że prawdziwa nowa gra nie ma etykiety człowieka w `owner_labels`. Potem na trzech drogach bez tej etykiety `civLabel` człowieka = „Grecy”, a AI zachowuje swoją etykietę. Mutacja „zawsze `None`” czerwieni ten test.
3. PRZYJMUJĘ — test `forts_kept_in_the_state_give_the_web_structure_bonus` (`tests/pre_battle_view.rs:627`). Fort i posterunek zapisane tylko w `state.forts` dają odpowiedź identyczną z wektorami `wzgorza-i-fort` i `posterunek`, a bez budowli szanse są inne. Mutacje fortu i posterunku na 0% czerwienią ten test.
4. PRZYJMUJĘ — test `a_target_in_a_forest_fights_on_the_plain` (`tests/pre_battle_view.rs:658`). Cel w lesie daje `terrain` = `rownina` i całą odpowiedź równą tej z równiny. Mutacja las → `las` czerwieni ten test.

ZMIANY/COMMIT: jeden commit na `claude-wip/d3-prebattle`, na bazie d66a0c381 (SHA w odpowiedzi etapu, bo raport jest jego częścią).
- `engine/src/domain/pre_battle_view.rs`: nowa odmowa i bramka.
- `engine/src/bridge.rs`, `view-model/src/pre_battle.rs`: tylko komentarze opisujące tę regułę.
- `engine/tests/pre_battle_view.rs`: 4 nowe testy; fikstura zapisuje cel marszu dla `marched`.
- `engine/tests/pre_battle_gen_web_vectors.mjs`, `pre_battle_vectors.json`: `marched` i `cityClick`. `pre_battle_dto.json` bez zmian.
- raporty `11-evaluator-r1.md` (leżał niezapisany w Git) i `12-obrona-r1.md`.

TESTY (PRZED = d66a0c381 według raportu Evaluatora, PO = ta zmiana; zaliczone / nieudane):

| Bramka | PRZED | PO |
| --- | --- | --- |
| engine, pełne `cargo test` | 5622 / 0 | 5626 / 0 |
| w tym `suite_g12` | 523 / 0 | 527 / 0 |
| w tym `--lib`, `bridge_contract`, `suite_guard`, `r3d_sejw_stan_3d` | 268, 67, 7, 42 / 0 | 268, 67, 7, 42 / 0 |
| view-model `cargo test` | kod 0 | 162 / 0 |
| front `node --test` | 601 testów, 600 zaliczonych, 0 nieudanych | 601 testów, 600 zaliczonych, 0 nieudanych |

Kod wyjścia 0: `clippy --all-targets -D warnings`, `fmt --check` i `cargo +1.88.0 check --locked` (engine, view-model); client `check --all-targets`; renderer `test --features gpu --no-run`; src-tauri `check --lib` bez i z `gpu3d`; front `tsc --noEmit`; `git diff --check`. `npm run check` bez niezgodności. `generate.py`: 0 zmian. Generator wektorów `--check`: zgodny, 23 scenariusze.

Mutacje (dwie partie, cofnięte z kopii pliku, zgodność potwierdzona `cmp`):
- Partia 1: usunięta bramka miasta, etykieta człowieka `None`, fort 0%, las → `las`. Czerwone dokładnie 4 nowe testy, po jednym na mutację.
- Partia 2: bramka miasta bez wyjątku dla marszu, posterunek 0%. Czerwone 4 testy, w tym oba właściwe.

BLOKADY: brak dla zarzutów. Kandydaci D6 z raportu Operatora bez zmian.

Uwagi:
1. Scalenie próbne z aktualnym `origin/rust-port-wip/civ3-claude-20261220` (71741f4c6): jeden konflikt, w generowanym `rust-port/engine/tests/suites/README.md`. Po scaleniu uruchomić `generate.py` i `suite_guard`.
2. Wyjątek dla marszu ufa wpisowi w `march_attack_targets`. Web tworzy go tylko dla celu poza miastem. Port zapisuje każdy `attack_unit_id` z rozkazu ruchu, więc front nie powinien go podawać przy kliknięciu miasta. Zapis marszu jest poza allowlistą.
3. Stopka commita: jak w commicie Operatora, linia z nazwą modelu wymagana przez konfigurację sesji. Dispatch podaje linię bez nazwy modelu.

RUNDY: 1/5
NASTĘPNY KROK: Evaluator, runda 2.
DEPLOY/PUSH: NIE WYKONANO
