# #310 D2 · Final Control r1/5 · populacja, kultura i zapis

```text
STATUS: PASS
DOMAIN: INFORMATIONAL
TEMAT: R-RUSTPORT-P6-310-CITY-NUMERIC-STATE-ROZP-Q1
RUNDY: 1/5
GOAL: Zmierzyć produkowane i zapisywane wartości populacji oraz kultury pinu i zweryfikować typy Rust.
ZMIANY/COMMIT: brak zmian kodu, niezależny raport i sonda Node w scratch
TESTY: przypięty clean EXIT 0, mutant ucięcia EXIT 1, brzeg zaokrąglenia i zapis zdobytej populacji EXIT 0
BLOKADY: brak dla rozpoznania. Wybór typów, zgodność migracji i wpięcie #304 pozostają otwarte.
NASTĘPNY KROK: zapisać zamknięcie pomiaru i wymagania do decyzji D2.
```

Dispatch `5def218b78fd8bf47451b1f7fa39f24c2c9f017b`, Operator `5ccbb83366fc515dda759325b49f586a8dab6312`, Evaluator `146101e6a6b3b2a26793f8f271e908a756b88121`. WEB `07d2fbd72f758705f8e1d59cc4968027ffbafe75`, drzewo `gra` `fc04ed4b1b54ce6e6fc388acb0c68a022885a760`. Rust `b6f6a999bd1983dd638644f68e1479c56cbb9539`, drzewo engine/src `910b87341b37115b2548be56a883891b82bb26e2`. Odczyt aktualnych refs potwierdził bazę `rust-port/parity-v2` oraz `main` `a063997827f7bed2082529a408fa369f571c8442`. Commity rozpoznania dodają wyłącznie swój katalog dowodów. Lista Evaluatora jest pusta, więc etap Obrony pominięto.

## Zakres rozstrzygnięcia

| Kryterium dispatchu | Wynik w Final Control |
| --- | --- |
| Autentyczny ułamek skumulowanej kultury | Pełny tyk `advanceCityEconomy` na danych przypiętej Steli i Porządku dał `1` przy `spokoj` i `0,9` przy `niepokoj`. Produkcyjna droga mnoży plon już po jego podłogowaniu (`economy.ts:1037–1039`, `turn-economy.ts:181–188,2751–2757`). `cultureAccrualWithModifier` i `accumulateCulture` użyte przez `main.ts:39263,39296–39305` dopisały `0,9` do `99` w `city.kultura`. W przypiętej macierzy wszystkich 15 cywilizacji `kultura_naplyw_proc` wynosi `0`. Niezależnie potwierdzony ułamek jest skutkiem Porządku w tyku. |
| Prawdziwy snapshot, restore i konsument | Wydobyte `cities: cities.slice()` (`main.ts:37238`), rzeczywisty parser i pętla `restoreGameFromSave` z `ensureCitySaveDefaults` (`main.ts:46290–46336`) zachowały `cities[0].kultura=99,9`. Pole `kulturaSkumulowana` przechodzi przez JSON i pozostaje bez wpływu na sprawdzony panel i widoczność. Po drugim tyku czysty `100,80000000000001` daje pierścień `1` i widoczność heksa `9,3`. Mutacja ucięcia przed snapshotem zapisuje `99`, kończy z `99,9`, pierścieniem `0` i mgłą na tym heksie. Kod zwraca EXIT 1 na rzeczywistej zmianie konsumenta. Własna próba zaokrąglenia do najbliższej liczby odsłania ten sam heks przed właściwym drugim tykiem. |
| Zwykła populacja i odrębne zadane wejście legacy | Przypięte założenie miasta, wzrost i głód oraz zdobycie z całkowitych stanów w wykonanych próbach dały całkowite wartości. Wzrost przechowuje część ułamkową w `wzrostUlamkowy`, głód ma osobny bufor. Minimalny poprawny WEB JSON w wersji `3` z ręcznie podanym `population:3.5` przeszedł parser, restore i ponowny zapis. Rzeczywiste funkcje po takim odczycie dały `3,5→4,5` przy wzroście i `3,5→2,5` przy głodzie. Własne odtworzenie zdobycia dało `3,5→2,5` i tę samą wartość po ponownym save/load. |
| Statyczne Rust, serde i granica przed #304 | `PlayableCity.population: u32` ma domyślne `1`, `PlayableCity.culture: u32` ma domyślne `0`. `CityDto` utrzymuje odrębne `population: u32` i waliduje minimum `1`. `PlayableGame` zapisuje ciało `playable.state.cities`. Odczyt typowanego `SavedPlayableSession` przez `serde_json` i `SnapshotWire` poprzedza migracje. Ułamkowe wartości w znanych polach ciała Rust byłyby błędem typu na tej ścieżce według deklaracji źródłowych. Silnik nie był uruchamiany w tej próbie. |

