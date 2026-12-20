STATUS: PASS
DOMAIN: GAME
TEMAT: R-CLAUDE-MAPGEN-PODLACZENIE-C-20261220
GOAL: mapa sesji natywnej bliżej webu: start gracza z findBestPlayerStartHex, seed 0 losowy jak web, plan luk D/E
ZMIANY/COMMIT: db73cb49307fcb0b184c039c8de62bc6a03f4ab5 (gałąź claude-wip/mapgen-c): playable_map_gen.rs, playable.rs (tylko nowe new_with_entropy; new() deleguje), tests/playable_map_generation.rs. Cargo.lock nie commitowany.
TESTY:
- PRZED (stary placeholder, Malenki/kontynenty): seedy 1,42,99,12345 -> stolica zawsze (38,26) (środek mapy, niezależnie od seeda); seed 0 -> stałe 42.
- PO: stolice (41,22), (14,10), (62,43), (37,26); seed 0 -> losowy 1..999_999_999 zapisany w state.params.seed.
- Web: main.ts:44944 `seed>0 ? seed : floor(random*1e9)`; start gracza = findBestPlayerStartHex (units/setup.ts:522, `?? candidates[0]`); web startuje bez jednostek (A-START-01), jednostka sesji = pierwszy przejezdny sąsiad stolicy.
- Wektor z webu bez uruchamiania gry: port find_best_player_start_hex jest już zgodny z webem (p6_m10_start_scoring); test stolica_to_wynik_find_best_player_start_hex_weba sprawdza, że sesja używa dokładnie jego wyniku (4 mapy).
- Zielone: playable_map_generation 10 ok/1 ignored, playable_slice 7, bridge_contract 26, p4_1h_move_model 9, p4_417a_manual_body_vectors 5 (253 s), lib playable 21. git diff --check OK; rustfmt czysty na zmienionych plikach (cargo fmt całości ma wcześniejsze różnice w innych plikach, nie ruszane).
- Nowe testy: seed_zero_losuje_seed_jak_web... (inna entropia = inny seed, nie 42, replay seeda = ta sama mapa i stolica), seed_niezerowy_jest_deterministyczny....
- Pełny przebieg engine NIE uruchomiony (NIE_ZMIERZONO).
BLOKADY: brak. Uwaga: new_with_session_map/fixture zachowują normalizację 0->42 (testowe, bez zmian).
PLAN D/E (bez implementacji):
- D1 genOpts -> generate_map: StartGameParams ma pola (landFractionPercent, worldDensity, civTypesCount, cityStatesCount, difficulty, villageRewardsEnabled) oznaczone NOT_IMPLEMENTED; generate_map(w,h,seed,typ) nie przyjmuje opcji. Wymaga: rozszerzenia sygnatury generate_map o GenOpts (mapgen/**) i przekazania z params w playable.rs; bez zmiany DTO sesji (pola już są w params), ale zmienia mapę dla non-default.
- D2 stan sesji: PlayableTile ma tylko position/terrain/passable. Rzeki (HexTile.river), wioski, złoża, startPositions AI wymagają nowych pól w PlayableTile/PlayableMap (+ serializacja zapisu, snapshot, DTO mostu bridge/view-model, frontend render). Najpierw rzeki i złoża (wpływ na ekonomię/ruch), wioski po porcie mapgen/villages.rs i deposits.rs (dziś puste szkielety).
- E1 stratne rzutowanie 4 terenów: PlayableTerrain (Plains/Hills/Forest/Water) vs 8 terenów + las; Mountains->Hills, Grassland/Desert/Polar->Plains. Pełne tereny = rozszerzenie enum, passable/koszt ruchu/plony, DTO i frontend; wspólne z D2, duży wpływ na testy ruchu/zapisu (zapis wymaga migracji).
- E2 pozycje AI (computeStartPlacements: shuffle LCG, minDist 5->2) = SESJA-AI-A (Q13), po D2.
RUNDY: 1/5
NASTĘPNY KROK: Evaluator
DEPLOY/PUSH: NIE WYKONANO
