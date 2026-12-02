# #310 D5 · Evaluator r1/5 · epoka i technologie właściciela

Dispatch `46dbace35550f00b750328376f197a2a6101f0f7`, Operator `47872fe2776e99659fd0db26314a19d59c97f3bd`. Pin WEB `07d2fbd72f758705f8e1d59cc4968027ffbafe75`, drzewo `gra` `fc04ed4b1b54ce6e6fc388acb0c68a022885a760`. Baza Rust `dc287e5411a1547a474e63bb9e00416fd304275d`, drzewo silnika `910b87341b37115b2548be56a883891b82bb26e2`.

## Lista zarzutów

Pusta. Rozpoznanie spełnia kryteria dispatchu i przechodzi do niezależnego Final Control według §3c.

## Powtórzenie producentów, zapisu i konsumenta WEB

Zweryfikowałem SHA pełnej sondy dostępnej w lokalnym katalogu Operatora i wykonałem ją w osobnym katalogu. Z opublikowanego commita pobrałem trzy logi do porównania. Wszystkie trzy świeże wyniki są z nimi bajtowo identyczne. Node v24.22.3 i TypeScript 5.9.3 wykonały pomiar ze 126 źródeł pinu o sumie wejść `d1f4f730330f13f5b9b8199cfb2bc1502173564f74a0f7f544a4b72dd7443d17`.

Użyte instrukcje startu dla człowieka i całe `setupAiOwnerEpoch` dla major AI dały obu Kamień i puste zbiory badań. Przypięty `addOwnerResearchedTechs` przyjął kontrolowane komplety technologii oraz kalkulator postępu dostał wymagany cud Egiptu. Gettery zachowały start 1 i zwróciły bieżące epoki 3/2 oraz 24/12 technologii, z Walutą wyłącznie po stronie człowieka. Obliczenie awansu major civ używa kompletu technologii bieżącej epoki i przypisanego cudu, jeśli istnieje. Wykonano wycinki przypisań epoki. Konsumpcję nauki, zdarzenie budowy cudu i skutki uboczne awansu odczytano ze źródła. `main.ts:2402–2422,2449–2463,2522–2532,2582–2587,34917–34981,44368,44448–44449,44933`, `owner-epoch.ts:48–126`.

Przypięty snapshot rozdziela `meta.newGameParams.epochId`, ludzkie `gracze[].era/zbadane`, `meta.ownerEraByOwner`, `meta.ownerStartEraByOwner` oraz `aiResearchDone`. Rzeczywisty parser i wycinek restore przywróciły miasta, budynki, graczy, badania AI i oba rodzaje epoki AI. Wyliczenie po odtworzeniu skorygowało zaniżoną zapisaną epokę AI z 1 na 2 przy zachowanych badaniach i cudzie. Wersja legacy bez map i badań AI przy zachowanym `kamien` dała AI (1, pusty zbiór), tak samo jak odczyt nieznanego właściciela w tym świecie. Prawdziwy start w Brązie tworzy epokę 2 i przyznaje badania wcześniejszej epoki, które same nie powodują awansu. Gdy brakuje zapisanych parametrów kreatora, `newGameParamsForLoad` może odtworzyć identyfikator epoki z rekordu podstawowego fotela. `loadStartEra` przy braku poprawnego identyfikatora zwraca `player.era`. Oba przypadki zweryfikowałem statycznie. Wykonanie restore kończy się na wybranych polach i pętli przeliczenia epok AI z pełnym rosterem. `main.ts:37179–37260,37438–37449,44709–44736,46290–46468,46764–46818`, `save.ts:533–536,679–743`.

Właściwy konsument to `advanceCityEconomy` z dwoma resolverami właściciela używanymi w przebiegu `main.ts:38356–38360`. Bieżąca epoka zmienia koszt wyżywienia, a tech właściciela otwiera Mennicę przy takim samym wejściowym złocie i budynku. Kontrolowany callback dostępności sprawdza istniejący zapas obu ownerów. Produkcyjny tyk rzeczywiście odejmuje złoto i zmienia Pieniądz brutto. Pełny tor handlu i budowy Mennicy pozostawał poza próbą. `turn-economy.ts:1669–1691,1887–1901,2684–2698,2736–2737,2758–2765`, `economy.ts:961–968`.

| Wariant po odtworzeniu | Epoki gracz/AI | Koszt racji | Złoto po tyku | Pieniądz brutto | Kod |
| --- | --- | --- | --- | --- | --- |
| Przypięta sonda | 3/2 | 48/36 | 3/4 | 13/6 | 0 |
| Callback epoki zwraca start | 1/1 | 24/24 | 3/4 | 10/6 | 1 |
| Callback technologii zawsze zwraca zbiór gracza | 3/2 | 48/36 | 3/3 | 13/10 | 1 |

## Własny brzeg

