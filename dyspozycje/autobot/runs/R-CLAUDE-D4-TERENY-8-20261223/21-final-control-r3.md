STATUS: FAIL
DOMAIN: GAME
TEMAT: R-CLAUDE-D4-TERENY-8-20261223
GOAL: Stan sesji przechowuje 8 terenów webu oraz las jako osobną nakładkę, a ruch, bitwa, AI, render i zapis gry używają tych danych tak jak web; stare zapisy nadal się wczytują.
ZMIANY/COMMIT: oceniany stan 8c967f80624120b0a8055007c004258271b579ab; merge-base z wip = e5fad4d3f. Final Control nie zmienił kodu i nie commitował.

## Werdykt

FAIL z jednego powodu: na ocenianym stanie pada test src-tauri `gpu3d::map_ui_tests::a_change_during_a_march_keeps_the_glide`, który na bazie e5fad4d3f przechodzi. Kryterium 8 (K8) i bramka 5 rundy 3 są niespełnione, a po integracji CI `tauri-gpu3d` byłoby czerwone. Test przyszedł z wip po c46267959 i zakłada dawny teren. Kod produkcyjny jest zgodny z pinem w każdym sprawdzonym miejscu; poprawka dotyczy tylko testu.

## Ustalenie do naprawy

1. `src-tauri/src/gpu3d/map_ui_tests.rs:525-565` (asercja w linii 563, `plain.len() > 5`).
   - Pomiar: test uruchomiony osobno, 3 razy na stanie i 3 razy na bazie. Stan: 3/3 FAILED. Baza: 3/3 ok. Czas klatki w teście jest stały (0,05 s), więc obciążenie maszyny nie ma wpływu.
   - Przyczyna: wojownik (2 punkty ruchu) idzie z (126,63) do (128,62). Sonda pokazała, że sąsiednie (126,62) i (127,62) to teraz Pustynia, a (127,63) to Równina z lasem; każdy z tych heksów kosztuje 2. Jednostka kończy więc na (127,63), po jednym heksie, a ślizg trwa 3 klatki zamiast ponad 5.
   - Oczekiwana poprawka: przygotować w teście teren tak, by marsz miał znów 2 heksy (ten temat zrobił to już w `map_click.rs`, funkcja `save()`: pustynie zamienione na równiny; tu wystarczy, by droga prowadziła przez heksy kosztu 1), albo wybrać trasę 2-heksową na prawdziwym terenie. Nie obniżać progu `> 5`: przy zmianie wysyłanej w klatce 3 krótszy ślizg nie sprawdzałby niczego.
   - Po poprawce: pełne testy src-tauri z `--features gpu3d`.

## Zarzuty

Nie wpłynęły żadne zarzuty ani odpowiedzi, więc nie ma czego orzekać (NAPRAW / ODDAL / DO DECYZJI CZŁOWIEKA). Ustalenie 1 pochodzi z własnego pomiaru.

## Kryteria końca

