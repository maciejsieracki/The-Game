# Kiedy `main` pokazuje ruch (D2-48)

Web: `gra/src/main.ts` @07d2fbd72 (sam numer) i `gra/src/ui/hud.ts`. Port: `src-tauri/src/gpu3d/` i `src-tauri/frontend-v2/src/controller/`.

## Reguła web

1. Rozkaz (`planMarchTo` 31213): zapisuje plan i odświeża HUD (31293), ale `u.q`, `u.r` i ruch zostają stare. `startAnimatedMove` (31373-31429) nie zmienia pozycji.
2. W drodze (44206-44224) przesuwa się tylko figurka. Po pojedynczym heksie nic się nie zmienia.
3. Ostatnia klatka marszu (44084-44196), raz dla całego odcinka: pozycja (44101-44104), punkty ruchu (44106), mgła wzdłuż całej trasy (44137), wioska i obóz (44139-44140), `refreshFog` (44155), puste miasto (44157), `updateHud` i `refreshD1bHud` (44195-44196).
4. Minimapa rysuje się ponownie tylko po `markMinimapDirty` z `refreshFog` (13477; `hud.ts` `refreshMinimap`).

Wyzwalacz zgadza się z pinem: web nie zmienia pola przed dojściem.

## Reguła portu

Silnik przesuwa stos od razu z rozkazem. Zdarzenie `map3d://state-changed` takiego rozkazu czeka w `arrival.rs` na koniec przejazdu figurki (`Arrival::order` :45, `Arrival::release` :61; wywołania `runtime.rs` :610, :662, :1179). `main` czyta silnik dopiero po zdarzeniu (`mapStateEvents.ts:53`), jednym odczytem dla wszystkich paneli.

## Rzeczy widoczne w `main`, rozkaz z okna 3D

| Rzecz | Web: kiedy | Port: kiedy | Wynik |
|---|---|---|---|
| Kropka na minimapie | koniec marszu: 44102, 44155, 26994-26998 | po zdarzeniu: `cameraFocusPanels.ts` `refresh`, `showFrame` | ZROBIONE |
| Odkryta mgła na minimapie | koniec marszu, cała trasa: 44137, 44155 | jw., z `render_session` | ZROBIONE |
| Lista armii: pole, stos, „Ruch wykorzystany” | koniec marszu: 44102-44106, 44196, 8218-8292 | jw., `armyEntries` | ZROBIONE |
| Punkty ruchu (lista, dane heksu) | koniec marszu: 44106 | jw.; `main.ts:536` `refreshSession` | ZROBIONE |
| Zaznaczenie na liście | klik zaznaczający: od razu | od razu, nie czeka | ZROBIONE |
| Zaznaczenie następnej armii po marszu, który wyczerpał ruch i nie ma dalszego planu | koniec marszu: 44197-44203 (`cycleToAdjacentPlayerUnit`) | nic: zaznaczenie zostaje na jednostce po marszu (`arrival.json` „a long way”: `movement` 0, `selectedUnitId` 1, choć armia 2 ma ruch); skok jest w `cameraFocus.ts:156` `onUnitDone`, ale nikt go nie woła | BRAK ŹRÓDŁA, osobny temat D2-25 NASTEPNA-ARMIA |
| Przycisk i karty pierwszego miasta | założenie miasta: od razu; marsz zablokowany do pierwszego miasta (31215) | od razu, nie czeka | ZROBIONE |
| Zaznaczenie po Escape w trakcie marszu | od razu: 43925, 7090-7106 | znacznik na liście od razu (`dismissSelection` czyta silnik); minimapa i dane razem z dojściem | ZROBIONE |

## Źródła ruchu

| Źródło | Web: kiedy | Port: kiedy | Wynik |
|---|---|---|---|
| Klik w oknie 3D | koniec marszu | koniec przejazdu | ZROBIONE |
| Wielotur, pierwszy odcinek | koniec odcinka; plan zapisany od razu (31285) | koniec przejazdu; plan widać w `main` dopiero wtedy (`main` nie ma panelu planu) | ZROBIONE |
| Wielotur bez punktów ruchu | sam plan, HUD od razu: 31293-31294 | bez ruchu, od razu | ZROBIONE |
| Dołączenie do stosu | koniec marszu, potem pytanie o połączenie: 44159 | koniec przejazdu; okna łączenia nie ma | ZROBIONE (okno: BRAK ŹRÓDŁA) |
| Marsz z atakiem | koniec marszu, potem okno bitwy: 44184 | koniec przejazdu; okna przed bitwą nie ma (D2-51) | ZROBIONE (okno: BRAK ŹRÓDŁA) |
| Zajęcie pustego miasta marszem | koniec marszu: 44157 | silnik nie zajmuje miasta marszem, klik w obce miasto bez muru nic nie wysyła (`map_click.rs`, `city_attack`) | BRAK ŹRÓDŁA |
| Wioska, obóz barbarzyńców | koniec marszu: 44139-44140 | silnik nie ma nagród (`playable.rs:441` `NOT_IMPLEMENTED`) ani obozów | BRAK ŹRÓDŁA |
| Wynik szturmu | po zamknięciu bitwy | `SiegeLead::take_saved`, bez zmian | ZROBIONE |
| Koniec tury w trakcie marszu | figurka od razu u celu (43616-43666), panele w trakcie końca tury i na końcu (43546) | silnik ma już nowe pole; `main` pokazuje nowy widok z odpowiedzi, przeładowanie okna kończy przejazd i wysyła czekające zdarzenie | ZROBIONE |
| Dalsze odcinki na końcu tury | bez animacji: 31573-31678, 43718; panele 43546 | z odpowiedzią `advance_turn` (`mapWindowKeys.ts:94-96`) | ZROBIONE |
| Ruch AI i barbarzyńców | bez animacji (42434, 43337); minimapa po fazach i na końcu tury (43546) | raz, z odpowiedzią `advance_turn` | RÓŻNICA: web może odświeżyć także w trakcie faz; port ma jedną odpowiedź na całą turę |
| Rozkaz ruchu wydany w `main` | nie dotyczy | `main` nie wysyła `move_unit` | BRAK ŹRÓDŁA |

