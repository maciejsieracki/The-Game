STATUS: PASS-WITH-NOTES (etap częściowy; TEMAT NIE ZAMKNIĘTY — K1, K2, K3 i K4 tylko częściowo)
DOMAIN: GAME
TEMAT: R-CLAUDE-D6-WIOSKI-NAGRODY-20270101 (D6-111)
GOAL: Port wykonuje nagrody z wiosek 1:1 jak web (pin 07d2fbd72: gra/src/game/villageRewards.ts, gra/src/main.ts ~31794-31972 checkVillageRewardAt) — losowanie, złoto, jednostka, wykluczenia, zniknięcie wioski, komunikat/zdarzenie.

ZMIANY/COMMIT:
- Commit kodu: 448fc2eb5e (gałąź claude-wip/d6-wioski, worktree /tmp/claude-0/s/681008379446/scratchpad/d6-wioski), baza 8eace0c31d.
- Nowy plik: rust-port/engine/src/domain/village_rewards.rs — czyste funkcje portu: pick_village_reward (z exclude_unit), should_exclude_unit_reward, village_gold_amount (RNG wstrzykiwany), village_tech_progress, village_unit_for_era, find_village_reward_spawn_hex (kolejność dist, odkryty, q, r; garnizon ignorowany przy zajętości; limit stosu liczy garnizon; obce miasto przez can_unit_occupy_city_hex).
- Zmiana: rust-port/engine/src/domain/mod.rs (+1 linia, pub mod village_rewards).
- Zmiana testu: rust-port/engine/tests/village_rewards_web_vectors.rs — nowa funkcja port_functions_match_web_vectors (dodano 98 linii; istniejące asercje nietknięte).
- Poza allowlistą: nic. gra/ nietknięte. Cargo.toml nietknięte (test dopięty do istniejącego targetu suite_g06).
- Poprawka Final Control pkt 1 (zmienne cargo): zastosowana — CARGO_PROFILE_DEV_DEBUG=0, CARGO_PROFILE_TEST_DEBUG=0, CARGO_INCREMENTAL=0, cargo -j 2, prywatny CARGO_TARGET_DIR usunięty po bramkach. Bez npm ci i bez uruchamiania Tauri.

TESTY:
- cargo test -j 2 --test suite_g06 village_rewards: 8 passed, 0 failed (w tym nowy port_functions_match_web_vectors, pick/gold/tech/unit/excludeTable/spawn na wektorach z uruchomionego web, oraz spawn_scenarios_follow_pinned_rule, web_branch_anchors_cover_every_gap_path).
- cargo clippy -j 2 --lib --tests -- -D warnings: czysto (Finished, brak ostrzeżeń).
- rustfmt --check na obu zmienionych plikach: OK.
- git diff --check: OK.
- NIE uruchomiono: pełnych testów silnika (K4), bridge_contract, szybkich bramek. Zakres K4 jest więc NIEDOMKNIĘTY.

BLOKADY (jawna lista — co NIE jest zrobione, względem kryteriów końca):
- K1 PARTIAL: tabela web -> port istnieje dla części czystej (pickVillageReward, shouldExcludeUnitReward, villageGoldAmount, villageTechProgress, villageUnitForEra, findVillageRewardSpawnHex). Brak portu: checkVillageRewardAt (main.ts:31794-31972) — realizacja nagrody, ścieżki AI/hot-seat (ownerId>0 przez ai*ByOwner), komunikaty/zdarzenie. Brak portu wejść na ścieżkach ruchu: G4 main.ts:31643, G5 main.ts:42537, G6 main.ts:43693, G7 main.ts:43644, G8 main.ts:44148, G9 main.ts:44139 (luki jawne, zgodnie z nagłówkiem vectors/test).
- K2 PARTIAL: port-vs-web dla funkcji czystych wykonany na wektorach z uruchomionego kodu web (pin 07d2fbd72). NIE wykonano pomiaru sekwencji losowania całej nagrody: web używa Math.random bez ziarna w checkVillageRewardAt (Math.random dla roll, rand dla złota, id jednostki), więc zgodność ziarna/kolejności zużycia RNG wymaga najpierw wstrzyknięcia RNG po stronie web i nie została zweryfikowana.
- K3 NIE ZROBIONE: zapis/wczytanie (lootedVillageHexKeys, zlupienie wioski nie wraca po save/load), usunięcie wioski z mapy przy wejściu, playable.rs:510 `villageRewardsEnabled:NOT_IMPLEMENTED` nadal obecne. Testy czerwieniejące przed poprawką nie dotyczą jeszcze integracji (nie ma wpięcia).
- K4 PARTIAL: patrz TESTY — pełne testy silnika, bridge_contract i szybkie bramki nie uruchomione w tej rundzie.
- Spawn nie jest jeszcze wykonywany przez ścieżkę gry (tylko przez funkcję czystą); scenariusze spawnu z vectors.json przechodzą na kodzie portu.
- Zakres wykracza poza jedną rundę: wymaga stanu wiosek w sesji (map.features village nie jest zdejmowana przy wejściu, playable_movement.rs:71 mówi wprost, że ruch nie czyta wiosek), wpięcia w ścieżki ruchu i AI oraz zapisu. To kolejne rundy.

RUNDY: 1/10 (runda zużyta na część czystą; temat otwarty).
NASTĘPNY KROK: Runda 2 — (a) wpięcie stanu wiosek: zdejmowanie wioski przy pierwszym wejściu gracza i zapis zlupionych heksów w stanie sesji; (b) wpięcie checkVillageRewardAt do ścieżek ruchu G4-G9 z wstrzykniętym RNG; (c) usunięcie NOT_IMPLEMENTED z playable.rs:510 dopiero po testach czerwieniejących i zielonych; (d) pełne testy silnika, clippy, bridge_contract. Przed rundą 2 Final Control powinien zdecydować, czy dopuścić AI/hot-seat w tym temacie, czy rozdzielić go na osobny temat.
DEPLOY/PUSH: NIE WYKONANO
