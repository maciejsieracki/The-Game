# Raport Evaluatora r1: R-CLAUDE-D6-AUDYT-MECHANIKI-GRACZA-20261223

STATUS: FAIL
DOMAIN: INFORMATIONAL
TEMAT: R-CLAUDE-D6-AUDYT-MECHANIKI-GRACZA-20261223 (pozycja 27 D6, tylko odczyt)
GOAL: audyt sześciu mechanik gracza (D6-27): dla każdej reguła webu (pin 07d2fbd72) z plik:linia, stan Rust (baza 3779d087) z klockami i brakami, szkic dispatchu, kolejność tematów i dane zdarzeń dla D3.
ZMIANY/COMMIT: oceniany commit 7476259065139dfd6942ba9287d2f1ab949c777c. Zakres względem bazy 3779d087: 3 pliki, wszystkie w allowliście runu (00-dispatch.md, 10-operator-r1.md, audyt.md), 833 wstawienia. Poza katalogiem runu brak zmian, `gra/` nietknięte. Kod nie był zmieniany, nic nie commitowano.
TESTY:
- `git diff --check` 3779d087..7476259: czysto (rc=0).
- Cargo nie uruchamiano (zgodnie z dispatchem). Natywnej aplikacji nie uruchamiano.
- Web czytany wyłącznie przez `git show 07d2fbd72:...`. Rust sprawdzany przez grep i odczyt w świeżym worktree na commicie 7476259 (usunięty po weryfikacji).
- Sprawdzono wybrane cytowania web i Rust (nie wszystkie). Wyniki: sekcje "Ustalenia" i "Potwierdzone"; czego nie sprawdzono: sekcja "Nie sprawdzone".
BLOKADY: 3 zarzuty blokujące (pkt 1-3), 1 uzupełnienie K1 (pkt 4), 2 uwagi (pkt 5-6).
RUNDY: 1/5. Werdykt FAIL. Po poprawce Operatora (ten sam ID, gałąź claude-wip/d6-audyt-gracz) kolejna runda 2/5.
NASTĘPNY KROK: Operator r2 poprawia wskazane punkty (1-4, a także 5-6 jeśli są tanie). Potem Evaluator r2, Final Control.
DEPLOY/PUSH: NIE WYKONANO

## Ustalenia (numerowane, plik:linia, oczekiwana poprawka)

1. [ZARZUT BLOKUJĄCY: błędne "brak" w mechanice 2] `audyt.md:18` (wiersz 2 tabeli: "BRAK"), `audyt.md:90-91` (twierdzenia o `recruitment.rs` i `advance_recruitment`), `audyt.md:106` (AI tylko `exec_build`), `audyt.md:309` (K2.3b).
   Stan faktyczny w Rust (commit 7476259): `advance_recruitment` jest zdefiniowany w `rust-port/engine/src/domain/production_units.rs:3219`, a `advance_recruitment_gated` w `:3247`. Oba są wołane przez `complete_ai_recruitment` (`ai_turn_purchase.rs:503`, wywołanie `:536`). Ta funkcja jest wołana w `run_ai_phase_session` (`ai_turn_exec.rs:705`, wywołanie `:717`). Ta z kolei jest wołana z `playable.rs:2388` w `advance_turn` na fazie `TurnPhase::Ai`. Zakup AI: `exec_ai_unit_purchase` (`ai_turn_purchase.rs:358`, wołane z `ai_turn_exec.rs:644`), który używa `validate_recruitment` i `spend_recruitment` (`ai_zakup_jednostki.rs:187,194`).
   Zatem twierdzenia "brak definicji w src/" (`audyt.md:91`) i "wołane wyłącznie przez can_afford/try_spend" (`audyt.md:90`) są błędne. Również kolumna "Rust w sesji" dla mechaniki 2 (`audyt.md:18`) nie uwzględnia klocków rekrutacji AI, które są w ścieżce fazy Ai.
   Poprawka: w §2 B dopisać łańcuch wołań AI (plik:linia, jak wyżej). Rozdzielić ocenę: rekrutacja/zakup gracza BRAK; rekrutacja i zakup AI JEST (ścieżka Ai-fazy, nie tylko test). Zaktualizować wiersz 2 tabeli, K2.3b (`audyt.md:308-309`) i K2.3 kryt. 1-5 tak, by szkic ponownie używał tych klocków i nie opisywał ich jako nowych.

2. [ZARZUT BLOKUJĄCY: niepełna reguła webu, mechanika 4] `audyt.md:166` (wagi kategorii 0.5/0.3/0.2 bez gałęzi wykluczenia), `audyt.md:298` (K2.2 kryt. 2 "progi 0.5/0.8").
   Web: `gra/src/main.ts:31846-31853` liczy `excludeUnit = shouldExcludeUnitReward(...)` i woła `pickVillageReward(Math.random(), { excludeUnit })`. Gdy `excludeUnit` jest prawdziwe (spawn ma właściciela innego niż gracz, jednostka-nagroda jest wojskowa), losowanie idzie tylko na złoto i naukę z udziałami 5/8 i 3/8 (`gra/src/game/villageRewards.ts:81-84`). Jednostki w tej gałęzi nie ma. Warunek `shouldExcludeUnitReward` daje `false` przy braku heksu spawnu lub przy terenie neutralnym (`villageRewards.ts:113-121`).
   Poprawka: w §4 A dopisać tę gałąź z plik:linia. W K2.2 kryt. 2 i 4 wymagać portu renormalizacji (złoto 5/8, nauka 3/8), a nie tylko "wykluczenia spawnu". Dodać warunki `hasSpawnHex` i null-owner.