## Marsz bez dojścia

Czekanie trwa tylko wtedy, gdy trwa przejazd albo przeładowanie z marszem nastąpi w tej samej iteracji pętli. Każda iteracja sprawdza to od nowa.

| Sytuacja | Zdarzenie | Test |
|---|---|---|
| Przeładowanie po komendzie `main` (zaznaczenie, koniec tury) | następna iteracja | `a_march_without_an_arrival_is_told_too`, `arrival.json` |
| Wczytanie lub nowa gra | następna iteracja, z numerem starej sesji; `main` nie pokazuje jej stanu | jw. i testy sesji w `main.mapState.test.mjs` |
| Brak przejazdu (np. inna jednostka zaznaczona na obrazie) | iteracja po przeładowaniu | jw. |
| Bitwa otwarta w trakcie | ta sama iteracja (przejazd pod bitwą stoi) | jw. |
| Błąd przeładowania sceny | następna iteracja | jw., przed obrazem marszu i w drodze |
| Okno zminimalizowane przed obrazem marszu | ta sama iteracja | jw. |
| Okno zminimalizowane w drodze | przejazd biegnie dalej, zdarzenie po nim | jw. |
| Okno ukryte, widok 2D, jednostka poza kadrem lub we mgle | pętla i przejazd nie zależą od widoczności; zdarzenie po przejeździe, najpóźniej po limicie | z kodu; natywnie NIE_ZMIERZONO |
| Bardzo wolne klatki | najpóźniej w pierwszej klatce po limicie `1 s + 3 × 0,14 s × liczba heksów`, liczonym od pierwszej klatki przejazdu | jw. i `the_wait_for_a_glide_has_a_limit` |
| Koniec pętli lub panika wątku okna 3D w drodze | od razu: strażnik `LastEvents` (`runtime.rs:1115`, `Drop` :1140) wysyła czekające zdarzenia | `a_loop_that_ends_on_the_way_tells_main` |

Limit działa poniżej ok. 3 klatek na sekundę: klatka przesuwa figurkę najwyżej o 0,1 s (web 44060). Wtedy `main` pokazuje pole przed figurką; to wybór „określony czas” ponad „nie przed dojściem”.

Ograniczenie: limit sprawdza wątek okna 3D. Gdy ten wątek zawiśnie w sterowniku (stoi, ale się nie kończy), zdarzenie nie wyjdzie, dopóki nie ruszy. `main` pokaże ruch przy następnym własnym odczycie. To samo dotyczy zabicia całego procesu, ale wtedy nie ma już `main`.

## Inne odświeżenia `main` w trakcie marszu

Silnik ma jedno, nowe pole. Każdy własny odczyt `main` w drodze pokazuje je przed dojściem; web pokazałby stare. Komendy nie są wstrzymywane.

| Co robi gracz w drodze | Port | Web | Wynik |
|---|---|---|---|
| Otwiera listę armii | lista i minimapa z nowym polem (`cameraFocusPanels.ts:315`); odznaczenie przeładowuje okno, figurka staje u celu | stare pole do końca marszu | RÓŻNICA: jedno pole w silniku |
| Klika armię na liście | komenda działa na stanie silnika; figurka staje u celu, zdarzenie zaraz po tym | zaznaczenie nie przerywa animacji | RÓŻNICA (przerywanie przejazdu istniało wcześniej) |
| Klika heks na planszy 2D | jednostki z ostatniego widoku, pola heksu z silnika | nie dotyczy | bez zmian |
| Kończy turę | nowy widok od razu, potem jeden odczyt na zdarzenie z tym samym stanem | figurka od razu u celu | ZROBIONE |
| Zmienia język | teksty z ostatniego widoku, stare pole | stare pole | ZROBIONE |
| Wynik bitwy | bitwa w drodze zwalnia zdarzenie marszu, wynik ma własne | bitwa po marszu | ZROBIONE |
