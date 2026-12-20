# 10-rozpoznanie — mapa tury AI: web (pin 07d2fbd72) vs port Rust

TEMAT: R-CLAUDE-TURA-AI-ROZPOZNANIE-20261220 · runda 1/5 · rozpoznanie, tylko odczyt (zero zmian kodu i `gra/`).
Zródła: `git show 07d2fbd72:gra/src/main.ts` (`M:`), `…/game/ai.ts` (`A:`); port: `rust-port/engine/src/domain/*` na a9ddf893b.
Odnośniki `M:n`/`A:n` = numery linii w pinie. Stan „NIE_ZMIERZONO" = odczyt kodu bez uruchomienia.

## 1. Web: gdzie tura AI jest wołana

- Wejście końca tury: `runWorldEndTurn(humanOwnerId)` M:38130, wołane z M:43733 (`await runWorldEndTurn`). Fazy (`phaseMark`): WORLD_START M:38132 -> ECONOMY M:38221 -> AI_START M:40305 -> AI_END M:43050 -> (Barbarzyńcy, M:43065+) -> PLAYER_TURN_BEGIN M:43572.
- Reset na starcie (M:38133-38165): flagi buntu, `evictForeignUnitsFromCityHexes`, `enforceArmyStackLimit`, `sweepFortCaptures`, `healInconsistentUnits`, odnowienie ruchu WSZYSTKICH jednostek (`u.ruchLeft = u.ruch`), `turn++`.
- Pętla AI: faza AI inline w `runWorldEndTurn` (AI_START M:40305, `aiOwnerList` M:40378) -> `ownerLoop: for (oi…)` M:40779 po `ownerLoopList` (M:40773; partner pary gracza na czele, D2). Lista właścicieli `aiOwnerList` = każdy `isAiOwner` z jednostką lub miastem, minus `eliminatedOwners` (M:40399-40404).
- Właściwy planista: `decideAITurn` (A:3479) -> `decideAITurnCore` (A:3819); dla miast-państw/kopii `opts.defensiveCopy` -> `decideDefensiveCopyTurn` (A:5397, przekierowanie A:3835). Wołanie w main: M:42127 (`commands = decideAITurn(ownerId, units, cities, map, data, opts)`).

## 2. Kolejność faz w jednym końcu tury (web)

A. PRZED pętlą AI, w fazie ECONOMY (M:38221-40300): ekonomia wszystkich właścicieli (skarbce AI `aiSkarbiecByOwner` M:38975, pula nauki `aiNaukaPoolByOwner` M:38980-38985 z bonusem trudności), potem
   1. badania AI: `runAiResearchForOwner` M:34917 wołane z M:38988-38994 (`chooseAIResearch` A:855 doc; `researchStep`),
   2. administratorzy miast: `aiHireAdministrators` M:10237, wołane M:38996-39003 (tylko major AI),
   3. NIE-AI w tej fazie: handel, religia, wzrost miast, produkcja miast (tick `cityProd`), rekrutacja `rec_*` z `Math.random` M:39827.
B. Faza AI start (M:40305): `pruneInvalidNegotiations` raz na turę (M:~40385), `reconcileAllOwnerErasFromResearch`, lista właścicieli, wasalizacja PM, rzut wojny klastra PM->gracz (`resolveClusterCityStateWarOnPlayer`, `Math.random` M:40435, tylko trudność `hard`), przydział wojen wymuszonych epoki (kroki A-E M:40478-40676, wynik `forcedWarPairingResult` ~M:40755).
C. Per właściciel AI (M:40779-42990), w tej kolejności:
   1. `ensureAiOwnerStartEra`, `upgradeAiUnitsForEra` (M:~40800; nie przy wznowieniu po bitwie `isCommandResume`),
   2. suwaki ekonomii `decideAIEconomySliders` (M:~40810-40900, raz na turę właściciela),
   3. przygotowanie `opts: AITurnOpts` (profil civ, `forcedWarDirective` M:~40940-41052, `computeAbsolutePowerRank`, mgła `visibleHexes`),
   4. DYPLOMACJA PRZED RUCHEM (komentarz C-AI-WOJNA-Q1=A M:41274): relacje do gracza i do innych AI (M:41443 pętla `otherId`), komendy dyplomatyczne `AICmd*` (A:6573-6602: `wypowiedz_wojne`, `zaproponuj_pokoj`, sojusz, pakt, handel, tribut, miasto-za-pokój, przemarsz…) stosowane w M:~42050-42100; wojna w tej turze, atak od następnej; potem `resolvePendingNegotiationsForOwner` (M:42102),
   5. `decideAITurn` (M:42127) + wypady oblężonej armii `lastStandSortieCmdsForOwner` (M:18080) doklejone NA POCZĄTEK listy,
   6. po decyzji: przekierowanie nadwyżki R-AI-WYRAB (M:42170-42270, `podzialPracy` miast), kolejka cudów AI (M:42280-42420, `listBuildableWondersForOwner`),
   7. wykonanie komend (M:42428+): `endTurn` (nic), `move` M:42434 (z `aiCityCaptureAllowed`, bitwy -> `aiTurnAwaitingBattle`/`aiCmdResume` = wznowienie po animacji), `foundCityAt` M:42551 (`evaluateFoundCityAffordance`, `withinTerritory`), `attack` M:42600, `build` M:42687 (kandydat + `fallbackIds`, zakup za złoto `ai_try_purchase`), `buildImprovement` M:42878.
