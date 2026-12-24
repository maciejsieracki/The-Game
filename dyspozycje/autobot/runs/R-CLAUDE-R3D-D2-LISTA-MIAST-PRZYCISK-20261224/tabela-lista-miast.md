# Tabela: lista miast gracza (D2-67), kryterium 1 (runda 2/5)

Web = `git show 07d2fbd72:gra/src/main.ts` i `gra/src/ui/cityListHud.ts`, `gra/src/ui/mapToolbarHud.ts` (pin 07d2fbd72).
Port = `src-tauri/frontend-v2/src/...` w worktree tematu, po scaleniu wip (commit scalenia `b85dac39c6`).
Status: ZROBIONE = port robi to samo, a źródło jest w silniku / DTO; RÓŻNICA = port różni się, z powodem; BRAK ŹRÓDŁA = silnik nie podaje wartości w DTO, pole nieobecne (undefined), nie wyliczane.
Dowody testowe: `src/main.cityList.test.mjs` (12 testów w prawdziwym `main.ts`); porównanie w Chromium: `zrzut-chromium-miasta.mjs` (wynik: `porownanie-miasta-wynik.txt`, zrzuty `lista-miast-*.png`).

## A. Otwarcie, zamknięcie, odświeżenie

| # | Zdarzenie | Web (pin 07d2fbd72) | Port | Status | Test |
|---|---|---|---|---|---|
| A1 | Klik medalionu „Miasta” otwiera listę | `gra/src/main.ts:26649-26661` (`onOpenCities`, `showCityListHud` w :26658) | `controller/cameraFocusPanels.ts:387-405` (`toggleCityList`); podpięcie `:465` | ZROBIONE | test 2, 3 |
| A2 | Klik medalionu czyści zaznaczenie jednostki | `main.ts:26650` (`clearPlayerUnitSelection`) | `cameraFocusPanels.ts:389` (`clear_selection`) | ZROBIONE | test 2 (calls) |
| A3 | Otwarcie listy zamyka listę armii i dyplomacji | `main.ts:8486-8488` (`closeAllMapToolbarModes`) | `cameraFocusPanels.ts:397-398` (`armies.hide`, `diploList.close`) | ZROBIONE | test 9 |
| A4 | Otwarcie armii / dyplomacji zamyka listę miast | `main.ts:8488` | `cameraFocusPanels.ts:346` (`toggleArmyList`), `:371` (`toggleDiploList`) | ZROBIONE | test 9 |
| A5 | Dane przed otwarciem | web: pamięć gry (`cities`, `buildPlayerCityListEntries`, `main.ts:8190-8215`) | `controller/cityListMount.ts:113-127` (`get_state` + `render_session`, kontrola generacji) | RÓŻNICA: źródłem silnik zamiast pamięci web; zakres pól jak w B | test 2 |
| A6 | Drugi klik medalionu zamyka listę (bez panelu miasta) | `main.ts:26652-26653` | `cameraFocusPanels.ts:393-395` | ZROBIONE | test 4 |
| A7 | Drugi klik przy otwartym panelu miasta: lista zostaje otwarta | `main.ts:26652` (warunek `!isCityPanelOpen()`) | `cameraFocusPanels.ts:393` (`!deps.isCityPanelOpen()`), `main.ts:340-341` | ZROBIONE | brak testu (warunek w kodzie, do Evaluatora) |
| A8 | Wybór miasta w wierszu: zamyka listę armii i miast, otwiera panel | `main.ts:26530-26536` (`onSelectCity`: `hideArmyListHud`, `openCityPanelForPlayer`), `:7146-7148`, `:7195-7209` | `ui/cityListHud.ts:227` (`onSelectCity`); `controller/cityListMount.ts:155-158` (`hud.hide()`, `deps.openCity`); `main.ts:310-316` (`hideLists()`, `cityPanelHost.open`) | ZROBIONE dla panelu i listy miast. Zamknięcie listy armii: patrz uwaga U1 | test 5 (panel, lista), test 5 guard (armia) |
| A9 | ✕, Esc, klik poza listą zamyka listę | `gra/src/ui/cityListHud.ts:114-139`, `:273`, `:275-278` | ten sam kod (`ui/cityListHud.ts`), `cityListMount.ts:164` | ZROBIONE | test 4 (drugi klik) |
| A10 | Naciśnięcie mapy 3D zamyka listy | web: `bindHudPanelOutsideDismiss` (DOM) | port: most nie przekazuje zdarzeń DOM okna 3D; `cameraFocusPanels.ts` `mapPressed` → `hideLists()` | ZROBIONE (mechanizm mostu) | nie testowane w tej rundzie |
| A11 | Ukrycie panelu (chrome) zamyka listy | web: `setMapHudChromeSuppressed` (`ui/hud.ts`) | `cameraFocusPanels.ts` `setHidden`/`applyHidden` → `hideLists()` (`:317`) | ZROBIONE (mechanizm portu) | nie testowane w tej rundzie |
| A12 | Zaznaczenie jednostki nie zamyka listy miast | `main.ts:7233-7275` (zamyka panel miasta i armię, listy miast nie) | `cameraFocusPanels.ts` `selectUnit` (`:~449`): zamyka panel i dyplomację, listy miast nie | ZROBIONE (zgodne z web) | nie testowane w tej rundzie |
| A13 | Zmiana aktywnego fotela (hot-seat) | `main.ts:13921` (`switchActiveHuman`) | brak funkcji w porcie | NIE DOTYCZY na dziś (nie zamontowane) | — |
| A14 | Wiki i panel imperium | `main.ts:8562`, `:19969` | nie zamontowane w widoku 3D portu | NIE DOTYCZY na dziś | — |
| A15 | Odświeżenie po turze i po zmianie stanu | web: `refreshD1bHud` (`main.ts:18835`) | `main.ts:420` (`settled` → `cityList.refresh()`), `main.ts:646` (`presentSession` → `cityList.refresh()`); `cityListMount.ts:165-174` (odczyt tylko gdy lista otwarta) | ZROBIONE | test 6 (koniec tury N, red po usunięciu :646), test 10 (zmiana stanu, red po usunięciu :420) |
| A16 | Zmiana języka przerysowuje listę w miejscu | web: przerysowanie w `refreshD1bHud`; port: `ui/cityListHud.ts` `update()` | `main.ts:468` (`cityList.redraw()`); `cityListMount.ts:180` | ZROBIONE | test 12 |
| A17 | Zniknięcie przy nowej grze, wczytaniu i ekranie błędu | web: zamknięcia zmiany stanu | `main.ts:526` (wczytanie), `:671` (ekran błędu), `:745` (start gry) → `cityList.drop()` | ZROBIONE | test 7 (wczytanie, red po usunięciu :526), test 8 (ekran błędu, red po usunięciu :671), test 3 (red po usunięciu :745, ale przez pozostałość listy z testu 2; test 11 „nowa gra” po usunięciu :745 nadal zielony: luka w bezpośredniej asercji) |

