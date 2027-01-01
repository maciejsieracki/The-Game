STATUS: PASS-WITH-NOTES (etap rundy 2; TEMAT NIE ZAMKNIETY: K1, K2, K3 czesciowe, K4 zielone dla pelnych bramek)
DOMAIN: GAME
TEMAT: R-CLAUDE-D6-WIOSKI-NAGRODY-20270101 (D6-111)
GOAL: Port wykonuje nagrody z wiosek 1:1 jak web (pin 07d2fbd72: gra/src/game/villageRewards.ts, gra/src/main.ts 31794-31989 checkVillageRewardAt / checkVillageRewardsAlongPath). Ta runda: wykonanie nagrody na stanie sesji dla sciezki gracza na marszu, zdjecie wioski z mapy, losowanie wstrzykiwane, usuniecie wykonania tylko z zakresu funkcji czystych.

ZMIANY/COMMIT:
- Commit tej rundy: na galezi claude-wip/d6-wioski w worktree /tmp/claude-0/s/681008379446/scratchpad/d6-wioski, baza 18e4f4b3c2 (SHA w polu commit wyniku StructuredOutput).
- Nowy plik: rust-port/engine/src/domain/village_rewards_session.rs (check_village_reward_at, grant_gold, find_spawn, spawn_reward_unit, check_village_rewards_along_path, village_rolls, 6 testow jednostkowych).
- rust-port/engine/src/domain/playable_movement.rs: w execute_march_segment_for_unit po ustawieniu pozycji stosu, dla wlasciciela-gracza wywolanie check_village_rewards_along_path na move_path (kazdy unikalny heks, kolejnosc trasy). Import HashSet i village_rewards_session.
- rust-port/engine/src/domain/player_research.rs: grant_village_science (researchStep od razu, bez dochodu tury) i current_research (web player.badana).
- rust-port/engine/src/domain/mod.rs: pub mod village_rewards_session (+1).
- rust-port/engine/src/domain/village_rewards.rs: tylko doc-komentarz (stan po rundzie 2).
- rust-port/engine/tests/village_rewards_web_vectors.rs: tylko doc-komentarz naglowka (stan po rundzie 2).
- dyspozycje/autobot/runs/R-CLAUDE-D6-WIOSKI-NAGRODY-20270101/14-operator-r2.md (ten raport).
- Poza allowlista: nic. gra/ nietkniete (web tylko przez git show). Cargo.toml, bridgeTypes*, bridge.rs, mapgen, render_frame nietkniete. Brak zmian serializowanego ksztaltu stanu (nowe pola nie istnieja; zmiana tylko w mapie features, ktora juz jest w stanie).
- Zakres wykonania: (a) zdjecie wioski: features.hexes[].village = false, village_population = 0 (web hex.wioska.istnieje=false, ludnosc=0); (b) zloto: skarbiec gracza (economy.treasury) = villageGoldAmount(era); (c) nauka: postep = villageTechProgress(era), dopisany do puli gracza i od razu researchStep (grant_village_science), fallback na zloto gdy brak badan (player.badana == null); (d) jednostka: villageUnitForEra(era) na heksie spawnu z findVillageRewardSpawnHex (odleglosc, odkryty, q, r; przechodnosc z terenu; garnizon; obce miasto przez can_unit_occupy_city_hex; limit stosu ARMY_STACK_LIMIT=500), PlayableUnit z ruchem po tempie swiata i typem w economy.units gdy inny niz Wojownik; fallback na zloto gdy brak miejsca lub era >= 3; (e) losowanie: strumien village_rolls(seed, tura, q, r) wstrzykiwany jako FnMut, kolejnosc zuzycia: roll kategorii, potem roll kwoty tylko dla zlota/fallbacku (jak web: pickVillageReward(Math.random), villageGoldAmount(era, rand)).
- Dla AI (owner != gracz): zloto do ai_treasury_by_owner, nauka do ai_science_pool_by_owner (bez natychmiastowego researchStep, patrz BLOKADY), jednostka nie jest tu podpieta (ta sciezka nie jest wolana przez AI).

