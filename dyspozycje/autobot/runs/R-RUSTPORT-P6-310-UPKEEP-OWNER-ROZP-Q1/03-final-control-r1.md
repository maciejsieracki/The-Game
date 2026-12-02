# #310 D6 · Final Control r1/5 · trudność utrzymania per właściciel

```text
STATUS: PASS
DOMAIN: INFORMATIONAL
TEMAT: R-RUSTPORT-P6-310-UPKEEP-OWNER-ROZP-Q1
RUNDY: 1/5
GOAL: Zmierzyć kontrakt pinu dla D6 i ustalić braki drogi produkcyjnej Rust.
ZMIANY/COMMIT: brak zmian kodu, niezależny raport i sonda Node w scratch
TESTY: czysty tyk 4 × 3 EXIT 0, mutant EXIT 1 na wyniku tyku, katalog i legacy EXIT 0
BLOKADY: brak dla rozpoznania. D6 produkcyjnie wymaga klasyfikacji PM i otwartego #304.
NASTĘPNY KROK: zapisać zamknięcie pomiaru D6 i dalsze zależności w kolejce Rust
```

Dispatch `fe26db9a2c7dcc67094c39015fde8cb383c6816c`, Operator `5727d001e2fd62716a84c7937e6abe149980e08a`, Evaluator `90f6f376da4985594a87999ad946d173ce4a46e8`. Baza Rust `98136c80b643fb256f6fa012386961586722b147`, WEB `07d2fbd72f758705f8e1d59cc4968027ffbafe75`. Obiekty weryfikowane bez zmian refów. Zdalny odczyt `rust-port/parity-v2` potwierdził bazę, `main` wskazał `a063997827f7bed2082529a408fa369f571c8442`. Commity rozpoznania zmieniają wyłącznie swój katalog dowodów. Lista zarzutów jest pusta, więc etap Obrony pominięto.

## Zakres rozstrzygnięcia

| Kryterium dispatchu | Wynik w Final Control |
| --- | --- |
| Źródła menu i PM, właściciel, starsza konfiguracja i odczyt | `main.ts:44361–44399` normalizuje menu i daje pierwszeństwo poprawnemu `advanced.cityStateDifficultyOverride`. Przy braku poprawnej wartości działa inwersja `easy→hard`, `normal→normal`, `hard→easy`. `main.ts:9557–9564` i `effective-difficulty-for-owner.ts:8–15` wybierają trudność według członkostwa w `typCityCopyOwners`. W produkcyjnym rozruchu, spawnie i eliminacji zbiór zmieniają `main.ts:10923,10943,11131–11137,35380–35395`. Zapis obejmuje `newGameParams` i listę PM. Loader używa niepustej listy z metadanych, pustą lub brakującą odtwarza z `startCityState` (`main.ts:46490–46501`). |
| Selekcja konsumentów względem menu | `main.ts:38356–38394` podaje menu jako argument 4 i rzeczywisty selektor jako argument 27. `turn-economy.ts:2434–2454,3011–3034` używa selektora dla Pieniądza budynków i jednostek oraz współczynnika surowców budynków. Przy braku argumentu 27 działają te same parametry z menu. Surowce jednostek pochodzą z rekordu jednostki. Parametry miasta, Praca od ulepszeń, parametry magazynów i racji, bazowe receptury oraz Manpower pozostają z menu (`:2402–2404,2430,2455–2468,3037–3043`). Żywność armii ma osobny resolver `main.ts:9573–9581`, wspólny dla kosztu wojska używanego przez auto-racje i końcowego `advanceEmpireFood`. |
| Stan Rust i brakujące dane | `PlayableAdvancedParams.city_state_difficulty_override` jest istniejącą opcją, a `PlayableState.params` przechodzi przez produkcyjny save/load. `build_cluster_start_plan` wylicza `typ_city_copy_owners` w odrębnym planie, ale `PlayableState` nie zapewnia produkcyjnego źródła tej klasyfikacji dla D6, a `PlayableCity` nie niesie `startCityState`. `GameEconomyContext.difficulty` przechodzi globalnie do `AdvanceCityEconomyInput` i `EmpireFoodBlockCtx` (`turn_economy_wire.rs:180–212,352–365,420–432`). Istniejące `typ_city_copy_owners` w wejściu bloku żywności służy dziś decyzji o podnoszeniu racji, a ścieżka kosztu wojska używa jednego wspólnego `UpkeepParams` (`turn_economy_empirefood.rs:220–228,291–299,327,473–486`). |
| Wykonanie przypiętych źródeł i czułość | Odtworzone cztery konfiguracje na pełnym `advanceCityEconomy` i `advanceEmpireFood`, każda z trzema właścicielami. Mutant podmienia wyłącznie trzeci argument selektora właściciela z PM na menu. Daje `4/4/4` zamiast `4/4/8` przy easy/hard i EXIT 1 na rzeczywistym wyniku tyku. Dodatkowy Node potwierdza legacy z seed i bez całego `newGameParams`, dwa odczyty kosztu armii i katalog pieniężny. |

## Wykonane próby

