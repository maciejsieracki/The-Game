STATUS: BLOCK
DOMAIN: GAME
TEMAT: R-CLAUDE-D6-WIOSKI-NAGRODY-20270101 (D6-111)
GOAL: Port wykonuje nagrody z wiosek 1:1 jak web (pin 07d2fbd72). Runda 4: wykonanie dopisku D6 po rundzie 3 (AI G5, K3 zapis przez most, bramki, dokumentacja luk). Zakres G6 (zwiadowca), G7 (marsz konca tury) i awans epoki z nauki NIE wykonany: brakuje zaleznosci po stronie portu (szczegoly w BLOKADY). Temat NIE jest zamkniety, nie jest gotowy do integracji.
ZMIANY/COMMIT: galaz claude-wip/d6-wioski, baza 79a1a53086 (dopisek D6 po r3 w 00-dispatch.md). Commity rundy 4 (kolejno):
  - 41baf5a3f8 K3: test zapisu i wczytania wioski przez most (tests/village_rewards_save_load.rs, rejestracja w Cargo.toml i tests/suites/README.md przez generate.py)
  - 3f6e20f966 G5: nagrody z wiosek dla ruchu AI (ai_turn_exec.rs exec_move -> checkVillageRewardsAlongPath; playable.rs advance_turn przekazuje odkryte heksy glownego miejsca; test ai_move_over_village_loots_it_and_pays_ai_owner)
  - b480c33a9c dokumentacja: naglowki village_rewards.rs, village_rewards_session.rs, village_rewards_web_vectors.rs po podpieciu AI
  - 8211cdc8db i18n: komentarze i literaly nowego kodu po angielsku (54 bledy bramki i18n-kod-en; tylko linie wykryte bramka)
  - deff7185af i18n-allow przy identyfikatorze jednostki z danych gry (village_rewards.rs:104 "Wlocznik")
  - 9ada1287ed rustfmt dokumentacji testow (bramka engine-inputs-clippy)
  Allowlista: rust-port/engine/src/domain/{ai_turn_exec,playable,playable_movement,player_research,village_rewards,village_rewards_session}.rs, rust-port/engine/tests/{village_rewards_save_load,village_rewards_web_vectors}.rs, rust-port/engine/Cargo.toml (generowany), rust-port/engine/tests/suites/README.md (generowany), katalog runu. gra/ nietkniete. Nie dodano plikow przez git add -A.
  Poza allowlista w r4: brak. Hot-seat, wykluczenie terytorialne i komunikat UI: nie ruszane (jawne luki, patrz nizej).
TESTY:
  - cargo test -j 2 --no-fail-fast (civ-engine, pelny pakiet, przed ostatnimi zmianami tylko komentarzy i formatowania): 53 wyniki "test result", passed 6061, failed 0, ignored 10, EXIT 0. Log: /tmp/claude-0/s/681008379446/scratchpad/d6-wioski-fulltest-r4b.log (w tym village_rewards_save_load i ai_move_over_village_loots_it_and_pays_ai_owner: ok).
  - cargo test --test village_rewards_save_load: 36 passed (w tym looted_village_stays_looted_after_save_and_load_through_bridge).
  - cargo test --lib village_rewards: 10 passed, 0 failed.
  - cargo clippy -j 2 --lib --tests -- -D warnings: EXIT 0 (po wszystkich zmianach kodu).
  - Szybkie bramki: node tools/bramki-przed-push.mjs --base origin/rust-port-wip/civ3-claude-20261220 --cel-cargo <.target>: WYNIK "szybkie bramki zielone", EXIT 0. Zielone: git-diff-check, i18n-kod-en, cargo-locked, msrv-spojnosc, cargo-lock-wersje, rust-lint-coverage, ignorowane-testy, bridge-contract-engine (cargo test --locked --test bridge_contract), engine-grupy-testy, engine-inputs-clippy (cargo fmt + clippy). Dlugie (gpu3d-lokalnie, bridge-contract-cjs, engine-clippy, engine-testy, client-*, src-tauri-clippy) i tylko-CI (msrv.yml, rust-engine.yml, tauri-gpu3d.yml, tauri-windows-check.yml): NIE URUCHOMIONO. Prywatny CARGO_TARGET_DIR usuniety po bramkach.
  - Testy czerwienieja przed poprawka (K3): NIE WYKONANO. Test K3 przeszedl od pierwszego uruchomienia, bo zlupienie wioski juz bylo zapisywane w stanie mapy (map.features); to test regresyjny, nie dowod poprawki.
  - Pomiar web (K2): nie wykonywany (zgodnie z dopiskiem D6: nie jest wymagany, wymagane sa rozklady i kolejnosc decyzji).
  - Uruchomienie aplikacji Tauri: NIE WYKONANO (zakaz w dispatchu).