TESTY:
- cargo test -j 2 --lib village_rewards_session: 6 passed, 0 failed (gold_branch_grants_pinned_amount_and_clears_village, looted_village_does_not_reward_again, unit_branch_spawns_era_unit_on_free_neighbour, tech_branch_without_research_falls_back_to_gold, move_unit_over_village_loots_it_and_serde_keeps_it_looted, spawn_search_skips_foreign_city_hex_g10).
- Kontrola czerwienienia przed poprawka (mutacja, cofnieta, git diff potwierdzony): wylaczenie wywolania check_village_rewards_along_path w playable_movement.rs -> test move_unit_over_village_loots_it_and_serde_keeps_it_looted FAILED (panic: wioska nadal na mapie). Wylaczenie warunku can_unit_occupy_city_hex w village_rewards.rs (gałąź G10) -> spawn_search_skips_foreign_city_hex_g10 FAILED. Oba pliki przywrocone, grep potwierdza brak "if false &&".
- cargo test -j 2 (caly pakiet civ-engine, lib + testy integracyjne): 6021 passed, 0 failed, 10 ignored (poprzednio 6015 + 6 nowych).
- cargo test -j 2 --test suite_g06 village_rewards: 8 passed, 0 failed (w tym port_functions_match_web_vectors i spawn_scenarios_follow_pinned_rule, bez zmian asercji).
- cargo test -j 2 --test bridge_contract: 70 passed, 0 failed.
- cargo clippy -j 2 --lib --tests -- -D warnings: czysto (EXIT 0).
- rustfmt --check: OK na wszystkich zmienionych plikach Rust (playable_movement.rs po rustfmt: tylko kolejnosc importu).
- git diff --check: OK.
- Nie uruchomiono natywnej aplikacji Tauri, npm ci nie bylo potrzebne. Prywatny CARGO_TARGET_DIR (.target) usuniety po bramkach. Worktree tematu nie usuniety.
- Pomiar web (K2 na uruchomionym kodzie web z wstrzyknietym RNG): NIE wykonany (patrz BLOKADY).

BLOKADY (jawna lista wzgledem kryteriow konca):
- K1 PARTIAL. Zrobione: sciezka gracza na marszu (G4, G7, G8, G9 zbiegaja sie w port w jeden hook w execute_march_segment_for_unit; w webie to cztery miejsca). G1 (fallback zloto bez badan) i G2 (fallback zloto bez miejsca/jednostki) wykonane dla gracza i AI. G3 (galezie wlasciciela ownerId 0 vs >0) wykonane dla zlota i nauki; jednostka tylko w sciezce gracza.
  Luki jawne:
  - G5 AI / miasto-panstwo (main.ts:42537): brak wpiecia w wykonanie ruchu AI (ai_turn_exec), nie wolane.
  - G6 zwiadowca (main.ts:43693): brak wpiecia w port (brak odkrywania wzdluz trasy zwiadowcy poza marszem gracza).
  - hot-seat poza marszem gracza: nie sprawdzone.
  - AI nauka: tylko pula ai_science_pool_by_owner, bez natychmiastowego runAiResearchForOwner (web main.ts:31890-31893). Badania AI wykona kolejna faza AI.
  - Wykluczenie jednostki wojskowej na obcym terytorium (shouldExcludeUnitReward): stan nie ma wlasciciela heksu (ma_wlasciciela = false), wiec wykluczenie nigdy nie zachodzi. Rozbieznosc z webem na heksach obcego terytorium.
  - Awans epoki po nauce z wioski (reconcilePlayerEraFromResearch, eraAdvanced, queueEraDiscoveryTech, notifyPlayerEraChangeIfAdvanced): nie wykonane.
  - Komunikat / zdarzenie (showHintMessage, villageEventLog, console.log dla AI): nie wykonane, brak kanalu do UI w bridge.
  - Trasa: port przekazuje trase po przycieciu do limitu stosu (move_path); web G4 przekazuje trase przed przycieciem (result.movePath). Roznica tylko przy przycieciu przez limit stosu; udokumentowana w kodzie.
  - Era: port uzywa floor(owner_epoch), web player.era (calkowite). Dla epok ulamkowych AI rozbieznosc do weryfikacji.
  - G10: test jest hand-written (spawn_search_skips_foreign_city_hex_g10), a nie wektor z gen.mjs (gen.mjs nadal daje cities: []). Wpis G10 w naglowku suite testu nadal wymaga aktualizacji po dodaniu wektora.
