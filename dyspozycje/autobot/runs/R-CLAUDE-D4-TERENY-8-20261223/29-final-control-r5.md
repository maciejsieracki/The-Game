# Final Control, runda 5

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D4-TERENY-8-20261223
GOAL: stan sesji przechowuje 8 terenów webu oraz las jako osobną nakładkę, a ruch, bitwa, AI, render i zapis gry używają tych danych tak jak web; stare zapisy nadal się wczytują.
ZMIANY/COMMIT: oceniany stan 83a1462128c3fabbf51e31d1a34078ae7426134a (gałąź claude-wip/d4-tereny-8). Merge-base z wip z rundy: cfc5afdebbf0df73b7bb0e80349697caaac14a1e; baza rundy 1 (5395904395af) jest przodkiem. Zakres wobec cfc5afdeb: 109 plików, wszystkie na allowliście, brak zmian w gra/ i mapgen/. Final Control nie zmieniał kodu i nie commitował.
BLOKADY: brak
RUNDY: 5/10
NASTĘPNY KROK: push -fc przez kierownika działu, potem integracja orkiestratora (patrz uwaga 1).
DEPLOY/PUSH: NIE WYKONANO

## Rozstrzygnięcie zarzutów

1. NAPRAW (poprawka już wykonana w 8db290e17c i sprawdzona, nic więcej do zrobienia). Zarzut był zasadny, a odpowiedź PRZYJMUJĘ jest zgodna z repo:
   - `PlayableTerrain::Mountains` istnieje (playable.rs, enum ok. linii 570-590).
   - `fn hex_terrain` była na cfc5afdeb w siege_battle_apply.rs:826, usunął ją e856df8bb7; na 83a1462128 nie ma do niej odwołań (zostają niezwiązane `hex_terrain_at` i moduł testów `hex_terrain`).
   - Nowa treść battle_layer.rs:407-409 jest prawdziwa: `self.battle = Some(view)` ma w kliencie jedno miejsce (lib.rs, `start_siege_storm`), render_frame.rs:1077 daje `battle: None`; teren bitwy to kafel miasta (siege_battle_apply.rs, `prepare_storm`); miasta powstają przez `check_can_found` (first_city.rs:193, odrzuca góry, także dla rywali i klastrów) albo `exec_found_city` (ai_turn_exec.rs:567, `is_open_land`). Web `canFoundCity` przy pinie odrzuca `TerenBazowy.Gory`. Stary zapis nie może mieć kafla gór pod miastem, bo stary stan nie znał gór.
   - Commit zmienia tylko komentarze (battle_layer.rs i nagłówek first_city.rs).

## TESTY (własny świeży worktree, RUSTUP_TOOLCHAIN=1.100.1)

| Bramka | Wynik |
|---|---|
| cargo fmt --check: silnik, client, src-tauri | rc=0 |
| cargo test --locked --no-fail-fast, silnik (CARGO_BUILD_JOBS=1) | rc=0; 53 targety, 5846 passed, 0 failed, 8 ignored |
| clippy --all-targets -D warnings, silnik | rc=0 |
| cargo test, client | rc=0; 293 passed, 0 failed |
| clippy, client | rc=0 |
| cargo test --features gpu3d, src-tauri | rc=0; 388 passed, 0 failed, 12 ignored |
| clippy --features gpu3d, src-tauri | rc=0 |
| tests/suites/generate.py --check | rc=0 |
| check-new-code-en.mjs --mode error | 0 trafień (14 ostrzeżeń nieblokujących) |
| main.mapState.test.mjs | 22 pass, 0 fail, 1 skipped |
| git diff --check cfc5afdeb HEAD | rc=0 |

Pierwszy przebieg w tle został zatrzymany po 2 h limitu czasu w trakcie testów src-tauri; testy i clippy src-tauri oraz pomiar rozmiaru puściłem ponownie od początku i przeszły do końca. Target cargo i worktree kontrolne usunięte.

