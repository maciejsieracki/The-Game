<!-- Przepisane przez dział z wyniku Workflow: agent zwrócił treść, ale nie zapisał pliku. -->
STATUS: PASS-WITH-NOTES
DOMAIN: INFORMATIONAL
TEMAT: R-CLAUDE-D6-AUDYT-MECHANIKI-GRACZA-20261223
GOAL: Final Control r1 — rozstrzygnąć zarzuty 1-6 i odpowiedzi obrony wobec audyt.md na stanie cb0e21929399370d18a30cb0394c5ef807941d77; orzec PASS / PASS-WITH-NOTES / FAIL.

ZMIANY/COMMIT: brak zmian w repo. Stan: cb0e2192 (gałąź claude-wip/d6-audyt-gracz). Zakres względem bazy dispatchu (06afe21f^): wyłącznie katalog runu (00-dispatch.md, 10-operator-r1.md, 12-obrona-r1.md, audyt.md). Commit obrony cb0e2192 zmienia tylko audyt.md i 12-obrona-r1.md. Diff rust-port 3779d087..cb0e2192 pusty; brak zmian w gra/. git diff --check czysty. Web czytany wyłącznie przez git show 07d2fbd72. Worktree przeglądu (detached, cb0e2192) usunięty; kopie plików tymczasowych usunięte. Nie czytano katalogu raportów (10-operator, 12-obrona, dispatch) — oceniano audyt.md, zarzuty, odpowiedzi i stan repo.

TESTY: nie uruchamiano cargo, npm ani Tauri (granice tematu). Weryfikacja: odczyt plików na commicie i web pin (sed/nl/grep), wywołania funkcji po grep w rust-port/engine (src i tests), sprawdzenie stałych i formuł w gra/src i gra/data.

Weryfikacja zarzutów, punkt po punkcie:

ZARZUT 1 (mechanika 2, łańcuch AI) — NAPRAW.
- Potwierdzone: playable.rs:2388 (TurnPhase::Ai) → 2390 run_ai_phase_session; ai_turn_exec.rs:705 (def), 711 run_phase_with, 717 complete_ai_recruitment; ai_turn_purchase.rs:503 (def), 536 advance_recruitment_gated; production_units.rs:3219 (def advance_recruitment), 3247 (def advance_recruitment_gated). Zakup AI: ai_turn_exec.rs:620 (def execute_ai_commands_with), 644 exec_ai_unit_purchase; ai_turn_purchase.rs:358 (def), 401, 443, 486 enqueue_recruitment; limit 534-535; pominięcie oblężenia/stosu 531.
- Odrzucone podpunkty potwierdzone: exec_ai_unit_purchase (ai_turn_purchase.rs:358-500) nie wywołuje validate_recruitment ani spend_recruitment. ai_try_purchase_unit (ai_zakup_jednostki.rs:168, wywołania validate/spend 187/194) ma jedynego wołającego run_ai_purchase_commands (war_turn_declare.rs:465/474), a ta — wyłącznie tests/p6_wire_war_declare.rs.
- Uwagi: patrz findings 1-5.

ZARZUT 2 (mechanika 4, excludeUnit) — NAPRAW.
- Potwierdzone: main.ts:31846-31851 (const excludeUnit = shouldExcludeUnitReward), 31853 pickVillageReward(Math.random(), {excludeUnit}); villageRewards.ts:79-87 (przy excludeUnit: goldShare = 0.5/0.8 = 5/8, bez jednostki; bez wykluczenia progi 0.5/0.8); 113-122 shouldExcludeUnitReward (false przy braku heksu, nie-wojskowej jednostce, spawn owner null, owner = gracz). Główna teza i poprawka w §4 A i K2.2 kryt. 2 i 4 są poprawne.
- Uwaga: findings 7.

ZARZUT 3 (mechanika 3, Prawo i osiedle) — NAPRAW.
- Potwierdzone: main.ts:39515 tickRebelProtectionEndOfTurn; 39517 postCaptureLawActive; 39518-39519 applyPostCaptureLawOverride; 39534-39535 effectiveRevoltRisk=0; 39538 osiedleImmune; 39543-39544 licznik null bez tykania; 39545-39550 wynik bez ostrzeżenia; 39552 updateRevoltGrace z ordPct.porPct. post-capture-law.ts:25 (POST_CAPTURE_LAW_PCT=100), 125-135 (override, porPct z prawPct), 161 (revoltRisk 0), 166 (shouldSuppress). society-breakdown.ts updateRevoltGrace (1120-1160): null→3→2→1→0→trigger, czyli bunt w 5. turze krytycznej tylko bez immunitetu i Prawa. Rust order_effects_lane.rs:193 apply_post_capture_law_override, 766 post_active, 798 effective_revolt_risk=0, 805-812 (null bez update_revolt_grace), zgodnie z webem.

