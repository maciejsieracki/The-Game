# #310 D2 · Evaluator r1/5 · populacja, skumulowana kultura i liczby w zapisie

Dispatch `5def218b78fd8bf47451b1f7fa39f24c2c9f017b`. Operator `5ccbb83366fc515dda759325b49f586a8dab6312`. WEB `07d2fbd72f758705f8e1d59cc4968027ffbafe75`, drzewo `gra` `fc04ed4b1b54ce6e6fc388acb0c68a022885a760`. Rust `b6f6a999bd1983dd638644f68e1479c56cbb9539`, drzewo `rust-port/engine/src` `910b87341b37115b2548be56a883891b82bb26e2`. W obrębie tematu commit Operatora dodaje raport, sondę i trzy logi w katalogu dispatchu. Odtworzenie wykonałem w osobnym katalogu roboczym bez Cargo i bez zmian w repozytorium lub refs.

## Lista zarzutów

Pusta. Dowód rozpoznania spełnia kryteria dispatchu. Następny etap według §3c to niezależny Final Control.

## Odtworzenie z pinu WEB

Pobrałem `probe-d2.cjs` bezpośrednio z commita Operatora i uruchomiłem oddzielnie clean oraz mutanta. Node v24.22.3 i TypeScript 5.9.3 odtworzyły odczyt 129 źródeł z sumą `07e5bff13dba52b6b3754d26adefd678cdcbdcac6264547995bffaaab2d93081`. Kody wyjścia to 0 i 1. Linie sondy zgadzają się z opublikowanymi logami. Operator dołączył osobną ostatnią linię z kodem wyjścia.

Miasto Greków z przypiętą Stellą dostaje z `advanceCityEconomy` 1 kultury w paśmie `spokoj` albo 0.9 w paśmie `niepokoj`. Kontrolowane wejście Szczęścia i Prawa przechodzi przez przypięte obliczenie Porządku. Wartość 35 trafia do pasma `niepokoj` z technicznym tierem `neutral`. Dane `normal` i rzeczywista aplikacja mnożnika plonu już po podłogowaniu plonu dają 0.9. Wartość `kultura_naplyw_proc` wynosi 0 we wszystkich 15 przypiętych wierszach cywilizacji. `cultureAccrualWithModifier` zachowuje 0.9, a `accumulateCulture` dopisuje je do 99. Potwierdza to źródło ułamka w zwykłym tyku miasta na tych danych. Ślad prowadzi przez `turn-economy.ts:181–188,2751–2757`, `main.ts:38356–38359,39263,39296–39305,39459–39530,39640–39642` i `culture-religion.ts:340–370`.

Snapshot używa `cities.slice()` z `main.ts:37238`. `serializeGame`, `deserializeGame` i fragment `restoreGameFromSave` wraz z `ensureCitySaveDefaults` zachowują `cities[0].kultura = 99.9`. Po kolejnym tyku ten sam odczyt wiersza panelu `getCultureState` zwraca dodatkowy pierścień 1 przy `100.80000000000001`. Mutacja `Math.trunc(city.kultura)` przed snapshotem daje po odczycie 99 i po następnym tyku 99.9, więc panel zwraca 0 i sonda kończy się `CULTURE-PARITY-FAIL`. Przypięte fragmenty wykonują cykl pól miasta przez JSON i pętlę odtwarzania z `main.ts:46290–46336`. Pełna sesja przeglądarkowa i pozostałe etapy restore były poza realizacją.

## Własne próby brzegowe

Rozszerzyłem sondę o dosłowne `visibleDiskKeys` i `ownPlayerVisibleHexes` z `main.ts:12951–12982`. Miasto jest jedynym źródłem widoczności. Przypięte `citySightRadius` i `computeVisibleAt` obejmują heks `8,3` w każdym wariancie. Przy starcie od 99 spokój daje dokładnie 100 i odsłania istniejący heks `9,3` na dystansie 6. Niepokój daje 99.9 i heks pozostaje w mgle. W obu przypadkach kontrolne pole `kulturaSkumulowana = 999` pozostaje bez wpływu, bo kod czyta żywe `city.kultura`. Po zapisie, odtworzeniu i drugim tyku clean odsłania `9,3`, a mutant pozostawia ten heks w mgle. Osobny produkcyjny test praw terytorialnych `isInTerritory` zwraca dla tego heksu `false` we wszystkich czterech wariantach. Pomiary pokazują pierścień panelu i powiększenie widoczności. Przypięta reguła własności w `map/territory.ts:89–109` ustala promień miasta z populacji. Funkcje widoczności są w `game/okolica.ts:44–60` i `game/visibility.ts:64–79`.

