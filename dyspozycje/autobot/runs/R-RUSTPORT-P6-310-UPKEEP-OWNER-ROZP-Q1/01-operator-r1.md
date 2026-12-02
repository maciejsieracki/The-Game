# #310 D6 · wybór trudności utrzymania w tyku ekonomii

```text
STATUS: PASS
DOMAIN: INFORMATIONAL
TEMAT: R-RUSTPORT-P6-310-UPKEEP-OWNER-ROZP-Q1
GOAL: Zmierzyć kontrakt pinu dla D6 i ustalić braki drogi produkcyjnej Rust.
ZMIANY/COMMIT: brak zmian kodu, artefakty rozpoznania
TESTY: Node EXIT 0 dla czterech wariantów po 3 właścicieli, mutant EXIT 1 na rzeczywistym wyniku tyku
BLOKADY: brak dla rozpoznania
RUNDY: 1/5
NASTĘPNY KROK: niezależny Evaluator rozpoznania
DEPLOY/PUSH: NIE WYKONANO
```

Dispatch `fe26db9a2c7dcc67094c39015fde8cb383c6816c`, baza Rust `98136c80b643fb256f6fa012386961586722b147`, pin WEB `07d2fbd72f758705f8e1d59cc4968027ffbafe75`. `EKONOMIA-STAN-PLAN.md:123,134,177` pozostawiało D6 niemierzone i wiązało je z etapem 5. Poniższe wyniki zamykają pomiar tego kontraktu. Wdrożenie #310, pozostałe decyzje D1–D5 i #304 pozostają otwarte.

## Kontrakt pinu

- `gra/src/main.ts:44361–44399` w `applyMenuParams` normalizuje etykiety polskie i klucze `easy|normal|hard`. Nieznana etykieta daje `normal`. Poprawne `advanced.cityStateDifficultyOverride` ma pierwszeństwo. Bez poprawnego override `cityStateDifficultyFromGameDifficulty` daje `easy → hard`, `normal → normal`, `hard → easy` (`gra/src/game/city-state-difficulty.ts:68–72`). Osobna oś `_menuCityStateDifficultyVsPlayer` przy braku override odpowiada wprost menu. D6 korzysta z `_menuCityStateDifficulty`.
- `main.ts:9557–9564` przekazuje menu, poziom PM i `typCityCopyOwners` do `effectiveGameDifficultyForOwnerPure` (`gra/src/game/effective-difficulty-for-owner.ts:8–15`). Członkostwo w tym zbiorze wybiera poziom PM. Gracz, pełne AI i każdy właściciel bez członkostwa używają menu. `applyClusterStartPlan` zasila zbiór z planu (`main.ts:10923,10943`), `spawnPendingSameTypeRivals` dopisuje profil `kopia_typu_obronna` (`:11131–11137`), a eliminacja usuwa właściciela (`:35380–35395`).
- W produkcyjnym tyku `main.ts:38356–38394` czwarty argument `advanceCityEconomy` pozostaje `_menuDifficulty`. Argument 27 to `(oid: number) => effectiveGameDifficultyForOwner(oid)`. W `turn-economy.ts:2434–2453` nieobecny argument 27 daje poziom menu, równy poziom używa parametrów menu, inne poziomy ładują `loadUpkeepParams` z tych samych danych z pamięcią podręczną per poziom. Osobny odczyt `readBuildingResourceUpkeepRatio` korzysta z tego samego wyboru właściciela.

| Konsument w pinie | Wejście trudności |
| --- | --- |
| Pieniądz za budynki i jednostki w `upkeepByOwner` (`turn-economy.ts:3011–3017`) | Poziom właściciela w `upkeepBalance`. Wpisane w katalogu stawki typu lub budynku mają pierwszeństwo nad stawką domyślną (`economy-upkeep.ts:601–615,625–670,1022–1082`). |
| Surowce budynków (`turn-economy.ts:3023–3026`) | `buildingResRatioForOwner`. W pinie `econ-params.json:425–430` wartości easy/normal/hard to `1/1/1`. |
| Surowce jednostek (`turn-economy.ts:3027–3034`) | Rekord typu z `data.units`, bez selektora trudności w tym miejscu. |
| Główne parametry miasta, Praca za ulepszenia, magazyn, racje, bazowe receptury i leczenie manpower (`turn-economy.ts:2402–2404,2431,2455–2467,3037–3043`) | `difficulty`, czyli menu. Obliczanie wyniku per właściciel samo w sobie nie przełącza trudności. |
| Żywność armii (`main.ts:9573–9581,38480–38482,38569–38572`, `turn-economy.ts:1382–1420`, `empire-food.ts:195–207,277–278`) | Osobny resolver rejestrowany przez `setArmyFoodUpkeepResolver` stosuje ten sam selektor w auto-racjach i `advanceEmpireFood`. Zaplecze magazynu i racje miasta pozostają odrębnymi parametrami. |

