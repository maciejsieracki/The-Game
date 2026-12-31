STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D4-TERENY-8-20261223
GOAL: Stan sesji przechowuje 8 terenów webu oraz las jako osobną nakładkę, a ruch, bitwa, AI, render i zapis gry używają tych danych tak jak web; stare zapisy nadal się wczytują.

ZMIANY/COMMIT: e856df8bb7874c906e7426dfdd943f4a1c3289dc (kod i testy; raport w następnym commicie). Baza 5395904395af74801fcfa250b145f7a26cd9ec14.

1. `PlayableTerrain` ma 8 terenów: Grassland, Plains, Hills, Mountains, Desert, Polar, ShallowWater, Water. `Water` to głębokie morze; nazwa została, bo używają jej stare zapisy. Kafel ma pole `forest`. Wariant `Forest` usunięty.
2. `TerrainDto` ma te same 8 nazw, `TileDto` pole `forest`.
3. Migracja: „Forest” w obu częściach zapisu daje Równinę z lasem.
4. AI przy wyborze heksu pod miasto: plon z właściwego terenu, zakaz wody i gór, heks polarny tylko dla właściciela bez miast, kara rankingowa za polarne sąsiedztwo (`ai.ts:5791`, `:5814`).

## Kryteria końca

| Nr | Wynik | Dowód |
|---|---|---|
| 1 | PRAWDA | `session_map_keeps_every_generator_terrain_and_forest`: 8 map (4 typy świata × 2 seedy, rozmiar Malenki), każdy kafel. Wystąpiło wszystkie 8 terenów i las na Łące, Równinie i Wzgórzach |
| 2 | PRAWDA | 16 wektorów (8 terenów × las) z uruchomionego kodu pinu: `terrainMoveCost`, `canFoundCity`, `terrainDefenseMult`, `terrainDefenseMultiplier`. Start i jednostki: 16 sesji; jednorazowo 160 seedów (4 × 40, Malenki): start zawsze przejezdny, plan klastra nigdy nie odpadł |
| 3 | PRAWDA | tabela niżej |
| 4 | PRAWDA | round-trip nowego zapisu; `old-save-4-terrains.json` to prawdziwy zapis z kodu bazy (mapa testowa 8x5, 6 kafli Forest) |
| 5 | PRAWDA | 5 mutacji, sekcja TESTY |
| 6 | PRAWDA | `p6_d4_genopts_session` zielony; katalog `mapgen/` bez zmian |
| 7 | PRAWDA dla mapy, która mieściła się w limicie | sekcja „Rozmiar render_session”; Wyspy przekraczały limit już na bazie |
| 8 | PRAWDA | sekcja TESTY |

## Konsumenci terenu (kryterium 3)

Ścieżki względem `rust-port/engine/src/domain/`; linie po zmianie.

