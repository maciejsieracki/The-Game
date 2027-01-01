STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D6-PODZIAL-HANDLU-STAN-20270101 (D6-105)
GOAL: Podział Handlu w stanie sesji jak web (pin 07d2fbd72): pola w stanie tam, gdzie trzyma je web; wpięcie w wejścia ekonomii i turę ekonomii 1:1; zapis i wczytanie zachowują pola; stary zapis wczytuje się z domyślnymi.
ZMIANY/COMMIT: fc96c71785 (gałąź claude-wip/d6-handel, worktree /tmp/claude-0/s/681008379446/scratchpad/d6-handel). Allowlista zachowana: tylko rust-port/engine/src/domain/{playable.rs, turn_economy_loop.rs, turn_economy_session.rs}. Brak zmian w gra/, Cargo.toml, mapgen, render_frame, tests/. Zapis pól w stanie przez PlayableReplaceEconomy (wzorzec city_growth_by_city):
  - owner_default_podzial_handlu: BTreeMap<u64, PlayablePodzialHandlu> (web ownerDefaultPodzialHandlu, klucz: id właściciela);
  - city_podzial_handlu: BTreeMap<u64, PlayableCityPodzialHandlu> (web City.podzialHandluOverride + City.podzialHandlu, klucz: id miasta).
  Oba pola z serde(default, skip_serializing_if = empty), więc zapis bez wpisów jest bajt w bajt jak przed zmianą.
  run_session_economy_tick nakłada wpisy na def_handlu (po init i ai seed, przed seed_city_owner_defaults) i na City (override). Resolver resolve_city_podzial_handlu bez zmian (zgodny z empire-handel-split.ts:21).