## Zapis i odczyt

`main.ts:44702–44705,37258–37260` zachowuje parametry kreatora w `meta.newGameParams`, a `:37455–37457` zapisuje listę `meta.typCityCopyOwners`. `newGameParamsForLoad` (`:44709–44759`) przy poprawnym `civId` bierze zapisane parametry i preferuje seed zapisu. Brak `newGameParams` przy istniejącym seed daje konfigurację zastępczą `Normalny` bez override. Przy braku użytecznych parametrów i seed funkcja zwraca `null`. Ścieżki ładowania z ponowną budową mapy lub bez niej stosują `applyMenuParams` odpowiednio w `:44816–44823` i `:46050–46066`. Odtwarzanie `typCityCopyOwners` najpierw używa niepustej listy z `meta`, a dla braku lub pustej listy składa zbiór z `startCityState` miast (`:46490–46501`). Tym samym zachowany stary zapis z trudnością `Trudny` i bez suwaka daje PM `easy` przy osi PM-vs-gracz `hard`.

## Pomiar

`probe-d6.cjs` odczytuje bloby przez `git show`, kompiluje rzeczywiste moduły i wydobywa przez AST oryginalne instrukcje wyboru poziomów, funkcję selektora i argumenty 4 oraz 27 wywołania z `main.ts`. Uruchamia pełne `advanceCityEconomy` z małą mapą bez miast według istniejącego przypadku webowego `gra/tools/upkeep-difficulty-per-owner-test.cjs`. Po rejestracji resolvera żywności z pinu wykonuje pełne `advanceEmpireFood` na wyniku tego tyku i obozującym Wojowniku z katalogu na własnym terenie. Przed każdym przypadkiem przechodzi przez JSON i wykonuje dokładny `newGameParamsForLoad` dla zachowanych parametrów oraz wycinek odtworzenia klasyfikacji właścicieli. Wiersze poniżej mają stałą kolejność właścicieli `0, 2, 7`, czyli gracz, pełne AI i PM.

| Menu / PM | Poziomy właścicieli | Pieniądz typu spoza tabeli | Bez argumentu 27 | Pieniądz Wojownika | Żywność obozującego Wojownika |
| --- | --- | --- | --- | --- | --- |
| easy / hard, override | easy, easy, hard | 4, 4, 8 | 4, 4, 4 | 4, 4, 4 | 1,52 / 1,52 / 1,24 |
| hard / normal, override | hard, hard, normal | 8, 8, 4 | 8, 8, 8 | 4, 4, 4 | 1,24 / 1,24 / 2 |
| normal / normal, override równy | normal, normal, normal | 4, 4, 4 | 4, 4, 4 | 4, 4, 4 | 2 / 2 / 2 |
| hard / easy, stary zapis bez override i listy PM | hard, hard, easy | 8, 8, 4 | 8, 8, 8 | 4, 4, 4 | 1,24 / 1,24 / 1,52 |

Różnica pieniężna mierzy rzeczywisty wpis stawki domyślnej `globalne.utrzymanie_jednostka_standard` na celowo nieznanym identyfikatorze. Dla katalogowego Wojownika różnica dotyczy żywności w osobnym tyku, z prawdziwymi liczbowymi wierszami `units.json` i `econ-params.json`. Pełne ładowanie mapy, UI, przypadek legacy z seed i bez całego `meta.newGameParams` oraz miasto z budynkami zostały prześledzone statycznie. Wykonany przypadek zapisu bez seed i parametrów zwrócił `null`.