## Odtworzone wyniki

Użyłem Node `24.22.3` i TypeScript `5.9.3`. `probe-d2.cjs` odczytany z obiektu Operatora ma SHA-256 `ba5cd051a89128553ad9eddfbc8760b12eada29ebf358b76c69e320662e8888f`. Rozszerzenie Evaluatora ma Git blob `7b6169f83ac2d3238dc4aaa84943c1d00aa3a58a` zgodny z bajtami użytymi podczas powtórki. Strażnik głównej sondy obejmuje 129 blobów i daje `07e5bff13dba52b6b3754d26adefd678cdcbdcac6264547995bffaaab2d93081`. Czysty i mutantowy log głównej próby odtworzyłem bajt w bajt. Mutant z dodatkowym śladem mgły również odtworzył log Evaluatora bajt w bajt.

| Wykonanie przypiętych źródeł i konsumenta | Po pierwszym tyku | JSON i przywrócenie | Badany moment widoczności | Wynik |
| --- | ---: | ---: | --- | --- |
| Czysty, `niepokoj` | 99,9 | 99,9 | Bezpośrednio po odczycie | Pierścień `0`, heks `9,3` w mgle |
| Własny brzeg `Math.round` w kopii snapshotu | 99,9 | 100 | Bezpośrednio po odczycie | Pierścień `1`, heks `9,3` za wcześnie widoczny |
| Czysty, następny tyk | 99,9 | 99,9 | Po drugim przyroście `0,9` | `100,80000000000001`, pierścień `1`, heks `9,3` widoczny, EXIT `0` |
| Mutant `Math.trunc` w kopii snapshotu, następny tyk | 99,9 | 99 | Po drugim przyroście `0,9` | `99,9`, pierścień `0`, heks `9,3` w mgle, `CULTURE-PARITY-FAIL`, EXIT `1` |

Własna sonda wykonała rzeczywiste `visibleDiskKeys`, `ownPlayerVisibleHexes`, `citySightRadius` i `computeVisibleAt` na tej samej mapie i mieście, z jedyną zmianą pola `kultura` przekazanego do snapshotu. `kulturaSkumulowana=777` pozostało takie samo. Obie próby widziały heks wewnętrzny `8,3`. Odczyt `isInTerritory` dla `9,3` dał `false` w obu przypadkach, więc zmierzono widoczność i pierścień panelu. Źródła to `main.ts:8908–8916,12951–12982`, `culture-religion.ts:316–325,340–370`, `game/okolica.ts:44–60`, `game/visibility.ts:64–79` i `map/territory.ts:89–109`. Użycie pola kultury w presji jest odczytem źródłowym z `main.ts:39360–39382`.

| Przypięta ścieżka populacji | Wykonany wynik |
| --- | --- |
| Założenie na polu, przez osadnika i z wioski | `1`, `1`, `1` |
| Zwykły żywiony wzrost | `3→3`, bufor `0→0,225`. Z wcześniejszym buforem `0,99` wynik `3→4`, bufor `0,21500000000000008`. |
| Zwykły niedofinansowany głód | `4→3` |
| Zwykłe zdobycie, odbicie i minimum | `10→9→9`, osobna próba `1→1` |
| Celowo zadana ułamkowa populacja WEB v3 | Parser, pętla restore i powtórny zapis zachowały `3,5`. Kontrole po odczycie wykazały wzrost `3,5→4,5`, głód `3,5→2,5` i zdobycie `3,5→2,5`. Ostatnia wartość została ponownie zapisana i odczytana. |