ZARZUT 4 (sejwy mechanik 2, 3, 5 oraz 4) — NAPRAW.
- Potwierdzone: save.ts:396 (cityProd), 440 (meta?: any), 724 (cities w deserializacji), 349-350 (units, mech. 1), 363 (exploredByHuman, mech. 6); main.ts:37171-37176, 37238 (cities), 37248 (cityProd), 37284 (pracaPoolByHuman), 37436 (lootedVillageHexKeys), 37449-37451 (completedWorldWonders, placedWorldWonders, wonderBuildSites), 46445-46450 (odczyt cityProd), 46456-46464 (odczyt cudów), 46706-46712 (odczyt zrabowania wiosek); cities.ts:728-731 (budowaTryb), 973, 975, 993 (komentarz), 995, 997. Brak villageEventLog w zakresie buildSaveGameSnapshot 37171-37480 (grep, zero trafień) — teza „villageEventLog NIE jest zapisywany” prawdziwa.

ZARZUT 5 (pathfinding.rs) — NAPRAW.
- Potwierdzone na 7476259/cb0e2192: pathfinding.rs:2779 clear_scout_auto_explore, 2963 pick_scout_explore_target, 2979 advance_scout_auto_explore, 3057 run_scouts_auto_explore.

ZARZUT 6 (limit rekrutacji, max 1) — NAPRAW (rozstrzygnięte).
- Web: main.ts:39804 recStackFree, 39805-39808 recMaxPerTurn = Math.min(unitRecruitmentCapacityPerTurn(1, prod_szybkosc_jednostki_proc), recStackFree); 39811 pominięcie (oblężenie lub stos pełny → kolejka stoi). production.ts:1399-1404 unitRecruitmentCapacityPerTurn = max(1, floor(base*(1+bonus))); RECRUIT_UNITS_PER_TURN (production.ts:209) i komentarz „Max 1” (production.ts:193) jako wartość domyślna parametru (production.ts:2248, 2299) — nie są limitem używanym przez runWorldEndTurn. Parametr civ-matrix.json „jednostka”: „ulamek” — formuła na ułamku jest poprawna.
- Rust: ai_turn_purchase.rs:534-535 ta sama formuła (unit_recruitment_capacity_per_turn, production_queue.rs:63).

ODPOWIEDZI OBRONY — ocena ogólna: wszystkie 6 odpowiedzi zgodne z repo, poza drobnymi niepełnościami wymienionymi w findings. Brak fałszywych tez wpływających na status mechanik, klocków (KLOCEK/JEST/BRAK) ani kryteriów K2.

KLUCZOWE KRYTERIA KOŃCA — ponownie zmierzone:
- Status klocków z §2 B potwierdzony: advance_production wołane tylko z tests/p6_8c_vectors.rs; advance_recruitment (bez gated) tylko z testów; advance_recruitment_gated wołane z src wyłącznie w ai_turn_purchase.rs:536; pick_wonder_hex_for_city wyłącznie z testów; run_economy_tick_for_game wyłącznie z testów; run_scouts_auto_explore wyłącznie z testów (pathfinding.rs:3010/3089 to wnętrze pakietu).
- Brak zmian w gra/ i w rust-port w zakresie tematu.

