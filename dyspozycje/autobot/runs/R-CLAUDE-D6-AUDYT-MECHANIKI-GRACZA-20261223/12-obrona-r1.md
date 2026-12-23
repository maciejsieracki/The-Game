# Obrona r1: R-CLAUDE-D6-AUDYT-MECHANIKI-GRACZA-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: INFORMATIONAL
TEMAT: R-CLAUDE-D6-AUDYT-MECHANIKI-GRACZA-20261223 (pozycja 27 D6, tylko odczyt)
GOAL: poprawić audyt.md po zarzutach 1-6 Evaluatora r1 (raport 11-evaluator-r1.md), każdy zarzut osobno, z dowodem plik:linia; zmiany wyłącznie w katalogu runu.
ZMIANY/COMMIT: allowlista runu. Zmieniony: `dyspozycje/autobot/runs/R-CLAUDE-D6-AUDYT-MECHANIKI-GRACZA-20261223/audyt.md`. Nowy: `.../12-obrona-r1.md` (ten plik). Commit tematowy na gałęzi `claude-wip/d6-audyt-gracz`, SHA w polu `commit` wyniku. Poza allowlistą nic nie zmieniono: `gra/` nietknięte, kod Rust nietknięty, `11-evaluator-r1.md` (untracked, nie mój) nie dodany do commita.
TESTY:
- `git diff --check` w worktree tematu: czysto (rc=0), przed commitem i po nim.
- Cargo i npm nie uruchamiano (dispatch: „Cargo niepotrzebne”). Brak katalogu `.target`, nic do usunięcia.
- Web czytany wyłącznie przez `git show 07d2fbd72:...` i zapisy do scratchpadu (`main-web-pin.ts`, `save-web-pin.ts`, `vr-web-pin.ts`), nie w repo.
- Rust czytany grep/odczytem na commicie 7476259 (worktree HEAD 74762590 = ten sam stan Rust).
- Wszystkie nowe cytowania sprawdzone grep-em lub odczytem linii przed wpisem.
BLOKADY: brak. Zarzut 1, podpunkt o `exec_ai_unit_purchase` → `validate/spend_recruitment`, odrzucony z dowodem (poniżej); Evaluator r2 powinien to zweryfikować.
RUNDY: 1/5 (obrona r1, ten sam temat i gałąź).
NASTĘPNY KROK: Evaluator r2 sprawdza poprawki i odrzucony podpunkt zarzutu 1, potem Final Control.
DEPLOY/PUSH: NIE WYKONANO

## Odpowiedzi na zarzuty

1. PRZYJMUJĘ (główny zarzut), ODRZUCAM podpunkt o zakupie AI.
   - Przyjęte: `advance_recruitment` (non-gated) ma definicję w `src/` (`rust-port/engine/src/domain/production_units.rs:3219`), więc „brak definicji w src/” było błędne. Rekrutacja AI jest w ścieżce fazy Ai: `advance_turn` faza `Ai` (`playable.rs:2388`) → `run_ai_phase_session` (`playable.rs:2390`, def. `ai_turn_exec.rs:705`) → `run_phase_with` (`ai_turn_exec.rs:711`) → `complete_ai_recruitment` (`ai_turn_exec.rs:717`, def. `ai_turn_purchase.rs:503`) → `advance_recruitment_gated` (`ai_turn_purchase.rs:536`, def. `production_units.rs:3247`). Zakup AI: `execute_ai_commands_with` (`ai_turn_exec.rs:620`, wołane z `run_phase_with` `:739`) → `exec_ai_unit_purchase` (`ai_turn_exec.rs:644`; def. `ai_turn_purchase.rs:358`) → `enqueue_recruitment` (`ai_turn_purchase.rs:486`).
   - Odrzucone: zdanie, że `exec_ai_unit_purchase` używa `validate_recruitment`/`spend_recruitment` (`ai_zakup_jednostki.rs:187,194`). Dowód: `grep -n "validate\|spend_\|recruitment::" rust-port/engine/src/domain/ai_turn_purchase.rs` nie zwraca żadnego wywołania (tylko import `recruitment::army_merge::UnitCostPace` i `recruitment::manpower`). Ścieżka zakupu AI używa `should_ai_purchase_unit` (`:401`), `can_afford_building_stock` (`:443`) i `try_deduct_unit_spawn_costs_empire`. `ai_zakup_jednostki.rs:187,194` należy do `ai_try_purchase_unit` (`:168`), które wołane jest wyłącznie z `run_ai_purchase_commands` (`war_turn_declare.rs:465-474`), a ta z `tests/p6_wire_war_declare.rs:238,272,299`. To klocek testowy, nie ścieżka produkcyjna.
   - Dopisane do audytu: §2 B (łańcuch rekrutacji AI, łańcuch zakupu AI, `validate`/`spend` z listą wołających, `advance_recruitment` jako KLOCEK), wiersz 2 tabeli (gracz BRAK, AI JEST), §2 D, K2.3 b) i K2.3 kryt. 5.

2. PRZYJMUJĘ — naprawione.
   - Web `gra/src/main.ts:31846-31851`: `excludeUnit = shouldExcludeUnitReward({...})`; `:31853` `pickVillageReward(Math.random(), { excludeUnit })`.
   - `gra/src/game/villageRewards.ts:81-84`: przy `excludeUnit` losowanie tylko złoto (`r < 5/8`) i nauka (reszta), bez jednostki. Bez wykluczenia: `:85-87` (złoto `<0.5`, nauka `<0.8`, jednostka reszta).
   - `villageRewards.ts:113-121`: `shouldExcludeUnitReward` daje `false` przy braku heksu spawnu, przy jednostce cywilnej, przy `spawnHexOwnerId === null` i gdy właściciel spawnu = gracz.
   - Audyt: §4 A krok 3 (cała gałąź z plik:linia), K2.2 kryt. 2 (renormalizacja 5/8 : 3/8, `should_exclude_unit_reward`) i kryt. 4 (test tabeli prawdy i rozkładu, nie tylko odmowa spawnu).

