# Lewy klik w mapę: gałęzie web i port

Web: `gra/src/main.ts` @07d2fbd72, handler `mouseup` płótna 32352-32719, `mousedown` 32213-32216. Wiersze w kolejności handlera.
Port: `src-tauri/src/gpu3d/map_click.rs` (MC), `runtime.rs` (RT), `camera.rs` (CAM), silnik `rust-port/engine/src/bridge.rs` (BR).

Stany: **ZROBIONE** = ten sam skutek w stanie gry. **BRAK ŹRÓDŁA** = port nie ma komendy, okna albo trybu; klik nic wtedy nie wysyła.
Numery w nawiasach to pozycje `ZADANIA-DZIALOW.md`, które dają brakujące źródło; „bez pozycji” = nikt tego jeszcze nie ma w planie.
Podpowiedzi tekstowe (`showHintMessage`): okno 3D nie ma ich gdzie pokazać, więc wszędzie, gdzie web daje tylko podpowiedź, port nie robi nic.

| # | Web (linia) | Gałąź | Port | Stan |
|---|---|---|---|---|
| 0 | 32213-32216 | `mousedown`: zapamiętaj punkt (każdy przycisk) | MC `ClickTracker::on_input`; puszczenie bez wciśnięcia nie jest klikiem (web porównałby ze starym punktem) | ZROBIONE |
| 1 | 32354-32355 | prawy przycisk, tryb budowy: wyjdź z trybu | okno nie ma trybu budowy (D2-9, D6-21) | BRAK ŹRÓDŁA |
| 2 | 32356 | prawy przycisk: odznacz jednostkę | komenda jest (`ClearSelection`, BR:60), ale to nie jest lewy klik; poza GOAL, pasuje do D2-13 | POZA TEMATEM |
| 3 | 32358 | inny przycisk: nic | MC `button != 0` | ZROBIONE |
| 4 | 32361-32365 | ruch >= 6 px CSS: to przeciągnięcie, nie klik | MC `DRAG_THRESHOLD_PX` z `renderer/src/camera.rs:36` (ta sama stała co kamera) | ZROBIONE |
| 5 | 32364; 2201-2205; `render/camera.ts` 164-166 | wyjątek: przy zakładaniu miasta przeciągnięcie też działa jak klik, a mapa wtedy stoi (`blockPointerAt` zwraca true, więc `_onMouseDown` kamery nie zaczyna przeciągania) | MC `click_order` (`drag && !founding`); CAM `MapGate`, `CameraRig::set_founding` | ZROBIONE, uwaga 1 |
| 6 | 32364 | ten sam wyjątek przy stawianiu ulepszenia lub cudu | brak trybu budowy (D2-9) | BRAK ŹRÓDŁA |
| 7 | 32368 | galeria jednostek otwarta: nic | port nie ma galerii | BRAK ŹRÓDŁA |
| 8 | 32373 | trwa animacja ruchu: nic | RT `World::click` (`move_anim`, `march_sent`) | ZROBIONE |
| 9 | 32375 | otwarte podsumowanie bitwy: nic | okna podsumowania nie ma. Sama otwarta bitwa blokuje klik (RT `map_input`, `battle.is_open`) | bitwa ZROBIONE, podsumowanie BRAK ŹRÓDŁA (D2-8) |
| 10 | 32377 | punkt nad panelem miasta: nic | panele są w oknie main, w oknie 3D nie ma czego zasłonić | nie dotyczy |
| 11 | 32379-32381 | zamknij osierocone okna wyboru | tych okien nie ma | BRAK ŹRÓDŁA |
| 12 | 32384 | `pickMapTarget`: jednostka, potem teren | `plate_pick.rs` `map_target` | ZROBIONE |
| 13 | 32386-32388 | poza mapą przy zakładaniu miasta: podpowiedź | MC `None if founding` | ZROBIONE (bez tekstu) |
| 14 | 32390-32394 | poza mapą: odznacz, zamknij listy | MC `deselect` -> `ClearSelection`. Listy są w oknie main | ZROBIONE (zaznaczenie) |
| 15 | 32395 | poza mapą przy otwartym panelu miasta: nic | MC `rig.city_panel_open()` | ZROBIONE |
| 16 | 32398-32409 | panel oblężenia otwarty, klik obleganego miasta: odśwież panel | brak panelu oblężenia (bez pozycji) | BRAK ŹRÓDŁA |
| 17 | 32410-32416 | panel oblężenia otwarty, inny klik: podpowiedź | jw. | BRAK ŹRÓDŁA |
| 18 | 32420-32421 | zapamiętaj heks dla klawisza B, schowaj szczegóły heksu | stan okienek web; nie ma go w porcie | BRAK ŹRÓDŁA |
| 19 | 32424-32435 | panel miasta, heks w okolicy: przypisz lub zabierz pracownika | silnik nie ma takiej komendy; klik nic nie robi | BRAK ŹRÓDŁA (silnik, bez pozycji) |
| 20 | 32438-32442 | panel miasta, inny heks: zamknij panel i odznacz | panel jest w main i okno 3D nie umie go zamknąć; zaznaczenie web kasuje już przy otwarciu panelu (7211). Klik nic nie robi | BRAK ŹRÓDŁA (main, bez pozycji) |
| 21 | 32446-32448, 16442-16449 | zakładanie miasta, heks dozwolony | MC `found_city` -> `FoundFirstCity` (BR:81). `foundCityMode` trwa od startu do pierwszego miasta i nie da się z niego wyjść (16526-16532), więc = `is_awaiting_first_city` | ZROBIONE |
| 22 | 16447, 12923-12942 | zakładanie, heks niedozwolony (poza kręgiem startu, morze, góry, za blisko): podpowiedź | krąg sprawdza MC (silnik go nie sprawdza), resztę odrzuca silnik | ZROBIONE (bez tekstu) |
| 23 | 32450-32452 | tryb budowy, cud | brak trybu (D2-9) i komendy | BRAK ŹRÓDŁA |
| 24 | 32454-32456 | tryb budowy, ulepszenie postawione | jw. | BRAK ŹRÓDŁA |
| 25 | 32458-32473 | tryb budowy, ulepszenie odrzucone (4 podpowiedzi) | jw. | BRAK ŹRÓDŁA |
| 26 | 32478 | zamknij listy, zasięgi, okna wyboru | są w main albo nie istnieją | BRAK ŹRÓDŁA (main) |
| 27 | 32481-32491 | tryb okolicy na mapie | brak trybu i komendy | BRAK ŹRÓDŁA |
| 28 | 32493-32501 | tryb budowy bez wyboru, przed pierwszym miastem | ten stan w porcie nie istnieje: zakładanie jest wtedy zawsze włączone (wiersz 21) | nie dotyczy |
| 29 | 32502-32505 | tryb budowy bez wyboru: podpowiedź | brak trybu (D2-9) | BRAK ŹRÓDŁA |
| 30 | 32573-32576 | zaznaczona jednostka, własne miasto: marsz | MC `click_order` -> `march` -> `MoveUnit` (BR:66) | ZROBIONE |
| 31 | 32588-32590 | zaznaczona, obce miasto we mgle: podpowiedź | MC `foreign_city` (`visible`) | ZROBIONE (bez tekstu) |
| 32 | 32592-32599, 32516-32523 | zaznaczona, miasto oblegane: panel oblężenia | rozpoznane (MC `attacks_city`), panelu brak | BRAK ŹRÓDŁA (bez pozycji; komendy D6-35) |
| 33 | 32524-32531 | zaznaczona obok miasta z murem: wybór oblężenie lub szturm | rozpoznane; jest `StartSiegeStorm`, ale nie ma okna wyboru ani komendy oblężenia | BRAK ŹRÓDŁA (komendy D6-35, okno bez pozycji) |
| 34 | 32532-32534 | zaznaczona obok miasta z obrońcami: bitwa polowa | rozpoznane; komendy bitwy polowej brak | BRAK ŹRÓDŁA (D6, bez pozycji) |
| 35 | 32535-32541 | zaznaczona obok pustego miasta: zajęcie | rozpoznane; komendy zajęcia brak | BRAK ŹRÓDŁA (D6, bez pozycji) |
| 36 | 32598, 13266-13282 | przed 32-35 bez wojny: okno wypowiedzenia wojny | brak okna; silnik odrzuca `DeclareWar` (BR:1667) | BRAK ŹRÓDŁA (D6, bez pozycji) |
| 37 | 32601-32602, 13332-13350 | zaznaczona, obce miasto bez ataku (za daleko, sam zwiadowca, brak ruchu): marsz na najtańszy sąsiedni heks | MC `hex_next_to` -> `MoveUnit` | ZROBIONE |
| 38 | 32603-32604 | brak trasy do miasta: podpowiedź | silnik odrzuca, stan bez zmian | ZROBIONE (bez tekstu) |
| 39 | 32607-32633 | nic nie zaznaczone, własne miasto z jednostkami: okno „miasto czy jednostka” | okna brak (dispatch zakazuje go budować); klik nic nie robi | BRAK ŹRÓDŁA (bez pozycji), uwaga 2 |
| 40 | 32635-32636 | nic nie zaznaczone, puste własne miasto: panel miasta | panelu z okna 3D nie da się otworzyć | BRAK ŹRÓDŁA (bez pozycji) |
| 41 | 32649-32651 | nic nie zaznaczone, obce miasto we mgle: podpowiedź | nic | ZROBIONE (bez tekstu) |
| 42 | 32659-32661 | nic nie zaznaczone, obce miasto, własna jednostka obok: atak | jak 32-36 | BRAK ŹRÓDŁA |
| 43 | 32664-32665 | nic nie zaznaczone, obce miasto: okno informacja lub dyplomacja | brak okna | BRAK ŹRÓDŁA (bez pozycji) |
| 44 | 32542-32568 | podpowiedzi `hint_*` w `dispatchMapEnemyCityClick` | poza mgłą (31, 41) handler ich nie wywołuje: 32597 i 32659 przepuszczają tylko atak | nie dotyczy |
| 45 | 32670 | napraw osierocony garnizon | stan portu nie ma garnizonu | nie dotyczy |
| 46 | 32671 | reprezentant stosu | MC `strongest` (silnik `pick_stack_representative`) | ZROBIONE |
| 47 | 32676-32677 | własny stos, zaznaczona inna jednostka z tego heksu: zaznacz reprezentanta | MC `open_hex` -> `SelectUnit` (BR:56) | ZROBIONE |
| 48 | 32678-32679 | własny stos na innym heksie: marsz | MC `open_hex` -> `MoveUnit` | ZROBIONE |
| 49 | 32680-32681 | własna jednostka, nic nie zaznaczone albo ta sama: zaznacz | MC `select` | ZROBIONE |
| 50 | 32686-32688 | obca jednostka obok zaznaczonej: okno przed bitwą | brak okna i komendy | BRAK ŹRÓDŁA (D6, bez pozycji) |
| 51 | 32690-32691 | obca jednostka, zaznaczona bez ruchu: podpowiedź | MC `mover().ruch_left` | ZROBIONE (bez tekstu) |
| 52 | 32692-32693 | obca jednostka we mgle: podpowiedź | MC `march` (`visible`) | ZROBIONE (bez tekstu) |
| 53 | 32694-32699 | obca jednostka bez wojny: okno wypowiedzenia, potem marsz | jak 36 | BRAK ŹRÓDŁA |
| 54 | 32700 | obca jednostka w czasie wojny: marsz z atakiem | MC `foreign_unit` -> `MoveUnit` z `attack_unit_id` | ZROBIONE, uwaga 3 |
| 55 | 32700-32701 | jw., brak trasy: podpowiedź | silnik odrzuca | ZROBIONE (bez tekstu) |
| 56 | 32703-32705 | obca jednostka, zaznaczenie nieważne: odznacz | MC `open_hex` | ZROBIONE |
| 57 | 32707-32711 | pusty heks z zaznaczoną jednostką: marsz | MC `open_hex` -> `MoveUnit` | ZROBIONE |
| 58 | 32712-32713 | obca jednostka, nic nie zaznaczone: okno informacja lub dyplomacja | brak okna | BRAK ŹRÓDŁA (bez pozycji) |
| 59 | 32714-32717 | pusty heks, nic nie zaznaczone: wyczyść | nic do wyczyszczenia, brak komendy | ZROBIONE |

