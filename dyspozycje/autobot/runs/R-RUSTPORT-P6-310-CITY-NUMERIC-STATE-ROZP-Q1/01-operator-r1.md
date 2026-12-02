# #310 D2 · Operator r1/5 · populacja, skumulowana kultura i liczby w zapisie

Rozpoznanie wykonane, gotowe do niezależnego Evaluatora. Dispatch `5def218b78fd8bf47451b1f7fa39f24c2c9f017b`. Pin WEB `07d2fbd72f758705f8e1d59cc4968027ffbafe75`, drzewo `gra` `fc04ed4b1b54ce6e6fc388acb0c68a022885a760`. Baza Rust `b6f6a999bd1983dd638644f68e1479c56cbb9539`, drzewo `rust-port/engine/src` `910b87341b37115b2548be56a883891b82bb26e2`. Sonda Node v24.22.3 i TypeScript 5.9.3 wykonała 129 plików wejścia lub odczytów źródeł z pinu. Uporządkowana suma źródeł `07e5bff13dba52b6b3754d26adefd678cdcbdcac6264547995bffaaab2d93081`. Rozpoznanie bez Cargo i bez zmian źródeł.

## Kultura na pinie

W istniejącej ścieżce WEB ułamek skumulowanej kultury powstaje w zwykłym tyku miasta. Sonda założyła miasto Greków z przypiętą Stellą dającą `1` kultury i ustawiła skumulowaną wartość początkową na `99`, tuż poniżej rzeczywistego progu. Poprzedni Porządek zasiliły kontrolowane wartości procentowe Szczęścia i Prawa. Przypięty `computeOrderPctBreakdown` dał dla 75 pasmo `spokoj`, a dla 35 pasmo `niepokoj` z technicznym tierem `neutral`. `orderEffectsWithCivMatrix` i `orderEffectsToYieldMults` przekazały `0.9` z ustawienia normal dla pasma `niepokoj`. Neutralna kontrola `spokoj` dała przyrost `1`. Są to dwa pełne wywołania tego samego przypiętego `advanceCityEconomy`.

Dane z `civ-matrix.json` dają dla wszystkich 15 cywilizacji `kultura_naplyw_proc = 0`. Zwykła ekonomia najpierw podłoguje plon w `economy.ts:1037–1039`, później `applyOrderYieldMults` mnoży go po tej operacji (`turn-economy.ts:181–188,2751–2757`). `society-breakdown.ts:1039–1060` klasyfikuje wartość procentową, a `:938–964` przekazuje karę z `society-params.json:730–735`. W żywym `main.ts:39459–39530,39640–39642` kolejna tura dostaje mapę mnożników Porządku, której `:38356–38359` używa w ekonomii. W sondzie ten przypięty pipeline wyprodukował rzeczywiste `econTick.kultura = 0.9`. Oryginalne instrukcje `main.ts:39263,39296–39305` uruchomiły `cultureAccrualWithModifier` z modyfikatorem `0` i uzyskały `0.9`, po czym `accumulateCulture` dopisał je do `99` i zapisał `99.9` jako `city.kultura` (`culture-religion.ts:340–370`).

Snapshot użył dosłownego `cities: cities.slice()` z `main.ts:37238`. Przypięte `serializeGame` i `deserializeGame` (`save.ts:533–536,679–730`) i dosłowna pętla przywrócenia miast `main.ts:46290–46336` z prawdziwym `ensureCitySaveDefaults` zachowały `cities[0].kultura = 99.9`. Kontrolnie w tym samym obiekcie opcjonalne `kulturaSkumulowana = 7.25` z typu `cities.ts:1008` również przeszło przez JSON. Akumulacja i czytany panel korzystają z odrębnego pola `kultura`. Po odczycie ponownie wykonany tyk dał `100.80000000000001`. Oryginalny odczyt `getCultureState` (`main.ts:8908–8916`) oraz funkcja `cityBorderRadius` (`culture-religion.ts:316–325`) wskazały 1 dodatkowy pierścień przy progu 100. Inny odczyt wartości `kultura` zasila presję kulturową (`main.ts:39360–39382`), tutaj ustaloną ze źródła.