| Miejsce | Web | Port przedtem | Port teraz |
|---|---|---|---|
| `playable_map_gen.rs:538,552` rzutowanie | `terenBazowy` + `nakladka` | 4 warianty, stratnie | 1:1, las osobno |
| `playable_map_gen.rs:462,695,721,753` start, sąsiad startu | start na przejezdnym heksie | góry i polarny uchodziły za przejezdne | `passable` = skończony koszt ruchu |
| `playable_map_gen.rs:825` mapa testowa | brak | `Forest` | Równina + las, układ bez zmian |
| `playable_movement.rs:54,71` ruch, zasięg, mgła, `canFoundCity` gracza | `terrainMoveCost` `setup.ts:639` | Góry 2, Polarny 1, Pustynia 1, las na wzgórzach 2 | nieprzejezdne, nieprzejezdny, 2, 3 |
| `render_frame.rs:379,390` mapa renderu | `terenBazowy`, `nakladka` | 3 tereny + las | 8 terenów + las |
| `render_frame.rs:1345` cuda | ląd bez gór | cud mógł stanąć w górach | góry wykluczone |
| `render_frame.rs:1419,1445` budowa ulepszeń | teren i nakładka heksu | jak wyżej | 1:1 |
| `tile_yield_view.rs:111` plon heksu | `terrain-yields.json` wg terenu | Łąka, Pustynia i Polarny miały plon Równiny, Góry plon Wzgórz | plon własny |
| `siege_battle_apply.rs:994` teren szturmu | `worldTerrainFromHex` `main.ts:1934` | 3 tereny + las | 1:1 |
| `siege_battle_apply.rs:1567` odwrót | `mapHexPassableForUnit` `main.ts:33769` | odpadała tylko woda | woda i góry; polarny otwarty jak w webie |
| `turn_war_inputs.rs:590` szlaki, granica lądowa | `isLandPassable` `trade-routes.ts:197` | góry przechodnie | góry zamykają trasę |
| `save_migrations.rs:239` rozkładanie stosów | `mapHexPassableForUnit` | tylko woda | woda i góry |
| `playable.rs:2614` rzut na `GameStateDto` | brak odpowiednika | 4 wartości | 8 + las |
| `ai_turn_core.rs:1067,1107,1137` wybór heksu pod miasto | `hexCityScore`, `findCityFoundingHex` | wszystko poza Wzgórzami jak Równina | zgodne z 48 decyzjami `decideAITurn` |
| `ai_turn_exec.rs:557` założenie miasta AI | `canFoundCity` `cities.ts:1288` | tylko woda | woda i góry |
| `ai_turn_attack.rs:281` bitwa AI na mapie | samo `terenBazowy` `main.ts:42635` | las dawał obronę 1,5 wobec dystansu i flanki | las bez premii, Góry 1,75 |
| `ai_auto_siege.rs:257` siła obrony miasta | `terenBazowy` `main.ts:18309` | Wzgórza, Morze, reszta Równina | 1:1 |
| `ai_turn_exec.rs:153` wejście uproszczonego planisty | brak | 4 warianty | 8; reszta R3 |
| `barbarians.rs:154` rzut mapy dla barbarzyńców | ta sama mapa | tylko Równina i Wzgórza | wszystkie lądy bez lasu; reszta R4 |
| `playable/first_city.rs:191,622` pierwsze miasto | `canFoundCity` | czyta mapę generatora | bez zmian; potrzebne starym zapisom |

Nowe odwzorowania terenu wymieniają wszystkie warianty bez ramienia `_`, więc brak wariantu jest błędem kompilacji.

## Reszty

- R1 (pozycja 8): rzeki. W webie rzeka daje koszt 1, także w górach; port nadal ma `rzeka = false` w ruchu, bitwie i ocenie AI.
- R2 (pozycja 8, glina 21): złoża w `hexCityScore` i ulepszeniach. Dodatkowo web daje premię za las przy niedoborze drewna (`resourceDeficitKeys`); planista portu nie zna niedoborów. Kandydat bez numeru.
- R3: `build_ai_turn_input` nie ma wołającego. Jego model terenu (`ai_turn.rs`, poza allowlistą) nie ma nakładki, więc las na wzgórzach kosztuje 2 zamiast 3.
- R4: `project_session_map_for_barbarians` nie ma wołającego; wodę i las nadal odrzuca błędem. Kandydat: web pozwala na obóz barbarzyńców na heksie polarnym (`barbarians.ts:781`, `:1057`), reguły portu nie.
- R5: rozkaz na sąsiedni nieprzejezdny heks jako cel jest przyjmowany, tak jak w `computePath` webu (cel zawsze dozwolony). Dotąd dotyczyło to wody, teraz także Gór i Polarnego. Test przejścia przez taki heks jest zielony.

## Czego nie odzyska stary zapis

Łąka, Pustynia i Polarny zostają Równiną, Góry Wzgórzami, płytkie morze głębokim, a teren pod lasem Równiną. Jednostki w starych grach dalej wchodzą na dawne góry. Nowych zapisów starsza wersja gry nie wczyta.

## Rozmiar render_session (168x120, kontynenty, seed 13732 lub mapa testu mgły)

| Stan | Przed | Po |
|---|---|---|
| start, format zwarty | 329 652 B | 340 199 B |
| po 180 turach zwiadu | 361 474 B | 372 015 B |
| mgła wyłączona | 418 160 B | 428 707 B |
| syntetyczna szachownica 3 stanów (asercja testu) | 472 901 B | 486 384 B |
| ta sama szachownica na ramce bez mgły (test tylko drukuje) | 498 792 B | 509 339 B |
| Wyspy, start | 566 300 B | 578 474 B |