## `planMarchTo` (31213-31298), wspólne dla 30, 37, 48, 54, 57

| Web | Warunek | Port |
|---|---|---|
| 31214, 31228 | brak zaznaczenia, animacja, cudza jednostka | wiersz 8, MC `own_unit_selected`, silnik |
| 31215 | przed pierwszym miastem | wiersz 21 ma pierwszeństwo |
| 31219, 31226 | panel oblężenia, okno wyboru | BRAK ŹRÓDŁA |
| 31229 | wyłącz auto-zwiedzanie | silnik nie ma auto-zwiedzania: BRAK ŹRÓDŁA (D6-28) |
| 31230-31236 | jednostka oblega: odmowa | MC `march`; silnik tego nie sprawdza |
| 31248-31250 | cel we mgle: odmowa | MC `march`; silnik tego nie sprawdza |
| 31267, 31271, 31279 | brak trasy, obce miasto, limit stosu | silnik odrzuca |
| 31284-31297, 31541-31542 | plan, pierwszy odcinek, skok kamery | silnik, `reload_world` (D2-2) |

## Uwagi

1. Kryterium 3 mówi, że przeciągnięcie nie jest klikiem. Web ma jeden wyjątek (wiersz 5) i port go powtarza: przed pierwszym miastem
   długi gest też wskazuje heks, a miasto powstaje na heksie, nad którym puszczono przycisk. Mapa się przy tym nie przesuwa: `blockPointerAt`
   (main.ts:2201-2205) zwraca true przy `foundCityMode`, więc `_onMouseDown` kamery (render/camera.ts:164-166) kończy się od razu.
   Kółko (`blockWheelAt`, main.ts:2214) i klawisze działają. Po założeniu miasta przeciągnięcie przesuwa mapę i nic nie zakłada.
2. Po założeniu miasta jednostki startowe stoją w mieście. W web wybiera się je przez okno z wiersza 39, więc dopóki go nie ma,
   nie da się ich zaznaczyć kliknięciem w oknie 3D.
3. Gdy ruchu starcza do końca, silnik stawia jednostkę na heksie wroga (tak samo prowadzi trasę web), ale nie zaczyna bitwy.
   W web bitwa startuje od razu. Naprawa należy do silnika.
4. Dwa przyciski naraz: strona dostaje `pointerup` dopiero po puszczeniu ostatniego, web `mouseup` po każdym. Klik lewym przy trzymanym
   prawym działa w web, a w oknie 3D tylko wtedy, gdy lewy puszczono jako ostatni.
