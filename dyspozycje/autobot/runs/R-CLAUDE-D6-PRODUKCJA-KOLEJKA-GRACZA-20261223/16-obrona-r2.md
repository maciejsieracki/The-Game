# 16-obrona-r2: R-CLAUDE-D6-PRODUKCJA-KOLEJKA-GRACZA-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D6-PRODUKCJA-KOLEJKA-GRACZA-20261223 (pozycja 29 D6, część a)
GOAL: odpowiedź na zarzuty 1-5 Evaluatora R2 (baza 622f83ee, pin web 07d2fbd72), naprawa zarzutów trafnych i dowody bramek. Zakres tematu bez zmian: kolejka budowy gracza przez silnik (dodanie, usunięcie, przeniesienie na początek, wstrzymanie/wznowienie), stan kolejki zgodny z webem.
ZMIANY/COMMIT:
- `rust-port/engine/src/domain/player_production.rs`: fallback `unwrap_or_else(|| base_type_id(u.kind).to_owned())` zamiast literału `"Wojownik"` (linia 300); import `base_type_id` (linia 39) i `BTreeSet` (linia 18); cztery settery scenariusza przeniesione do funkcji `pub(crate)` na końcu pliku (linie 556-616).
- `rust-port/engine/src/domain/playable.rs`: cztery publiczne settery scenariusza zostają jako cienkie wrappery o niezmienionych sygnaturach (linie 2222-2274), każdy wywołuje `player_production::set_*`; usunięty nieużywany import `HUMAN_OWNER_ID` (linia 30). Plik: 3779 -> 3767 linii. Komendy `ensure_no_siege_battle()` (linie 2156, 2171, 2181, 2192) bez zmian.
- `rust-port/engine/tests/p6_produkcja_kolejka.rs`: asercje `economy.city_stock` przed/po enqueue, promote, remove i pause/resume (test `queue_commands_change_the_queue_in_web_order`) oraz przed/po usunięciu frontu z postępem i ponownym dodaniu (test `removing_a_front_with_progress_banks_it_and_readding_restores_it`); helpery `stock_of`, `stock_drop`, `stock_refunded`; import `BTreeMap`.
- Ten raport: `dyspozycje/autobot/runs/R-CLAUDE-D6-PRODUKCJA-KOLEJKA-GRACZA-20261223/16-obrona-r2.md`.
- Commit w gałęzi `claude-wip/d6-produkcja-kolejka` na bazie 622f83ee (SHA w polu `commit` wyniku). Diff kodu względem 622f83ee: 3 pliki, +162/-39. Nie dotknięto: `bridge.rs`, `rust-port/client/`, `gra/`, `src-tauri/`, mapgen, renderer, UI. Nie dodano `gen-err.txt` (nieśledzony plik sprzed rundy) ani `.target/` (katalog bramek, usunięty po bramkach).

TESTY (wszystkie na końcowym stanie kodu; katalog target w worktree, CARGO_BUILD_JOBS=2):
- `cargo test --test p6_produkcja_kolejka --test p6_produkcja_kolejka_vectors`: 13 passed (p6_produkcja_kolejka), 1 passed (vectors). Pierwszy przebieg po zmianie asercji: 1 FAILED (`queue_commands_change_the_queue_in_web_order`, `left: 830 / right: 950`), przyczyna w asercji autora testu, nie w silniku; opis w odpowiedzi na zarzut 2.
- Pełny `cargo test --no-fail-fast` (engine, toolchain 1.97.0, raz po zmianach): 605 binarek wynikowych, 4850 testów passed, 0 failed, exit 0. W tym `bridge_contract`: 34 passed, 0 failed.
- `cargo clippy --all-targets -- -D warnings` (1.97.0): exit 0, 0 ostrzeżeń.
- `cargo +1.100.1 clippy --all-targets -- -D warnings` (1.100.1, CI): exit 0.
- `cargo fmt --check` (1.97.0): exit 0 (po poprawieniu dwóch hunków w `playable.rs` i `player_production.rs`); `cargo +1.100.1 fmt --check`: exit 0.
- `git diff --check`: exit 0.
- Bramka `client`: pominięta, bo `rust-port/client/` i `bridge.rs` nie zostały zmienione (dispatch: client tylko jeśli dotknięty).

BLOKADY:
- Brak blokad technicznych ani bramek czerwonych.
- Zarzut 5: DO DECYZJI CZŁOWIEKA (nieblokujące), bez zmian w tym przebiegu zgodnie z ustaleniem Evaluatora.
- Zależność D6-12 (rozjazd 0-/1-based id miast): otwarta, udokumentowana, poza tym tematem (zarzut 4).
- Liczba tur do końca produkcji: nie symulowana, zależność D6-17 (zgodnie z dispatchem).

RUNDY: 2/5
NASTĘPNY KROK: ponowna ocena Evaluatora (R2) i Final Control na tym samym ID; decyzja człowieka w zarzucie 5 przed READY_FOR_DEPLOY.
DEPLOY/PUSH: NIE WYKONANO

## Odpowiedzi na zarzuty

1. PRZYJMUJĘ — fallback `"Wojownik"` zastąpiony przez `base_type_id(u.kind)`. Dowód: `rust-port/engine/src/domain/player_production.rs:300`: `.unwrap_or_else(|| base_type_id(u.kind).to_owned())`, import w linii 39. Źródło wartości: `rust-port/engine/src/domain/playable.rs:681-685` (`base_type_id(PlayableUnitKind::Warrior) = "Wojownik"`). Fallback bierze typ z rodzaju samej jednostki, więc nie ma już wpisanego literału. Wynik dla obecnego jedynego rodzaju jest ten sam. Bramki: pełny `cargo test` 0 błędów.