3. PRZYJMUJĘ — naprawione.
   - Web `main.ts:39517` (`postCaptureLawActive`), `:39518-39519` (`ordPct = applyPostCaptureLawOverride(...)`), `post-capture-law.ts:125-135` (`porPct` z `prawPct = POST_CAPTURE_LAW_PCT = 100`, `post-capture-law.ts:25`), `post-capture-law.ts:161` (`revoltRisk: 0`), `main.ts:39534-39535` (`effectiveRevoltRisk = 0`), `main.ts:39543-39550` (przy `osiedleImmune || postCaptureLawActive`: `revoltGraceRemaining = null`, bez tykania, `revoltWarning: false`), `main.ts:39552` (`updateRevoltGrace` po override).
   - Rust zgodny: `order_effects_lane.rs:766` (`post_active`), `:798` (`effective_revolt_risk`), `:805-812` (zerowanie przy `osiedle_immune || post_active`), `:193` (`apply_post_capture_law_override`).
   - Audyt: nowy punkt „Kolejność i warunki przed licznikiem” w §3 A, doprecyzowany wniosek „piąta tura” (dotyczy tylko miasta bez immunitetu i bez Prawa), §3 B (Rust), K2.4 kryt. 1-2.

4. PRZYJMUJĘ — uzupełnione sejwy.
   - §2 A: `cityProd` (`save.ts:396`; zapis `main.ts:37175-37176`, `:37248`; odczyt `main.ts:46445-46450`), `CityProduction` (`production.ts:184`), `budowaTryb` (`cities.ts:728-731`), `pracaPoolByHuman` w `meta` (`main.ts:37284`).
   - §3 A: `cities` w całości (`main.ts:37238`; `save.ts:724`), pola `revoltGraceRemaining` (`cities.ts:973`), `rebelState` (`:975`), `rebelProtectionTurnsRemaining` (`:995`), `postCaptureLawTurnsRemaining` (`:997`); `save.ts` bez specjalnej obsługi (`cities.ts:993`).
   - §4 A: `lootedVillageHexKeys` w `meta` (`main.ts:37436`; odczyt `main.ts:46706-46712`); `villageEventLog` nie jest zapisywany (brak w zakresie `buildSaveGameSnapshot`, `main.ts:37171-37480`).
   - §5 A: `completedWorldWonders`, `placedWorldWonders`, `wonderBuildSites` w `meta` (`main.ts:37449-37451`; odczyt `main.ts:46456-46464`); `SaveGame.meta?: any` (`save.ts:440`).
   - §1 i §6 mają sejw od poprzedniej wersji (bez zmian).

5. PRZYJMUJĘ — naprawione. Zweryfikowane na `7476259`: `pathfinding.rs:2779` (`clear_scout_auto_explore`), `:2963` (`pick_scout_explore_target`), `:2979` (`advance_scout_auto_explore`), `:3057` (`run_scouts_auto_explore`). Zmienione w §1 B.

6. PRZYJMUJĘ — rozstrzygnięte i zapisane.
   - Web faktyczny limit rekrutacji: `recMaxPerTurn = Math.min(unitRecruitmentCapacityPerTurn(1, civMatrixParamForOwner(..., 'prod_szybkosc_jednostki_proc')), recStackFree)` (`main.ts:39805-39807`), oblężenie lub pełny stos pomija kolejkę (`main.ts:39811`).
   - `unitRecruitmentCapacityPerTurn` = `max(1, floor(1·(1+bonus)))` (`production.ts:1399-1404`). Przy premii szybkości poniżej 100% wychodzi 1, czyli „max 1” obowiązuje tylko w tym zakresie.
   - Komentarz „Max 1 ukończenie / turę / miasto (v0.1)” (`production.ts:193`) i stała `RECRUIT_UNITS_PER_TURN = 1` (`production.ts:209`) to wartość domyślna parametru `advanceRecruitmentGated`, nie limit używany w `runWorldEndTurn`.
   - Rust ma tę samą formułę: `ai_turn_purchase.rs:534-535` (`unit_recruitment_capacity_per_turn(1.0, speed_bonus).min(stack_free)`), więc różnica nie jest luką portu.
   - Audyt: §2 A (limit z plik:linia obu stron), §2 C pkt 5, K2.3 kryt. 5.

## Dodatkowe poprawki (poza zarzutami, ta sama sprawa)

- K4, wiersz mechaniki 4: „wpis trwały (max 6)” zmienione na „wpis sesyjny, bez zapisu w save”. Dowód: `villageEventLog.length = 0` w `runWorldEndTurn` (`main.ts:38176`, po `turn++` z `:38156`) i w `switchActiveHuman` (`main.ts:13983`); brak `villageEventLog` w `buildSaveGameSnapshot`. §4 A krok „Po nagrodzie” dopisany z tymi liniami.
- K2.3 b): wyraźnie wskazano, że klocek `advance_recruitment_gated` już działa dla AI, więc szkic nie opisuje go jako nowego.

## Czego nie sprawdzono (NIE_SPRAWDZONO, bez zmian względem r1)

- Pełna treść `exec_ai_unit_purchase` po linii 486 i `ai_turn_exec.rs` poza wskazanymi liniami.
- Pełne `tests/` (poza wskazanymi wywołaniami z grep).
- Spawn jednostki w `applyProductionCompleted` po `tryDeductUnitSpawnCostsEmpire` i `checkBarbCampDestroyedAt` (lista NIE_SPRAWDZONO z r1 nadal aktualna).
