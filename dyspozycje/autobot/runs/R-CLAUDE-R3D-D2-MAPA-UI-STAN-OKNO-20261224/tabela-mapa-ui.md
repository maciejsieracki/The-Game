# Stan interfejsu mapy: web → okno 3D (R-CLAUDE-R3D-D2-MAPA-UI-STAN-OKNO-20261224)

Web: `gra/src/main.ts` @07d2fbd72, chyba że podano inny plik. „Komunikat” = `mapUi` wysyłany przez main (`frontend-v2/src/controller/mapUiState.ts`), przyjmowany w `src-tauri/src/gpu3d/map_ui.rs`.

## Pola `MapUiState` (rust-port/renderer/src/view/overlays.rs:183-229)

| Pole | Web | Przed | Po | Stan |
|---|---|---|---|---|
| `territory_border_visible` | `:15338`, bramka `:15583`, przełącznik `:15618` | zawsze włączone | pole `borders` komunikatu | ZROBIONE |
| `show_trade_routes_overlay` | `:15358`, bramka `:15381-15382`, przełącznik `:15411` | zawsze włączone | pole `tradeRoutes` | ZROBIONE. Silnik nie podaje dziś żadnych szlaków (`render_frame.rs:365`), więc w grze nie ma czego pokazać ani ukryć; web bez szlaków wygląda tak samo |
| `show_worker_overlay` | `:15419`, bramka `:15434`, przełącznik `:15465` | zawsze włączone | pole `workers`, main wysyła `true` | ZROBIONE w kanale i oknie; przycisk: BRAK ŹRÓDŁA (niżej). Silnik nie podaje pól z robotnikami (`render_frame.rs:285`) |
| `is_city_panel_open` | `isCityPanelOpen()`, `:2977`, `:15382`, `:15434`, `:15583`, `:15629` | zawsze `false` | `cityPanel !== null` | ZROBIONE |
| `city_panel_view_city_id` | `:6575`, `:2973-2976`, `:6594`, `:6605` | brak | pole `cityPanel` | ZROBIONE. Renderer czyta to pole tylko dla plakietek (`view/frame.rs:120`), dlatego modele, obrysy i ikony buntu innych miast usuwa okno (`scene.rs`, `shown_batches_with_units`, `city_shown`) |
| `hover_stat_chip_city_id` | `:2938`, `:32261-32270`, `:32346` | okno (`set_hover_badge`) | bez zmian, nie ma go w komunikacie | ZROBIONE wcześniej (D2-4) |
| `force_visible_unit_id` | `:13644`, `:31416` (jednostka w marszu), `:36277` (oddział szturmu) | brak | brak | BRAK ŹRÓDŁA: main nie zna animacji marszu okna ani oddziału szturmu; to stan okna, nie main |

## Przełączniki mapy z web

| Przełącznik | Web | Przed | Po | Stan |
|---|---|---|---|---|
| Granice przy minimapie | `ui/minimapHud.ts:419-426`, `:26960` | brak przycisku | pierwszy przycisk po prawej stronie minimapy | ZROBIONE |
| Szlaki przy minimapie | `ui/minimapHud.ts:428-435`, `:26965` | brak przycisku | drugi przycisk | ZROBIONE |
| Klasa „on” granic | `:15618-15624`: brak `markMinimapDirty`, więc klasa zmienia się dopiero przy następnym rysowaniu minimapy (`ui/hud.ts:1950-1968`) | – | tak samo: klik wysyła stan, klasa czeka na następne rysowanie minimapy | ZROBIONE jak web |
| Klasa „on” szlaków | `:15414`: `markMinimapDirty()`, klasa od razu (razem z klasą granic) | – | tak samo | ZROBIONE jak web |
| Kiedy minimapa jest rysowana poza szlakami | `refreshFog` (`:13477`) | nowy stan gry, otwarcie listy armii, zmiana języka | bez zmian | RÓŻNICA: lista armii i zmiana języka też rysują minimapę portu (stan sprzed tematu), więc klasa granic może odświeżyć się wcześniej niż w web |
| `hideEmpireOverlay`, `hideHexContextPanel` po kliknięciu granic | `:15620-15621` | – | – | BRAK ŹRÓDŁA: main nie ma tych paneli |
| Robotnicy | `ui/hud.ts:1584-1591`, rząd zoom `.civ-hud-util-dock` | brak | brak | BRAK ŹRÓDŁA: main nie montuje `ui/hud.ts`, nie ma rzędu zoom; pole `workers` czeka na przycisk |
| Złoża | `ui/hud.ts:1592-1599`, `:15424`, `:15471` | brak | brak | BRAK ŹRÓDŁA: jak wyżej, a `MapUiState` nie ma takiej bramki |
| Zasięg kultury i religii | `:15335-15336`, chipy górnego paska `ui/hud.ts:1663-1664` | brak | brak | BRAK ŹRÓDŁA: main nie ma górnego paska, silnik podaje `None` |
| Okolica miasta pod panelem | `:6643-6665` | bramka `is_city_panel_open` zawsze zamknięta | bramka otwarta pod panelem | BRAK ŹRÓDŁA danych: silnik podaje `okolica: None` |
| Bez działającego okna 3D | web ma tylko 3D | – | przyciski ukryte | RÓŻNICA konieczna: warstwy rysuje tylko okno 3D |

## Zdarzenia

| Zdarzenie | Web | Po |
|---|---|---|
| Otwarcie panelu miasta | `:6589-6598`, `:15565-15574` | `cityPanel` = miasto; granice widoczne niezależnie od przełącznika |
| Otwarcie panelu w trybie budowy | `dismissMapOverlayModes`, `:7156`, `:7208`: `exitBuildMode()` | runda 4: `showCity` w `mapUiState.ts` wysyła w jednym komunikacie miasto i `buildMode: off`; duch, krążki i warstwa kopalni znikają na stałe |
| Znacznik i puls oblężenia pod panelem | `refreshSiegeMarkers` (`:17493`) i `pulse` (`:44270`) nie pytają o panel | bez zmian: widoczny i pulsuje |
| Następne / poprzednie miasto | `onSwitchCity`, `:9141-9147` | nowy numer w `cityPanel` |
| Zamknięcie każdą drogą | `:6599-6606`, `:15576-15580` | jedno miejsce, `end()` w `cityPanelMount.ts`; przełączniki sprzed otwarcia |
| Nowa gra, wczytanie | `resetMapOverlayToggleDefaults`, `:15451-15457`, `:9792`, `:45167` | main i okno zaczynają od wartości początkowych, bez komunikatu |
| Ekran błędu nowej gry | nie ma go w web | zamknięcie panelu dla sesji, którą okno 3D nadal pokazuje |
| Koniec tury przy otwartym panelu | `cityRenderer.sync` na końcu, `:43507` | inne miasta pozostają ukryte |

## Tryb budowy (runda 4, razem z D1-52)

| Pole | Web | Po | Stan |
|---|---|---|---|
| `buildMode` | `buildModeOpen` `:15328`, `foundCityMode`, `activeImprovementKey`, `activeWonderId` | jedno wejście `mapUi` → `SessionScene::set_map_ui` → `set_build_mode` → `BuildView` (duch, krążki, warstwa kopalni). Osobny komunikat `buildMode` nie istnieje | ZROBIONE w oknie i w `mapUiState.ts` (`setBuildMode`); w main BRAK ŹRÓDŁA: nie ma jeszcze panelu budowy, więc main wysyła „off” |
| klucz cudu | `:5210-5214`: pola nie zależą od wybranego cudu | klucz jest w stanie, rysowanie go nie czyta | ZROBIONE |