Kolumna „pomiar” dotyczy świeżego worktree na 8c967f806, Rust 1.100.1.

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| K1. 8 terenów, osobne pole lasu, rzutowanie bezstratne, 4 typy świata | `cargo test --locked`: `session_map_keeps_every_generator_terrain_and_forest` ok; `playable_terrain_of` jest odwzorowaniem 1:1 bez ramienia `_` | spełnione |
| K2. Przejezdność i koszt ruchu jak w webie; start na przejezdnym heksie | Wektory wygenerowane ponownie z uruchomionego pinu: `web-terrain8.json` identyczny bajt w bajt (`cmp`). Testy `move_cost_and_terrain_rules_match_the_web`, `a_march_cannot_cross_mountains_or_polar`, `player_start_and_start_units_stand_on_passable_hexes` ok | spełnione |
| K3. Konsumenci `PlayableTerrain` i `TerrainDto` | Własny przegląd: grep po `rust-port/*/src` i `src-tauri/src` oraz cały diff kodu produkcyjnego. Lista niżej. Brak ramion `_ =>` wchłaniających teren i porównań z dawnym „Forest” poza migracją. Kompletności tabeli w raporcie Operatora nie sprawdzałem (katalogu raportów nie czytam) | spełnione w kodzie |
| K4. Zapis: round-trip i stary zapis | `new_save_round_trips_terrain_and_forest_in_both_save_parts`, `save_from_before_the_change_loads_with_forest_as_overlay_on_plains` ok (fixture `old-save-4-terrains.json`) | spełnione |
| K5. Mutacje | `cargo test --test suite_g04 p6_d4_terrain8_state`; kontrola 14/14 ok. Góry → Wzgórza: 1 FAILED. „Forest” bez nakładki: 1 FAILED. Usunięta obsługa „Forest”: 1 FAILED. Każda osobno, cofnięta przez kopię pliku | spełnione |
| K6. Znaczniki 0, 1, 2 i złote mapy | `p6_d4_genopts_session` 11/11 ok, w tym `old_markers_regenerate_the_maps_from_before_the_change`; testy `p6_d4_golden_maps_168x120` ok; brak zmian w `mapgen/` | spełnione |
| K7. Rozmiar `render_session` 168x120, limit 500 000 B | `cargo test --lib compact_render_session_standard -- --nocapture`, seed 13732. Format zwarty: 329 436 B na bazie, 339 983 B na stanie (+10 547). Pełne DTO: 5 074 359 B i 5 137 292 B | spełnione |
| K8. Pełny silnik, client, src-tauri | Silnik: 5786 ok, 0 porażek, 8 ignorowanych. Client: 293 ok, 0 porażek. src-tauri `--features gpu3d` (lavapipe, `REQUIRE_GPU=1`): 363 ok, **1 FAILED**, 11 ignorowanych; ten test na bazie przechodzi | **niespełnione** |
| R2.1. Testy kompilują się po scaleniu | Wszystkie cele silnika, clienta i src-tauri zbudowane | spełnione |
| R2.2. `r3d_podswietlenie_budowy` na prawdziwym terenie webu | Generator uruchomiony ponownie: `web.json` identyczny bajt w bajt; test ok. Standardowy, seed 42: glinianka web 99, port 65; stadnina 3 i 0; owce 12 i 15. Różnica to nakładki złóż (D4-21), sprawdzana osobną asercją i opisana w `render_frame.rs` | spełnione |
| R2.3. Nowy kod z wip a 4 tereny | Kod produkcyjny `render_frame.rs`, `scene.rs`, client: bez założenia 4 terenów, opisy poprawione. Założenie zostało w teście z ustalenia 1 | niespełnione w teście |
| R2.4. `RESPONSE_KEYS` | `r3d_ruch_sciezka_kontrakt` ok | spełnione |
| R3.1. Wycinka, budowa, `player_production.rs` | Porównane z pinem: `main.ts:16652` (wymaga nakładki Las), `:16799` (znika sama nakładka), `:17008-17017` (koniec wycinki), `:16994` (ulepszenia zależne od lasu). Port robi to samo, teren zostaje | spełnione |
| R3.2. Dostosowane testy, porównanie nie słabsze | Przejrzany diff asercji: „Forest” zastąpiony parą teren + las, wartości wynikają z 8 terenów; brak nowych `#[ignore]` | spełnione |
| R3.3. Nowy test wycinki i mutacja | `clearing_a_forest_keeps_the_terrain_also_across_a_save` ok (Łąka, Równina, Wzgórza, zapis w trakcie). Mutacja „wycinka daje Równinę”: FAILED | spełnione |
| R3.4. KOD-EN | `check-new-code-en.mjs` z parametrami z dispatchu: 0 trafień, 14 ostrzeżeń nieblokujących, rc 0 | spełnione |
| R3.5. Bramki na 1.100.1 | fmt: silnik, client, src-tauri ok. clippy `-D warnings`: silnik, client, src-tauri (gpu3d) ok. `generate.py --check` ok. `bridge_contract` 66/66 ok. `main.mapState.test.mjs`: 22 ok, 0 porażek, 1 pominięty. `git diff --check` ok. src-tauri: 1 porażka jak w K8 | **niespełnione** |
| Dopisek 2026-12-30: kod z wip od c46267959 nie zakłada 4 terenów | Przegląd diffu c46267959..e5fad4d3f (rust-port, src-tauri/src) i pełne testy: kod produkcyjny czysty, `map_ui_tests.rs:525-565` zakłada dawny teren | **niespełnione** |
| Zakres = allowlista | `git diff --stat e5fad4d3f HEAD`: 100 plików, wszystkie na allowliście lub istniejące testy używające zmienionego typu; `gra/`, `mapgen/` i frontend bez zmian | spełnione |

Niezmierzone: wymagania „wymień w raporcie” (tabela konsumentów, lista zmienionych asercji, utracone informacje starego zapisu). Dotyczą treści raportów, których w tej roli nie czytam.

Konsumenci sprawdzeni w kodzie: ruch (`playable_movement.rs`), AI: wybór miejsca na miasto, zakładanie, atak, oblężenie (`ai_turn_core.rs`, `ai_turn_exec.rs`, `ai_turn_attack.rs`, `ai_auto_siege.rs`), szturm i odwrót (`siege_battle_apply.rs`), handel i granice (`turn_war_inputs.rs`), render, cuda, budowa (`render_frame.rs`, `player_production.rs`), plony (`tile_yield_view.rs`), barbarzyńcy (`barbarians.rs`), migracje i DTO (`save_migrations.rs`, `types.rs`), pierwsze miasto (`first_city.rs`). Reszty opisane w kodzie: rzeki i wioski w ruchu (D4-8, D4-9), nakładki złóż (D4-21), premia lasu przy niedoborze drewna (D4-31 w rejestrze).

## Uwaga nieblokująca

`src-tauri/src/gpu3d/map_click.rs:704-706`: komentarz funkcji `save()` ma po scaleniu dwa zdania o tym samym; można skrócić przy okazji.

TESTY: jak w tabeli; jedna porażka, istnieje tylko na ocenianym stanie, nie na bazie.
BLOKADY: ustalenie 1.
RUNDY: 3/5
NASTĘPNY KROK: runda 4: poprawka testu z ustalenia 1, pełne src-tauri z gpu3d, Evaluator, Final Control.
DEPLOY/PUSH: NIE WYKONANO
