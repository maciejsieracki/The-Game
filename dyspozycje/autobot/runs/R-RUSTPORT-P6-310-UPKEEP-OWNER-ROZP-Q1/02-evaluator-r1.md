# #310 D6 · Evaluator r1/5

**Temat** — R-RUSTPORT-P6-310-UPKEEP-OWNER-ROZP-Q1. **Cel** — zmierzony kontrakt trudności utrzymania per właściciel przed wdrożeniem #310 i podpięciem #304. Dispatch fe26db9a2c7dcc67094c39015fde8cb383c6816c. Raport Operatora 5727d001e2fd62716a84c7937e6abe149980e08a. Baza Rust 98136c80b643fb256f6fa012386961586722b147. Pin WEB 07d2fbd72f758705f8e1d59cc4968027ffbafe75.

**Wynik oceny** — PASS w zakresie rozpoznania. Lista zarzutów §3c jest pusta. Następny etap to niezależny Final Control. Wynik nie świadczy o wdrożeniu #310 ani #304.

## Niezależny pomiar

Pobrałem skrypt z obiektu Git 5727d001e i wykonałem w osobnym katalogu przy Node 24.22.3 i TypeScript 5.9.3. SHA-256 skryptu 58c99d247ee8cb88552154e45aeea5c0a698d85b9f882e21ea0bbe23752d2568. Odczyt pinu obejmuje 110 blobów, a uporządkowany skrót źródeł jest zgodny z raportem: 68f6c1f408480a65d29383eb3365e89c2ca5bafc539bc8d0b4da4d68dc3a978a. Potwierdziłem właściwe argumenty 4 (_menuDifficulty) i 27 (effectiveGameDifficultyForOwner) wywołania advanceCityEconomy w main.ts:38356–38394.

| Menu → PM | Poziomy gracz/pełne AI/PM | Utrzymanie Pieniądz z fallbacku | Po pominięciu argumentu 27 | Żywność obozującego Wojownika |
| --- | --- | --- | --- | --- |
| easy → hard | easy, easy, hard | 4 / 4 / 8 | 4 / 4 / 4 | 1,52 / 1,52 / 1,24 |
| hard → normal | hard, hard, normal | 8 / 8 / 4 | 8 / 8 / 8 | 1,24 / 1,24 / 2 |
| normal → normal | normal, normal, normal | 4 / 4 / 4 | 4 / 4 / 4 | 2 / 2 / 2 |
| hard → easy (legacy) | hard, hard, easy | 8 / 8 / 4 | 8 / 8 / 8 | 1,24 / 1,24 / 1,52 |

Czysty przebieg EXIT 0, SHA-256 eval-clean.log ccdb5fbe89f8b06b950eeef1cf2c2b77d1ed64f2f63776f5ecc42741c1822c2c. Zamiana wyłącznie _menuCityStateDifficulty na _menuDifficulty w selektorze z main.ts zwraca przy easy → hard [4,4,4] zamiast [4,4,8]. EXIT 1 pochodzi z porównania wyniku advanceCityEconomy, nie z asercji składu argumentów ani samego selektora. SHA-256 eval-mutant.log 23319ed4b4c60af0c93593b0e07d31a21d898e61146d0f27e9ccd224e36c8524.

Osobna próba po odczycie tych samych deklaracji pinu i zachowaniu rzeczywistej funkcji wykazała jednoczesny fallback dla nieprawidłowego override oraz jawnie pustej listy właścicieli PM. Przy menu hard i mieście z właściwą flagą odtworzono [7], PM easy, osobną oś wobec gracza hard i poziomy hard/hard/easy. Przy niepustej zapisanej liście [2] i tej samej fladze miasta właściciela 7 kod użył [2], bez domieszywania 7. Potwierdziłem odczytem newGameParamsForLoad w main.ts:44709–44759, że snapshot bez poprawnych parametrów i bez seed zwraca null, a bez parametrów z seed wybiera Normalny. W osobnej obserwacji nie uruchamiałem pełnego odbudowania mapy ani linii zależnych od presetu mapy.

Dodatkowo wykonałem dokładne funkcje upkeep z pinu dla całego katalogu: 75 typów jednostek ma wpis ceny Pieniądza w zbudowanej tabeli, a wszystkie 44 budynki mają skończone utrzymanie. Dla każdej jednostki i budynku (budynki poziom 1 i 2) Pieniądz jest identyczny między easy, normal i hard. Współczynnik budynkowego utrzymania surowcowego wynosi 1/1/1. Obie stawki domyślne to 1/1/2. Różnica w advanceCityEconomy korzysta więc z rzeczywistych wartości pinu dla sytuacji fallbacku, z celowo nieznanym typem. Mierzalna różnica dla rzeczywistego katalogowego Wojownika dotyczy żywności i pochodzi z odrębnego advanceEmpireFood. SHA-256 eval-legacy-catalog.log 89a90bac64036f4dbbc4779c83c2245a682c017a6571248452c46a6f209f2129 i skryptu eval-extra-d6.cjs 6dc4bb48c258cedfc065232cb427188c1adecd4e349b2c596e5add3505e183d4.

