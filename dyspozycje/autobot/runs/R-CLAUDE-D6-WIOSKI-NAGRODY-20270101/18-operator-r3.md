STATUS: DECISION_REQUIRED
DOMAIN: GAME
TEMAT: R-CLAUDE-D6-WIOSKI-NAGRODY-20270101 (D6-111)
GOAL: Port wykonuje nagrody z wiosek 1:1 jak web (pin 07d2fbd72). Runda 3: naprawa ustalen FC z rundy 2 (K1-K4, zarzuty 2 i 3). Temat pozostaje OTWARTY; nie jest gotowy do integracji.
ZMIANY/COMMIT: rust-port/engine/src/domain/village_rewards_session.rs (commit w worktree claude-wip/d6-wioski, SHA w sekcji NASTEPNY KROK po commicie). Zmiany:
  - check_village_reward_at: guard na poczatku funkcji. Dla wlasciciela ludzkiego innego niz glowne miejsce (`is_human && !is_primary_human_owner`) zwraca `Ok(NoVillage)` przed jakakolwiek zmiana stanu i bez zuzycia losowan. Zamyka zarzut 2 (nit) dla publicznej funkcji, nie tylko dla haka marszu.
  - import `is_primary_human_owner` z player_research; import `PlayablePlayer` w module testow.
  - nowy test `check_village_reward_at_refuses_secondary_human_seat`: drugie miejsce ludzkie (id 2, is_human=true), wioska zostaje na mapie, skrypt losowan pusty (ewentualne zuzycie losowania przerywa test), brak nauki na glownym miejscu.
  Allowlista: tylko rust-port/engine/src/domain/village_rewards_session.rs (+ ten katalog runu). Diff: 44 wstawienia, 3 usuniecia. `git diff --check` czysto. gra/ nietkniete. Zarzut 1 (rollback) bez zmian, zweryfikowany ponownie testem failed_science_step_keeps_village_on_map.
TESTY (pomiar operatora na worktree, CARGO_TARGET_DIR poza repo, incremental off, debug off):
  - cargo test --lib village_rewards: 9 passed, 0 failed (w tym nowy test).
  - cargo test (pelny pakiet civ-engine, bez filtra, do konca): EXIT 0, 52 wynikow "test result: ok" (kazda binarka i doctest), suma passed 6024, 0 failed. Zawiera: lib 290 passed, bridge_contract 70 passed, 0 failed (suite_g06 w tym samym przebiegu).
  - cargo clippy --lib --tests -- -D warnings: EXIT 0.
  - git diff --check: czysto.
  - Log pelnego testu: /tmp/claude-0/s/681008379446/scratchpad/d6-wioski-fulltest.log; log clippy: /tmp/claude-0/s/681008379446/scratchpad/d6-wioski-clippy.log.
  - Nie wykonano: testy mutacyjne "czerwienieja przed poprawka" dla K3; pomiar web (K2); uruchomienie aplikacji Tauri (zakaz w dispatchu).

ODPOWIEDZI NA USTALENIA FC (runda 3):

K1 (tabela web -> port z plik:linia, AI i hot-seat jawnie). CZESCIOWO. Tabela ponizej obejmuje galezie zweryfikowane grepem na pinie 07d2fbd72 i w porcie. Linie web, ktorych nie sprawdzono co do dokladnego numeru, sa oznaczone "~".

