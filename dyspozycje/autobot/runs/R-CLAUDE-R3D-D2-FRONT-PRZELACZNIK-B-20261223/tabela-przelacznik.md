# Tabela przełącznika 2D/3D — R-CLAUDE-R3D-D2-FRONT-PRZELACZNIK-B-20261223

Baza: d2d838efc. Numery linii w kolumnie „dowód w bazie” dotyczą bazy. Skróty:
`main.ts` = `src-tauri/frontend-v2/src/main.ts`, `lib.rs`/`settings.rs`/`gpu3d` = `src-tauri/src/...`,
T1–T8 = kolejne testy w `src-tauri/frontend-v2/src/main.mapView.test.mjs` (prawdziwy `main.ts` w jsdom, atrapa Tauri).

| # | Ustalenie części A | Czy działa w kodzie bazy | Dowód w bazie (plik:linia) | Poprawka i test | Natywne okno |
|---|---|---|---|---|---|
| 1 | Start programu: widok wg zapisu, okno `map3d` pokazane przy 3D | TAK | `gpu3d/mod.rs:595-603` (`effective` → `apply_view`); front `main.ts:169` (`get_map_view`), `main.ts:173` (montaż na ekranie startowym) | bez zmian; T1, T2 | NIE_ZMIERZONO w tym temacie |
| 2 | Brak zapisanego wyboru → 3D przy gpu3d | TAK | `settings.rs` `MapView::effective`; `lib.rs` `get_map_view` | bez zmian; T1, `stored_choice_decides_the_view_after_a_restart` | NIE_ZMIERZONO w tym temacie |
| 3 | Zapisane 2D → po restarcie 2D | TAK | `settings.rs` `read_map_view`; `gpu3d/mod.rs:595-603` | bez zmian; T2, test Rust jw. | NIE_ZMIERZONO (okno ukryte po starcie) |
| 4 | Zapisane 3D → po restarcie 3D | TAK (zapis „3d” nie miał testu odczytu z pliku) | jak wyżej | bez zmian produkcyjnych; T2, nowy test Rust jw. | NIE_ZMIERZONO |
| 5 | Build bez gpu3d → 2D, przycisk nieaktywny z wyjaśnieniem, zapis zachowany | TAK na ekranie startowym, w grze brak przycisku (wiersz 6) | `lib.rs` `gpu3d_available` = false; `ui/mapViewToggle.ts` `render` | naprawa wiersza 6; T7, test Rust `map_view_status_defaults_to_3d_and_falls_back_without_gpu3d` | nie dotyczy |
| 6 | Przełączenie 3D→2D i 2D→3D w trakcie gry | **NIE — LUKA 1** | przycisk tylko w `shell` (`main.ts:173`), a widok sesji zastępuje całe `#app` (`app.replaceChildren(result)`, koniec `presentSession`); w `presentSession` brak przycisku | ten sam element montowany w sekcji Ustawienia widoku sesji (`main.ts:300`); T1, T8 | NIE_ZMIERZONO w tym temacie; ta sama komenda z ekranu startowego przeszła próbę natywną (`R-CLAUDE-R3D-HARNESS-PROBA4-20261222/PLAN-PROBY-4.md:22`) |
| 7 | Nowa gra: 3D dostaje nową sesję, wybór zostaje | sesja TAK; przycisk NIE (LUKA 1) | `lib.rs` `engine_command` → `gpu3d::notify_state_changed`; zdarzenie po `CreateSession`: `lib.rs` test `create_identical_session` | naprawa wiersza 6; T1 (start gry nie zapisuje wyboru) | obraz nowej sesji: NIE_ZMIERZONO |
| 8 | Wczytanie sejwu: jw. | sesja TAK; przycisk NIE (LUKA 1) | jw.; zdarzenie po `LoadGame`: `rust-port/engine/tests/p4_save_load_bridge.rs:298` | naprawa wiersza 6 (montaż przy każdej przebudowie widoku); T3 | obraz wczytanej sesji: NIE_ZMIERZONO |
| 9 | Zamknięcie okna 3D i ponowne pokazanie | okno TAK (ukrycie + `show`/`unminimize`/`set_focus`); w grze nie było czym wrócić (LUKA 1) | `gpu3d/mod.rs:457-475`, `479-490`, `CloseRequested` w `on_event` | naprawa wiersza 6; T4 | NIE_ZMIERZONO w tym temacie |
| 10 | Okno 3D poddało się po starcie (`GiveUp`) → 3D niedostępne | **NIE — LUKA 2** | `main.ts:174-180` (baza) zachowywał stare `available: true`, choć `gpu3d/mod.rs:332-335` ustawia `Failed`; przycisk dalej oferował 3D, a klik zapisywał „3d” | po zdarzeniu ponowne `get_map_view` (`main.ts:174-180`); T5 | NIE_ZMIERZONO |
| 11 | Zmiana widoku między `get_map_view` a podpięciem nasłuchu | **NIE — LUKA 3** (wąskie okno czasu) | `main.ts:169` i `174` (baza): zdarzenie przed `listen` ginęło | jedno dodatkowe `get_map_view` po podpięciu nasłuchu; T6 | NIE_ZMIERZONO |
| 12 | Komenda `focus_map3d` | działa w Rust, front jej nie wywołuje | `lib.rs` `focus_map3d`; `controller/mapView.ts` `focus3d` (brak użycia) | bez zmian, patrz niżej | NIE_ZMIERZONO |

## Miejsce przycisku w grze
Dispatch części A wskazał „pasek mapy/ustawienia”, a raport Operatora A podał, że przycisk trafił na ekran startowy,
bo „panel ustawień we froncie jeszcze nie istnieje”. Panel Ustawienia w widoku sesji istnieje od I18N-WYBOR-JEZYKA-A,
więc przycisk (ten sam element, wygląd bez zmian) trafia tam, obok wyboru języka. Panel jest domyślnie zwinięty.

## focus_map3d
Okno 3D zakryte albo zminimalizowane gracz przywraca przyciskiem (3D→2D→3D) lub z paska systemu. Automatyczne
wysuwanie okna 3D na wierzch po starcie gry zabierałoby fokus oknu `main`, w którym są akcje gry (np. „Załóż miasto”).
Część A tego nie rozstrzygnęła, więc nie jest to zmieniane.

## Mutacje (test `main.mapView.test.mjs`)
| Cofnięta poprawka | Wynik |
|---|---|
| cały `main.ts` z bazy | 8/8 czerwone |
| montaż w widoku sesji | T1–T5, T7, T8 czerwone |
| ponowny odczyt po zdarzeniu (stare `available`) | T5 czerwony |
| odczyt po podpięciu nasłuchu | T6 czerwony |