TESTY:
  - K1 tabela web -> port (pin 07d2fbd72):
    * CityPodzialHandlu (cities.ts:23) -> state.rs:1848 (pola procent_nauka/pieniadz/luksus); DTO zapisu PlayablePodzialHandlu (turn_economy_session.rs), klucze camelCase jak web.
    * DEFAULT_PODZIAL_HANDLU (cities.ts:412) -> state.rs default_podzial_handlu (parametry z cities_params).
    * resolveCityPodzialHandlu (empire-handel-split.ts:21) -> turn_economy_loop.rs resolve_city_podzial_handlu (te same gałęzie).
    * freshOwnerDefaultPodzialHandlu (empire-handel-split.ts:82) -> turn_economy_inputs_podzial.rs fresh_owner_default_podzial_handlu.
    * aiSeedPodzialHandlu (ai.ts:7634) -> turn_economy_inputs_podzial.rs ai_seed_podzial_handlu.
    * initOwnerDefaultPodzialHandlu (main.ts ~6212-6236 na pinie) -> turn_economy_inputs_podzial.rs init_owner_default_podzial_handlu (gracz: fresh, AI: seed).
    * Czytający tura ekonomii: advanceCityEconomy (turn-economy.ts:1039 i :2037, :2673 na pinie) -> turn_economy_loop.rs (resolve przy toEconomyCity, ok. :774).
    * Zapis web: main.ts ~37267 (Array.from(ownerDefaultPodzialHandlu.entries())) -> PlayableState serde (economy), zapis body = self.state.clone().
    * LUKI jawne (patrz BLOKADY): migrateHandelSplitOnLoad (empire-handel-split.ts:39, main.ts:11020) nieportowane; odczyt pól podziału z zapisu web nieportowany; setter web onOwnerDefaultChange (main.ts:27104) / onPodzialHandluChange (main.ts:30890-30906) i override toggle - komendy mostu (D3), poza zakresem; AI allocation profiles (main.ts:9490 ownerDefaultPodzialHandlu.set(ownerId, tradeSplit)) nieportowane.
    * Różnica identyfikatorów: web ME()/owner 0 = gracz; w porcie gracz to PlayerId 1 (HUMAN_PLAYER_ID). Mapowanie istniejące, nie zmieniane tu.
  - K2 (tura ekonomii czyta podział ze stanu): CZĘŚCIOWO. Testy jednostkowe w turn_economy_session.rs (moduł podzial_handlu_stan_tests):
    * owner_default_in_state_changes_the_economy_tick: PASS (przed zmianą w kodzie tury: FAILED - czerwony potwierdzony, log t-red);
    * local_override_beats_owner_default_and_flag_off_ignores_it: PASS (równość wyników tury: override on == domyślne Y; override off == domyślne X);
    * podzial_fields_round_trip_and_old_saves_stay_byte_compatible: PASS.
    * NIE ZROBIONO: porównania z uruchomionym webem (wektory jak tests/p6_ekonomia_vectors/gen-ekonomia.mjs) dla trzech przypadków z K2. Brak wektorów podziału; to jawna luka K2.
  - K3: zapis/wczytanie pól przez serde i snapshot (PlayableGame::save_json -> body = state.clone()): PASS na poziomie serde; test end-to-end przez load_json z ustawionym podziałem nie dodany (brak publicznego mutatora stanu w PlayableGame). Stary zapis bez pól: PASS (test round-trip).
  - K4:
    * cargo test --lib (civ-engine): 288 passed, 0 failed (w tym 3 nowe).
    * cargo test --test bridge_contract: 71 passed, 0 failed.
    * cargo test --test suite_g01 / suite_g08 / suite_g09 (zawierają p6_ekonomia_tury, p6_ekonomia_session, p6_unit_replace_l3_state): 338 / 498 / 350 passed, 0 failed (1 ignored w g01 i g09).
    * NIE uruchomiono: pozostałe suite g02-g07, g10-g12, suite_slow, suite_guard (pełny zestaw silnika).
    * cargo fmt --all -- --check: po poprawce zielone (cargo fmt --all wykonany; zmienione tylko pliki tematu).
    * cargo clippy --locked --all-targets -- -D warnings (przez bramkę engine-inputs-clippy): zielone.
    * tools/bramki-przed-push.mjs --base origin/rust-port-wip/civ3-claude-20261220: WYNIK szybkie bramki zielone (git-diff-check, i18n-kod-en, ignorowane-testy, bridge-contract-engine 263,5 s, engine-grupy-testy, engine-inputs-clippy). Długie bramki (gpu3d, bridge-contract-cjs, engine-clippy, engine-testy, client-*, src-tauri-clippy) NIE URUCHOMIONO - oznaczone jako CI.
  - Ustalenie 1 Final Control (env cargo): użyto CARGO_TARGET_DIR=/tmp/claude-0/s/681008379446/scratchpad/d6-handel/.target, CARGO_INCREMENTAL=0, CARGO_PROFILE_DEV_DEBUG=0, CARGO_PROFILE_TEST_DEBUG=0, cargo -j 2, długie komendy w tle. Target usunięty po bramkach (rm -rf). Logi przeniesione poza worktree: /tmp/claude-0/s/681008379446/scratchpad/d6-logs.

BLOKADY:
  1. K2 bez porównania z webem (brak wektorów podziału dla: domyślny podział, podział imperium zmieniony, wyjątek miasta) - do domknięcia w kolejnej rundzie lub przez decyzję Final Control, czy wystarczą testy równoważności z tą samą ścieżką.
  2. Nieportowane: migrateHandelSplitOnLoad i odczyt ownerDefaultPodzialHandlu / podziału miast z zapisu web (luka K3 dla importu zapisów web; zapisy Rust działają).
  3. Nieportowane (poza zakresem D6-105): setter i toggle podziału Handlu (komendy mostu, D3); AI allocation profiles ustawiające ownerDefaultPodzialHandlu (main.ts:9490).
  4. Pełny zestaw testów silnika (suite g02-g07, g10-g12, slow) oraz długie bramki nie uruchomione lokalnie.
  5. Brak pełnej zgodności identyfikatorów właściciela web (0) i porta (1) - istniejące mapowanie, nie zmieniane.

RUNDY: 1/10
NASTĘPNY KROK: Evaluator weryfikuje K1 (tabela), K2 (luka web-wektory) i zakres allowlisty; Final Control decyduje, czy luki 1-2 wymagają rundy 2 przed integracją.
DEPLOY/PUSH: NIE WYKONANO