| Element web (07d2fbd72) | Linia web | Odpowiednik w porcie | Status |
|---|---|---|---|
| checkVillageRewardsAlongPath, ruch gracza (movePath) | main.ts:31643 (u.ownerId === humanOwnerId) | playable_movement.rs:748-761 (hak, bramka is_human && is_primary_human_owner) | OK, tylko glowne miejsce |
| checkVillageRewardAt (calosc) | main.ts:31794 | village_rewards_session.rs:93 check_village_reward_at + :137 apply_village_reward | OK |
| isVillageRewardUnitMilitary(era) | main.ts:31764 | brak; port przekazuje false na sztywno | LUKA (zarzut 3) |
| losowanie kategorii pickVillageReward(Math.random(), {excludeUnit}) | main.ts:31853; game/villageRewards.ts:79 | village_rewards.rs:48 pick_village_reward; wywolanie village_rewards_session.rs:158 | OK, excludeUnit: patrz zarzut 3 |
| shouldExcludeUnitReward (spawn-hex owner) | game/villageRewards.ts:113; main.ts ~31842-31850 | village_rewards.rs:70 should_exclude_unit_reward; wywolanie z false | LUKA (stan nie ma wlasciciela heksu) |
| villageGoldAmount(era, Math.random) | game/villageRewards.ts:133 | village_rewards.rs:86; grant_gold village_rewards_session.rs:211 | OK |
| villageTechProgress(era) | game/villageRewards.ts:141 | village_rewards.rs:94 | OK |
| villageUnitForEra(era) | game/villageRewards.ts:147 | village_rewards.rs:100 | OK |
| findVillageRewardSpawnHex | game/villageRewards.ts:181; main.ts ~31838 | village_rewards.rs:133; find_spawn village_rewards_session.rs:233 | OK |
| galaz zloto / brak aktywnych badan (fallback zloto) | main.ts ~31822-31845 | apply_village_reward (village_rewards_session.rs:137), tech bez badania -> zloto | OK |
| galaz nauka: grantGold / postep + researchStep | main.ts ~31846-31900 | grant_village_science (player_research.rs), village_rewards_session.rs:137 | OK dla glownego miejsca; researchStep natychmiastowy: OK; awans epoki z nauki (reconcilePlayerEraFromResearch): LUKA |
| galaz jednostka: units.push, id 'wioska_..._Math.random()' | main.ts:31926 | spawn_reward_unit village_rewards_session.rs:276 | OK (id deterministyczny w porcie; patrz RNG nizej) |
| komunikat/zdarzenie (summary, icon, evKind, toast) | main.ts ~31900-31975 | village_rewards_session.rs (bez UI); komunikat bledu w state.status playable_movement.rs:758 | LUKA: komunikat sukcesu/zdarzenia dla UI niezaimplementowany |
| AI: checkVillageRewardsAlongPath(path, u.ownerId) | main.ts:42537 | brak (hak tylko gracz) | LUKA AI (G5) |
| Zwiadowca: checkVillageRewardAt(u.q,u.r) | main.ts:43693 | brak | LUKA (G6) |
| Animacja konca tury G7 | main.ts:43644 | brak bezposredniego odpowiednika; ruch gracza przez playable_movement | LUKA (do sprawdzenia przy G7) |
| Hot-seat: drugie miejsce ludzkie | (web: ownerId===0 zawsze gracz) | guard check_village_reward_at (NOWY w rundzie 3) + bramka haka; nagrody nie sa wykonywane | LUKA JAWNA (D6-33) |
| Wykluczenie terytorialne (owner hexa) | main.ts:31842-31850 | brak modelu wlasciciela heksu | LUKA (zarzut 3) |
| lootedVillageHexKeys (regeneracja z seeda) | main.ts:31802 | zdjecie wioski w map.features, serde | OK (test move_unit_over_village_loots_it_and_serde_keeps_it_looted) |

K2 (ta sama sekwencja losowan co web, pomiar uruchomionym kodem web). NIE WYKONANO; WYMAGA DECYZJI WLASCICIELA. Ustalenie nowe, wazne dla decyzji: web ciagnie Math.random() w dwoch miejscach jednej nagrody: kategoria (main.ts:31853), kwota zlota (villageGoldAmount, rand domyslnie Math.random) oraz przy jednostce suffix id `'wioska_' + ... + Math.random().toString(36)` (main.ts:31926). Ten ostatni losuje tez globalny strumien, z ktorego korzystaja kolejne rzuty w grze. Port nie ma globalnego strumienia: `village_rolls` (village_rewards_session.rs:47) tworzy strumien pochodny od ziarna, tury i wspolrzednych heksu, a id jednostki jest deterministyczne. Zatem wymog "ta sama sekwencja co web" nie jest osiagalny w obecnym ksztalcie bez decyzji zakresowej. Mozliwe drogi: (a) harness poza gra/ z git archive 07d2fbd72 i wstrzyknietym RNG, porownujacy sekwencje rzutow w scenariuszu; (b) zastapienie kryterium testem kolejnosci zuzycia w porcie (kategoria, kwota, brak losowania dla jednostki poza id). Wybor (a) vs (b) i zgoda na to, ze globalny strumien web nie jest odtwarzany, sa decyzja wlasciciela.

