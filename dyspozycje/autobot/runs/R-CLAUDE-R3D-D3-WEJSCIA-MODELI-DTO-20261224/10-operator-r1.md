STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D3-WEJSCIA-MODELI-DTO-20261224 (D3 poz. 12, 13, 14), OPERATOR
GOAL: dla każdej jednostki, miasta i drogi w sesji DTO niesie wszystkie wejścia, z których web wybiera model 3D, z wartością weba; potwierdza to test, a czego silnik nie zna, jest nazwane.

## Wynik

- Bryła miasta (epoka, cywilizacja, poziom, mur, kolor), figurka jednostki (kategoria, typ, kolor) i kształt drogi mają w DTO wartość weba. Kodu tych pól nie zmieniałem.
- Znaleziona jedna ZŁA WARTOŚĆ, naprawiona: `owners[].isCityState` (oraz zależne `ringHex` i `cities[].badge.isCityState`). Nie wybiera bryły, tylko znak właściciela na żetonie i plakietce miasta.
- Silnik nie zna: zaokrętowania, generała, barbarzyńców, okna odroczenia i własnej epoki właściciela.
- Osobne znalezisko dla D1: okno 3D nie czyta z DTO koloru właściciela jednostki (niżej, uwaga 1).

## Tabela wejść

Linie weba z pinu 07d2fbd72. T = `rust-port/engine/tests/wejscia_modeli_dto.rs`. „Port czyta” dotyczy `MapScene`, czyli sceny okna (`src-tauri/src/gpu3d/scene.rs:27`).

### Miasto

Klucz przebudowy modelu: `cities.ts:524`, `styl|era|civ|level|wallKind`.

| Wejście | Web | DTO | Źródło w silniku | Port czyta | Werdykt i dowód |
|---|---|---|---|---|---|
| epoka | main.ts:2949, :2419 | owners[].era | `empire_epoch_for_owner` z `params.epoch_id` | tak, view/cities.rs | ZGODNE dla epoki startu: T `cities_carry_the_web_visual_key` (kamień, brąz, żelazo; człowiek i AI). Własna epoka po awansie: BRAK STANU (D3-30/D6) |
| cywilizacja | main.ts:2955, bronzeCity.ts:23-40 | owners[].bronzeCiv | `players[].civilization` | tak | ZGODNE: T `every_civilization_maps_to_the_web_model_and_colour` (15 z 15) |
| brak lub nieznana cywilizacja | main.ts:4031, `?? 'grecja'` | owners[].bronzeCiv | jak wyżej | tak | Reguła zapasowa zgodna w kodzie, bez testu. Patrz uwaga 5 |
| poziom, także 1, 10, ponad 10 | main.ts:2956-2959 | cities[].level | `city.population` | tak | ZGODNE: T (ludność 0, 1, 2, 3, 5, 9, 10, 11, 12, 25, 40) |
| rodzaj muru | main.ts:2961-2966, city-fortification.ts:29 | cities[].wallKind | `stores.buildings_by_city` | tak | ZGODNE: T (10 zestawów budynków, wszystkie 3 rodzaje, każda para z ludnością) |
| kolor właściciela | main.ts:2978, civ-visual.ts:59 | owners[].color | `civs.json` | tak | ZGODNE: T (15 z 15) |
| ukrycie we mgle | main.ts:2973-2976, :13082 | cities[].fogVisible | zbiór widoczności | tak | ZGODNE: istniejący test `view_city_pin_vectors.rs` (`wielu_wlascicieli_mgla_zgodne_z_pinem`) |
| miasto-państwo | main.ts:10442-10449 | owners[].isCityState | było: puste zbiory; jest: `state.start_plan` | adapter jest (`owner_emblem_context`), scena go nie podpina | ZŁA WARTOŚĆ, NAPRAWIONA: T `city_states_are_marked_like_in_the_web` |

Posąg: w modelach miast i jednostek weba takiego warunku nie ma. Szukanie `posag|posąg|statue` w `gra/src/render` i `main.ts` daje tylko cud `posag_peruna` (wonderModels.ts:472).

### Jednostka

Budowa żetonu: `units.ts:6109-6158`. Epoka i cywilizacja nie są wejściem `buildUnitModel` (`units.ts:1094`); kultura wynika z nazwy typu.