| Wariant | Po 1. tyku | JSON i przywrócenie | Po 2. tyku | Promień panelu | Exit |
| --- | ---: | ---: | ---: | ---: | ---: |
| Przypięty | 99.9 | 99.9 | 100.80000000000001 | 1 | 0 |
| `Math.trunc(city.kultura)` przed snapshotem | 99.9 | 99 | 99.9 | 0 | 1 |

Mutacja dotyka wyłącznie wartości podanej do snapshotu w roboczej sondzie. Wszystkie funkcje i pola zachowują te same wejścia poza uciętą kulturą. Czerwony wynik to asercja `CULTURE-PARITY-FAIL` po rzeczywistym odczycie konsumenta.

## Populacja na pinie

| Uruchomiona ścieżka | Wynik |
| --- | --- |
| `foundCityAt`, `foundCity` osadnika i `foundCityFromVillage` | Każdy wariant ustawił `population = 1`. |
| `advanceEmpireFood` i `applyPostCentralPopulationGrowth`, żywność 10 przy koszcie 6 | `population` pozostało 3, a `wzrostUlamkowy` przeszedł z 0 do 0.225. |
| Ten sam zwykły wzrost z wcześniej nagromadzonym buforem 0.99 | `population` przeszło z 3 do 4, ułamek pozostał w `wzrostUlamkowy` jako 0.21500000000000008. |
| Niedofinansowany głód, żywność 0 przy koszcie 8, pusty magazyn | `population` przeszło z 4 do 3. |
| `applyCityCaptureAfterBattle`, świeże zdobycie, odbicie, miasto przy minimum | `10 → 9 → 9` przy właścicielach `1 → 0 → 1`, odrębne `1 → 1`. |
| Ręczny, starszy kształt poprawnego JSON w obsługiwanej wersji 3 | Podane `population: 3.5` przeszło przez parser, pętlę odtworzenia miast i ponowne zapis/odczyt jako 3.5. |

To są całkowite wyjścia zmierzonych zwykłych producentów z całkowitych wejść. `population-growth-v85.ts:306–342,368–394,559–577` odrębnie operuje na ułamkowym buforze i ułamkowym długu głodu, a właściwą populację zmienia skokami po `1`. Produkcyjne wywołanie `advanceEmpireFood` jest w `main.ts:38569`, a wywołanie używające jego wyniku do wzrostu w `:39930–39945`. Wejście ekonomii żywności w tej części sondy było kontrolowaną pozycją tyku. Założenie miasta jest w `cities.ts:1334–1393,1475–1495` i w wywołaniach `main.ts:11162,11286,11340,16478,42588`. `main.ts:36048–36082` woła `post-battle-map.ts:493–508`, a ono przypiętą regułę utraty z `cities.ts:1230–1252` z całkowitym kosztem i minimum 1. Odczyt źródła odnotował też całkowite `±1` migracji ludności przy buncie (`main.ts:39605–39612`) oraz odrębne callsite'y kapitulacji (`:17700,17800`) i rekrutacji (`:39811–39818`). Sonda ich nie uruchamiała.

Ręcznie podana wartość 3.5 jest dowodem tolerancji formatu WEB po przywróceniu tablicy miast. Odpowiada starszemu minimalnemu kształtowi rekordu bez późniejszych pól, przy najstarszej i bieżącej obsługiwanej wersji 3. Bramka `save.ts:704–716` odrzuca mniejsze wersje. Źródło typu `number` (`cities.ts:808`) dopuszcza oba rodzaje wartości. Zmierzone reguły zwykłego powiększania, głodu, zakładania i podboju uzasadniają osobną klasyfikację od tolerancji np. ręcznie zmienionego JSON.

## Rust na bazie wskazanej przez dispatch

Ślad jest statyczny. `playable.rs:365–388` deklaruje `PlayableCity.population: u32` z domyślną wartością 1 i `PlayableCity.culture: u32` z domyślną wartością 0, przy domyślnej deserializacji pól i formacie camelCase. `PlayableGame::new` (`:1214–1222`) produkuje te wartości. Szturm i kapitulacja liczą stratę, konwertują przez `as u32` i zapisują typowaną populację (`city_capture_apply.rs:1454,1558,1614,1897,1906,1929`).

