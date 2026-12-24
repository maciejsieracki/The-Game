# Okno „miasto czy jednostka”: web i port

Web: `gra/src/main.ts` (bez nazwy pliku) i `gra/src/ui/cityUnitPick.ts` (CUP) @07d2fbd72.
Port, `src-tauri/src/gpu3d/`: `map_click.rs` (MC), `city_pick.rs` (CP), `runtime.rs` (RT), `mod.rs` (MOD). Port, `src-tauri/frontend-v2/src/`: `controller/cityPick.ts` (TS), `controller/cameraFocusPanels.ts` (CFP), `main.ts` (MAIN), `ui/cityUnitPick.ts` (okno, bez zmian).

## Otwarcie

| Web | Warunek | Port | Stan |
|---|---|---|---|
| 32353, 32365 | lewy przycisk, nie przeciągnięcie | MC `ClickTracker`, `click_order` | ZROBIONE |
| 32373 | trwa animacja ruchu: nic | RT `World::click` | ZROBIONE |
| 32375 | podsumowanie bitwy: nic | podsumowania nie ma; otwarta bitwa blokuje klik (RT `map_input`) | BRAK ŹRÓDŁA: podsumowanie, D2-8 |
| 32377, 32424-32442 | panel miasta otwarty: klik nie dochodzi do okna wyboru | MC `run_click` (`city_panel_open`) | ZROBIONE |
| 32478 | zamknij listy przed oknem | TS:107 `hideLists` (lista armii) | ZROBIONE dla listy armii; listy miast i dyplomacji oraz tryby mapy: BRAK ŹRÓDŁA, nie są zamontowane w main |
| 32573-32576 | zaznaczona własna jednostka: marsz, nie okno | MC:250 | ZROBIONE |
| 32606 | własne miasto | MC `click_order` | ZROBIONE |
| 32607-32608 | `visibleStackOnHex` niepusty | MC:382 `city_pick` | ZROBIONE; garnizonu stan silnika nie ma, filtr jest |
| 32635-32636 | własne miasto bez jednostek: panel miasta | nic | BRAK ŹRÓDŁA: panel w main, D2-35 |

## Dane

Wszystkie wartości liczy Rust z ramki pobranej z silnika pod tą samą blokadą co klik (MC `run_click`), nie z ostatnio narysowanej.

| Web | Pole | Port | Stan |
|---|---|---|---|
| 32623 | `cityName` | CP:61 `city.name` | ZROBIONE |
| 32624 | `cityPopulation` | CP `city.population` | ZROBIONE; silnik nie symuluje wzrostu (`playable.rs:451`), więc liczba stoi w miejscu |
| 32610, 32625 | `unitLabel` = `rep.typeId` | CP `type_id`, reprezentant z MC `strongest` | ZROBIONE |
| 32611-32620, 32626 | `unitHealthPercent` = suma HP / suma maks. HP; bez pola, gdy maks. = 0 | CP `unit_health_percent`, `hp` i `hp_max` z ramki (te same wzory co `effectiveRuntimeUnitMaxHp`); brak `hp_max` którejkolwiek jednostki = bez pola | ZROBIONE |
| 32621, 32627 | `unitRuchLeft` = najmniejszy | CP | ZROBIONE |
| 32622, 32628 | `unitRuchMax` = największy | CP | ZROBIONE; na starcie „Ruch 2/3” (wojownik 2, zwiadowca 3), taki jest wzór web |
| 32629 | `stackCount` | TS `unitIds.length` | ZROBIONE |

## Wybór

| Web | Co | Port | Stan |
|---|---|---|---|
| 32631, CUP 246, przycisk 2 | jednostka: `selectPlayerUnit(rep.id)` | TS:118 -> CFP:358 `selectUnitIf` -> `select_unit`; okno 3D odświeża istniejące zdarzenie zmiany stanu | ZROBIONE |
| 7235-7236 | jednostki już nie ma albo nie jest moja: nic | TS `holds`: sesja, tura, miasto i jednostka sprawdzane w silniku tuż przed komendą | ZROBIONE (ostrzej: jednostka musi nadal stać w mieście) |
| 7269 | schowaj listę armii | CFP `selectUnitIf` | ZROBIONE |
| 7257-7261 | zasięg ruchu i obwódka | rysuje okno 3D z zaznaczenia silnika | ZROBIONE (istniało) |
| 32630, CUP 241, przycisk 1 | miasto: `openCityPanelForPlayer` | TS:117 -> MAIN:296 `openCityPanel`, jedyne miejsce podpięcia, dziś zwraca `false` | BRAK ŹRÓDŁA: panel miasta w main, D2-35. Kafel jest, wybór tylko zamyka okno |