3. [ZARZUT BLOKUJĄCY: pominięty warunek zmieniający stan, mechanika 3] `audyt.md:113-127` (§3 A, licznik łaski) i `audyt.md:118-121` (ochrona).
   Web, pętla porządku: `main.ts:39519` nadpisuje `ordPct` przez `applyPostCaptureLawOverride` przy aktywnym Prawie. `main.ts:39534` zeruje `effectiveRevoltRisk` przy Prawie. `main.ts:39543-39551`: gdy `osiedleImmune || postCaptureLawActive`, `revoltGraceRemaining` jest ustawiane na `null` i licznik się nie zmniejsza. Dopiero `main.ts:39552` wywołuje `updateRevoltGrace(..., ordPct.porPct, ...)`.
   Audyt opisuje wyłącznie `updateRevoltGrace` i nie podaje zerowania przy osiedlu/Prawie ani nadpisania `porPct` przez Prawo. Sam wniosek "bunt na piątej turze" (`audyt.md:127`) jest poprawny (zweryfikowane ręcznie: null→3, 3→2, 2→1, 1→0, a następnie trigger; `society-breakdown.ts:1120-1160`), ale tylko przy braku immunitetu i Prawa.
   Rust już to odzwierciedla (`order_effects_lane.rs:805-812`, gałąź `osiedle_immune || post_active` zeruje `revolt_grace_remaining`). Audyt tego nie wspomina.
   Poprawka: w §3 A dopisać warunek zerowania licznika i override `porPct` z odwołaniami plik:linia. W K2.4 kryt. 1-2 uwzględnić, że wejściem jest `porPct` po override Prawa, a licznik zeruje się przy immunitecie i Prawie.

4. [UZUPEŁNIENIE K1, nie zarzut z listy blokującej] `sejw` (zapis) jest wymagany przez K1 dla każdej mechaniki, a brakuje go w regule webu mechanik 2 (`audyt.md:71-84`), 3 (`audyt.md:113-130`) i 5 (`audyt.md:197-212`). Mechanika 1 i 6 mają punkt zapisu, mechanika 4 ma go częściowo (`audyt.md:164`).
   Poprawka: w każdej z tych trzech sekcji dodać punkt "Sejw" z polami zapisu z `gra/src/game/save.ts` (plik:linia) albo jawnie wpisać NIE_SPRAWDZONO z powodem.

5. [UWAGA, nie blokuje] Numery linii w Rust w `audyt.md:47`: `pathfinding.rs` podano jako 2778, 2962, 2977, 3055. W commicie 7476259 są to 2779, 2963, 2979, 3057. Poprawić na aktualne.

6. [UWAGA, do rozstrzygnięcia] `audyt.md:82` i `audyt.md:309` (K2.3 kryt. 5: "max 1 ukończenie na turę i miasto" z `production.ts:192-195`). Klocek Rust `advance_recruitment_gated` dostaje limit z `unit_recruitment_capacity_per_turn(1.0, speed_bonus)` (`ai_turn_purchase.rs` w okolicy :530-540), a nie stałą 1. Audyt nie mówi, czy ta różnica jest zamierzona. Poprawka: rozstrzygnąć i zapisać w §2 (plik:linia z obu stron) albo oznaczyć jako NIE_SPRAWDZONO.

## Potwierdzone przez Ewaluatora (bez poprawki)

