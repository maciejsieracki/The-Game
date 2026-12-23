# Montaż wyzwalaczy fokusu w main.ts (R-CLAUDE-R3D-D2-CAMERAFOCUS-MONTAZ-MAIN-20261223)

Wiersze = `tabela-focus.md` z D2-1. Web: `gra/src/main.ts` @07d2fbd72. Rust: ścieżki od `rust-port/`.
Skróty: `playable.rs`, `render_frame.rs` = `engine/src/domain/…`; `units.rs`, `owners.rs`, `overlays.rs` = `view-model/src/…`.

## MONTUJĘ (3)

| Sytuacja | Panel | Potrzebne dane i komendy | Co daje most |
|---|---|---|---|
| Klik minimapy (`onMinimapClick`) | `minimapHud.ts` | teren, mgła, kolory właścicieli, miasta, jednostki | `render_session` (`src-tauri/src/lib.rs:300`): `map.hexes`, `fog.state`, `owners[].color`, `cities[].hex`, `units[].hex` (`root.rs:62`) |
| Lista armii: wybór (`onSelectArmy`) | `armyListHud.ts`, otwierana medalionem z `mapToolbarHud.ts` | jednostki gracza: typ, heks, ruch, HP; zaznaczenie; odznaczenie przy otwarciu (web 26675) | `UnitViewDto` (`units.rs:12`); `select_unit` (`engine/src/bridge.rs:56`), `clear_selection` (`bridge.rs:60`) |
| Spacja: następna jednostka (`onKeyDown`) | brak panelu, klawisz okna | pozycja i ruch jednostek, zaznaczona jednostka, oblężenia; zaznaczenie | `get_state` (`bridge.rs:88`): `units[].position/movement`, `selectedUnitId`, `oblegane`, `oblegaCityByUnit` (`playable.rs:474`, `689`, `764`, `823`) |

Stan nie ma uśpienia, zwiedzania, fortyfikacji w polu, garnizonu ani generałów
(`RENDER_FRAME_STATE_DEFAULTS`, `render_frame.rs`). Web dla takiego stanu daje listę bez plakietek, więc nic tu nie jest zastąpione.

## ZABLOKOWANE

| Sytuacja | Panel | Czego dokładnie brakuje | Kto daje |
|---|---|---|---|
| Strzałki paska armii (`onCycleUnit`) | `armyStackHud.ts` | Web też go nie pokazuje: `buildArmyStackHudState()` zawsze zwraca `null` (25630). Dane i tak niepełne, jak w wierszu niżej | nie dotyczy |
| Strzałki karty jednostki (`onCycleUnit`) | `sidePanelHud.ts` | Treść karty: `UnitCardDto` z `combat` (atak, obrona, pancerz, obrażenia) i zasięgiem. W Rust nie ma takiego typu ani komendy | D3 |
| Jednostka zużyła ruch (`onUnitDone`) | brak | Rozkazy ruchu daje okno 3D; `main` nie wydaje żadnego i nie dostaje sygnału końca animacji ruchu | D2-25 NASTEPNA-ARMIA |
| „Zwiedzaj” (`onUnitDone`) | karta jednostki | Komenda i pole auto-eksploracji: brak w `EngineCommand` (`bridge.rs:47`) i `PlayableUnit` (`playable.rs:474`) | D6, potem D3 |
| Start tury z zaznaczoną jednostką (`onTurnStart`) | `bottomBarHud.ts` | Zaznaczona jednostka na starcie tury. Komenda `advance_turn` jest, ale czyści zaznaczenie (`playable.rs:2415`), tak jak web (43720). W web zaznaczenie wraca tylko przez nową jednostkę gracza (15000), a tej silnik nie tworzy | D6 (produkcja i rekrutacja gracza) |
| Krok zaplanowanego marszu (`onMarchStep`) | brak | Celowo niepodłączone: skok robi okno 3D (D2-2), drugi skok byłby podwójny | zrobione w D2-2 |
| Nowa jednostka (`onUnitSpawned`) | brak | Produkcja i rekrutacja gracza: stan nie ma jego kolejki produkcji (`RENDER_FRAME_STATE_DEFAULTS`, „cities[] kolejka”). Jednostki startowe powstają przy założeniu miasta, a tam web kamery nie rusza | D6 |
| Karta z akcją `centerCamera` (`onEventClick`) | `sidePanelHud.ts` | Lista wydarzeń tury z heksem (`SidePanelEvent.action`). W DTO są tylko `captureEvents` (`playable.rs:801`), a te karty kamery nie ruszają | D3 |
| Karta wioski / marszu przy granicy (`onEventClick`) | `sidePanelHud.ts` | Jak wyżej; nagrody z wiosek są w silniku `NOT_IMPLEMENTED` (`playable.rs:220`) | D6, potem D3 |
| Karta buntu (`onEventClick`) | `sidePanelHud.ts` | Bunt miasta: stan go nie ma (`RENDER_FRAME_STATE_DEFAULTS`), do tego panel miasta z wierszy niżej | D6, potem D3 |
| Otwarcie panelu miasta (`onCityPanelOpen`) | `cityListHud.ts`, `ui/cityPanel` | `CityPanelDto` (plony, żywność, kolejka, budynki) i zasięg miasta do dystansu kamery (`cityRangeForPopulation`); `CityViewDto` (`owners.rs:166`) ich nie ma | D3 |
| Zmiana miasta w panelu (`onCityPanelOpen`) | `ui/cityPanel` | jak wyżej | D3 |
| Zamknięcie panelu miasta (`onCityPanelClose`) | `ui/cityPanel` | jak wyżej: nie ma czego zamknąć | D3 |
| Cud „Pokaż na mapie” (`onShowWonder`) | `wonderCompletedNotice.ts` | Zdarzenie ukończenia cudu. Stan ma tylko cuda już postawione (`placedWorldWonders`) i dostaje je wyłącznie z wczytanego zapisu | D6, potem D3 |
| Celownik stolicy (`onFocusCapital`) | `diploListHud.ts`, `diplomacyAudience.ts` | Stolica i relacja są (`owners[]`), brakuje reszty karty: lista poznanych państw, próg relacji (`tier`) i linie `DiploCivListLinesDto` (zaufanie, respekt) | D3 |
| Hot seat, fotel bez miasta i stolica fotela (`onSeatChanged`, 2 wiersze) | `hotSeatHandoff.ts` | Drugi fotel gracza: sesja ma jednego człowieka, a kreator wyłącza hot seat (`main.ts`, `hotSeatSupported: false`) | D6 |
| Start gry bez miasta | brak | Nic: robi to Rust (`set_map_focus`) | zrobione |

Haki testowe i presety playtestu z `tabela-focus.md` nie są grą i nie są tu przenoszone.