D. Po pętli: pokój AI-AI po prośbie, `tickAiAiWarWeariness` M:43041, `scanAutoSiegesAfterAiTurn` (M:43047), AI_END M:43050.
E. Barbarzyńcy (M:43065-43230+, `barbariansActive`, spawn z `Math.random` M:43155, M:43230), potem PLAYER_TURN_BEGIN.

## 3. Co robi AI (typy decyzji)

Komendy ruchu/gospodarki (`AICommand` A:200-206): `move`, `foundCityAt`, `attack`, `build`, `buildImprovement`, `endTurn`. Kroki rdzenia `decideAITurnCore` (A:3819): 1 klaster/ekspansja i `foundCityAt` max 1/turę (surge 2; A:3877 `aiMaxFoundingPerTurn`), 2 produkcja jedna komenda na miasto (A:3892), 2b ulepszenia terenu `planCityImprovements` (A:3923) i fort ekspansji (A:3930), 4 ruch i atak jednostek (A:3945; koncentracja armii, kampania wodza `ai-general-war-campaign.ts`, marsz wojenny, obrona domu `ai-war-home-defense.ts`). Dyplomacja/wojna: osobne komendy w main (pkt 2.C.4) + fale wymuszonych wojen epoki. Badania: pkt 2.A.1. Budowa miast: `foundCityAt` + egzekutor M:42551.

## 4. Zależności od danych

`units` (RuntimeUnit: `ruchLeft`, `oblegaCityId`, `ownerId`), `cities` + `cityBuilt`/`cityProd`/`cityOrderState`, `map` (heksy, teren, surowce), `data` (`aiParams`, `tech`, `buildings`, `units`), widoczność `currentVisibleForOwner` (mgła, `ai-fog.ts`), epoka właściciela `empireEpochForOwner`, skarbiec i pula Pracy AI (`aiSkarbiecByOwner`, `aiPracaPoolByOwner`), zbadane tech (`aiResearchDone`), relacje/traktaty (`getDiploRelation`, `activeDeals`), moc obiektywna `objectivePowerByOwner`, `typCityCopyOwners`, `clusterCapitalOwnerIds`, profil civ-AI (`civAiMatrixProfileForOwner`), trudność (`loadDifficultyParams`).

## 5. Deterministyczność / RNG