K3 (zapis i wczytanie; zlupiona wioska nie wraca; testy czerwienieja przed poprawka; playable.rs:510 NOT_IMPLEMENTED usuniete). CZESCIOWO.
  - Test serde (move_unit_over_village_loots_it_and_serde_keeps_it_looted) jest zielony. Test przez save_json/load_json NIE dodany: sciezka save_json/load_json jest cfg(not(test)) i nie da sie jej wywolac z testu jednostkowego bez zmiany granicy (decyzja o zakresie testu integracyjnego z #[path] lub o wydzieleniu czystej funkcji zapisu).
  - Dowod "czerwienieje przed poprawka" nie wykonany (brak mutacji).
  - playable.rs:510 "villageRewardsEnabled:NOT_IMPLEMENTED" pozostaje. Zgodnie z komentarzem w village_rewards.rs:16 usuwamy go dopiero po podpieciu AI i zwiadowcy (LUKI G5/G6), co nie jest zrobione. Kryterium K3 w tym zakresie NIESPELNIONE.

K4 (pelne testy silnika, clippy, bridge_contract, szybkie bramki). SPELNIONE dla pelnego pakietu i clippy: cargo test (civ-engine, pelny) EXIT 0, 6024 passed, 0 failed; bridge_contract 70/70; clippy EXIT 0; diff check czysto. "Szybkie bramki" nadal bez zdefiniowanego polecenia w dispatchu: zgloszone do decyzji (obecnie uznane za pokryte pelnym pakietem).

Zarzut 2 (nit): ZAMKNIETY w rundzie 3 (guard w check_village_reward_at + test). Latentne ryzyko z rundy 2 usuniete dla publicznej funkcji.

Zarzut 3 (should_exclude_unit_reward(..., false) na sztywno; web main.ts:31850 isVillageRewardUnitMilitary(era)): NIE ZMIENIONE w rundzie 3, zgodnie z ustaleniem FC (przy wprowadzeniu modelu terytorium). Pozostaje jawna luka, bez wplywu dopoki stan nie ma wlasciciela heksu.

Zarzut 1: ZAMKNIETY (bez zmian, ponownie zweryfikowany).

DO DECYZJI CZLOWIEKA (ten temat nie moze przejsc dalej bez nich):
1. K2: harness poza gra/ (wariant a) czy test kolejnosci zuzycia w porcie (wariant b), oraz zgoda na to, ze globalny strumien Math.random web (w tym suffix id jednostki) nie jest odtwarzany.
2. K3: czy test zapisu ma byc integracyjny (#[path] na save_json/load_json) czy wydzielenie czystej funkcji zapisu; czy kryterium "NOT_IMPLEMENTED usuniete" zostaje odlozone do podpiecia AI/zwiadowcy.
3. Zakres: hot-seat (D6-33), wykluczenie terytorialne (model wlasciciela heksu), awans epoki z nauki, komunikat/zdarzenie UI, AI (G5), zwiadowca (G6), G7 animacji, czy ida do osobnych tematow.
4. K4: czy "szybkie bramki" to pelny pakiet (obecnie tak uznane) czy konkretne polecenie.

NASTEPNY KROK: Evaluator i Final Control rundy 3 na commicie z worktree (ta sama sciezka). Decyzje 1-3 wlasciciela przed dalsza runda. Temat NIE jest gotowy do integracji; READY_FOR_DEPLOY niedopuszczalny.
RUNDY: 3/10
DEPLOY/PUSH: NIE WYKONANO
