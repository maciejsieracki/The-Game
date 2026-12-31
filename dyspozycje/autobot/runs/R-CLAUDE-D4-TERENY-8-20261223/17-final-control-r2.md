STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D4-TERENY-8-20261223
GOAL: Stan sesji przechowuje 8 terenów webu oraz las jako osobną nakładkę; ruch, bitwa, AI, render i zapis gry używają tych danych tak jak web; stare zapisy nadal się wczytują.
ZMIANY/COMMIT: oceniany stan 79f2e90608aa964707d5623629458c8c19be7732 wobec wip 09ee50f8a. Final Control nie zmienił kodu i nie zrobił commita; dodał tylko ten raport.

## Zarzuty

Brak zarzutów, więc nie ma orzeczeń NAPRAW / ODDAL / DO DECYZJI CZŁOWIEKA.

## Zakres

- merge-base z wip: 09ee50f8a. merge-base z bazą rundy 1: 5395904395. Oba zgodne z dispatchem.
- Diff: 79 plików w allowliście. `gra/` i `mapgen/` bez zmian, `git diff --check` czysty.
- Poza listą nazwaną wprost zmieniony jest `src-tauri/src/gpu3d/testdata/state-event.json`. To plik wzorcowy testu z `map_click.rs`; mieści się w pozycji `src-tauri/src` allowlisty.
- Scalenie w `render_frame.rs` (`improvement_build_state` z `build_terrain(tile)`): przeczytane, poprawne. Teren i las pochodzą z kafla, bez ramienia `_ =>`.

## Kryteria końca

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| 1. Osiem terenów, osobny las, rzutowanie bezstratne, minimum 4 mapy | `cargo test --test p6_d4_terrain8_state`: `session_map_keeps_every_generator_terrain_and_forest` ok. Typy świata razy 2 seedy, każdy kafel porównany przez nazwy webu | spełnione |
| 2. Przejezdność i koszt jak w webie, starty na przejezdnym heksie | Generator wektorów uruchomiony na pinie: wynik bajtowo równy `web-terrain8.json`. Testy kosztu (16 wierszy), marszu przez góry i polarny oraz startów (16 map) ok. `terrainMoveCost`, `canFoundCity` i `mapHexPassableForUnit` przeczytane w pinie | spełnione |
| 3. Konsumenci terenu poprawieni albo opisani | `grep` po `PlayableTerrain`, `TerrainDto`, `map.tile(`, `map.tiles` w src silnika, klienta i src-tauri, potem lektura diffu. Dopasowania na 8 terenów są pełne; `_ =>` zostało tylko w generatorze mapy testowej. Kod opisuje braki: rzeki i wioski w ruchu (D4-8, D4-9), złoża w nakładce (D4-21) | spełnione w kodzie; tabela w raporcie: patrz „Niezmierzone” |
| 4. Nowy zapis zachowuje dane, stary się wczytuje | `new_save_round_trips_terrain_and_forest_in_both_save_parts` i `save_from_before_the_change_loads_with_forest_as_overlay_on_plains` ok (40 kafli, 6 lasów) | spełnione w kodzie; lista utraconych informacji: patrz „Niezmierzone” |
| 5. Mutacje czerwienią testy | Góry na wzgórza: 12 ok, 1 FAILED (`session_map_keeps_every...`). Bez migracji „Forest”: 12 ok, 1 FAILED (`save_from_before_the_change...`). Każda osobno, cofnięta przez kopię pliku, drzewo czyste | spełnione |
| 6. Znaczniki generatora 0, 1, 2 bez zmian | `p6_d4_genopts_session`: wszystkie testy ok, w tym `old_markers_regenerate_the_maps_from_before_the_change`. Zmienione asercje przejrzane: wynikają z 8 terenów i osobnego lasu; bez nowych `#[ignore]` | spełnione |
| 7. Rozmiar `render_session` 168x120, limit 500 000 B | `compact_render_session_standard_168x120...`: przed 329 652 B, po 340 199 B. Zwiad 180 tur: 361 474 na 371 205 B. Wyspy „Łatwy”: 566 300 na 578 474 B, limit przekroczony już na bazie | spełnione (uwaga 2) |
| 8. Testy silnika, client i src-tauri; porażki bazy potwierdzone na bazie | Silnik: jedna porażka, `tauri_shell_wires_the_same_command_and_event_contract`; na 09ee50f8a ten sam test pada identycznie. Client: 239 ok w 10 zestawach, kod wyjścia 0. src-tauri: 44 ok; z cechą `gpu3d` 178 ok, 0 porażek, 5 ignorowanych pomiarów | spełnione (uwaga 1) |
| R2.1 Kompilacja po scaleniu, `r3d_sejw_stan_3d` bez `Forest` | Wszystkie cele silnika, client i src-tauri się kompilują; `r3d_sejw_stan_3d` zielony | spełnione |
| R2.2 Podświetlenie budowy na prawdziwym terenie webu | Generator uruchomiony na pinie: wynik bajtowo równy `web.json`, rzutowania nie ma. Test sprawdza teren każdego kafla. Liczby niżej | spełnione |
| R2.3 Nowy kod z wip nie zakłada 4 terenów | `grep` po „4 rodzaje/warianty”, „nie ma gór”, `::Forest`, `"Forest"`: w kodzie produkcyjnym zostaje tylko migracja starych zapisów | spełnione |
| R2.4 `RESPONSE_KEYS` | Stan w odpowiedzi ma dla mapy tylko `width`, `height`, `tileCount`, więc nowego pola nie ma. `r3d_ruch_sciezka_kontrakt` zielony bez zmiany listy | spełnione |
| R2.5 fmt, clippy, diff --check | fmt silnika, client i src-tauri: 0. `cargo clippy --locked --all-targets -- -D warnings` w silniku: 0. `git diff --check`: 0 | spełnione, z porażką bazy z kryterium 8 |