W przebiegach z całkowitym wejściem trzy drogi założenia miasta dały 1, nakarmione miasto przeszło `3 → 3` z buforem 0.225 oraz `3 → 4` po przekroczeniu progu. Głód dał `4 → 3`, a przejęcie i odbicie `10 → 9 → 9` z osobnym minimum `1 → 1`. Zmierzona pętla populacji przechowuje ułamkowy przyrost w `wzrostUlamkowy`, a dług głodu ma osobne pole. Ręcznie podana populacja 3.5 w minimalnym rekordzie akceptowanej wersji 3 przeszła przez parser, przywrócenie i ponowny zapis. To osobne, kontrolowane wejście. Własna próba po odczycie tego rekordu, z kontrolowanym wierszem żywności i realnymi `advanceEmpireFood` oraz `applyPostCentralPopulationGrowth`, dała `3.5 → 4.5` przy pełnym żywieniu z buforem 0.99 i `3.5 → 2.5` przy niedopłacie. Aktywne ścieżki dokładają lub odejmują całe jednostki i mogą zachować wcześniej podany ułamek. Źródło reguł to `population-growth-v85.ts:306–342,368–394,559–577`. Próby nie obejmowały pełnej tury świata po odczycie, kapitulacji, rekrutacji, migracji buntu ani przekroju ustawień trudności.

## Rust i granica wniosku

Statycznie `PlayableCity.population: u32` ma wartość domyślną 1, a `PlayableCity.culture: u32` domyślnie 0. Producent nowej sesji ustawia te same wartości. Projekcja `CityDto` trzyma dodatkowo własne `population: u32` z walidacją minimum 1. `PlayableGame::save_snapshot` zapisuje osobne ciało `playable.state.cities`. Wczytanie idzie przez `load_save_snapshot`, `RawSnapshot` i `SnapshotWire` do typowanego `SavedPlayableSession` przed `migrate_on_load`. W znanym polu ciała Rust wartość ułamkowa jest błędem typu serde przed migracją. Domyślne wartości dotyczą brakujących pól. JSON WEB z tablicą `cities` był sprawdzany własnym parserem WEB. Zmiana typu w ciele Rust pociąga za sobą sprawdzenie zgodności zapisu, ścieżek normalizacji i równości, bo `PlayableCity`, `PlayableState` i `SavedPlayableSession` dziś mają `Eq`, a prosty `f64` go nie zapewnia.

Odczyt w Rust prowadzi z `culture` do widoczności i wejścia siły/presji, z konwersją w istniejących odbiorcach do `f64`. Po stronie producentów `OrderLaneCity.kultura: f64` działa w odrębnym kroku ekonomii. W bazie dispatchu `PlayableGame::advance_turn` na fazie Economy wywołuje turę oblężenia. Zwykła akumulacja kultury i wzrost miast pozostają poza tym wywołaniem. Odnośniki źródłowe w `rust-port/engine/src/domain` to `playable.rs:365–388,596–604,1214–1222,1754–1818,2020–2025,2053–2129`, `types.rs:327–372`, `save_load.rs:193–216,732–773,1438–1443`, `zapis_loader.rs:43–48`, `state.rs:1325–1335`, `turn_war_inputs.rs:218–238` oraz `order_effects_lane.rs:298–306,548–553`. Wniosek D2 rozdziela zachowanie ułamka w produkowanej kulturze od tolerancji ułamkowego wejścia populacji. Test Rust, decyzja o typach, migracja formatu i podpięcie ekonomii zostają poza rozpoznaniem.

## Dowody

| Artefakt | SHA-256 |
| --- | --- |
| `probe-d2.cjs` pobrany z Operatora | `ba5cd051a89128553ad9eddfbc8760b12eada29ebf358b76c69e320662e8888f` |
| `eval-d2-clean.log` · exit 0 | `edf60d06c342a3c491a21cb0abbbb12a71365855347746deabf35c0754446db0` |
| `eval-d2-mutant.log` · exit 1 | `cba4e8406c6ea1a237a81c8d9cd3b4d72172725d446b644fd9373852d8efc46a` |
| `eval-d2-edge-append.cjs` | `ed9f626996cef97d5617692e9ed8cbb384a3ec2229d8c42400d44e01f5fc2116` |
| `eval-d2-edge-clean.log` · exit 0 | `ae265f5447e2987a554969c37b58112bef53223d6bc3f0a5afb8fdeb990d4349` |
| `eval-d2-edge-mutant.log` · exit 1 | `e373d854b55afa8e6ccaaa28f62e187a745719e0feb6fe4891181946b644becf` |

Procedura powtórzenia wykorzystuje już opublikowane źródło sondy i materiał rozszerzenia.

```sh
export TYPESCRIPT_JS=/ścieżka/typescript/lib/typescript.js
export GIT_NO_LAZY_FETCH=1
node probe-d2.cjs /ścieżka/The-Game
node probe-d2.cjs /ścieżka/The-Game --mutant-truncate-culture
cat probe-d2.cjs eval-d2-edge-append.cjs > /tmp/eval-d2-edge-probe.cjs
node /tmp/eval-d2-edge-probe.cjs /ścieżka/The-Game
node /tmp/eval-d2-edge-probe.cjs /ścieżka/The-Game --mutant-truncate-culture
```