- K2 PARTIAL. Zgodnosc kolejnosci zuzycia losowan z webem wynika z kodu (roll kategorii, potem roll kwoty) i jest wymuszona testem gold_branch (roll 0.1 i 0.5 -> 35 * era). Nie zmierzono sekwencji na uruchomionym kodzie web: web uzywa Math.random w checkVillageRewardAt bez ziarna, a wstrzykniecie RNG po stronie web wymaga zmiany gra/, ktorej ten temat nie dotyka (web tylko przez git show). Do zamkniecia K2 potrzebny pomiar web z podmienionym Math.random w harnessie poza gra/ albo decyzja Final Control, ze pomiar sekwencji jest zastapiony testem kolejnosci.
- K3 PARTIAL. Zrobione: zdjecie wioski z mapy i jej zapis w PlayableState (serde test: zlupiona wioska zostaje zlupiona po wczytaniu stanu). Nie zrobione: (a) osobny zapis lootedVillageHexKeys nie jest potrzebny, bo port nie regeneruje mapy z ziarna, ale NIE zweryfikowano, ze zapis sesji (save_snapshot, cfg(not(test))) zawiera map.features - test uzywa serde stanu, nie save_json/load_json; (b) playable.rs:510 villageRewardsEnabled:NOT_IMPLEMENTED nadal obecne, bo AI, zwiadowca i hot-seat nie sa podpiete (usuniecie wczesniej byloby falszywe); (c) testy czerwieniejace przed poprawka: dla hooka i G10 wykonane mutacyjnie (patrz TESTY), ale nie dla zapisu/wczytania przez save_json.
- K4: pelne testy silnika, clippy, bridge_contract i suite_g06 zielone. "Szybkie bramki" z kryterium nie maja polecenia w dispatchu i nie zostaly zmierzone.
- Zakres wykracza poza jedna runde. Pozostaje: G5, G6, hot-seat, awans epoki z nauki, komunikat/zdarzenie, wykluczenie terytorialne (wymaga modelu wlasciciela heksu w stanie), wektor G10 z gen.mjs, pomiar K2, test zapisu przez save_json (cfg(not(test)): wymaga testu integracyjnego z #[path]), usuniecie NOT_IMPLEMENTED.

RUNDY: 2/10 (runda 1 operatora, runda 2 operatora; temat otwarty)
NASTEPNY KROK: Evaluator (ocena commita tej rundy wzgledem K1-K4 i wymienionych luk), potem Final Control. Runda 3 operatora: (a) G5 AI przez ai_turn_exec z checkVillageRewardsAlongPath(path, owner) i test z wektorem AI; (b) G6 zwiadowca; (c) AI nauka przez run_owner_research na miejscu; (d) wektor G10 w gen.mjs; (e) test zapisu przez save_json/load_json jako test integracyjny z #[path]; (f) decyzja Final Control, czy hot-seat i wykluczenie terytorialne wchodza w ten temat, czy do osobnego tematu. Usuniecie NOT_IMPLEMENTED dopiero po (a)-(b).
DEPLOY/PUSH: NIE WYKONANO
