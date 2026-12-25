# Panel „Tempo + minimapa”: web → port (R-CLAUDE-R3D-D2-BITWA-MINIMAPA-TEMPO-20261224)

Web: pin `07d2fbd72`, `gra/src/battle/battleScene.ts` (BS), `battleMinimap.ts` (BM), `battleHudTheme.ts` (BT).
Port: `src-tauri/src/gpu3d/` `battle_panels.rs` (BP), `battle_camera.rs` (BC), `siege_lead.rs` (SL), `panel_window.rs` (PW), `runtime.rs` (RT); strona `frontend-v2/src/battlePanels/tempoMinimap.ts` (TM) i `page.ts` (PG); `frontend-v2/src/ui/battleMinimap.ts` (UM), `ui/battleHudTheme.ts` (UT).
Dowód: **R** = test Rust na pętli okna, **J** = jsdom obok panelu web z pinu, **C** = Chromium (`wyniki/chromium.txt`), **X** = próba okien pod Xvfb (`wyniki/proba-okien-*.txt`), **K** = tylko z kodu.

## 0. Co ustalił pin

- **Bitwa prowadzona automatycznie:** panel widoczny od konstruktora (BS:3395, 11756), rząd Tempo i cztery przyciski, AUTO podświetlony. Klik w AUTO bez wodza nic nie robi (BS:17351-17352).
- **Rozstawianie:** zamiast rzędu Tempo nagłówek „Minimapa · rozstawianie” (BS:11911-11915), panel wyżej, nad klastrem Reset/Start (BS:14528-14531). Szturm w porcie nie ma rozstawiania.
- **Kiedy rysowana:** w każdej klatce, po ruchu kamery (BS:9260 w rozstawianiu, 9287 w walce), także w pauzie. Nie w trakcie „Pomiń” (BS:9267-9272).
- **Klik:** ruch krótszy niż 6 px (`dx² + dy² < 36`, BS:11861) ustawia cel na polu pod punktem puszczenia. Naciśnięcie samo nic nie rusza, ale każdy ruch, także poniżej progu, już przeciąga (BS:11845-11856).
- **Przeciąganie:** cel = cel z chwili naciśnięcia − przesunięcie / rozmiar minimapy × rozmiar pola (BS:11853-11854). Zwrot jest przeciwny do ruchu kursora. Trwa poza panelem przez `setPointerCapture` (BS:11843).
- **Ograniczenia:** `_applyCamera` NIE ogranicza celu, a klik i przeciąganie nie wołają `_clampCamTarget` (BS:10766-10774, 11855, 11871). Następna klatka celu nie cofa. Robi to dopiero klawisz przesuwania albo przeciąganie pola (BS:10861, 12289). Kamera może więc stanąć daleko poza polem. Port tak samo (stała dyspozycja: jak web).
- **Klawiatura po kliku:** `preventDefault` w `pointerdown` (BS:11836), a klawisze są słuchane na `window` (BS:3502-3518), więc działają dalej.

## a. Elementy

| Element | Web | Port | Stan |
|---|---|---|---|
| ramka panelu 236 × 162, prawy i dolny odstęp 16 px, z-index 100060 | BS:890, 11757-11768, 14523-14539; BT:337 | TM:58-65, 143 | ZROBIONE (J, C) |
| napis „Tempo” | BS:11793-11800 | TM:69-74, `bpan-tempo` | ZROBIONE (J, C) |
| przycisk pauzy, podświetlony w pauzie | BS:11806, 11886-11889 | TM:83, 153-155 | ZROBIONE (J, C, R, X) |
| przyciski − i +, podpowiedź „(teraz ×N)”, 0,42 na krańcach | BS:11808-11809, 11890-11899 | TM:84-85, 156-161 | ZROBIONE (J dla 10 prędkości, C) |
| przycisk AUTO | BS:11813, 11900-11903 | TM:89-90, 162-165 | RÓŻNICA: ręczne dowodzenie nie istnieje w porcie. Przycisk pokazuje prawdziwy tryb (zawsze AUTO), jest wyłączony, ma zwykły kursor i podpowiedź „ręczne dowodzenie niedostępne” |
| nagłówek „Minimapa · rozstawianie” | BS:11771-11784, 11911-11915 | brak | BRAK ŹRÓDŁA: szturm w porcie nie ma rozstawiania (`battle.rs`, `open_siege`: `setup.deploy = None`) |
| położenie nad klastrem Reset/Start | BS:14525-14531 | brak | BRAK ŹRÓDŁA: jw. |
| canvas 180 × 120 rozciągnięty do 226 × 112 | BS:11821-11833; BT:279 | TM:93-106 | ZROBIONE (C: prostokąty) |
| rysowanie: tło, teren, kropki, prostokąt widoku, ramka | BM:51-101 | UM, kopia 1:1 | ZROBIONE (J: ciąg wywołań canvasa równy webowi; C: piksele) |
| rozmycie tła `blur(7px)` | BT:342 | ten sam styl | RÓŻNICA: przeglądarka nie widzi obrazu 3D pod oknem, więc go nie rozmywa. Panel jest półprzezroczysty bez rozmycia (X: `zrzuty/kompozytor.png`) |
| teksty EN | web ich nie ma | `locales/en/battle-panels.ftl` | RÓŻNICA (port ma dwa języki) |

