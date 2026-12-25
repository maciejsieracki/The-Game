# Kamera i zaznaczenie po marszu i po nowej jednostce (D2-25, D2-24, D2-87)

Web: `gra/src/main.ts` @07d2fbd72 (sam numer). Port: `src-tauri/src/gpu3d/` i `src-tauri/frontend-v2/src/`.
Test Rust: `arrival.rs` `march_tests` na `testdata/next-army.json`. Test frontu: `main.nextArmy.test.mjs` na tym samym pliku.

## Skąd `main` wie

| Pytanie | Źródło |
|---|---|
| Czy jednostka właśnie doszła | nowe zdarzenie `map3d://unit-arrived` `{sessionGeneration, turn, unitId}` (`state_event.rs` `UnitArrived`), raz na marsz, w tej samej iteracji pętli po `map3d://state-changed`. Sam `state-changed` nie odróżnia marszu od odświeżenia. |
| Czy jednostka jest zaznaczona, ma ruch, ma dalszy plan | `get_state`: `selectedUnitId`, `units[].movement`, `plannedMarches` (`cameraFocusPanels.ts` `marchUsedUpMoves`) |
| Która armia jest następna | ta sama funkcja `nextArmy` co Spacja, kolejka `moves` |
| Która jednostka jest nowa | jednostki gracza w ramce nowej tury, których nie było w ramce tury zakończonej (`showNewUnit`); kolejność z `get_state` |

## Koniec marszu

| Sytuacja | Web | Port przed | Port po | Wynik |
|---|---|---|---|---|
| Dojście z resztą ruchu | nic (44201) | nic | nic | ZROBIONE |
| Dojście bez ruchu | następna armia z ruchem, kamera, zoom bez zmian (44200-44203, 7308-7324, 7108-7112) | zaznaczenie zostaje, kamera stoi | jak web, po ostatniej klatce przejazdu | ZROBIONE |
| Dojście bez ruchu, dalszy plan | nic (44201) | nic | nic | ZROBIONE |
| Marsz z atakiem na końcu | okno przed bitwą, więc bez cyklu (44184, 6735) | nic | nic: plan z atakiem zostaje w silniku | ZROBIONE (okno: D2-51) |
| Brak następnej armii | odznaczenie, kamera stoi (7317-7319) | zaznaczenie zostaje | `clear_selection`, kamera stoi | ZROBIONE |
| Stos idzie razem | jeden cykl po stosie (14701) | nic | jeden cykl | ZROBIONE |
| Dojście na inną własną jednostkę | pytanie o połączenie, pod nim bez cyklu (44159, 14755-14777, 6744) | nic | nic: `marching_unit` nie zgłasza dojścia | ZROBIONE; samo pytanie: BRAK ŹRÓDŁA (D6-76, D2-77) |
| Ruch jednostki, która nie jest już zaznaczona | nic (44200) | nic | nic | ZROBIONE |
| Escape w drodze | nic (44200) | nic | nic | ZROBIONE |
| Cywil | bez różnicy, warunek nie patrzy na typ (44200-44202) | nic | bez różnicy | ZROBIONE; silnik gracza ma dziś tylko zwiadowcę i wojownika |
| Bitwa nad mapą w drodze | nic (6742) | nic | nic: dojście niezgłaszane | ZROBIONE |
| Otwarty panel miasta, okno „miasto czy jednostka”, panel końca bitwy | nic, także po zamknięciu (6734-6748) | nic | nic, także po zamknięciu | ZROBIONE |
| Panel miasta otwarty w drodze (runda 2) | otwarcie odznacza jednostkę (7211), a panel blokuje cykl (6734) | nic | nic, także po zamknięciu; okno 3D zgłasza dojście, `main` go nie używa | ZROBIONE |
| Tryb budowy włączony w drodze, jednostka zaznaczona (runda 2) | następna armia jak zwykle: `isWorldMapUnitMode` nie pyta o `buildModeOpen` (6733-6750), a `selectPlayerUnit` nie wyłącza trybu (7233-7271) | zaznaczenie zostaje, kamera stoi | jak web, tryb budowy zostaje | ZROBIONE |
| Otwarcie panelu budowy w drodze (runda 2) | przycisk odznacza jednostkę (26703), więc bez cyklu (44200) | nie ma panelu | nie ma panelu; po odznaczeniu wynik jak wiersz „Escape w drodze” | BRAK ŹRÓDŁA: panel budowy w `main` (D2-9); musi odznaczyć jednostkę |
| Otwarta lista armii | lista się zamyka z zaznaczeniem (7269) | nic | jak web | ZROBIONE |
| Koniec tury w drodze | figurka od razu u celu, bez cyklu (43616-43670), odznaczenie (43720) | nic | nic (tura w zdarzeniu, trwający koniec tury) | ZROBIONE |
| Odświeżenie bez marszu, wczytanie, nowa gra | nic | nic | nic | ZROBIONE |
| Widok 2D | nie dotyczy | nic | nic | ZROBIONE |
| `main` zaznacza tę samą jednostkę w drodze (klik na liście) | animacja biegnie dalej, cykl na jej końcu | przejazd przerwany | przejazd przerwany, cykl od razu | RÓŻNICA: przerywanie przejazdu istniało wcześniej |
| Jednostka uśpiona, w garnizonie, ufortyfikowana, zwiadowca na zwiedzaniu | poza kolejką (`game/army-cycle.ts`) | jak Spacja | jak Spacja | BRAK ŹRÓDŁA: `sentry`, `inGarnizon`, `ufortyfikowanyWPolu`, `autoExplore` w stanie (D6) |
| Włączenie zwiedzania | następna armia (26120) | brak | brak | BRAK ŹRÓDŁA: silnik nie ma `autoExplore` (D6) |

