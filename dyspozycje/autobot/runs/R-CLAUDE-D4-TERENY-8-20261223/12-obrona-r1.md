STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D4-TERENY-8-20261223
GOAL: Stan sesji przechowuje 8 terenów webu oraz las jako osobną nakładkę, a ruch, bitwa, AI, render i zapis gry używają tych danych tak jak web; stare zapisy nadal się wczytują.

Oba zarzuty przyjęte i naprawione. Las znika spod miasta przy każdym założeniu, po wczytaniu zapisu i na granicy tury. Cztery ścieżki z Górami mają własne testy.

ZMIANY/COMMIT: a2dfb2172fe61c6d73a5435ec7d4b7c0219b9f48 (kod i testy; raport w następnym commicie). Baza rundy 2ecd85167ef2acb03c1ab56cb779aac16b9f3d99.

## Odpowiedzi

1. PRZYJMUJĘ — port nie ruszał lasu przy zakładaniu miasta. Poprawka w `rust-port/engine/src/domain/`:
   - Reguła: `playable.rs:477` `clear_forest_under_city`. Usuwa las i ulepszenia zależne od lasu (tartak, obóz łowiecki), jak `stripForestDependentImprovements` w webie (`main.ts:16994`).
   - Założenie miasta: `playable/first_city.rs:237` (gracz, rywale, miasta-państwa), `playable.rs:1736` (stolica scenariusza), `ai_turn_exec.rs:613` (AI w turze).
   - Wczytanie zapisu: `playable.rs:2827`. Granica tury: `playable.rs:2533`.
   - Nieudane przejście tury cofa też kafle i ulepszenia (`playable.rs:2443`, `:2520`), bo AI mogło w tej turze założyć miasto. Tego cofnięcia nie sprawdza żaden test.
   - Nie użyłem `terrain.rs` `city_hex_clear`: działa na osobnym typie heksu ze złożami i plonami, których kafel sesji nie ma.
   - Testy: `founding_a_city_clears_its_forest` (8 nowych gier, stolica scenariusza na lesie, miasto AI) i `forest_under_an_existing_city_goes_on_load_and_at_the_turn_boundary`. Pierwszy sprawdza też, że las znika tylko z heksów miast i że teren się nie zmienia.
2. PRZYJMUJĘ — dodane cztery testy w `rust-port/engine/tests/p6_d4_terrain8_state.rs`, każdy porównuje Góry ze Wzgórzami:
   - granica lądowa: `mountains_close_a_shared_land_border` (`:525`);
   - cud: `a_wonder_cannot_stand_on_mountains` (`:543`);
   - odwrót: `a_retreat_does_not_enter_mountains` (`:564`);
   - rozkładanie stosu: `an_oversized_stack_is_not_split_onto_mountains` (`:605`).
   Każdy jest czerwony po cofnięciu swojej zmiany (sekcja TESTY). Odwrót i stos sprawdzają też, że heks polarny zostaje otwarty, jak w webie.

## Uzupełnienie tabeli konsumentów (kryterium 3)

| Miejsce | Web | Port przedtem | Port teraz |
|---|---|---|---|
| `playable/first_city.rs:237`, `playable.rs:1736`, `ai_turn_exec.rs:613` założenie miasta | `clearHexForCityCenter` `city-hex-clear.ts:64`, z `main.ts:16157` | las zostawał | las i ulepszenia zależne od lasu znikają |
| `playable.rs:2827` wczytanie zapisu | `enforceNoForestUnderCities` `main.ts:16210` | las zostawał | jak wyżej |
| `playable.rs:2533` granica tury | to samo, `main.ts:38173` | las zostawał | jak wyżej |

Wiersz „1:1” o terenie szturmu w raporcie Operatora jest prawdziwy dopiero po tej poprawce.

## Nowe reszty

- R6: przy zakładaniu miasta web usuwa też inne ulepszenia spoza listy zachowywanych (np. irygację, fort). Port usuwa tylko zależne od lasu. W kodzie silnika nie znalazłem miejsca, które dopisuje ulepszenia do mapy sesji, więc dziś mogą pochodzić tylko z zapisu. Kandydat bez numeru.
- R7: web zapamiętuje plon heksu sprzed wycinki (`centerWorkedTile`). Stan sesji nie ma takiego pola i nie znalazłem kodu sesji, który by go używał. Trzeba je dodać, gdy sesja zacznie liczyć ekonomię miast. Kandydat bez numeru.

TESTY
- `p6_d4_terrain8_state`: 13/13 (przed rundą 7/7).
- Silnik, pełny przebieg w czterech częściach: 604 zestawy, 4858 testów zielonych, 0 porażek, 2 ignorowane. Przed rundą, według Operatora: 4852. Różnica to 6 nowych testów.
- Mutacje: 10, każda osobno. Na czas próby kod miał przełącznik sterowany zmienną środowiskową, potem pliki przywrócono z kopii i porównano bajt w bajt.

| Wyłączone | Czerwony test |
|---|---|
| las w `first_city.rs` | `founding_a_city…`, `new_save_round_trips…` |
| las w stolicy scenariusza | `founding_a_city…` |
| las przy mieście AI | `founding_a_city…` |
| las przy wczytaniu | `forest_under_an_existing_city…` |
| las na granicy tury | `forest_under_an_existing_city…` |
| usuwanie tartaku i obozu | `forest_under_an_existing_city…` |
| Góry w szlakach | `mountains_close…` |
| Góry w cudach | `a_wonder_cannot…` |
| Góry w odwrocie | `a_retreat…` |
| Góry w stosach | `an_oversized_stack…` |

- Client: 104/104. src-tauri `--lib`: 24/24 (pierwszą próbę przerwał limit czasu przy kompilacji, powtórzona w całości).
- `cargo clippy --locked --all-targets -- -D warnings` w engine: czysty. `cargo fmt --check` (engine, client) i `git diff --check`: czyste.
- Clippy klienta i src-tauri: NIE_ZMIERZONO w tej rundzie (te crate'y bez zmian).
- Rozmiar `render_session`: NIE_ZMIERZONO ponownie. Zmiana usuwa las z części kafli i nie dodaje pól.
- Istniejących asercji nie zmieniano.

UWAGI
- Zmienione pliki są w allowliście.
- Do commita z raportem dołączony jest `11-evaluator-r1.md`, który nie był jeszcze zapisany w Git.
- Katalog `.target` usunięty.

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Evaluator r2
DEPLOY/PUSH: NIE WYKONANO