BLOKADY:
  Blokady techniczne (zaleznosci po stronie portu, nie decyzje wlasciciela):
  1. G6 zwiadowca (web main.ts:43693 checkVillageRewardAt(u.q,u.r) po kroku auto-eksploracji): port nie ma wywolania run_scouts_auto_explore w pętli tury (pathfinding.rs:3057, jedyne wystapienie to definicja i wywolanie wewnetrzne advance_scout_auto_explore). Nie ma miejsca podpiecia hooka bez portu auto-eksploracji w turze (temat D6-109 AUTOEXPLORE-SEJW / zwiadowcy w turze).
  2. G7 marsz konca tury (web main.ts:43644 checkVillageRewardsAlongPath(anim.pathHexes)): w porcie rozkaz marszu wykonuje tylko pierwszy odcinek (playable_movement.rs:1016, execute_march_segment_for_unit wolane tylko z rozkazu plan_march); brak kontynuacji planned_marches w koncu tury. Hak gracza (playable_movement.rs:744-760) obejmuje kazdy odcinek, wiec G7 zostanie pokryte, gdy dojdzie kontynuacja marszu w turze (D6-23 MARSZE-KONIEC-TURY).
  3. Awans epoki z nauki (web reconcilePlayerEraFromResearch, main.ts:31875 w galezi nauki nagrody; EOT main.ts:39016): port nie przechowuje epoki (player_research.rs:25-27, D6-36); epoka jest wyliczana z faktow (turn_war_epoch.rs:96 empire_epoch_for_owner). Nie mam testu, ze nagroda nauki konczaca epoke zmienia wynik owner_epoch; bez testu nie zamykam tej luki.
  Bez wplywu na K3: NOT_IMPLEMENTED w playable.rs:510 nie usunieto, bo warunek dopisku (AI i zwiadowca podpiete) nie jest spelniony (zwiadowca = blokada 1).
  Jawne luki (zgodnie z dopiskiem, z plikiem i linia):
  4. Hot-seat, drugie miejsce ludzkie (D6-33): web main.ts:31643 (ownerId===humanOwnerId) vs port playable_movement.rs:748 (bramka is_human_owner && is_primary_human_owner) i guard village_rewards_session.rs check_village_reward_at. Nagrody dla drugiego miejsca nie sa wykonywane.
  5. Wykluczenie terytorialne (web main.ts:31842-31850, shouldExcludeUnitReward z territoryOwnerAtLive i isVillageRewardUnitMilitary main.ts:31764): port village_rewards_session.rs apply_village_reward wola should_exclude_unit_reward(..., None, ..., false): stan nie ma wlasciciela heksu.
  6. Komunikat/zdarzenie UI (web main.ts:31900-31975: toast, villageEventLog, tech-discovery notice): port nie ma; tylko komunikat bledu w state.status (playable_movement.rs, village_notice).
  7. AI: pula nauki zamiast natychmiastowego runAiResearchForOwner (web main.ts:31908; port village_rewards_session.rs, gałąź AiScience). Luka z r2, bez zmiany.
  8. Hook AI nie przekazuje explored w harnessie bez sesji: run_ai_phase_session / run_ai_phase (testy) uzywaja pustego zbioru odkrytych heksow; gra (advance_turn, playable.rs) przekazuje odkryte heksy glownego miejsca. Roznica dotyczy tylko wyboru heksu spawnu jednostki-nagrody AI.

  Odpowiedz na dopisek D6 (punkt po punkcie):
  - K2: zgodnie z dopiskiem (kolejnosc decyzji: kategoria, potem kwota/jednostka; rozklady z village_rewards_web_vectors; id jednostki poza kryterium). Kolejnosc potwierdzona testami gold_branch_grants_pinned_amount_and_clears_village, tech_branch_without_research_falls_back_to_gold, unit_branch_spawns_era_unit_on_free_neighbour. SPELNIONE wg dopisku.
  - K3: test przez most (SaveGame/LoadGame) - SPELNIONE w czesci zapisu i wczytania. Usuniecie NOT_IMPLEMENTED - NIE SPELNIONE (blokada 1).
  - Zakres: AI (G5) - SPELNIONE (commit 3f6e20f966). Zwiadowca (G6) - NIE SPELNIONE (blokada 1). G7 - NIE SPELNIONE (blokada 2). Awans epoki z nauki - NIE SPELNIONE, brak testu (blokada 3).
  - Hot-seat, wykluczenie terytorialne, komunikat UI: jawne luki z plikiem i linia (pozycje 4-6). Zgodnie z dopiskiem nie zakonczono nimi rundy jako DECISION_REQUIRED.
  - Szybkie bramki: zdefiniowane polecenie z dopisku uruchomione - zielone.