## Zamknięcie

| Web | Co | Port | Stan |
|---|---|---|---|
| CUP 261-264 | Escape zamyka tylko to okno | bez zmian (`escapeOverlayStack`); Escape z okna 3D przychodzi przez `mapWindowKeys.ts` | ZROBIONE |
| CUP Anuluj, 162-167 tło | anuluj | bez zmian | ZROBIONE |
| CUP 162-167 | klik „w mapę” trafia w tło: tylko anuluje | RT:600: klik w oknie 3D wysyła `close` i nic więcej | ZROBIONE |
| 32379 | osierocone okno: zamknij i obsłuż klik | w web przypadek awaryjny, bo tło zasłania mapę; port zawsze tylko zamyka | ZROBIONE |
| 9705 | wczytanie gry, reset | MAIN:339 (`presentSession`) | ZROBIONE |
| brak odpowiednika | nieudany start gry | nic: przy nieudanym starcie nie ma otwartego wyboru, bo kreator startuje jedną grę na okno (`newGameFlow.ts` `startSubmitted`, MAIN:503 `if (flow) return`), a bez pokazanej sesji klik zostaje odrzucony (CFP:239 `enqueue`) | nie dotyczy; test „a game that fails to start leaves no choice” |
| 43815-43894 | koniec tury | MAIN:315: zamyka zaraz po przyjęciu N | ZROBIONE; w web nie znalazłem zamknięcia przy końcu tury, zamykanie nakazuje dispatch (kryterium 5) |
| 6669, 7165, 7196 | zamknięcie lub otwarcie panelu miasta, tryby mapy | brak tych zdarzeń w main | BRAK ŹRÓDŁA: D2-35, D2-9 |

## Blokady przy otwartym oknie

| Web | Co | Port | Stan |
|---|---|---|---|
| CUP overlay `inset:0` | mysz nie dochodzi do mapy: przeciąganie, kółko, prawy przycisk | RT:1007 `handle_cmd` (`covered`) | ZROBIONE |
| 6748, 32243-32293 | bez hoveru plakietek i podglądu trasy | RT:734, RT:750 | ZROBIONE |
| 6748, 2219 | bez przesuwania przy krawędzi | port nie ma tego przesuwania | nie dotyczy |
| 44285; `render/camera.ts` 222 | WASD i strzałki dalej przesuwają mapę | bez zmian: `tick_camera` stoi tylko w bitwie | ZROBIONE |
| 43936; CUP 238 | Spacja nie przełącza armii. Przeglądarka naciska nią kafel z fokusem, na początku „Miasto” | CFP:306; z fokusem w main tak samo (sprawdzone w Chromium w obu wersjach). „Miasto” na razie tylko zamyka okno (D2-35) | ZROBIONE dla main. Różnica: Spacja naciśnięta w oknie 3D nic nie robi, w web wybrałaby kafel |
| 37966-38010, 43815 | N kończy turę mimo okna | bez blokady | ZROBIONE |
| 31226, 32050 | marsz: nic | klik nie dochodzi (RT:600) | ZROBIONE |
| CUP 241-258 | 1, 2, strzałki | 1 i 2 działają z obu okien (`input.js`, `window_keys.rs`); strzałki po kaflach tylko z fokusem w main | ZROBIONE; strzałki z okna 3D przesuwają samą mapę |

## Dwa okna (tego web nie ma)

| Krok | Port |
|---|---|
| okno wyboru widać | main wysyła `cityPickShown`, Rust robi `show`, `unminimize`, `set_focus` okna main (MOD:400 `raise`). Dopiero gdy wybór jest na ekranie: odrzucony klik nie przełącza okien |
| wybór zamknięty | `cityPickClosed` z `focusMap`: fokus wraca do okna 3D, jeśli jest widoczne. Nie wraca po wczytaniu gry ani gdy otworzy się panel miasta |
| main nie odpowiada | następny klik w mapę zdejmuje blokadę sam (RT:600) |
| spóźniona odpowiedź | numer kliknięcia (CP `CityPickGate`): nie zamyka nowszego wyboru i nie przełącza okien |