Node `24.22.3`, TypeScript `5.9.3`. Pobrany z właściwego obiektu Git `probe-d6.cjs` ma SHA-256 `58c99d247ee8cb88552154e45aeea5c0a698d85b9f882e21ea0bbe23752d2568`. Log czystej próby jest bajtowo zgodny z dowodem Operatora. Strażnik 110 źródeł importowanych przez tę próbę daje `68f6c1f408480a65d29383eb3365e89c2ca5bafc539bc8d0b4da4d68dc3a978a`. Wyniki `Pieniądz fallback` i `Żywność` w poniższej tabeli są wynikami tyku, w kolejności gracz, pełne AI, PM.

| Menu / PM | Pieniądz typu poza katalogiem | Żywność obozującego Wojownika na własnym terenie |
| --- | --- | --- |
| easy / hard, override | 4 / 4 / 8 | 1,52 / 1,52 / 1,24 |
| hard / normal, override | 8 / 8 / 4 | 1,24 / 1,24 / 2 |
| normal / normal, override równy | 4 / 4 / 4 | 2 / 2 / 2 |
| hard / easy, legacy bez override i listy | 8 / 8 / 4 | 1,24 / 1,24 / 1,52 |

Ponowienie próby katalogu z opublikowanego skryptu potwierdziło 75 typów jednostek i 44 budynki, ze skończonymi cenami. Wszystkie sprawdzone ceny Pieniądza są równe między `easy`, `normal` i `hard`, dla budynków na poziomach 1 i 2. Stawki domyślne budynków i jednostek wynoszą `1/1/2`, a współczynnik surowców budynków `1/1/1`. Różnica Pieniądza w tabeli stosuje realny fallback katalogowy dla celowo nieznanego typu. `Wojownik` ma Pieniądz `4/4/4` i mierzalną różnicę w żywności.

Oryginalna sonda uzupełniająca wykonuje wydobyte z pinu `newGameParamsForLoad` z przypiętymi zależnościami jakości mapy i domyślnych parametrów. Legacy z seed `12`, bez `newGameParams` i z niepustym stanem `gracze` odtworzył `Normalny`, seed `12` i epokę `braz`. Pusta lista PM przy fladze miasta odbudowała `[7]`. Odtworzony selektor dał `normal/normal/normal`. Zapis z zachowanymi parametrami i bez własnego seed użył bieżącego seed `99`. Brak parametrów i seed dał `null`. Pusta lista z nieprawidłowym override oraz pierwszeństwo niepustej listy przy odmiennych flagach miast są niezależnie odtworzone w próbie katalogowej.

Przy easy/hard dodatkowa sonda wykonała rzeczywiste `militaryFoodConsumptionWithSpichlerz` bezpośrednio i przez pełne `advanceEmpireFood`. Oba wyniki to `[1.52,1.52,1.24]`. Po odłączeniu osobnego resolvera armii oba dały `[1.52,1.52,1.52]` z fallbacku menu. Produkcyjne użycie bezpośredniego wyniku przez auto-racje potwierdza odczyt `main.ts:38480–38500`. Końcowy tyk używa tej samej funkcji przez `main.ts:38569–38572` i `empire-food.ts:277–278`. Uruchomiono bezpośrednie obliczenie kosztu i końcowy tyk, pełny proces automatycznej zmiany populacyjnych racji oraz przebudowa mapy i UI zostały sprawdzone tylko na poziomie powiązań źródeł.

| Dowód w `310-d6-final-control/` | Wynik | SHA-256 |
| --- | --- | --- |
| `fc-clean.log` | EXIT 0, zgodny bajtowo z dowodem Operatora | `e5ffd930ac6dc8b711c5201530b6a797fdb3c37296db75b4f9bc6980102a1db2` |
| `fc-mutant.log` | EXIT 1, różnica `4/4/4` wobec `4/4/8` | `c2979fc94e40cb82b65e3782e27360be1daf53029bec8e881f5d7e9f09f00f52` |
| `fc-catalog.log` | EXIT 0, selekcja legacy i stawki katalogowe | `9114e7cb16e9873acdc6a3d2e8ce87e544bc42d5726bc095e2849e6afde95837` |
| `fc-d6-extension.cjs` | Sonda legacy z seed i oba odczyty kosztu armii | `6b3a0a0921192e3e1e765b85c1a1f8dfa8c61f9af95eb882e64723b45ad772b7` |
| `fc-extension.log` | EXIT 0, pełny ślad sondy uzupełniającej | `6ed8e8e870227db111f552a67dbdf9c37735e7ec6522d8f773dcf66c92fb59f1` |

## Warunki dalszej pracy

Produkcja Rust potrzebuje klasyfikacji właścicieli PM z faktycznego planu startu i odtworzenia świata, wraz ze znormalizowanym menu i wyprowadzonym poziomem PM. Dopiero te dane powinny zasilać wymienionych konsumentów D6. Odczyt wywołań `run_economy_tick_for_game` i `run_economy_tick_for_game_with_food` wykazał definicje i delegację między nimi, bez produkcyjnego wołającego spoza modułu wire. `PlayableGame::advance_turn` w fazie Economy wywołuje obecnie tyk oblężenia. #304 pozostaje otwarte. D6 zamyka pomiar kontraktu i niczego nie implementuje w #310 ani #304. Obie kopie robocze i refs pozostały bez zmian. Bez Cargo.

**Zarzuty Final Control:** lista pusta. Wszystkie cztery kryteria rozpoznania spełnione.