K1 (tabela web -> port, plik:linia na pinie 07d2fbd72; stan po r4):
  | Element web | Linia web | Port | Status |
  |---|---|---|---|
  | checkVillageRewardAt | main.ts:31794 | village_rewards_session.rs check_village_reward_at | OK |
  | ruch gracza, checkVillageRewardsAlongPath | main.ts:31643 | playable_movement.rs:744-760 | OK (tylko glowne miejsce, pozycja 4) |
  | ruch AI / miasto-panstwo | main.ts:42537 | ai_turn_exec.rs exec_move (po ustawieniu pozycji) | OK (r4) |
  | zwiadowca checkVillageRewardAt(u.q,u.r) | main.ts:43693 | brak | LUKA (blokada 1) |
  | G7 checkVillageRewardsAlongPath(anim.pathHexes) | main.ts:43644 | brak (hak gracza obejmuje tylko pierwszy odcinek) | LUKA (blokada 2) |
  | pickVillageReward(Math.random()) | main.ts:31853 | village_rewards.rs pick_village_reward, session | OK |
  | shouldExcludeUnitReward / isVillageRewardUnitMilitary | main.ts:31764, 31842-31850 | stale false | LUKA (pozycja 5) |
  | villageGoldAmount | game/villageRewards.ts:133 | village_rewards.rs village_gold_amount | OK |
  | villageTechProgress | game/villageRewards.ts:141 | village_rewards.rs village_tech_progress | OK |
  | villageUnitForEra | game/villageRewards.ts:147 | village_rewards.rs village_unit_for_era | OK |
  | findVillageRewardSpawnHex | game/villageRewards.ts:181 | village_rewards.rs find_village_reward_spawn_hex | OK |
  | galaz nauki, researchStep | main.ts:31861-31893 | player_research.rs grant_village_science | OK (glowne miejsce); awans epoki LUKA (blokada 3) |
  | galaz jednostki, units.push | main.ts:31926 | village_rewards_session.rs spawn_reward_unit | OK |
  | komunikat/zdarzenie UI | main.ts:31900-31975 | brak | LUKA (pozycja 6) |
  | hot-seat drugie miejsce | main.ts:31643 | guard i bramka | LUKA JAWNA (pozycja 4) |
  | lootedVillageHexKeys | main.ts:31802 | map.features, serde i most | OK (testy K3) |

  Uwaga: numery linii web zweryfikowane grepem na pinie 07d2fbd72 w r4: 31764, 31846 (shouldExcludeUnitReward), 31875, 31908, 39016, 43644. Pozostale (31794, 31643, 31853, 31926, 42537, 43693) pochodza z r3 i czytania kodu; nie wszystkie sprawdzono ponownie.

  Pozostale polskie linie (nie wykryte przez bramke i18n) w village_rewards.rs i village_rewards_session.rs zostaly bez zmian; do osobnego porzadkowania.

NASTĘPNY KROK: Evaluator i Final Control rundy 4 na commitach 41baf5a3f8..9ada1287ed (i commicie raportu). Do decyzji orkiestratora: (a) czy G6, G7 i awans epoki zostaja w tym temacie, a wtedy najpierw wchodza D6-109 (auto-eksploracja w turze), D6-23 (marsz konca tury) i test awansu z D6-36; czy (b) dzialaja jako zaleznosci poza tematem i temat zamyka sie z jawnymi lukami. Hot-seat, wykluczenie terytorialne i komunikat UI pozostaja jawnymi lukami zgodnie z dopiskiem. Nie integrowac, nie mergowac, nie pushowac.
DEPLOY/PUSH: NIE WYKONANO
RUNDY: 4/10