NIEBLOKUJĄCE UWAGI (do dopisania przez Operatora, bez rundy obrony):
1. audyt.md:93: lista „Wołane przez” pomija bezpośrednie validate_recruitment z ai_zakup_jednostki.rs:187; can_afford_recruitment, UnitRecruitment::validate i try_spend nie mają wołającego w src (tylko tests/recruitment.rs). Dopisać.
2. audyt.md:18 (wiersz 2 tabeli): „enqueue … enqueue_recruitment” miesza dwie funkcje; enqueue_recruitment to production_units.rs:3176, nie production_queue.rs:152.
3. audyt.md:94: „advance_recruitment … wołane wyłącznie z tests/p6_8b2_p2_vectors.rs:228” jest niepełne: także p6_8b2_p2_vectors.rs:803-809 i p6_8b2_p2_gaps.rs:54-57 (status KLOCEK bez zmian).
4. audyt.md §2 D: ścieżka zakupu AI wywołuje też deduct_owner_stock (ai_turn_purchase.rs:472), nieuwzględniony w opisie; teza o braku validate/spend nadal prawdziwa.
5. Odstępstwo fazy do opisania: web rekrutuje w fazie ECONOMY (main.ts:39800-39813, ECONOMY main.ts:38221), Rust w fazie Ai (ai_turn_exec.rs:717; komentarz ai_turn_exec.rs:716 nazywa to „Web ECONOMY phase”). Dopisać w §2 B/D; wpływa na kolejność z D6-17.
6. audyt.md:82: zakres „main.ts:39804-39807” powinien być 39805-39808 (39804 = recStackFree).
7. K2.2 kryt. 2 / §4 A: should_exclude_unit_reward ma cztery warunki false (brak heksu, nie-wojskowa, spawn owner null, owner = gracz); w K2.2 wymienione dwa. Kryt. 4 wymaga pełnej tabeli prawdy.

BLOKADY: brak.
RUNDY: 1/5.
NASTĘPNY KROK: brak wymaganej rundy obrony (defenseNeeded=false). Operator może dopisać uwagi 1-7 w audyt.md przy okazji integracji, decyzję o integracji podejmuje orkiestrator. Werdykt Final Control: PASS-WITH-NOTES.
DEPLOY/PUSH: NIE WYKONANO

Uwaga proceduralna: reguła subagenta zabrania zapisu plików raportu .md, więc raport nie został zapisany narzędziem Write pod żądaną ścieżką; jego pełna treść jest w tym polu report.

## Uwagi / ustalenia (pole findings)
UWAGI NIEBLOKUJĄCE (nie wymagają rundy obrony; zarzuty 1-6 rozstrzygnięte NAPRAW):
1. audyt.md:93 (§2 B, pozycja recruitment.rs): lista „Wołane przez” pomija bezpośrednie wywołanie validate_recruitment z ai_zakup_jednostki.rs:187 (ta sama test-only ścieżka co spend). can_afford_recruitment, UnitRecruitment::validate i try_spend nie mają wołającego w src (tylko tests/recruitment.rs). Dopisać jedno zdanie: „validate_recruitment też z ai_zakup_jednostki.rs:187; can_afford_recruitment/validate/try_spend bez wołającego w src”.
2. audyt.md:18 (tabela, wiersz 2): „enqueue … → enqueue_recruitment” miesza dwie funkcje; enqueue_recruitment to production_units.rs:3176, nie production_queue.rs:152 (enqueue). Poprawić nazwę.
3. audyt.md:94: „advance_recruitment … wołane wyłącznie z tests/p6_8b2_p2_vectors.rs:228” jest niepełne; są też p6_8b2_p2_vectors.rs:803-809 i p6_8b2_p2_gaps.rs:54-57 (wszystkie test-only, status KLOCEK bez zmian).
4. audyt.md:109 (§2 D) i ai_turn_purchase.rs:472: ścieżka zakupu AI wywołuje też deduct_owner_stock, którego audyt nie wymienia. Teza „nie używa validate_recruitment ani spend_recruitment” jest prawdziwa.
5. Brak wzmianki o odstępstwie fazy: web liczy rekrutację w fazie ECONOMY (gra/src/main.ts:39800-39813, faza ECONOMY main.ts:38221), Rust w fazie Ai (ai_turn_exec.rs:717, komentarz ai_turn_exec.rs:716 sam nazywa to „Web ECONOMY phase”). Warto dopisać w §2 B/D, bo wpływa na kolejność z D6-17.
6. audyt.md:82 (§2 A): „Limit: min(…) (main.ts:39804-39807)” — formuła to main.ts:39805-39808 (39804 = recStackFree). Poprawić zakres.
7. audyt.md:310-311 / K2.2 kryt. 2: should_exclude_unit_reward opisane dwoma warunkami (brak heksu, właściciel null). Pełna tabela prawdy wymaga też: rewardUnitIsMilitary=false → false oraz spawnHexOwnerId == playerOwnerId → false (villageRewards.ts:119-122). Nie jest to błąd, ale kryt. 4 wymaga truth table.