`PlayableGame::save_snapshot` klonuje stan sesji do `SaveSnapshot.playable.state.cities` (`playable.rs:602,2053–2089`, `save_load.rs:193–216`). Oddzielna projekcja `CityDto::new` przekazuje populację (`playable.rs:2020–2025`). `PlayableGame::load_json` wywołuje `zapis_loader::load_save_snapshot`, który przez `serde_json::from_str::<RawSnapshot>` wczytuje `SnapshotWire` i dopiero potem wykonuje migracje (`zapis_loader.rs:43–48`, `save_load.rs:732,770–773,1438–1443,1518`). `from_save_snapshot` klonuje już wczytany `PlayableState` (`playable.rs:2112–2129`). Domyślne wartości obsługują brak pól. Z kontraktu zadeklarowanego `u32` wynika odrzucenie rzeczywistej liczby zmiennoprzecinkowej w znanym polu ciała Rust przed migracją. W tej rundzie nie uruchamiano Rust ani przenoszenia rekordów z formatu WEB do `playable.state`.

Kultura podawana jest z sesji do widoczności i wejścia presji (`state.rs:1325–1335`, `turn_war_inputs.rs:231–238`). Oba odczyty najpierw przekształcają całkowitą wartość w `f64`, zachowując istniejącą wartość. Populacja zasila projekcję DTO, widoczność, manpower i reguły zdobycia (`playable.rs:2023`, `state.rs:1333`, `turn_war_inputs.rs:218–229`, `city_capture_apply.rs:1542–1558`). Oddzielne ekonomiczne `OrderLaneCity.kultura: f64` i jego rzeczywiste sumowanie przyrostu są w `order_effects_lane.rs:298–306,503,548–553` oraz `order_effects_culture.rs:144–189`. Oddzielny krok wzrostu istnieje w `turn_economy_post.rs:321`. Z odczytu `PlayableGame::advance_turn` (`playable.rs:1754–1818`) wynika, że w badanej bazie faza Economy uruchamia tyk oblężenia. Ścieżki zwykłego wzrostu miast i akumulacji kultury z przytoczonych modułów ekonomii pozostają poza tym wywołaniem.

## Zakres rezultatu

`EKONOMIA-STAN-PLAN.md:119` traktował ułamki populacji i kultury razem. Pomiary uzasadniają odrębne wymagania. W polu żywej kultury utrata ułamka zmienia wynik zwykłego tyku po zapisie. W zwykłej populacji zmierzone ułamki są buforem, a 3.5 jest pokazanym osobno przypadkiem tolerowanego wejścia JSON. Decyzja o typach, migracji i obsłudze tego przypadku pozostaje poza rozpoznaniem.

Sonda wykonała funkcje domenowe WEB i dosłowne fragmenty AST pętli głównej dla pól. Poza wykonanym zakresem są pełna sesja przeglądarkowa, wyzwolenie wcześniejszej zmiany Szczęścia/Prawa przez UI, mapa i pełne odtworzenie pozostałych części zapisu, warianty innych poziomów trudności i cywilizacji, ekonomia całego świata, kapitulacja, rekrutacja, dalsza rozgrywka z załadowanym ręcznie ułamkiem populacji oraz test serde w Rust.

## Powtórzenie i sumy

```sh
export TYPESCRIPT_JS=/ścieżka/typescript/lib/typescript.js
export GIT_NO_LAZY_FETCH=1
node probe-d2.cjs /ścieżka/The-Game
node probe-d2.cjs /ścieżka/The-Game --mutant-truncate-culture
```

Sumy SHA-256 artefaktów pomiaru

- `probe-d2.cjs` · `ba5cd051a89128553ad9eddfbc8760b12eada29ebf358b76c69e320662e8888f`

- `d2-clean.log` · `69164370eeb6bfcb9be6a83f8e0fca7082f9639c5a09fa20d6d7766ac47622bc`

- `d2-mutant.log` · `fbf50d3cc0e61fc195503a8d51011653c3c0caf9fcd24c60a6dfafdf7ae20fdb`

- `d2-rust-readback.log` · `ad8ec714e853402ece09c7a4476126dd0a67bc0540629ffacc3035fda3b924cb`
