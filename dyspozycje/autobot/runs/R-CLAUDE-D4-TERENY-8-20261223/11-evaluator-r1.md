STATUS: FAIL
DOMAIN: GAME
TEMAT: R-CLAUDE-D4-TERENY-8-20261223
GOAL: Stan sesji przechowuje 8 terenów webu oraz las jako osobną nakładkę, a ruch, bitwa, AI, render i zapis gry używają tych danych tak jak web; stare zapisy nadal się wczytują.

Rdzeń zmiany jest poprawny. Kryterium 3 nie jest spełnione: w sesji las zostaje pod miastami, a web go tam usuwa. Raport Operatora tego nie wymienia ani w tabeli, ani w resztach.

ZMIANY/COMMIT: oceniony 2ecd85167ef2acb03c1ab56cb779aac16b9f3d99 względem bazy 5395904395af74801fcfa250b145f7a26cd9ec14. Evaluator nie zmieniał kodu. Własny worktree i `.target` usunięte.

## Ustalenia

1. Las pod miastem (kryterium 3, GOAL).
   Web: założenie miasta usuwa las z jego heksu (`game/city-hex-clear.ts:64` `clearHexForCityCenter`, wołane z `finalizeCityFoundingCore` `main.ts:16157`). Drugi raz pilnuje tego `enforceNoForestUnderCities` przy wczytaniu i na granicy tury (`main.ts:16193`, `:16210`, `:38173`).
   Port: miasto powstaje bez zmiany `tile.forest` w `playable/first_city.rs:228`, `playable.rs:1676` i `ai_turn_exec.rs:604`; wczytanie zapisu też tego nie robi. Gotowa reguła `terrain.rs:453` `city_hex_clear` nie ma wołającego w sesji.
   Pomiar: 60 nowych gier po `found_first_city` (Malenki 4 typy × 12 seedów, Standardowy 4 × 3). Z 1964 miast 1137 (58%) stoi na lesie, w tym stolica gracza (kontynenty, seed 1). W webie: 0.
   Skutki: wejście do miasta kosztuje o 1 więcej (`playable_movement.rs:73`), szturm dostaje `las: true` (`siege_battle_apply.rs:994`), mapa oddaje las na heksie miasta (`render_frame.rs:380`). Wiersz „1:1” o terenie szturmu w tabeli Operatora jest więc nieprawdziwy.
   Luka istniała na bazie, ale dotyczy danych, które ten temat wprowadza.
   Oczekiwane: zdejmować las przy każdym założeniu miasta i przy wczytaniu zapisu z lasem pod miastem, dodać test i wiersz w tabeli. Miejsca zmian w `playable.rs`, `playable/first_city.rs` i `ai_turn_exec.rs` są w allowliście; wczytanie to `playable.rs:2758` `from_save_snapshot`.

2. Cztery zmienione konsumenty nie mają testu na Góry.
   Cofnąłem naraz: `turn_war_inputs.rs:597` (Góry jako Wzgórza w szlakach), `render_frame.rs:1350` (to samo w cudach), `siege_battle_apply.rs:1575` (odwrót: odpada tylko woda), `save_migrations.rs:252` (bez Gór). Osiem zestawów testów, w tym nowy, zostało zielonych. Wyszukanie `PlayableTerrain::Mountains` w testach silnika, klienta i src-tauri nie znajduje testu tych czterech ścieżek; pozostałych zestawów z tą mutacją nie uruchamiałem.
   Oczekiwane: po jednej asercji na ścieżkę w `p6_d4_terrain8_state.rs` (trasa lądowa przez Góry, cud w Górach, odwrót na Góry, rozkładanie stosu na Góry), każda czerwona po cofnięciu.

## Kryteria

| Nr | Wynik | Pomiar własny |
|---|---|---|
| 1 | PRAWDA | nowy test zielony: 8 map, 4 typy świata, wszystkie 8 terenów i las |
| 2 | PRAWDA | wektory wygenerowane ponownie z pinu są bajt w bajt takie same; w 60 grach 0 startów i 0 jednostek na nieprzejezdnym heksie, plan klastra nie odpadł ani razu |
| 3 | FAŁSZ | ustalenie 1; pozostałe sprawdzone wiersze tabeli zgadzają się z kodem webu |
| 4 | PRAWDA | round-trip i stary zapis zielone |
| 5 | PRAWDA | dwie wymagane mutacje, każda osobno: Góry na Wzgórza czerwieni test mapy, „Forest” bez lasu czerwieni test starego zapisu; ustalenie 2 wykracza poza literę tego kryterium |
| 6 | PRAWDA | `p6_d4_genopts_session` zielony, `mapgen/` bez zmian; zmienione asercje przeczytane, odpowiadają 8 terenom i nakładce z `types/hex.ts` |
| 7 | PRAWDA dla stanów gry na kontynentach | wartości „po” zgodne z raportem: start 340 199 B, po zwiadzie 372 015 B, bez mgły 428 707 B |
| 8 | PRAWDA w zmierzonym zakresie | sekcja TESTY |

Uwaga do kryterium 7, bez żądania poprawki: jedna próbka syntetyczna ma teraz 509 339 B (przed zmianą 498 792 B według Operatora). Gra nie tworzy takiego stanu, test ją tylko drukuje. Wyspy mają 578 474 B; ponad limitem były już wcześniej. Wartości „przed” nie mierzyłem.

Zakres diffu: zgodny z allowlistą poza jedną linią w module testowym `overlays_view.rs:1036`. Jest zgłoszona i potrzebna do kompilacji, akceptuję. `git diff --check` czyste.

TESTY
- Silnik: `--lib` i 161 plików testów wybranych po użyciu stanu sesji, mostka, zapisu, renderu, AI lub barbarzyńców: 1817 zielonych, 0 porażek, 2 ignorowane.
- Pozostałe 442 z 603 plików testów silnika: NIE_ZMIERZONO. Pełny przebieg przerwałem na początku ze względu na czas; Operator podaje 4852 zielone. Po poprawkach pełny przebieg trzeba powtórzyć.
- src-tauri `--lib`: 24/24. Client: 104/104.
- `cargo fmt --check`: engine i client czyste. Clippy: engine czysty; client czerwony na `incompatible_msrv` w `engine/src/bridge.rs:34`, pliku niezmienionym w temacie. Na bazie clippy klienta nie uruchamiałem.
- Frontend: tylko odczyt. `hexInfoPanel.ts:30` i `visibleMap.ts:42` znają 8 terenów.

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Obrona (ustalenia 1 i 2)
DEPLOY/PUSH: NIE WYKONANO