2. PRZYJMUJĘ — dodane asercje zapasu `economy.city_stock`, zob. `rust-port/engine/tests/p6_produkcja_kolejka.rs`:
   - `queue_commands_change_the_queue_in_web_order`: zapas drewna 1000 przed komendami; po dodaniu stolarni `Some(950.0)` (linia 96, `drewno_of`); dodanie targowiska zmienia zapas (`stock_drop` > 0, linie 100-104); przeniesienie na początek nie zmienia zapasu (linie 118-122); usunięcie pozycji nr 1 (targowisko, nie front) zwraca koszt: `stock_of == stock_refunded(with_palisada, targowisko_cost)` (linie 128-133); wstrzymanie i wznowienie nie zmieniają zapasu (linie 147-151).
   - `removing_a_front_with_progress_banks_it_and_readding_restores_it`: usunięcie frontu z postępem zwraca koszt stolarni: `drewno == before + 50` (linie 179-182); ponowne dodanie pobiera koszt ponownie i zapas wraca do stanu sprzed usunięcia, bit w bit (`stock_of == before_remove`, linie 187-191).
   - Wynik: 13 passed. Przy pierwszym przebiegu asercja usunięcia targowiska dała `left: 830 / right: 950`. Przyczyna: asercja porównywała z zapasem sprzed dodania targowiska, a palisada została dodana już po targowisku, więc zapas po usunięciu musi zawierać jej koszt. Silnik zwraca koszt przy usuwaniu pozycji nr 1 (potwierdza poprawiona asercja). Poprawiono asercję testu, nie kod silnika.

3. PRZYJMUJĘ — cztery settery scenariusza przeniesione z `playable.rs` do `player_production.rs`: `set_human_researched_techs_for_scenario`, `set_city_built_buildings_for_scenario`, `set_city_stock_for_scenario`, `set_city_production_front_progress_for_scenario` (ciała: `player_production.rs:556-616`, jako `pub(crate)` na `&mut PlayableState`, ten sam wzorzec co `enqueue_player_production`). Publiczne sygnatury w `playable.rs:2222-2274` zostają jako cienkie wrappery (po 4-9 linii), bo testy integracyjne `tests/` kompilują bibliotekę bez `cfg(test)`, więc `cfg(test)` nie wchodził w grę, a usunięcie API złamałoby `p6_produkcja_kolejka_vectors.rs` i `p6_produkcja_kolejka.rs`. Pola `PlayableGame.state` są prywatne dla modułu `playable`, stąd funkcje wolne zamiast `impl` w `player_production.rs`. Usunięty nieużywany import `HUMAN_OWNER_ID` (`playable.rs:30`). Bridge bez zmian (brak `EngineCommand` dla setterów, jak wskazano).

4. PRZYJMUJĘ — zarzut trafny jako stan faktyczny, udokumentowana zależność D6-12, bez zmiany kodu w tej rundzie (poza zakresem tematu). Weryfikacja na pinie 07d2fbd72 i kodzie:
   - Web: `gra/src/game/cities.ts:1348` `id: 'city' + cities.length` oraz `:1386` (0-based).
   - Rust: `rust-port/engine/src/domain/playable/first_city.rs:159-169` (`next_city_id`, `max + 1`, 1-based).
   - Tie-break rozkładu zapasu: `rust-port/engine/src/domain/building_costs.rs:762` i `:809` (sortowanie po `js_str_cmp` id); web `gra/src/game/building-stock-cost.ts:266-270`.
   - Zapis w `dyspozycje/autobot/runs/R-CLAUDE-D6-PRODUKCJA-KOLEJKA-GRACZA-20261223/10-operator-r1.md:67` (K6 pkt 7) jest zgodny z kodem i nie twierdzi zgodności rozkładu zapasu wielomiastowego. Nowy kod tego tematu nie dodaje żadnego tekstu o zgodności rozkładu (`player_production.rs` nowe funkcje dotyczą tylko scenariuszy testowych). Stan kolejki nie jest dotknięty.

5. DO DECYZJI CZŁOWIEKA — zarzut dotyczy intencji (ścisły parytet blokady bitwy oblężniczej kontra osiągalność panelu w nakładce sceny bitwy), której wytwór sam nie rozstrzyga. Bez zmian w tym przebiegu. Stan kodu: `ensure_no_siege_battle()?` nadal w `playable.rs:2156` (`enqueue_city_production`), `:2171` (`remove_city_production`), `:2181` (`promote_city_production`), `:2192` (`set_city_production_paused`); definicja `playable.rs:2028-2033`. Web: `gra/src/ui/cityPanel.ts` — `addItem` (6454-6474), `cancelQueueItem` (6314-6323) nie mają warunku oblężenia; `isCityUnderSiege` tylko na liniach 8485 i 8610 (rekrutacja). Zostaje decyzja człowieka: zachować blokadę (parytet pośredni przez modalność sceny) czy ją usunąć (osiągalność panelu w nakładce, niesprawdzona). Obrona R1 pkt 3 pozostaje aktualna.

## Uwagi do Evaluatora

- Zarzut 2 wymagał asercji zapasu; dopisanie ich wykazało błąd w asercji autora testu (opisany powyżej), nie w silniku. Oczekiwania zapasu w testach są wyprowadzone z tego, co silnik pobiera i zwraca (różnice przed/po), a nie z wartości wpisanych na sztywno, poza stolarnią (50 drewna), która zgadza się z sondą Evaluatora (1000 -> 950 -> 1000).
- Commit i raport tworzą jeden commit w gałęzi tematu; nie wykonano push, merge, PR ani deploy.