## b. Dane

| Pole | Web | Źródło w porcie | Stan |
|---|---|---|---|
| `cols`, `rows` | 68 × 156 (BS:11934) | `TerrainGrid` sceny (BP:392) | ZROBIONE |
| `terrain`, także mur i brama | `terrainMap.tiles` (BS:11917-11923); wyłom zmienia kafel na równinę (BS:7639-7645, 7763-7774) | `scene.field.grid.tiles`, zmieniane przez odtwarzanie bitwy (BP `look`) | ZROBIONE (R: dwa szturmy, wyłom muru i bramy) |
| `units`: pole i strona | `[...atk, ...def]` bez `dead`, `removed`, `fadingOut` (BS:11924-11932); pole zmienia się na początku kroku (BS:8731) | `PlacedUnit.col/row/removed`, kolejność ta sama (BP:346) | ZROBIONE (R) |
| kolor | `_isPlayerSide` → `#3a6ad0` / `#c84040` (BS:11930) | strona gracza z Rust, kolor z UT na stronie (TM:173) | ZROBIONE (J, C) |
| `viewport` | `_computeMinimapViewport` (BS:11943-11959) | `BattleView::minimap_viewport` z kamery, którą rysowana jest klatka (BP:401) | ZROBIONE (R: 78 chwil i 51 gestów) |
| `paused`, `speedIdx`, `speedMul`, kraniec 9 | BS:2551-2558, 11884-11899 | `BattleClock` bitwy (BP:162) | ZROBIONE (R) |

## c. Akcje

| Akcja | Web | Port | Stan |
|---|---|---|---|
| naciśnięcie | zapamiętuje kursor i cel kamery (BS:11836-11844) | strona: kursor; Rust: cel kamery (`Grab`, BC:105) | ZROBIONE (J, R, X) |
| przeciąganie | BS:11845-11856 | strona wysyła przesunięcie w ułamkach minimapy, Rust liczy cel (`Drag`, BC:105) | ZROBIONE (R: różnica < 1e-9 od kodu pinu) |
| próg 6 px, klik | BS:11857-11873, BM:104-118 | TM:127-141, `Go` | ZROBIONE (J, R, C, X) |
| przeciąganie poza panelem | przechwycenie wskaźnika (BS:11843) | to samo na stronie; pod X11 serwer trzyma mysz do puszczenia | ZROBIONE (X) |
| pauza | `_togglePause` (BS:10922) | `BattleOverlay::toggle_pause`, ta sama funkcja co klawisz P (SL:301) | ZROBIONE (R) |
| Zwolnij, Przyspiesz | `_adjustSpeedIdx`, z zatrzymaniem na krańcach (BS:9531) | kolejka `SpeedPress` wspólna z klawiszem V, komenda `SetSiegeBattleSpeed` (SL:184, 301) | ZROBIONE (R: silnik, zegar i przyciski mają jedną wartość) |
| zmiana klawiszem V albo P | `_syncTempoPanelHighlight` (BS:9527, 10926) | nowy stan w tej samej klatce | ZROBIONE (R) |
| klik w AUTO | `_toggleManualMode` (BS:17348) | nic | BRAK ŹRÓDŁA |
| kółko nad panelem | słuchacz tylko na canvasie pola (BS:3501), więc nic | panel bierze zdarzenie, nic nie robi | ZROBIONE (X) |
| klawisze po kliku w panel | działają (słuchacze na `window`) | okno paneli nie bierze fokusu, klawisze idą do `map3d` | ZROBIONE (X: V i P) |
| spacja po kliku w przycisk | w web przycisk ma fokus, więc spacja naciska go jeszcze raz | nie naciska | RÓŻNICA: strona paneli nie dostaje klawiszy |