Zwykły wzrost wykonuje przypięte `advanceEmpireFood` i `applyPostCentralPopulationGrowth` przy kontrolowanym wierszu ekonomii. Źródła mają osobne bufory przyrostu i głodu (`population-growth-v85.ts:306–342,368–394,559–577`). Zdobycie wykonało `applyCityCaptureAfterBattle` i regułę utraty z `cities.ts:1230–1252`. Najstarsza obsługiwana wersja pinu to `3` (`save.ts:704–716`). Ułamkowa populacja w tej próbie pochodzi wyłącznie z celowo przygotowanego zapisu. Trzy uruchomione źródła założenia, zwykłe przyrosty, głód i zwykłe zdobycie na całkowitych wejściach dały całkowite wyniki. Poza wykonanym zakresem pozostają pełna sesja przeglądarkowa, zmiana Porządku przez interfejs, pełne I/O i pozostałe migracje świata, kapitulacja, rekrutacja, migracja buntu oraz inne konfiguracje. Uzupełniające ścieżki starego zapisu sprawdzono przy odrębnym, kontrolowanym wejściu.

| Artefakt w `310-d2-final-control/` | Wynik | SHA-256 |
| --- | --- | --- |
| `fc-clean.log` | EXIT 0, identyczny z logiem Operatora | `69164370eeb6bfcb9be6a83f8e0fca7082f9639c5a09fa20d6d7766ac47622bc` |
| `fc-mutant.log` | EXIT 1, identyczny z logiem Operatora | `fbf50d3cc0e61fc195503a8d51011653c3c0caf9fcd24c60a6dfafdf7ae20fdb` |
| `fc-fog-mutant.log` | EXIT 1, identyczny ze śladem mgły Evaluatora | `e373d854b55afa8e6ccaaa28f62e187a745719e0feb6fe4891181946b644becf` |
| `fc-d2-extension.cjs` | Własna sonda zaokrąglenia i zdobycia po odczycie ułamka | `40a7314a3dd9efd7760e83b06f6989ca006c4a92090e80d5cbb2d6087add2462` |
| `fc-extension.log` | EXIT 0, pełny ślad sondy uzupełniającej | `4587879e7bd299657747ccc0e3817ee61d139a6d5a4a70155cc42f4b3ad673ed` |

## Rust i granica wniosku

Na bazie dispatchu odczytałem `playable.rs:365–388,596–604,1214–1222,1754–1818,2020–2025,2053–2129`, `types.rs:327–372`, `save_load.rs:193–216,732–773,1438–1443,1518`, `zapis_loader.rs:43–48`, `state.rs:1325–1335`, `turn_war_inputs.rs:218–238`, `city_capture_apply.rs:1454,1558,1614,1897,1906,1929` oraz `order_effects_lane.rs:298–306,548–553`. `PlayableCity` ma serde z `population` i `culture` w ciele Rust. Domyślne wartości dotyczą brakujących pól. Projekcja `CityDto` zachowuje całkowitą populację i własną walidację, a widoczność i wejście siły/presji otrzymują konwersję obecnych liczb z `u32` na `f64`. Wzrost i rzeczywista akumulacja kultury `OrderLaneCity.kultura: f64` istnieją w oddzielnej warstwie ekonomii. `PlayableGame::advance_turn` w fazie Economy wywołuje tyk oblężenia. W `engine/src` ścieżka `run_economy_tick_for_game` i wariantu `with_food` kończy się na definicjach i ich wzajemnej delegacji. Produkcyjne wpięcie #304 pozostaje otwarte.

D2 wymaga odrębnego rozliczenia ułamka powstającego w zwykłej kulturze oraz zgodności dla ułamkowej populacji przychodzącej z tolerowanego zapisu WEB. Odczyt serde w Rust jest wnioskiem statycznym. Zmiana typu wymagałaby oceny zgodności zapisu, semantyki porównań istniejących struktur z `Eq`, normalizacji i zastosowań DTO. Wybór typu i reprezentacji, migracja oraz wdrożenie są poza tym rozpoznaniem.

**Werdykt Final Control** · lista zarzutów pusta. Wszystkie kryteria rozpoznania spełnione. Stan źródeł, `main`, `gra/` i refs bez zmian. Bez Cargo i publikacji.