| Wejście | Web | DTO | Źródło w silniku | Port czyta | Werdykt i dowód |
|---|---|---|---|---|---|
| typ | units.ts:6110 | units[].typeId | `economy.units[].type_id` albo typ startowy | tak, map_units/mod.rs | ZGODNE: T `units_carry_type_category_and_owner_colour` (75 typów i jednostki startowe) |
| kategoria | units.ts:6109, setup.ts:246 | units[].category | `category_of` albo zapisana po zamianie | tak | ZGODNE: T (75 typów); po zamianie istniejący `p4_1h_move_model.rs:192` |
| kolor właściciela | units.ts:6138, main.ts civColorFn | owners[].color | `civs.json` | NIE (uwaga 1) | ZGODNE w DTO: T |
| obwódka relacji | main.ts:10336-10341 | owners[].relationToViewer | `war.diplomacy` | NIE (uwaga 1) | ZGODNE w DTO: `view_city_pin_vectors.rs` (wszystkie 5 relacji) |
| łódź (zaokrętowana) | units.ts:6113, :6140; main.ts:32194 | units[].embarked | brak pola | tak | BRAK STANU W SILNIKU (D6) |
| generał (gwiazda, obwódka) | units.ts:6209 | units[].isGeneral, stacks.hasCommander | brak pola | tak | BRAK STANU W SILNIKU (D6) |
| przyciemnienie po budowie | units.ts:6117 | units[].dimmed | brak pola | tak | BRAK STANU W SILNIKU (D6) |
| barbarzyńca | main.ts:43158, `ownerId < 0` | ownerId, isBarbarian | właściciel to `PlayerId` | tak | BRAK STANU W SILNIKU (D6 poz. 8 i 9) |
| ukrycie we mgle, garnizon | visibility.ts, unitsVisibleOnMap | skład units[] | filtr mgły | tak | ZGODNE dla mgły: `p4_364_render_frame.rs:533`. Garnizon: BRAK STANU |
| ukrycie w stosie | units.ts:6275 | stacks.visibleIds | `compute_stack_display` | tak | ZGODNE: `p4_364_render_frame.rs:533` |

Zanurzenie w wodzie jako osobny warunek modelu jednostki w webie nie występuje (szukanie `zanurz|submerg` daje tylko opisy trzymania broni). Jedynym odpowiednikiem jest łódź.

Dowód braku stanu: `PlayableUnit` ma 7 pól (test `unit_state_has_no_embarked_general_or_barbarian_fact` sprawdza ich dokładną listę). Szukanie `embarked|barbarian|is_general` w `playable*.rs` i `save_load.rs` daje tylko komentarze, parametr trudności, fazę tury oraz stałe `false`; `ai_auto_siege.rs:21` mówi wprost, że barbarzyńcy nie są jednostkami stanu. Kiedy D6 doda pole do jednostki, ten test celowo zaczerwieni się i przypomni o DTO.

### Droga

| Wejście | Web | DTO | Źródło w silniku | Port czyta | Werdykt i dowód |
|---|---|---|---|---|---|
| ramiona, węzeł, łata bez sąsiadów | main.ts:17080-17084, road-network.ts:75-86, droga-6-ramion.ts | hexState[].roadMask | `map.improvements` | tak, improvements/sync | ZGODNE: T `roads_carry_the_web_arms_and_layers` (maska wszystkich 160 heksów mapy) |
| rodzaj (gruntowa, bruk) | terrain-improvements.ts, improvementKeysForHex | hexState[].ulepszenie, ulepszenia | `map.improvements` | tak | ZGODNE: T |
| droga pod innym ulepszeniem | main.ts:3125-3136 | jw. | jw. | tak | ZGODNE: T (farma z drogą, samo pole pojedyncze, pusta lista) |

Kolei żelaznej w webie nie ma: jedyne trafienie to opis budynku w `buildings.json`.

## Naprawa

`rust-port/engine/src/domain/render_frame.rs`: ramka podawała puste zbiory miast-państw, choć sesja ma je w `start_plan`. Nowa funkcja `city_state_facts` przekazuje trzy zbiory; reguła wyboru pozostaje jedna, istniejąca w `city_view`. Opis w `RENDER_FRAME_STATE_DEFAULTS` poprawiony.

| Pomiar (zwykła sesja po założeniu miasta, seed 11 i 42, wynik taki sam) | PRZED | PO |
|---|---|---|
| właściciele, dla których web mówi „miasto-państwo”, a DTO nie | 24 z 34 | 0 z 34 |

Schemat DTO się nie zmienił. Wzorce `render-session-*.json` nie są zależne: ich sesja jest pisana ręcznie i ma puste `owners` (`src-tauri/src/render_payload.rs`, `small_session`). `render_payload` nietknięty.

## Skąd wartości oczekiwane

`tests/wejscia_modeli_vectors/gen_wejscia_modeli.mjs` czyta pin przez `git show` i uruchamia kod weba (wycięte fragmenty `main.ts`, `cities.ts`, `setup.ts` i inne oraz 4 całe moduły). `--check`: `web.json matches the pin`. Atrapami są tylko mapy stanu z domknięcia `main.ts`.