## Kryteria końca

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| K1: 8 terenów, pole lasu, bezstratne rzutowanie, nowy test dla 4 typów świata | suite_g04 p6_d4_terrain8_state: 14 ok (w tym session_map_keeps_every_generator_terrain_and_forest; WORLD_TYPES = 4) | spełnione |
| K2: przejezdność i koszt jak w webie, Góry i Polarny nieprzejezdne, start na przejezdnym heksie | gen_terrain8_vectors.mjs na `git archive 07d2fbd72`: wynik bajt w bajt równy web-terrain8.json; move_cost_and_terrain_rules_match_the_web, a_march_cannot_cross_mountains_or_polar, player_start_and_start_units_stand_on_passable_hexes: ok; terrain-movement.json: Gory 99, Polarny 99 | spełnione (`is_open_land` otwiera Polarny dla odwrotu i zakładania miasta, jak web `mapHexPassableForUnit` i `canFoundCity`) |
| K3: konsumenci PlayableTerrain i TerrainDto poprawieni (część kodowa) | przeszukanie `match` po terenie (9 miejsc w silniku): żaden nie ma ramienia `_`; porównania `==` tylko dla Polar w ai_turn_core.rs; testy silnika, client, src-tauri zielone | spełnione w kodzie; tabela w raporcie niezmierzona (niżej) |
| K4: round-trip nowego zapisu, stary zapis Forest = Równina z lasem | new_save_round_trips_terrain_and_forest_in_both_save_parts, save_from_before_the_change_loads_with_forest_as_overlay_on_plains: ok; złote pliki porównywane z oczekiwaną migracją (old_forest.rs, asercja `forests > 0`) | spełnione w kodzie; lista utraconej informacji w raporcie niezmierzona (niżej) |
| K5: mutacje czerwienią testy, każda osobno, cofnięta kopią | M1 Mountains -> Hills w playable_terrain_of: rc=101, 1 failed (session_map_keeps_...). M2 usunięta migracja Forest (types.rs): rc=101, 1 failed (save_from_before_...). Po cofnięciu git status czysty | spełnione |
| K6: złote skróty i zapisy znaczników 0, 1, 2; zmiany asercji z dowodem | p6_d4_genopts_session: 11 ok; jedyna zmiana w nim porównuje parę (teren, las) zamiast rzutu; przejrzane usunięte asercje (21 linii) zastępują wartości z 8 terenów, brak nowych #[ignore] | spełnione |
| K7: rozmiar render_session 168x120 przed i po, limit 500 000 B | compact_render_session_standard_168x120 --nocapture: cfc5afdeb compact 329 436 B (full 5 074 359); 83a1462128 compact 339 983 B (full 5 137 292); +10 547 B | spełnione |
| K8: pełne testy silnika, client, src-tauri | tabela TESTY, 0 failed | spełnione |
| R2.1: testy kompilują się po scaleniu | jak K8 | spełnione |
| R2.2: wektory budowy bez rzutowania, z pinu, liczby przed i po | gen_podswietlenie_budowy.mjs: wynik równy web.json; test zielony. standard42 rzymianie/kamien, przed -> po: glinianka 72 -> 99, farma 89 -> 92, bydło 88 -> 91, owce 79 -> 12, wyrąb 244 -> 246, kamieniołom 79 -> 100, stadnina 0 -> 3. Różnica portu (nakładki złóż: glinianka 65, owce 15, stadnina 0) opisana w generatorze jako luka D4-21 | spełnione |
| R2.3 i dopisek r3: kod z wip nie zakłada 4 terenów, opisy aktualne | grep dodanych linii c46267959..cfc5afdeb i opisów o 4 terenach: brak zależności od dawnego terenu sesji (stałe `terrain` w scenie bitwy to siatka bitwy); dawny komentarz battle_layer poprawiony | spełnione |
| R2.4: kontrakt odpowiedzi mostu | r3d_ruch_sciezka_kontrakt: 44 ok; RESPONSE_KEYS bez zmian | spełnione |
| R2.5: pełne bramki, zakres | tabela TESTY; zakres wobec cfc5afdeb (zastępuje 09ee50f8a) = allowlista | spełnione |
| R3.1: wycinka zdejmuje tylko nakładkę, jak pin | finalize_hex_clearing zeruje `forest`, teren zostaje, usuwa ulepszenia zależne od lasu; pin: main.ts `finalizeHexClearing`, improvement-build.ts `wyrab` (nakladka === Las, dowolny teren); player_production.rs przekazuje cały kafel | spełnione |
| R3.2: testy budowy co najmniej tak samo mocne | diff p6_ulepszenia_budowa_r1/r2: asercje sprawdzają parę (teren, las), licznik lasu po polu `forest`; testy zielone | spełnione |
| R3.3: test wycinki z zapisem; mutacja czerwieni | clearing_a_forest_keeps_the_terrain_also_across_a_save: ok; M3 (wycinka zmienia teren na Równinę): rc=101, ten test failed | spełnione |
| R3.4: KOD-EN 0 trafień | check-new-code-en.mjs: 0 hit(s) | spełnione |
| R3.5: bramki na 1.100.1, bridge_contract, generate.py, frontend | tabela TESTY; bridge_contract 66 passed | spełnione |
| Dopisek r3 (wzorzec city-panel-march.json) | plik zmieniony tylko w polach ruchu i pozycji po marszu; test src-tauri zielony | spełnione |
| R5: poprawka tylko w module testów arrival.rs, bez osłabienia | git show dcc84e9efb: zmienione tylko `save_with` (pustynie na równiny), asercje bez zmian; a_finished_march_names_its_unit_once: ok; pełne src-tauri z gpu3d zielone | spełnione |

### Kryteria, których nie zmierzyłem

- K3: istnienie i treść tabeli konsumentów (plik:linia, web, przedtem, teraz) w raporcie. Powód: zlecenie zabrania czytać katalog raportów.
- K4: wymienienie w raporcie utraty informacji ze starych zapisów. Powód jak wyżej. Z kodu: stary zapis nie ma Gór, Polarnego, Pustyni, Łąki ani Płytkiego Morza, więc wczytuje się z dawnym rzutem, a teren pod dawnym lasem staje się Równiną.
- K6: czy każda zmieniona asercja jest wymieniona w raporcie. Powód jak wyżej.

## Uwagi (nie wymagają poprawki przed integracją)

1. Lokalna referencja origin/rust-port-wip/civ3-claude-20261220 to już 820a595779, 335 commitów za cfc5afdeb. Próbne `git merge-tree` daje konflikty tylko w rust-port/engine/tests/suites (README.md i g04-g12), do ponownego wygenerowania przez generate.py. Po scaleniu bramki trzeba powtórzyć; scalonego stanu nie testowałem.
