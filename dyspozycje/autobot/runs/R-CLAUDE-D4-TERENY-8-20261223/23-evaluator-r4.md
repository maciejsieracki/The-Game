STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D4-TERENY-8-20261223
GOAL: Stan sesji przechowuje 8 terenów webu oraz las jako osobną nakładkę, a ruch, bitwa, AI, render i zapis gry używają tych danych tak jak web; stare zapisy nadal się wczytują.
ZMIANY/COMMIT: oceniany c476b7fdba2eb948ad170612150040a5f1fcbf1b wobec wip e5fad4d3f. Evaluator nie zmienił kodu i nie commitował; dodał tylko ten raport.

## Wynik

Brak ustaleń wymagających Obrony. Jedyne ustalenie Final Control rundy 3 (czerwony test ślizgu marszu) jest naprawione, a naprawa nie osłabia testu. Dwie uwagi o opisach są na końcu.

## Zmiana rundy 4

Kod rundy to commit 221a8cb50: `map_ui_tests.rs` (+25/-2) i komentarz w `map_click.rs` (+3/-3). Kod produkcyjny bez zmian.

| Sprawdzenie | Wynik |
|---|---|
| `a_change_during_a_march_keeps_the_glide` | zielony w pełnym biegu src-tauri |
| Próg `plain.len() > 5` | bez zmian; doszła asercja, że marsz kończy się dwa heksy dalej |
| Mutacja: powrót do `Window::new()` (prawdziwy teren) | test czerwony |
| Mutacja: `set_map_ui` w `runtime.rs` przerywa ślizg | test czerwony |
| Pozostałe testy pliku | nadal na prawdziwym terenie (`Window::new()`) |
| Podwójne zdanie w opisie `save()`, `map_click.rs` | usunięte |

## Kryteria końca

| Nr | Wynik | Pomiar własny |
|---|---|---|
| 1 | PRAWDA | `session_map_keeps_every_generator_terrain_and_forest` zielony (4 typy świata × 2 seedy); rzutowanie 1:1 bez ramienia `_` |
| 2 | PRAWDA | `web-terrain8.json` wygenerowany ponownie z uruchomionego pinu: identyczny bajt w bajt; testy kosztu, marszu i startów zielone |
| 3 | PRAWDA | tabele w raportach 10 i 18 porównane z diffem kodu produkcyjnego; `isLandPassable`, `mapHexPassableForUnit`, `canFoundCity`, `terrainMoveCost`, `aiPolarNeighbourhoodPenalty`, `worldTerrainFromHex` i `buildSiegeCityFromRuntime` odczytane z pinu i zgodne z portem. Reszty mają powód |
| 4 | PRAWDA | round-trip i prawdziwy stary zapis zielone; lista utraconych informacji jest w raporcie 10 |
| 5 | PRAWDA | mutacje niżej |
| 6 | PRAWDA | `p6_d4_genopts_session` i mapy złote zielone w pełnym biegu; `mapgen/` bez zmian |
| 7 | PRAWDA | 339 983 B dla 168x120, seed 13732. Wyspy były ponad limitem już przed tematem (566 300 B, po zmianie 578 474 B: pomiar Operatora r1, nie powtarzałem) |
| 8 | PRAWDA | sekcja TESTY; 0 porażek |

Mutacje silnika, każda osobno, plik przywrócony z kopii, drzewo na końcu czyste. Kontrola przed mutacjami: 14/14.

| Mutacja | Czerwony test (13 z 14 pozostaje zielonych) |
|---|---|
| Góry rzutowane na Wzgórza | `session_map_keeps_every_generator_terrain_and_forest` |
| „Forest” wczytany bez nakładki | `save_from_before_the_change_loads_with_forest_as_overlay_on_plains` |
| koniec wycinki ustawia Równinę | `clearing_a_forest_keeps_the_terrain_also_across_a_save` |

## Dopiski rund 2 i 3 oraz z 2026-12-30

- Podświetlenie budowy: `web.json` wygenerowany ponownie z pinu, identyczny bajt w bajt. Pozostała różnica to nakładki złóż (D4-21); mierzy ją osobny test.
- `RESPONSE_KEYS`, `bridge_contract` (66/66) i nowy test wycinki: zielone.
- Kod z wip od c46267959: przejrzałem dodane linie dotyczące terenu oraz `build_ghost.rs`, `map_ui*.rs` i `siege_lead.rs`. Nie ma w nich założenia 4 terenów, co potwierdza pełny zielony bieg src-tauri.

## Zakres

102 pliki wobec e5fad4d3f. Są na allowliście albo są istniejącymi testami używającymi zmienionego typu; `city-panel-march.json` dopuszcza dopisek z 2026-12-30. `gra/`, `mapgen/` i frontend bez zmian. Brak nowych `#[ignore]`. Zmienione asercje przeczytane: wynikają z 8 terenów i osobnego lasu.

TESTY (świeży worktree, Rust 1.100.1):

| Bramka | Wynik |
|---|---|
| Silnik, `cargo test --locked` | 5786 zielonych, 0 porażek, 8 ignorowanych |
| Client, `cargo test --locked` | 293 zielone, 0 porażek |
| src-tauri `--features gpu3d`, `REQUIRE_GPU=1`, szeregowo | 364 zielone, 0 porażek, 11 ignorowanych |
| `cargo fmt --check` | czysty: silnik, client, src-tauri |
| clippy `--locked --all-targets -D warnings` | czysty: silnik, client, src-tauri z `gpu3d` i bez |
| `generate.py --check`, `git diff --check` | czyste |
| KOD-EN, polecenie z dispatchu | 0 trafień, 14 ostrzeżeń, kod wyjścia 0 |
| Frontend | `main.mapState` 22 zielone, 1 pominięty; `main.cityPanel` 26 zielonych |

Pierwszy bieg src-tauri przerwał limit 2 godzin mojego zadania, po 311 zielonych i bez porażek. Wynik w tabeli pochodzi z drugiego, pełnego biegu.

NIE_ZMIERZONO: testy src-tauri bez `gpu3d` (Operator: 85 zielonych), testy crate'a renderer (bez zmian w temacie), rozmiar `render_session` dla Wysp. Natywnej aplikacji nie uruchamiano, zgodnie z zakazem.

## Uwagi, bez potrzeby poprawki

1. `rust-port/engine/src/domain/render_frame.rs:353-356`: opis luki nadal podaje `hexClearingStates = {}` i brak wycinki lasu w stanie, choć od wip D6-21 trwające wycinki są przekazywane. Nieścisłość przyszła z wip, dane są poprawne. Znana z rundy 3.
2. `src-tauri/src/gpu3d/scene.rs`, opis testu `window_keeps_hill_and_forest_hidden_when_the_city_is_gone`: zdanie „has no command that razes a city and clears the forest under one” jest dwuznaczne. Znane z rundy 3.

BLOKADY: brak
RUNDY: 4/5
NASTĘPNY KROK: Final Control rundy 4
DEPLOY/PUSH: NIE WYKONANO