## Rozdzielenie konsumentów

- advanceCityEconomy używa poziomu właściciela do bilansu kosztów budynków/jednostek oraz odczytu współczynnika surowców budynków (turn-economy.ts:2434–2454,3011–3026). Fallback starszego wołającego bez argumentu 27 to menu. Wpisy poziomu ładują się raz dla menu, a poza nim są zapamiętywane per poziom. Surowce jednostek w :3027–3034 pochodzą z rekordu jednostki, bez selektora.
- Główne parametry miasta, Praca od ulepszeń, parametry magazynu/racji i bazowe przepustowości receptur pozostają na poziomie menu (:2402–2404,2430,2455–2468). Manpower używa menu w :3037–3043. Osobne wyprowadzenie epoki właściciela może dalej skalować wartości.
- Żywność wojska korzysta z osobnego setArmyFoodUpkeepResolver (main.ts:9573–9581), a nie z argumentu 27. militaryFoodConsumptionWithSpichlerz przekazuje wybrany UpkeepParams do unitFoodPerTurn (turn-economy.ts:1380–1420). Produkcyjnie ta sama funkcja zasila auto-racje (main.ts:38480–38500) i późniejsze advanceEmpireFood (main.ts:38569–38572; empire-food.ts:277–278). Ten odczyt nie zmienia globalnego poziomu magazynów i racji.

## Rust na bazie wskazanej w dispatchu

Potwierdziłem odczytem 98136c80b6, że PlayableAdvancedParams.city_state_difficulty_override już istnieje i ma domyślne None (playable.rs:94–110). StartGameParams zachowuje difficulty oraz advanced, a PlayableState.params przechodzi w ciele playable przez produkcyjny save/load (:119–144,597–603,2076–2089,2113–2129). Pole jest przechowywane, ale brak konsumenta ekonomicznego odczytującego je jako odpowiednik reguły pinu. Brak także PlayableCity.startCityState (:367–382). typ_city_copy_owners jest wynikiem osobnego build_cluster_start_plan (start_position.rs:122,302,510). W źródłach silnika grep nazwy wywołania znalazł definicję. Brak kwalifikowanego producenta tej listy z żywej sesji.

GameEconomyContext.difficulty trafia do AdvanceCityEconomyInput.difficulty (turn_economy_wire.rs:180–211,352–365). Pojedyncze ładowanie w turn_economy_upkeep.rs:149–173 tworzy wspólne parametry utrzymania i współczynnika budynków, używane dla wszystkich właścicieli przez compute_owner_upkeep (turn_economy_tick.rs:218–248,270–289). EmpireFoodWireInput.typ_city_copy_owners i EmpireFoodBlockCtx.typ_city_copy_owners już rozpoznają istniejący zbiór jako wejście, ale przepięcie w turn_economy_wire.rs:420–432 nadal podaje ctx.difficulty globalnie. turn_economy_empirefood.rs:220–228,291–299,473–486 ładuje jeden poziom dla kosztu wojska. Użycie członkostwa w :327 dotyczy automatycznego podnoszenia racji. D6 wymaga osobnego podania poziomu dla wspomnianych konsumentów, z menu jako fallbackiem dla istniejących wywołujących.

Sprawdziłem niezależnie brak produkcyjnego wołania run_economy_tick_for_game oraz wariantu with_food poza delegacją wewnętrzną w turn_economy_wire.rs:234–253 i testami. PlayableGame::advance_turn wykonuje dyplomację, a w fazie Economy w istniejącym kodzie tyk oblężenia (playable.rs:1754–1815). Potrzebne wejścia to znormalizowane menu, wyprowadzony poziom PM i rzeczywiste członkostwo po inicjalizacji/odtworzeniu świata. Rozpoznanie niczego nie dopina.

## Kryteria i granice

Commit Operatora dodaje wyłącznie własny raport, skrypt i dwa logi w katalogu runu. Osobne późniejsze dokumenty #420 na tej gałęzi nie należą do tego commita. Git diff --check EXIT 0. Żadnej zmiany gra/, silnika, locków, workflow, sekretów, wydania ani gałęzi main. Wykonano Node bez Cargo. Kontrola zakresu, nietautologiczności, funkcji produkcyjnej, granicy save/load, rzeczywistych wejść Rust i jawnych niemierzonych przypadków spełnia dispatch. Rozpoznanie jest gotowe do Final Control bez Obrony.
