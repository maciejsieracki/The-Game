STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D6-TURA-EKONOMIA-20261231 (pozycja 104 D6), runda 6/10, Obrona
GOAL: advance_turn sesji Rust wykonuje ekonomię i produkcję miast jak web (pin 07d2fbd72): żywność i wzrost ludności, dochody i skarbiec, postęp kolejki budowy z ukończeniem budynku lub jednostki.

## Odpowiedzi na zarzuty

1. PRZYJMUJĘ. `rust-port/engine/tests/r3d_sejw_stan_3d.rs`: test nazywa się teraz `unit_hp_fraction_returns_from_a_save_bit_for_bit`, oczekuje pustej listy wyjątków i równych bitów HP, a komentarz wskazuje `main.ts:37237` i `save.ts:682`. Martwa lista `WYJATKI_OSTATNI_BIT` usunięta (grep po `rust-port` nic nie znajduje). Bez `#[ignore]`. Dowód: cel `r3d_sejw_stan_3d` 42 passed, 0 failed; pełny `cargo test` engine na 204072e9aa: 6000 passed, 0 failed, 11 ignored.
2. PRZYJMUJĘ. `rust-port/engine/tests/p6_ekonomia_tury.rs`, test `a_save_in_the_middle_gives_the_same_following_turns`: `approx` i komentarz o `float_roundtrip` zastąpione przez `assert_eq!(restored.state(), continued.state(), "{name} turn {turn}")`. Test zielony w pełnym przebiegu.
3. PRZYJMUJĘ. Zrobione jak web w porcie i w generatorze.
   - `turn_economy_session.rs`: `ChangedCities` zbiera miasta ze zmienioną ludnością, a po pętli wzrostu `apply_live_safe_rations` (:433, wywołanie :426) obniża racje miast gracza do bezpiecznego poziomu (web `main.ts:39959-39961`, `:21803`, `:21612`). `SessionEconomyTick` ma nowe pole `food_units` do kosztu armii.
   - `gen-ekonomia.mjs`: ten sam krok funkcjami pinu (`previewCityEconomy`, `maxSafePoziomRacjiForCity`); wiersze wektorów mają nową kolumnę `ration`.
   - Wpływ na liczby: krok obniża racje w scenariuszu `hard-egipt-build`, tura 7, z 3 na 2.5. Poza kolumną `ration` wektory są bez zmian w 12 turach wszystkich 5 scenariuszy.
   - Dowód, że test to sprawdza: po wyłączeniu wywołania test pada z `hard-egipt-build turn 7.ration: web 2.5, port 3`; po przywróceniu przechodzi.
4. PRZYJMUJĘ. `30-operator-r6.md` §K6: dopisane wiersze o kulturze miasta (`playable.rs:758`, web `main.ts:39298-39303`), religii (`:39278-39296`, `:39310-39407`), buncie (`:39446-39600`), migracji ludności (`:39602-39615`) i cudach na mapie (`:39989-40013`). Przy okazji poprawione przesunięte numery linii portu i dodany wiersz w tabeli kolejności faz.

## Nowe spostrzeżenie spoza zarzutów (niepoprawione)
`turn_economy_empirefood.rs:370`: clamp racji na końcu tury przekazuje `human_owner_ids: vec![0]` (założenie Z-EF-6). W webie 0 to gracz (`empire-food.ts:957`, domyślne `[0]`), więc bezpieczny poziom wymaga nieujemnego przepływu. W porcie gracz ma numer 1, więc ten wymóg go nie obejmuje. Ustalone z odczytu kodu; wpływu na liczby nie mierzyłem, wektory K3 są zielone. Nowy krok z zarzutu 3 przekazuje właściwy numer gracza. Wpisane do K6. Proponuję rozstrzygnąć w Final Control albo w kolejnej rundzie (poprawka jednej linii, do sprawdzenia wektorami).

## ZMIANY/COMMIT
Baza 1e0bd259e6. Commit kodu 204072e9aaf17173cfbd323868cdca5e1505c34c, raport w osobnym commicie (bez zmian kodu). W commicie kodu także raport Evaluatora `31-evaluator-r6.md`, który był nieśledzony. `gra/` bez zmian, pliki w allowliście.
Trailer commitów: `Claude Sonnet 5.6`, zgodnie z modelem, który faktycznie wykonał etap, a nie `Claude Haiku 5.5` ze zlecenia.

## TESTY (na 204072e9aa; cargo +1.100.1, --locked, CARGO_INCREMENTAL=0, debug=0; targety usunięte)
| polecenie | wynik |
|---|---|
| engine `cargo test --no-fail-fast` | 6000 passed, 0 failed, 11 ignored |
| engine `clippy --all-targets -- -D warnings` | exit 0 |
| client `cargo test --no-fail-fast` | 293 passed, 0 failed |
| `fmt --check` (engine, client), `git diff --check` | exit 0 |
| `generate.py --check`, `test_generate.py` | OK, 7 testów OK |
| `node tools/bramki-przed-push.mjs --base bad21376af` | exit 0, w tym i18n-kod-en zielone |
| `gen-ekonomia.mjs` (ponowne uruchomienie) | plik identyczny z zatwierdzonym |

NIE URUCHOMIONO: client clippy, src-tauri clippy, gpu3d-lokalnie, bridge-contract-cjs, joby tylko CI. `gen-kapitulacja` i `gen-nauka` nie były uruchamiane ponownie (ich testy są zielone).

## BLOKADY
Brak.

## RUNDY
6/10.

## NASTĘPNY KROK
Final Control na nowym commicie.

## DEPLOY/PUSH: NIE WYKONANO