ZMIANY/COMMIT: 172469f9261dbf53f57c6eb042884fe3c4f56b5c (kod i testy); raport w następnym commicie. Pliki: `rust-port/engine/src/domain/render_frame.rs`, `rust-port/engine/tests/wejscia_modeli_dto.rs`, `rust-port/engine/tests/wejscia_modeli_vectors/{gen_wejscia_modeli.mjs,web.json}`. Wszystkie z allowlisty.

TESTY:

| Bramka | PRZED | PO |
|---|---|---|
| wejscia_modeli_dto (nowy) | 5 z 6 na kodzie sprzed naprawy | 6 z 6 |
| engine --lib | 243 | 243 |
| p4_364_render_frame | 68 | 68 |
| p4_364_dto_bridge | 5 | 5 |
| bridge_contract | 57 | 57 |
| r3d_sejw_stan_3d | 33 | 33 |
| view_city_pin_vectors | 12 | 12 |
| p4_371_reselect, p4_save_load_bridge, r3d_podswietlenie_budowy | nie mierzone | 33, 56, 30 (1 pominięty jako `ignored`) |
| view-model cargo test | zielone | zielone, te same liczby |
| clippy --all-targets -D warnings, engine i view-model | nie mierzone | czyste |
| cargo fmt --check, engine i view-model | nie mierzone | czyste |
| git diff --cached --check | - | czyste |

Client `cargo check` i renderer `--no-run`: pominięte, bo dispatch wymaga ich przy zmianie DTO, a schemat DTO się nie zmienił. Testów `src-tauri` nie uruchamiałem.
`git merge-tree` ze świeżym wip (09ee50f8a): bez konfliktu, choć wip też zmienił `render_frame.rs`. Testów na scalonym drzewie nie uruchamiałem.

Mutacje (9, każda czerwieni jeden właściwy test, cofane z kopii pliku):

| Mutacja | Czerwony test |
|---|---|
| poziom przycięty do 9; poziom bez górnej granicy | cities_carry_the_web_visual_key |
| zgubiony mur; palisada jako mur | cities_carry_the_web_visual_key |
| epoka stała 1 | cities_carry_the_web_visual_key |
| zgubione jedno ramię drogi | roads_carry_the_web_arms_and_layers |
| hetyci jako sumer | every_civilization_maps_to_the_web_model_and_colour |
| kategoria „domyslny” | units_carry_type_category_and_owner_colour |
| puste zbiory miast-państw (stan PRZED) | city_states_are_marked_like_in_the_web |

## Uwagi

1. Dla D1: `MapScene` nie ustawia w rendererze jednostek koloru właściciela, obwódki relacji ani znaku. Settery istnieją (`map_units/mod.rs:179-189`), ale w `renderer/src`, `client/src` i `src-tauri/src` nikt ich nie woła; sam `view/frame.rs:103-107` zapisuje to jako dług. Skutek wynikający z kodu: jednostki dostają kolor z palety zapasowej po numerze właściciela, a nie kolor cywilizacji, i domyślną obwódkę „wrogi” dla każdego poza właścicielem 0. DTO ma potrzebne dane. Obrazu nie oglądałem. Pozycja D1-28 (ZETON-ZNACZKI) obejmuje ikonę właściciela i obwódkę generała; koloru właściciela i obwódki relacji nie wymienia, a gałęzi D1-28 nie sprawdzałem.
2. Kryterium 2 spełnione z wyjątkiem stanów, których nie da się zbudować z publicznego API: jednostka zaokrętowana, generał, barbarzyńcy oraz różne epoki właścicieli w jednej sesji. Epoki sprawdzone w trzech osobnych sesjach.
3. Nienaprawione, poza wyborem modelu: `stacks.vitalsByRepId.fieldPowerM` nadal liczy bonus trudności tak, jakby miast-państw nie było (`difficulty_combat_mult`). Web daje im mnożnik 1.
4. Nienaprawione, poza wyborem modelu: stan nie ma `City.startCityState`, więc plakietka miasta-państwa nie ma dopisku „miasto-państwo” (web `formatCityMapLabel`).
5. Testowa komenda `add_player` wpisuje cywilizację `player-N`, której web nie zna. Kolor zapasowy idzie wtedy z numeru właściciela portu, przesuniętego o 1 wobec weba. Sesja z kreatora tak nie powstaje, więc nie zmieniałem.
6. Cytat z dispatchu `cities.ts:517-565` dotyczy całego bloku; sam klucz modelu jest w linii 524.

BLOKADY: brak.
RUNDY: 1/5
NASTĘPNY KROK: Evaluator.
DEPLOY/PUSH: NIE WYKONANO