Klatka: w web zdarzenie rusza kamerą od razu, a obraz i tak zmienia się w następnej klatce. W porcie ruch jest liczony na początku tej klatki (BC:196), przed zoomem i klawiszami, więc wynik klatki jest taki sam (R).

## d. Widoczność

| Moment | Web | Port | Stan |
|---|---|---|---|
| start walki | od konstruktora | pierwsza klatka bitwy, razem z panelami bocznymi (BP `note`) | ZROBIONE (R) |
| pauza | widoczny i rysowany | widoczny; stan idzie tylko po zmianie | ZROBIONE (R) |
| „Pomiń” | nie jest rysowany do końca przewijania | wynik przychodzi w jednej odpowiedzi, panel znika od razu | ZROBIONE (R) |
| koniec walki, ekran końca | ukryty (BS:10631-10654) | okno znika w tej samej klatce | ZROBIONE (R, X) |
| przerwanie, wczytanie, nowa gra | `dispose` | znika; wejście starej bitwy odrzucone (`PanelInbox::accept`, BP:232) | ZROBIONE (R) |
| miasto bez muru | minimapa jest, paneli bocznych nie ma | strona to obsługuje (J); silnik odmawia takiego szturmu (`CityWithoutWall`) | ZROBIONE po stronie strony |

## e. Droga i bezpieczeństwo

Dane: klatka okna (RT:1220, po kamerze) → `BattlePanels::look` → zdarzenie tylko po zmianie → `panel_window::update` → strona. Strona dostaje tylko zmienione części; następny stan czeka na odpowiedź na poprzedni, więc nie powstaje kolejka (PW:279, 299).

Powrót: strona → komenda `battle_panels` (jedyna dozwolona dla tego okna, PW:704) → `FromPage::Input { battle, input }` → `PanelInbox::accept` → następna klatka (SL:301).

| Próba | Skutek | Dowód |
|---|---|---|
| `engine_command`, `gpu3d_input`, `emit`, `window hide` z okna paneli | odmowa | X (`zrzuty/proba-wlamania.png`), R (`call_of`) |
| wejście spoza listy, zbędne pole, `null`, liczba ujemna lub ułamkowa, przesunięcie ponad 1000 minimap | odmowa | R (`inputs_of_the_page_are_a_closed_list`), X |
| pole spoza siatki 68 × 156 | odmowa | R |
| numer innej lub skończonej bitwy, brak bitwy, nowa gra | odmowa; wejście w drodze przepada | R, X |
| `battle_panels` z innego okna | jak dotąd: nieznana komenda | R (`call_of`) |

`lib.rs` i `capabilities/battle-panels.json` bez zmian.

## f. Ryzyka

- **Windows: NIE_ZMIERZONO.** Region okna obejmuje teraz wszystkie panele, bo minimapa bierze mysz. Bierne panele „mur” i „siły” też zabiorą tam klik (w web przepuszczają), a cienie są obcięte. Kompilację sprawdzi `tauri-windows-check.yml`, krok `cargo check --locked --features gpu3d`.
- **Kolejność w jednej klatce:** klawisz V i przycisk ± naciśnięte w tych samych 16 ms przychodzą z dwóch okien. Port liczy najpierw V. Wynik różni się od web tylko na krańcu drabiny.
- **Kamera poza polem** po przeciągnięciu minimapy: tak robi web. Kandydat do poprawki najpierw w web.
- **Wayland:** bez paneli, jak w węźle A.
