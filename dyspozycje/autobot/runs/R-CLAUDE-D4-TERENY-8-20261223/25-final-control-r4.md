STATUS: PASS
DOMAIN: GAME
TEMAT: R-CLAUDE-D4-TERENY-8-20261223
GOAL: Stan sesji przechowuje 8 terenów webu oraz las jako osobną nakładkę, a ruch, bitwa, AI, render i zapis gry używają tych danych tak jak web; stare zapisy nadal się wczytują.
ZMIANY/COMMIT: brak zmian w kodzie i brak commitów. Oceniony stan: c476b7fdba2eb948ad170612150040a5f1fcbf1b, świeży worktree (po pomiarach usunięty).

## Zarzuty

Brak zarzutów i odpowiedzi, więc nie ma czego orzekać (NAPRAW / ODDAL / DO DECYZJI CZŁOWIEKA: nie dotyczy). Własnych ustaleń do naprawy: brak.

## Zakres

- `git merge-base HEAD e5fad4d3f` = e5fad4d3f6e205032996e70aab5912ffb47dec35, czyli cała baza jest w gałęzi.
- `git diff --name-only e5fad4d3f HEAD`: 102 pliki, wszystkie na allowliście z dopiskami rund. Zmian w `gra/` i `mapgen/`: 0.
- Runda 4 zmienia tylko testy: `src-tauri/src/gpu3d/map_ui_tests.rs` i komentarz w `map_click.rs` (221a8cb50).

## Kryteria końca

Rust 1.100.1. Testy silnika: `cargo test --locked --no-fail-fast`. Mutacje: `cargo test --locked --test suite_g04 p6_d4_terrain8_state`, każda osobno, plik przywrócony z kopii.

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| 1. 8 terenów, osobne pole lasu, rzutowanie bezstratne | `session_map_keeps_every_generator_terrain_and_forest`: ok. 8 map (4 typy świata po 2 seedy), każdy kafel; oczekiwane nazwy terenów są wpisane w teście niezależnie od funkcji rzutującej | spełnione |
| 2. Przejezdność i koszt jak w webie, start na przejezdnym heksie | `gen_terrain8_vectors.mjs` uruchomiony na pinie: `cmp` z `web-terrain8.json` bez różnic. `move_cost_and_terrain_rules_match_the_web` (16 kombinacji), `a_march_cannot_cross_mountains_or_polar`, `player_start_and_start_units_stand_on_passable_hexes` (16 map): ok. `terrainMoveCost` i `terrain-movement.json` przeczytane w pinie: Góry i Polarny 99, czyli nieprzejezdne | spełnione |
| 3. Pełna tabela konsumentów | `grep` po `PlayableTerrain`, `TerrainDto` i `.terrain` w silniku, client i src-tauri porównany z tabelami w raportach 10 i 18: każde miejsce produkcyjne jest w tabeli albo w resztach R1-R5. Odwzorowania wymieniają wszystkie 8 wariantów, bez ramienia `_ =>` | spełnione |
| 4. Zapis i migracja | `new_save_round_trips_terrain_and_forest_in_both_save_parts` i `save_from_before_the_change_loads_with_forest_as_overlay_on_plains` (zapis z kodu bazy, 40 kafli, 6 lasów): ok. Utrata informacji opisana w raporcie 10, sekcja „Czego nie odzyska stary zapis” | spełnione |
| 5. Nietautologiczność | Góry rzutowane na wzgórza: 1 FAILED. Góry przejezdne w regule: 2 FAILED. Bez migracji „Forest”: 1 FAILED. Bez mutacji: 14/14 ok | spełnione |
| 6. Skróty map, znaczniki 0, 1, 2 | `p6_d4_genopts_session`: 11/11 ok, w tym `old_markers_regenerate_the_maps_from_before_the_change`. Zmienione asercje przejrzane w diffie: wynikają z 8 terenów, z nowego pola lasu albo z ponownego zapisu starego lasu | spełnione |
| 7. Rozmiar `render_session` 168x120 | `cargo test --locked compact_render_session_standard -- --nocapture`, seed 13732: baza e5fad4d3f 329 436 B, teraz 339 983 B, limit 500 000 B | spełnione |
| 8. Testy silnika, client, src-tauri | Silnik 5786 ok, 0 porażek, 8 pominiętych. Client 293 ok, 0 porażek. src-tauri: liczby w wierszu R4 | spełnione |
| R2.1 i R2.3 Kompilacja po scaleniu, brak założenia 4 terenów | Wszystkie trzy crate'y kompilują się i są zielone. Diff c46267959..e5fad4d3f przeszukany pod kątem terenu: w kodzie produkcyjnym żadne nowe miejsce nie zakłada 4 terenów | spełnione |
| R2.2 Podświetlenie budowy na prawdziwym terenie webu | `gen_podswietlenie_budowy.mjs` uruchomiony na pinie: `cmp` z `web.json` bez różnic; testy `r3d_podswietlenie_budowy` zielone. Pozostała różnica to złoża w nakładce (pozycja 21), opisana i sprawdzana osobnym testem | spełnione |
| R2.4 Kontrakt mostu | `r3d_ruch_sciezka_kontrakt` zielony; zmiana w pliku to tylko `forest: false`, zestaw pól bez zmian. `bridge_contract` 66/66 | spełnione |
| R3.1 Wycinka i ulepszenia jak w pinie | `main.ts:16799`, `:17008-17017`, `:16193-16206` i `city-hex-clear.ts` porównane z `playable.rs`: znika tylko nakładka, teren zostaje, ulepszenia zależne od lasu są zdejmowane | spełnione |
| R3.2 Testy po zmianie terenu | Diff testów przejrzany: brak nowych `#[ignore]`, brak osłabionych porównań | spełnione |
| R3.3 Test wycinki i zapisu w jej trakcie | `clearing_a_forest_keeps_the_terrain_also_across_a_save`: ok; mutacja „wycinka daje Równinę”: 1 FAILED | spełnione |
| R3.4 KOD-EN | polecenie z dispatchu: 0 trafień, 14 ostrzeżeń nieblokujących, rc 0 | spełnione |
| R3.5 Pozostałe bramki | fmt i clippy `--locked --all-targets -D warnings`: silnik, client, src-tauri (z `gpu3d` i bez) rc 0. `generate.py --check` zgodne. `git diff --check e5fad4d3f HEAD`: rc 0. Frontend: `main.mapState` 22 ok i 1 pominięty, `main.cityPanel` 26/26, `renderPayload` 5/5 | spełnione |
| R4 Test ślizgu marszu | `a_change_during_a_march_keeps_the_glide`: ok. src-tauri z `gpu3d` (`REQUIRE_GPU=1`, llvmpipe, szeregowo): 364 ok, 0 porażek, 11 ignorowanych, żaden test nie pominięty z braku adaptera. Cechy domyślne: 85 ok, 0 porażek | spełnione |