Stany osiągalne w grze na kontynentach mieszczą się w 500 000 B. Limit przekroczyła jedna próbka syntetyczna, której gra nie tworzy. Wyspy były ponad limitem przed zmianą; doszło 12 174 B.

TESTY
- Nowy `p6_d4_terrain8_state`: 7/7. Generator wektorów: `p6_d4_terrain8_vectors/gen_terrain8_vectors.mjs` (uruchomiony kod pinu).
- Silnik: 604 zestawy (603 pliki i `--lib`), 4852 testy zielone, 0 porażek, 2 ignorowane. Przebieg w dwóch częściach: pierwszą zatrzymał limit 2 godzin, drugą puszczono od miejsca przerwania. W pierwszej padły `bridge_contract` i `p4_1j_planned_march_state`; po poprawce asercji (lista niżej) zielone. Doctesty 3/3. Po tym przebiegu zmienił się tylko komentarz w `playable_movement.rs`.
- src-tauri `--lib`: 24/24 przed i po. Client: 104/104.
- Porażek istniejących na bazie w testach nie było.
- Mutacje, każda osobno, plik przywrócony z kopii i porównany: Góry → Wzgórza w rzutowaniu (czerwony test mapy); Góry przejezdne w `is_passable` (2 czerwone); migracja „Forest” bez lasu (czerwony test starego zapisu); heks polarny jak zwykły (czerwony test AI); las gubiony w rzutowaniu (czerwony test mapy).
- `cargo fmt --check` czyste w engine i client; `git diff --check` czyste. Clippy `-D warnings`: engine czysty. Client czerwony przez `incompatible_msrv` w `engine/src/bridge.rs:34`, pliku niezmienionym w tym temacie; z wyłączoną tą jedną regułą czysty. Na bazie clippy klienta nie uruchamiano.
- Clippy src-tauri: NIE_ZMIERZONO (crate bez zmian).
- Rozmiary map inne niż Malenki dla kryterium 1: NIE_ZMIERZONO.

## Zmienione istniejące asercje

Uzasadnienie wspólne: w pinie las jest nakładką, a terenów jest 8 (`types/hex.ts`).
1. `playable_map_generation.rs`: `rzutowanie_terenu_generatora_na_teren_sesji` oczekiwał Gór jako Wzgórz oraz Pustyni jako Równiny; teraz 8 par 1:1. Porównania kafla dostały las, licznik wody obejmuje płytkie morze.
2. `p6_d4_genopts_session.rs`: porównanie kafla obejmuje teren i las osobno.
3. `p4_1h_move_model.rs`: `teren_of` zwraca sam teren, las sprawdzany na kaflu.
4. `barbarian_session_map_projection.rs`: przypadek „Forest” zastąpiony płytkim morzem; las sprawdza nowy test.
5. `p4_1j_planned_march_state.rs`, `view_overlays_siege_wonder_save.rs`, `p6_unit_replace_l3_state.rs`, `p6_wire_war_stores.rs`: ponowny zapis starego stanu nie jest już bajt w bajt taki sam. Test wymaga, by jedyną różnicą było „Forest” → Równina z `forest: true` (`old_forest.rs`).
6. `p6_k5loop_wiring_b.rs`, `bridge_contract.rs`, `tile_yield_view.rs`: ten sam warunek zapisany przez pole `forest`.
Pozostałe zmiany w testach to nowe pole w literałach kafli i zerowanie lasu przy ustawianiu gołej Równiny.

UWAGI
- Odstępstwo od allowlisty: jedna linia w `overlays_view.rs:1036` (`forest: false` w module `#[cfg(test)]`). Bez niej testy silnika się nie kompilują.
- Frontend bez zmian: `hexInfoPanel.ts:30` i `visibleMap.ts:42` znają wszystkie 8 terenów. W oknie aplikacji nie sprawdzano.

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Evaluator r1
DEPLOY/PUSH: NIE WYKONANO