- Planista `decideAITurn` deklaruje determinizm (A:5 „Deterministic; optional rng seed passed via opts"); LCG remisu źródeł osadników `seed = playerId*10007 + turn*7919` A:3162-3167; „zero Math.random" w A:2510, A:2712, A:2880.
- `Math.random` w `runWorldEndTurn` (M:38130-43800): 5 miejsc: M:39827 (id rekrutowanej jednostki, NIE wpływa na decyzje), M:40435 (rzut wojny klastra PM, wpływa na wojnę, tylko `hard`), M:43155, M:43230, M:43676 (id barbarzyńców / garnizonów; M:43676 NIE_ZMIERZONO co to jest).
- Wniosek: pętla AI jest deterministyczna poza (a) rzutem klastra PM i (b) barbarzyńcami; przy parytecie wymagany seedowany RNG w porcie (Rust ma `lcg_next` barbarians.rs:396).

## 6. Port Rust: co istnieje

- `advance_turn` playable.rs:2082: kolejka faz `TurnPhase` (events.rs:44-58: StartTurn, PlayerActions, Diplomacy, Economy, Production, Ai, Barbarians, …). Realnie wykonuje: faza Diplomacy -> `run_diplomacy_war_phase` playable.rs:2110/2190 (`run_war_turn`, pipeline wojen: turn_war_pipeline.rs, turn_war_inputs.rs, ai_diplomacy_turn.rs, war_turn_*.rs, diplomacy_*.rs), faza Economy -> tick oblężenia `run_siege_turn` (playable.rs:2123), faza Victory -> `evaluate_victory`, na końcu `turn+1`, odnowienie ruchu (rust ok. playable.rs:2170-2185).
- Faza `Ai`: JEDYNIE komentarz — punkt podpięcia zamiany jednostek, "Galaz celowo nie wykonuje nic" (playable.rs:2153-2158). Brak wywołania `decide_ai_turn`.
- `domain/ai_turn.rs` (1453 l.): czysty planista (`plan_ai_turn` l.1045: `Build` -> ruch/`FoundCity`/`Attack` -> `EndTurn`; `AiCommand` l.681; `AiTurnInput` l.650; wybór lokacji `find_settler_target` l.809, produkcja `choose_city_production` l.865). NIE jest w drzewie modułów: `domain/mod.rs` go nie deklaruje, ładowany wyłącznie `#[path]` z `tests/ai_turn.rs` (417 l., 28 pozycji) i `tests/terrain_movement_fix.rs`; używa własnych typów (`AiUnit`, `AiCity`, `UnitKind`, `Terrain`), nie `PlayableState`. Pokrycie wobec weba: tylko mała część `decideAITurnCore` (brak dyplomacji, badań, cudów, ulepszeń terenu, kampanii wodza, mgły per właściciel, buildImprovement).
- Moduły-klocki w drzewie (zaimplementowane, w większości niepodpięte do `advance_turn`): `ai_diplomacy_turn`, `ai_era_unit_promotion`, `ai_general_war_campaign`, `ai_move_range`, `ai_peace_city_offer`, `ai_resource_needs`, `ai_war_march_plan` (planer marszu wojennego, zwraca `MarchCommand`, mod.rs:3-10), `ai_zakup_jednostki` (zakup za złoto), `war_turn_ai_ai` (tiki pokoju i zmęczenia AI-AI), `unit_replace`, `barbarians` (nie wołane z `advance_turn`, NIE_ZMIERZONO poza grep: brak `barbarians::` w playable.rs), `turn_economy_*` (pętla ekonomii miast: `advance_city_economy_loop` turn_economy_loop.rs:475 — brak wywołania z `advance_turn`; konsumowana tylko przez moduły `turn_economy_*`).
- Dane gracza: `PlayableState.players` (`pub players`, playable.rs:620; `add_player` playable.rs:1655 wpisuje is_human=false, tylko ścieżka testowa), `PlayablePlayer {id,name,civilization,is_human}` (l.377); `PlayableUnitKind` zawiera tylko `Warrior` (playable.rs:411-413); `PlayableUnit` bez typu zadania (l.417); `PlayableStores.researched_techs_by_owner` (l.971) istnieje na dane do wojny, ale brak symulacji badań; skarbce AI `economy` (l.562, `set_owner_treasury`).
- AI w sesji: tylko `start_plan.ai_owners: Vec<PlayableAiOwner>` (playable.rs:799; spawn miast/jednostek w `found_first_city` first_city.rs:92 + `register_ai_owner` first_city.rs:~305). Brak wpisów AI w `state.players`.

## 7. Czego brakuje (luki)

1. AI nie jest w `state.players` -> `turn_war_inputs` wymaga wpisu dla każdego właściciela miasta: `pair_params_for` (turn_war_inputs.rs:518-534) zwraca `UnknownOwner`, a `all_owner_ids` (l.198) bierze też właścicieli miast. Wniosek z kodu: po `found_first_city` (AI mają miasta) `advance_turn` z fazą Diplomacy powinien dać błąd `WarTurn` — NIE_ZMIERZONO (nie uruchamiano testu).
2. Brak modułu egzekutora komend AI (move/found/attack/build/buildImprovement) na `PlayableState`, z tymi samymi regułami co człowiek (ruch `playable_movement.rs`, budowa `production_units.rs`, założenie miasta `first_city.rs::check_can_found`).
3. `ai_turn.rs` poza drzewem modułów i na własnych typach — brak adaptera `PlayableState -> AiTurnInput` (mapa heksów -> `AiMap`, widoczność, `UnitKind` ze `PlayableUnitKind::Warrior` jedynie).
4. Brak typów jednostek (Zwiadowca/Osadnik/Robotnik) w `PlayableUnitKind`; AI bez osadników nie zakłada miast; `canFoundCity` z limitami (SESJA-AI-C).
5. Brak ticków ekonomii/produkcji/badań dla AI (skarbiec, pula Nauki, `runAiResearchForOwner`, `aiHireAdministrators`), brak suwaków (`decideAIEconomySliders`), brak kolejki cudów AI i przekierowania nadwyżki.
6. Brak podpięcia dyplomacji AI przed ruchem (komendy `AICmd*` A:6573+, `resolvePendingNegotiationsForOwner`), choć pipeline wojen epoki jest w fazie Diplomacy (inna kolejność niż web: tu przed Economy, web przed ruchem w fazie AI — NIE_ZMIERZONO zgodności kolejności, porównać z W7/W8 raportami).
7. Mgła per właściciel (`currentVisibleForOwner`, `ai-fog.ts`) i bitwy w trakcie tury AI (`aiTurnAwaitingBattle`/`aiCmdResume`) — w porcie bitwa oblężnicza jest osobną sesją (`ensure_no_siege_battle` playable.rs:2083); wznowienie fazy AI po bitwie NIE_ZMIERZONO.
8. Barbarzyńcy w `advance_turn` nie podpięci (faza `Barbarians` w kolejce, bez wywołania — NIE_ZMIERZONO inaczej niż grep).

## 8. Propozycja podziału na tematy (każdy A/B, jedna część naraz; Sonnet — poza `rust-port/renderer`)

Warunek wstępny: **SESJA-AI-C** (Q57) = AI jako pełni gracze w `state.players` (`PlayablePlayer.is_human=false`, id po przesunięciu +1), `PlayableUnitKind` + Zwiadowca/Osadnik, `canFoundCity` z limitami. Bez tego `advance_turn` z AI-miastami pada na `UnknownOwner` (pkt 7.1).

### TURA-AI-A (adapter + egzekutor, bez dyplomacji)
- Allowlista: `rust-port/engine/src/domain/ai_turn.rs` (dodanie do `mod.rs`), nowy `rust-port/engine/src/domain/ai_turn_exec.rs`, `rust-port/engine/src/domain/playable.rs` (tylko gałąź `TurnPhase::Ai` ok. l.2153), `rust-port/engine/tests/ai_turn_phase.rs`, `rust-port/engine/tests/ai_turn.rs` (ścieżka modułu), raport w runDir.
- Zakres: `PlayableState -> AiTurnInput` (bez mgły: pełna widoczność jawnie oznaczona jako odstępstwo albo `visibleHexes` per właściciel), kolejność jak web (`lastStandSortie`, decyzja, wykonanie), egzekucja `build`, `move`, `foundCityAt`, `endTurn`; lista właścicieli = AI z miastem/jednostką bez `eliminated`; jednostki AI odnawiane jak człowieka.
- Kryteria parytetu: (1) ta sama lista komend dla zadanego stanu co web `decideAITurn` na wektorach z pinu (fixture JSON generowany `git show` + Node, minimum 5 scenariuszy: start, osadnik, produkcja, marsz, brak ruchu); (2) `cargo test -p civ-engine --test ai_turn_phase`; (3) determinizm: dwa przebiegi tego samego stanu = identyczny stan; (4) `advance_turn` ze `start_plan` + AI nie zwraca `UnknownOwner`; (5) `cargo clippy -D warnings`, `cargo fmt --check`.

### TURA-AI-B (ekonomia/badania AI + atak/wojna)
- Allowlista: `ai_turn_exec.rs`, `ai_war_march_plan.rs` (wpięcie), `ai_zakup_jednostki.rs` (wpięcie), nowy `ai_research.rs`, `playable.rs` (faza Economy/AI), testy.
- Zakres: `attack` + marsz wojenny z `plan_war_march` (kampania wodza, obrona domu), zakup `ai_try_purchase_unit`, badania `runAiResearchForOwner`, pula Nauki/skarbiec AI, kolejność dyplomacja->ruch (pkt 2.C.4 przed 2.C.5), `tickAiAiWarWeariness`/pokój (`war_turn_ai_ai`).
- Kryteria: parytet liczb na wektorach pinu (badanie wybierane przez `chooseAIResearch`, cena zakupu, cel marszu); test 10 tur AI-vs-AI bez paniki, stan wojny zgodny; RNG tylko seedowany; testy regresji wojny (turn_war_pipeline) zielone.

### Dalej (poza zakresem A/B): TURA-AI-C (cuda/ulepszenia terenu/suwaki/administratorzy), TURA-AI-D (barbarzyńcy w `advance_turn`, `lcg_next`), TURA-AI-E (mgła per właściciel i wznowienie po bitwie).

## 9. NIE_ZMIERZONO (jawnie)

Zachowanie `advance_turn` z AI-miastami (tylko odczyt kodu, 7.1); dokładne linie wszystkich podkroków w pętli właściciela M:40800-41270 (opisane zbiorczo); `Math.random` M:43676; zgodność kolejności dyplomacji (Rust przed Economy vs web w fazie AI); ile procent `decideAITurnCore` pokrywa `ai_turn.rs` (ocena jakościowa wg pkt 6, bez metryki); stan barbarzyńców w porcie. Nie uruchamiano testów ani buildu (rozpoznanie tylko do odczytu).