Na przypiętym starcie w Brązie obaj właściciele zaczęli z tymi samymi 12 badaniami Kamienia. Rzeczywisty helper dodawania badań dostał samą Walutę dla AI. Obie epoki pozostały 2, koszt racji 36/36. Przy wspólnym wejściu złota 4/4 Mennica zużyła 1 wyłącznie u AI, co dało 4/3 i Pieniądz brutto 6/10. Przypięty zapis i fragment odtworzenia zostawiły te wyniki bez zmian. Ręczne podwyższenie zapisanej bieżącej epoki AI do 3 zostało zauważone przed kalkulatorem restore i skorygowane do 2 przez ten sam kalkulator. Ponowny tyk odtworzył identyczny wynik obu miast. To pokazuje, że zbiór owner tech wpływa na tyk nawet przy identycznym starcie, obecnej epoce i zapasie.

## Rust i granice

- `SaveSnapshot` ładuje mapę z `meta.ownerEraByOwner` oraz `gracze[].era`, z pierwszeństwem wpisów ludzi. Reguły migracji limitu wodzów i stosów konsumują mapę podczas `migrate_on_load`. Brak wpisu daje fallback z `meta.newGameParams.epochId`, a brak poprawnego ID daje 1. WEB w odpowiednim odczycie `loadStartEra` wykorzystuje epokę gracza. Klon `playable.state` w `from_save_snapshot` nie dostaje mapy użytej przez migrację. `save_load.rs:423–444,797–830,875–882,924–934,1499–1506`, `zapis_loader.rs:43–48`, `playable.rs:2112–2129`.
- `owner_era_facts` tworzy fakty z epoki `state.params` i listy foteli. Człowiek ma `DerivedFromStartEra`, AI przy pustej mapie ma `FallbackGameStartEra`. `Tracked` jest dostępne w helperze dla dostarczonych faktów. Produkcyjny odczyt trafia do wejść Diplomacy, widoków miasta i cudów oraz ścieżki szturmu. `turn_war_epoch.rs:85–147`, `turn_war_inputs.rs:566–573,778–823`, `playable.rs:1782,1862–1874`, `city_view.rs:437`, `overlays_view.rs:989–992`, `siege_battle_apply.rs:911–912`.
- `PlayableStores.researched_techs_by_owner` jest serializowany w ciele sesji i jest domyślnie pusty przy nowej sesji. Konsumenci to siła, wejścia budowlane i zdobycie. Po zdobyciu stolicy i eliminacji właściciela brakujące u zwycięzcy technologie są rzeczywiście dodawane przez `StateAccess`. Zwykła ścieżka badania, grant startowych technologii i aktualizacja bieżącej epoki ze zbioru pozostają niepodłączone w odczytanej produkcyjnej sesji. Helper przyznawania technologii z koszyka istnieje osobno w `BasketTransferContext`. Odczyt nie wykazał mostu do `PlayableStores`. `playable.rs:789–807,1254,2053–2089`, `turn_war_inputs.rs:315–326`, `render_frame.rs:1514–1517`, `city_capture_apply.rs:605–619,742`, `siege_capital_plunder.rs:319–347`, `diplomacy.rs:2344–2431`, `diplomacy_basket.rs:99`.
- Domenowy `run_economy_tick_for_game` przyjmuje oddzielne resolvery owner era i owner tech. Pętla odczytuje je dla epoki, kosztu racji i bramki technologii. W tej bazie `PlayableGame::advance_turn` w fazie Economy uruchamia tyk oblężenia. Wyszukanie wywołań wrappera wykazało definicje i przekazanie wewnętrzne do `with_food`. Pozostaje to odczyt źródłowy, bez uruchomienia Cargo, pełnego przeglądarkowego save/load i rozstrzygania formatu lub #304. `turn_economy_wire.rs:207–209,234–247,357–360`, `turn_economy_loop.rs:644–649,769–776`, `playable.rs:1789–1800`.

## Dowody

| Artefakt | SHA-256 |
| --- | --- |
| Lokalna pełna sonda Operatora `probe-d5.cjs` | `4b3104fede9a07bbfaade1b4e9586a5bb98a884456cfb1244f72c45f9956be07` |
| `eval-d5-clean.log` | `4864a4e7ebda90f08abd4efed60091ce4d12e54897be8e3931ba6fa69115574b` |
| `eval-d5-mutant-era.log` | `7b142e22dba51b51e448c80e010ddc87ac302330d0277d038865cfa3154c876e` |
| `eval-d5-mutant-tech.log` | `332f5c98f38883ab227d8912a997f899cf11f9e7fb6a1476f6fca784aec65f82` |
| `eval-d5-edge-append.cjs` | `0e00416bb159e4df4c1eedcc1fda60b919e656890a1c77788c1407a57fed0ce9` |
| `eval-d5-edge.log` | `953218955e861db4f857fcdcabcede7df4003e613a6f2c924db7445ece281b8a` |

```sh
export TYPESCRIPT_JS=/ścieżka/typescript/lib/typescript.js
export GIT_NO_LAZY_FETCH=1
node probe-d5.cjs /ścieżka/The-Game
node probe-d5.cjs /ścieżka/The-Game --mutant-start-era
node probe-d5.cjs /ścieżka/The-Game --mutant-share-tech
cat probe-d5.cjs eval-d5-edge-append.cjs > /tmp/eval-d5-edge-probe.cjs
node /tmp/eval-d5-edge-probe.cjs /ścieżka/The-Game
```