Kryteria niemierzalne: brak.

## Uwagi bez wymaganej poprawki

1. `render_frame.rs`, opis luki `overlays.buildHighlight`, nadal mówi, że stan nie ma wycinki lasu. To zdanie pochodzi z wip i nie dotyczy terenu.
2. Rzeki w ruchu, złoża w nakładce i wioski pozostają w pozycjach 8, 9 i 21, zgodnie z dispatchem.

## Czego nie sprawdziłem

- Rozmiaru `render_session` dla innych typów świata. Według wcześniejszych raportów mapa Wyspy przekracza limit już na bazie; tego nie mierzyłem ponownie.
- Mutacji kodu ślizgu marszu z rundy 4. Raport Operatora podaje, że czerwieni test.
- Natywnej aplikacji Tauri, zgodnie z zakazem.

Żeby zmierzyć kryterium 3 i utratę informacji z kryterium 4, zajrzałem do raportów Operatora (10, 18, 22). Przy wyszukiwaniu rozmiaru `render_session` zobaczyłem też pojedyncze wiersze raportów Evaluatora i Final Control. Wyniki testów, wektorów, mutacji i rozmiaru w tabeli są z własnych pomiarów.

TESTY: jak w tabeli; pierwszy bieg mutacji miał błędną nazwę celu testowego i niczego nie zmierzył, podane wyniki są z powtórzonego biegu.
BLOKADY: brak
RUNDY: 4/5
NASTĘPNY KROK: push -fc przez kierownika działu, potem integracja orkiestratora
DEPLOY/PUSH: NIE WYKONANO