U1 (zamknięcie listy armii przy wyborze miasta, A8): stan nieosiągalny w UI. Listę armii otwiera wyłącznie `toggleArmyList` (`cameraFocusPanels.ts:354`), a ten sam przebieg zamyka listę miast (`:346`). Kolejka `enqueue` (`:267-273`) wykonuje działania po kolei, więc otwarcie miast po `armies.hide()` (`:397`) nie nakłada się na armię. Wywołanie `focusPanels.hideLists()` w `openCity` (`main.ts:315`) zostaje jako odpowiednik `hideArmyListHud()` (web `main.ts:26536`); usunięcie go nie zmienia zachowania. Mutacja M6 (raport operatora) przeżywa z tego powodu. Decyzja dla Evaluatora/FC: zostawić jako parytet, czy usunąć.

## B. Pola wpisu (`CityListEntry`, `ui/cityListHud.ts:22-48`)

| # | Pole | Web (pin) | Źródło w porcie (DTO / silnik) | Status | Test |
|---|---|---|---|---|---|
| B1 | wybór miast gracza i kolejność | `main.ts:8191-8192` | `cityListMount.ts:60-61` (`source.cities.filter` po `viewerId`, kolejność stanu) | ZROBIONE | test 3 (Rzym, Ostia; Ateny obce) |
| B2 | `id` | `main.ts:8194` | `cityListMount.ts:68` ← `PlayableCity.id` (`rust-port/engine/src/domain/playable.rs:734`) | ZROBIONE | — |
| B3 | `name` | `main.ts:8195` | `cityListMount.ts:69` ← `PlayableCity.name` (`playable.rs:736`) | ZROBIONE | test 3 |
| B4 | `population` | `main.ts:8196` | `cityListMount.ts:70` ← `PlayableCity.population` (`playable.rs:743`) | ZROBIONE | test 3, 10 |
| B5 | `productionName` (front kolejki) | `main.ts:8197-8200` | `cityListMount.ts:71` ← `CityBadgeDto.prod_item_name` (`rust-port/view-model/src/owners.rs:143`) przez `render_session` | ZROBIONE | test 3 („Stolarnia”) |
| B6 | `productionProgress` (postęp frontu) | `main.ts:8201` (`prod?.postep ?? 0`) | BRAK ŹRÓDŁA w DTO: `CityBadgeDto` (`owners.rs:125-160`) nie ma pola; `PlayableCity` (`playable.rs:733`) nie ma produkcji. Silnik ma `PlayableCityProduction.postep` (`city_capture_apply.rs:956`) w stanie miast, ale nie wystawia go do frontu. `CityPanelDto` nazywa tę lukę `GAP_KOLEJKA_PRODUKCJI` (`rust-port/view-model/src/city_panel.rs`) | BRAK ŹRÓDŁA (pole nieobecne; wiersz postępu się nie rysuje) | Chromium: różnica oczekiwana (web ma pasek postępu, port nie) |
| B7 | `productionMax` (koszt frontu) | `main.ts:8202` (`front.koszt`) | BRAK ŹRÓDŁA w DTO; silnik ma `PlayableProductionItem.koszt` w kolejce (`city_capture_apply.rs`, `item_to_domain`) | BRAK ŹRÓDŁA | jw. |
| B8 | `productionQueueEmpty` (plakietka „kolejka pusta”) | `main.ts:8205` (`!front && cityHasActionableProduction(c)`) | BRAK ŹRÓDŁA: brak reguły `cityHasActionableProduction` (web `main.ts:18615`) w DTO (`rust-port/view-model/src/turn_events.rs:57` opisuje tę lukę) | BRAK ŹRÓDŁA (pole nieobecne) | jw.; w webie Ostia dostaje plakietkę zależnie od zdolności produkcji |
| B9 | `metaLine` („Garnizon: N”) | `main.ts:8204` (`Garnizon: ${gar}`, literał polski, bez tłumaczenia) | `cityListMount.ts:73` `t('bpan-garrison', { count })` | RÓŻNICA: web ma napis polski na sztywno, port tłumaczy (w PL tekst identyczny: „Garnizon: 2”; w EN „Garrison: 2”) | test 3, 12 |
| B10 | `garrison` (liczba garnizonu) | `main.ts:8203` (`c.garnizon ?? 0`); `c.garnizon = garnizonCountForCity(city)` (`main.ts:17631`, `:31739`); definicja `main.ts:17478-17485` | `cityListMount.ts:64-65` | ZROBIONE, filtr: patrz niżej | test 3 (Rzym 2 z trzech w hexie: poza garnizonem i obcy nie liczą się), test 3 i 12 (mutacje M9, M10) |
| B11 | `isCapital` („stolica”) | `main.ts:8212` (`capitalCityIdForOwner(c.ownerId) === c.id`) | `cityListMount.ts:74` `badge.is_capital` (`owners.rs:159`), awaryjnie `PlayableCity.is_capital` (`playable.rs:738`) | ZROBIONE (reguła po stronie silnika) | test 3 |
| B12 | Podsumowanie: liczba miast, suma mieszkańców | `ui/cityListHud.ts:250-252` | ten sam kod, dane z B4 | ZROBIONE | test 3 („4 mieszk.”) |
| B13 | Podsumowanie: „W budowie” | `ui/cityListHud.ts:253` (`productionName !== undefined`) | ten sam kod, dane z B5 | ZROBIONE | Chromium: zgodne |
| B14 | Podsumowanie: „Garnizony” | `ui/cityListHud.ts:254` | ten sam kod, dane z B10 | ZROBIONE | Chromium: zgodne (`2 jedn.`) |
| B15 | Pusta lista (brak miast gracza) | `ui/cityListHud.ts` stan pusty | ten sam kod | ZROBIONE | nie testowane osobno |
| B16 | `manualTryb` (plakietka „Tryb ręczny”, niebieska) | `main.ts:8212-8213` (`manualTryb: c.okolicaTryb === 'reczny'`); pin `cityListHud.ts:50` (pole), `:168` (plakietka) | BRAK ŹRÓDŁA: `PlayableCity` (`playable.rs:733`) i `CityBadgeDto` (`owners.rs:125`) nie niosą trybu okolicy; silnik ma `okolica_tryb` w stanie domeny (`rust-port/engine/src/domain/state.rs:2118`), nie w DTO. Port: `ui/cityListHud.ts` NIE ma pola ani plakietki (różnica od pinu, stan z bazy 582e412d, plik nieruszony tematem) | BRAK ŹRÓDŁA; RÓŻNICA w pliku HUD (brak plakietki) | Chromium: różnica oczekiwana (web pokazuje plakietkę dla miasta w trybie ręcznym; w tym scenariuszu żadne miasto nie jest w tym trybie) |