- Allowlista: diff względem bazy zawiera tylko pliki z katalogu runu (pkt ZMIANY/COMMIT).
- Web, mechanika 1: `main.ts:26085` (`clearPlannedMarch(u.id, true)` przy włączeniu), `:26094` (`autoExplore = true`), `:26125` (wyłączenie), `:43587` (`endActiveHumanTurn`), `:43670` (`runScoutsAutoExplore`), `:43693` (hak wioski), `:43717-43719` (`PLAYER_MOVES_START`, `runPlannedMarchesAtPlayerEndTurn`) w kolejności zgodnej z audytem. `scout-auto-explore.ts` `isScoutUnit` (26-28), `pickScoutExploreTarget` (188), limit kroków 96 (250), filtr `runScoutsAutoExplore` (257-270). `armyMerge.ts:311-316` czyści `autoExplore` przy fortyfikacji.
- Web, mechanika 2: `main.ts:38130` (`runWorldEndTurn`), `:38221` (ECONOMY), `:39765` (`advanceProduction`), `:39747` i `:39755` (pule), `:39792` (`applyProductionCompleted`), `:39796` (auto-budowa), `:39813` (`advanceRecruitmentGated`).
- Web, mechanika 3: `main.ts:39555` (komentarz "tylko człowiek"), `:39567` (`ownerId = REBEL_FACTION_OWNER_ID`), `:39515` i `:39520`, `:18863` i `:18873` (karty ostrzeżenia i buntu), progi 12 i 3 w `society-breakdown.ts:192-193`, `REBEL_FACTION_OWNER_ID = -99` (`:206`), `isOsiedleRevoltImmune` (`:465-473`).
- Web, mechanika 4: `main.ts:31643`, `:31794`, `:31956` (id `village-...`), `:42537`, `:43644`, `:43693`, `:44757` (`villageRewardsEnabled`). Stałe `villageRewards.ts:33-35` (wagi 0.5/0.3/0.2), `:38-48` (złoto 20-50 i nauka 25, skalowane erą; w kodzie mnożnik to e, czyli zgodnie z audytem).
- Web, mechanika 5: `main.ts:4022` (`WONDER_PROD_PREFIX`), `:4096`, `:4320` (`completeWonderBuilt`), `:4405-4420` (wyścig przegrany, notatka rival), `:5245` (`completeWonderOnHex`), `:5279` (przeliczenie epoki), `:5289` i `:5301` (modal mine/rival), `:5318` i `:5333` (mapowe budowy), `:12757` (`showWonderCompletedNoticeDeferred`). Wariant AI bez sprawdzenia `isHuman` w `completeWonderBuilt` potwierdzony.
- Web, mechanika 6: `main.ts:12837-12845` (`hotSeatEnabled`), `:13896` (`switchActiveHuman`), `:43739`, `:43815` (`advanceSeat`), `:43864`, `:43870`. `human-owners.ts:21` (`HUMAN_OWNER_PRIMARY = 0`). `isAiOwner` ma 17 wywołań w pinie (`git grep`, zgodnie z audytem).
- Rust, klocki i braki: `run_scouts_auto_explore` (`pathfinding.rs:3057`) tylko w testach `tests/p6_4_scout.rs`, bez wołającego w `advance_turn` i w `bridge.rs`. `EngineCommand` (`bridge.rs:47`) nie ma wariantów zwiedzania, produkcji, rekrutacji, wiosek ani cudów (lista wariantów sprawdzona). Nagrody z wiosek: brak funkcji `pick_village_reward` itd. w `src/`, `PlayableTile` (`playable.rs:294`) nie ma pola wioski. `pick_wonder_hex_for_city` (`wonder_placement.rs:132`) tylko z testu. `compute_order_lane` tylko przez `order_mult_map` (`turn_economy_inputs_native.rs:343-352`), a ten tylko z `tests/p6_order_lane.rs:1127`. `run_economy_tick_for_game` (`turn_economy_wire.rs:234`) bez wołającego w `src/`. `seed_city_owner_defaults_podzial` (`turn_economy_inputs_podzial.rs:81`) bez wołającego w `src/` (tylko komentarze). Ścieżka AI nie ma cudów (`ai_turn_exec.rs`, brak `wonder`). Planowane marsze wykonywane tylko w `plan_march_to` (`playable_movement.rs:798-902`), nie na końcu tury.
- Rust, hot seat: `HUMAN_PLAYER_ID = PlayerId::new(1)` (`playable.rs:48`, `:1664-1672`), `HUMAN_OWNER_ID = 1` (`turn_war_inputs.rs:82`). `PlayableFogSession.active_seat` (`playable.rs:1452-1455`) tylko odczyt. `EconomyOwnerIsHuman` (`playable.rs:1364`). Stub `let _ = seat;` w `bridge.rs:902-906`.
- Rust, `advance_turn` (`playable.rs:2309`): obsługa Diplomacy, Economy (tykanie oblężenia), Victory i Ai (`:2388`). Faza Production bez logiki. Zgodne z audytem.
- Szkice K2 (6 pozycji, po 5 kryteriów każda, S/M/L, zależności), K3 (kolejność z uzasadnieniem) i K4 (dane zdarzeń z polami) są obecne. Ich treść wymaga poprawek z pkt 1-4.

## Nie sprawdzone przez Ewaluatora (NIE_SPRAWDZONO)

- Web: część spawnu jednostki po `tryDeductUnitSpawnCostsEmpire` w `applyProductionCompleted`, `isAutoBudowaTryb`, `tryAutoEnqueueBuild` (`main.ts:9894`), `checkBarbCampDestroyedAt` i `applyCityVisitBonusesAtHex`, treść `advanceRecruitmentGated` (`production.ts:2244`), warunek `ownerId > 0` przy `main.ts:42537`.
- Rust: odwołania `ai_turn.rs:1258-1261`, `1347-1349`, `ai_turn_core.rs:1271`, stałe `mapgen/villages.rs:22-36`, pełna migracja `compute_order_lane` (`order_effects_lane.rs:830-860`), szczegóły `planned_marches` poza ścieżką `MoveUnit`.
- Pliki `docs/decyzje/PLAN-HOT-SEAT-2-GRACZY.md` i `ui/hotSeatHandoff.ts`.