Mutacja zmienia wyłącznie trzeci argument `effectiveGameDifficultyForOwnerPure` w wydobytej kopii deklaracji z `main.ts` z `_menuCityStateDifficulty` na `_menuDifficulty`. Przy menu `easy` i ustawionym PM `hard` rzeczywisty tyk dał `[4,4,4]` zamiast `[4,4,8]` i zakończył się EXIT 1 na tej asercji. Przebieg czysty EXIT 0. Użyto Node `24.22.3` i TypeScript `5.9.3`. SHA-256 uporządkowanych nazw i zawartości 110 blobów pinu `68f6c1f408480a65d29383eb3365e89c2ca5bafc539bc8d0b4da4d68dc3a978a`.

```sh
TYPESCRIPT_JS=/ścieżka/typescript/lib/typescript.js node probe-d6.cjs /ścieżka/The-Game
TYPESCRIPT_JS=/ścieżka/typescript/lib/typescript.js node probe-d6.cjs /ścieżka/The-Game --mutant-cs-menu
```

| Artefakt | SHA-256 |
| --- | --- |
| `probe-d6.cjs` | `58c99d247ee8cb88552154e45aeea5c0a698d85b9f882e21ea0bbe23752d2568` |
| `d6-clean.log`, pełny stdout i status | `e5ffd930ac6dc8b711c5201530b6a797fdb3c37296db75b4f9bc6980102a1db2` |
| `d6-mutant.log`, stdout, asercja i status | `3899edb1de6b5b33b1ebcfc9e1ec6addb8ff0e96c14f5784fb3f5c2eb668862c` |

## Rust na bazie `98136c80`

1. `PlayableAdvancedParams.city_state_difficulty_override: Option<String>` już istnieje (`playable.rs:94,110`), a `StartGameParams` niesie `difficulty` i `advanced` (`:119–144`). `PlayableState.params` (`:596–603`) trafia w ciele `playable` do produkcyjnego zapisu i wraca przez klon stanu (`:2076–2089,2112–2129`). Surowe `SaveMeta.newGameParams` także istnieje (`save_load.rs:384–390,479–500`), a jawny odczyt pokazany w `battle_always_manual` dotyczy innej funkcji. Brak odczytu ekonomii z metadanych i odtworzenia selektora D6. `PlayableCity` (`playable.rs:367–382`) nie niesie `startCityState`. `build_cluster_start_plan` ma wynik `typ_city_copy_owners` (`start_position.rs:122,302,510`), a flagi występują w innych strukturach domenowych (`state.rs:1550,1582`). Baza nie ma kanonicznie zasilanego zbioru tych właścicieli w produkcyjnym `PlayableState` dla D6.
2. `GameEconomyContext.difficulty` (`turn_economy_wire.rs:180–212`) zasila jedno `AdvanceCityEconomyInput.difficulty` (`turn_economy_wire.rs:352–365`, `turn_economy_advance.rs:76–98`). W `advance_city_economy_upkeep_health` parametry ładowane są raz z tego wejścia (`turn_economy_advance.rs:525–540`, `turn_economy_upkeep.rs:149–173`). `compute_owner_upkeep` dla każdego właściciela podaje ten sam `params.upkeep` do salda i wspólny `building_resource_upkeep_ratio` do budynków (`turn_economy_tick.rs:161,223–250,270–289`). Wejście Rust nie przekazuje odpowiednika argumentu 27. `EmpireFoodBlockCtx.typ_city_copy_owners` już istnieje (`turn_economy_empirefood.rs:146–158`) i ogranicza podnoszenie racji (`:327`). Naliczanie żywności ładuje jeden poziom i używa go dla wojska wszystkich właścicieli (`:220–225,291–299,473–486`).
3. `PlayableGame::advance_turn` (`playable.rs:1754–1815`) prowadzi fazę dyplomacji/wojny, blok oblężeń w fazie Economy i zwycięstwo. `git grep` dla `run_economy_tick_for_game` oraz `run_economy_tick_for_game_with_food` wskazuje definicje, wywołanie wariantu z wariantu i testy, bez wołającego produkcyjnego spoza `turn_economy_wire.rs`. Niezbędne dane do dalszej ścieżki to znormalizowane menu, wyprowadzony poziom PM według zapisanej opcji lub inwersji i członkostwo właścicieli PM z faktycznego planu startu/odtworzenia. Następnie należy dostarczyć ten wybór do pieniądza i surowców budynków oraz osobno do właściwego czytelnika żywności, zachowując menu dla wymienionych globalnych parametrów. Rozpoznanie nie dodaje pola zapisu ani wołającego #304.