## Skok na początek marszu (D2-24)

Przejazd figurki liczył się już z numeru `last_player_move.seq` (`move_anim.rs` `detect`, `seen_move_seq`). Kamera nie: `reload_world` porównywał pozycję zaznaczonej jednostki w dwóch klatkach (`MarchPoint`). Pozycja nie była więc zamknięta.

| Sytuacja | Web | Port przed | Port po | Wynik |
|---|---|---|---|---|
| Rozkaz marszu | kamera na heks startu, zoom bez zmian (31541) | jak web, z porównania klatek | jak web, z nowego `seq` i `from` z zapisu silnika | ZROBIONE |
| Koniec tury, zanim okno wczytało klatkę marszu | kamera jest już na heksie startu (31541) | brak skoku (inna tura w klatce) | jak web | ZROBIONE |
| Wejście do zdobytego miasta, wybór jednostki, koniec tury, wczytanie | bez skoku | bez skoku, szturm osobnym wyjątkiem | bez skoku: brak nowego `seq`; wyjątek zbędny | ZROBIONE |
| Krok marszu wieloturowego na końcu tury | bez kamery (31573-31678) | bez skoku | bez skoku | ZROBIONE; silnik nie wykonuje jeszcze dalszych odcinków (`advance_turn` nie rusza `planned_marches`) |

## Nowa jednostka po turze (D2-87)

Silnik nie tworzy dziś żadnej jednostki gracza po założeniu miasta: `complete_ai_recruitment` (`ai_turn_purchase.rs`) obsługuje tylko AI, a kolejka gracza przyjmuje tylko budynki (`player_production.rs`, `ProductionUnitNotBuildable`). Port po zmianie zadziała, gdy jednostka pojawi się w odpowiedzi `advance_turn`. Te wiersze sprawdza tylko test frontu z jednostką podaną przez atrapę silnika.

| Sytuacja | Web | Port przed | Port po | Wynik |
|---|---|---|---|---|
| Sama na heksie | zaznaczenie i kamera, zoom bez zmian (14996-15003) | nic | jak web | front ZROBIONE; BRAK ŹRÓDŁA: ukończona rekrutacja gracza (D6) |
| W stosie z własną jednostką | pytanie o połączenie, bez zaznaczenia i kamery (14983-14994) | nic | bez zaznaczenia i kamery | front ZROBIONE; okno łączenia: D6-76, D2-77 |
| Idąca do wodza | zaznaczenie także w stosie (14985-14988) | nic | w stosie nic, sama na heksie jak web | BRAK ŹRÓDŁA: `followGeneral` jednostki i plan z `generalTargetId` przy narodzinach (D6) |
| Kilka naraz | tylko ostatnia (15014-15020) | nic | tylko ostatnia według kolejności silnika | front ZROBIONE |
| Obca, wczytana gra, nowa gra | nic (14982) | nic | nic | ZROBIONE |
| Ukończona w trakcie tury | od razu (4522, 39873) | nic | nic | BRAK ŹRÓDŁA: silnik nie kończy produkcji w trakcie tury |
