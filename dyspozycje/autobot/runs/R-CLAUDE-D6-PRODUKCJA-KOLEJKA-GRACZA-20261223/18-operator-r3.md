# 18-operator-r3: R-CLAUDE-D6-PRODUKCJA-KOLEJKA-GRACZA-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D6-PRODUKCJA-KOLEJKA-GRACZA-20261223 (pozycja 29 D6, część a)
GOAL: usunięcie ustaleń 1-2 Final Control z rundy R2 (dokumentacja zgodna z kodem; nit testowy) bez zmiany zachowania silnika. Zakres tematu bez zmian: kolejka budowy gracza przez silnik (dodanie, usunięcie, przeniesienie na początek, wstrzymanie/wznowienie), stan kolejki zgodny z webem (pin 07d2fbd72).
ZMIANY/COMMIT:
- `rust-port/engine/src/domain/playable.rs` (doc `player_buildable_building_ids`, ok. linii 2138-2141): fraza „bez ukrywania pozycji zablokowanych surowcem” zastąpiona opisem zgodnym z kodem: pozycje zablokowane brakiem surowca etykietowego są pomijane (jak walidacja webu bez `showResourceGatedBuildings`); widok webu pokazuje je wyszarzone. Dowód kodu: `player_production.rs:320` (`show_resource_gated_buildings: false`), `production_units.rs:3031-3038` (pominięcie). Dowód webu: `gra/src/game/production.ts:1072-1073` (komentarz i warunek `showResourceGatedBuildings`: wiersz wyszarzony + chip). Zero zmian kodu wykonawczego.
- `rust-port/engine/tests/p6_produkcja_kolejka.rs` (nit 2):
  - komentarz/asercja w `new_game_queue_survives_save_load_and_advance_turn`: komunikat zmieniony z „progress and pause flag” na „advance_turn keeps the human queue and progress (pause is not set in this test)”; test nie ustawia pauzy, więc wzmianka o pauzie została usunięta z tej asercji;
  - w `queue_commands_change_the_queue_in_web_order` dodane absolutne asercje kosztu drewna: targowisko `== 60.0` (`building-stock-costs.json`: `targowisko.koszt_surowce.drewno = 60`) i palisada `== 120.0` (`palisada.koszt_surowce.drewno = 120`, liczona jako `stock_drop` przed/po dodaniu). Oba przechodzą na silniku, więc tabela pinu zgadza się z pobieraną wartością w tym scenariuszu.
- `cargo fmt` zastosowany wyłącznie do powyższego (rozbicie jednej asercji na wiele linii); `cargo fmt --check` zielone na obu toolchainach.
- Pliki nieśledzone `gen-err.txt` (sprzed rundy) i `.target/` NIE są w commicie.
- Commit: w gałęzi `claude-wip/d6-produkcja-kolejka` (SHA w polu `commit` wyniku), na bazie e2586af3 (obrona R2). Zakres: 2 pliki kodu + ten raport.

TESTY (końcowy stan kodu; CARGO_BUILD_JOBS=2; katalog target usunięty po bramkach):
- `cargo test --test p6_produkcja_kolejka --test p6_produkcja_kolejka_vectors`: 13 passed (p6_produkcja_kolejka), 1 passed (vectors_from_pinned_web_match_engine_commands_bit_for_bit).
- Pełny `cargo test --no-fail-fast` (engine, toolchain 1.97.0, raz po zmianach): 605 binarek wynikowych, 4850 testów passed, 0 failed, exit 0. W tym `bridge_contract`: 34 passed, 0 failed.
- `cargo clippy --all-targets -- -D warnings` (1.97.0): exit 0.
- `cargo +1.100.1 clippy --all-targets -- -D warnings` (1.100.1, CI): exit 0.
- `cargo fmt --check` (1.97.0) i `cargo +1.100.1 fmt --check`: exit 0.
- `git diff --check`: exit 0.
- Bramka `client`: pominięta, `rust-port/client/` i `bridge.rs` nie zmienione.
- Uwaga procesowa: pierwszy przebieg pełnego `cargo test` w tle został przerwany limitem czasu tła (bez wyniku); powtórzony w całości na finalnym kodzie (exit 0, wyniki jak wyżej).

BLOKADY:
- Brak blokad technicznych ani bramek czerwonych.
- Zarzut 5 (parytet bramki oblężniczej, `playable.rs` ok. 2156, 2171, 2181, 2192): DO DECYZJI CZŁOWIEKA, bez zmian w kodzie, zgodnie z poleceniem.
- Zależność D6-12 (rozjazd 0-/1-based id miast, zarzut 4 R2): otwarta, poza tym tematem.
- Liczba tur do końca produkcji: nie symulowana, zależność D6-17 (zgodnie z dispatchem).

RUNDY: 3/5
NASTĘPNY KROK: ponowna ocena Evaluatora (R3) i Final Control na tym samym ID; decyzja człowieka w zarzucie 5 przed READY_FOR_DEPLOY.
DEPLOY/PUSH: NIE WYKONANO

## Odpowiedzi na ustalenia Final Control R2

1. WYKONANO — doc `player_buildable_building_ids` zgodny z kodem (patrz ZMIANY). Bez zmiany zachowania.
2. WYKONANO (nit, opcjonalny) — komentarz „pause flag” usunięty z asercji testu (test nie ustawia pauzy); absolutne koszty targowiska (60) i palisady (120) dodane jako asercje na podstawie `building-stock-costs.json` pinu.
Zarzut 5 — DO DECYZJI CZŁOWIEKA, bez zmian w kodzie.