### Liczby do R2.2 (Standardowy, seed 42, przypadek podstawowy)

| Ulepszenie | Web w starych wektorach (4 tereny) | Web teraz (8 terenów) | Port teraz |
|---|---|---|---|
| glinianka | 72 | 99 | 65 |
| stadnina | 0 | 3 | 0 |
| owce | 79 | 12 | 15 |
| warzelnia soli | 10 | 122 | 122 |

Stare i nowe wektory dobierają miasta na innym terenie, więc kolumny webu nie mierzą samej zmiany terenu. Różnica między webem a portem pochodzi wyłącznie ze złóż zapisanych w nakładce (D4-21). Potwierdza to `luka_zloz_w_nakladce_ma_zmierzony_zakres`: dotyczy tylko glinianki, stadniny i owiec, i tylko heksów z takim złożem. Luka jest opisana w `render_frame.rs`, niezamaskowana.

### Niezmierzone

- Tabela konsumentów (kryterium 3) i lista informacji utraconych w starych zapisach (kryterium 4) mają być w raportach. Final Control nie czyta katalogu raportów, więc nie potwierdza ich istnienia ani treści. Sprawdził sam kod.
- Pochodzenie `old-save-4-terrains.json` z silnika bazy 5395904 jest deklaracją z nagłówka testu; zapisu nie wygenerowano ponownie.

## Uwagi (bez poprawki przed integracją)

1. `tauri_shell_wires_the_same_command_and_event_contract` jest czerwony już na wip. Test szuka `.handle(` w treści `engine_command`, a wywołanie przeszło do `handle_request`. Temat nie zmienia `src-tauri/src/lib.rs` ani tego testu. Potrzebna osobna naprawa.
2. Limit 500 000 B: na mapie wysp przekroczony przed tematem i po nim. Temat przesunął przez limit jeden stan syntetyczny (szachownica mgły na ramce bez mgły, 498 792 na 508 529 B); test opisuje go jako sztuczny i nie ma dla niego asercji limitu.
3. `cargo test` w src-tauri bez `--features gpu3d` pomija testy `map_click.rs` i `scene.rs`. Przy integracji trzeba uruchomić je z tą cechą.
4. `map_click.rs:605-607`: nad `save()` zostały dwa opisy funkcji, stary i nowy. Kosmetyka.

TESTY:
- Silnik w dwóch częściach. Pierwszy przebieg zatrzymał limit 2 godzin zadania w tle. Do tego momentu: 588 zestawów, 5041 ok, 1 porażka (porażka bazy), 2 ignorowane. Przerwany i nieuruchomione cele poszły osobno: 28 zestawów, 298 ok, 0 porażek, 2 ignorowane. Testy doc: 0.
- Client, src-tauri, `gpu3d`, mutacje, fmt i clippy: w tabeli.
- `src-tauri/frontend-v2/src/main.mapState.test.mjs` (czyta zmieniony `state-event.json`): 15 ok, 0 porażek, 1 pominięty pomiar.
- Natywnej aplikacji nie uruchamiano, zgodnie z zakazem.
BLOKADY: brak
RUNDY: 2/5
NASTĘPNY KROK: push gałęzi -fc przez kierownika działu, potem integracja orkiestratora
DEPLOY/PUSH: NIE WYKONANO