## C. Filtr garnizonu (B10) — wyjaśnienie

- Web: `garnizonCountForCity(city)` (`main.ts:17478-17485`) liczy jednostki właściciela miasta na jego heksie z `inGarnizon === true`.
- Silnik nie wystawia liczby garnizonu w DTO (`CityBadgeDto` i `PlayableCity` nie mają pola `garnizon`; grep po `rust-port/view-model` i `rust-port/engine/src/domain/playable.rs`).
- Port (`cityListMount.ts:64-65`) liczy to samo na flagach z DTO: `UnitViewDto.in_garnizon` (`rust-port/view-model/src/units.rs:34`), `ownerId` i `hex`. To policzenie flag wysłanych przez silnik, nie reguła gry: front nie decyduje, kto stoi w garnizonie. Nie wprowadzono wartości zmyślonej ani wyliczonej z innych danych.
- Jeśli Evaluator/FC uzna, że to „reguła”, poprawna droga to pole `garrison` w `CityBadgeDto` (wpis w D3, C.1 pkt 5). Do tego czasu filtr jest opisany tu, nie ukryty.

## D. Braki DTO do działu D3 (kandydaci, bez obejścia w porcie)

1. `CityBadgeDto` (`rust-port/view-model/src/owners.rs:125`): `prod_progress` (postęp frontu, źródło: `PlayableCityProduction.postep`, `city_capture_apply.rs:956`) — odpowiednik `productionProgress` (B6).
2. `CityBadgeDto`: `prod_cost` (koszt frontu, źródło: `PlayableProductionItem.koszt` pierwszego elementu kolejki) — odpowiednik `productionMax` (B7).
3. `CityBadgeDto`: `prod_queue_empty_actionable` (bool; reguła `cityHasActionableProduction`, web `main.ts:18615`, liczona w silniku) — odpowiednik `productionQueueEmpty` (B8).
4. `PlayableCity` / `CityBadgeDto`: `okolica_tryb` (`auto` | `reczny`; źródło: `rust-port/engine/src/domain/state.rs:2118`) — odpowiednik `manualTryb` (B16).
5. Opcjonalnie (wygoda, nie blokada): `garrison: u32` w `CityBadgeDto` — zastąpi liczenie flag w `cityListMount.ts` (C).

## E. Uwagi dla Evaluatora

- Kryterium 7 (porównanie w Chromium): wykonane, patrz `porownanie-miasta-wynik.txt`. Na danych z silnika (pola, które port dostaje) pudełka, rozmiary, teksty i liczba elementów (44) są identyczne przy 1280x800 i 1920x1080. Różnice są tylko w polach BRAK ŹRÓDŁA (B6-B8, B16), które web pokazuje, a port nie; nie są mierzone, bo web dostaje tylko pola silnika.
- Sprostowanie do rundy 1: poprzednia tabela pisała, że `ui/cityListHud.ts` jest identyczny z pinem w tym zakresie. To nieprawda dla `manualTryb` (B16). Plik nie był zmieniany tematem; luka istnieje w bazie 582e412d.
