# Audyt mechanik gracza — R-CLAUDE-D6-AUDYT-MECHANIKI-GRACZA-20261223

Pozycja 27 D6, tylko odczyt. Runda 1/5.

- Web (źródło prawdy): pin `07d2fbd72`, czytany wyłącznie przez `git show` / `git grep` (ścieżki `gra/src/...`).
- Rust: worktree tematu, baza `3779d087`, `rust-port/engine/src` (+ `tests/` tylko do oznaczenia „wołane z testów”).
- Legenda statusu Rust:
  - **JEST** — funkcja wołana z produkcyjnej ścieżki sesji (`advance_turn`, `EngineCommand`, `bridge`).
  - **KLOCEK** — funkcja istnieje w `src/`, ale wołana wyłącznie z `tests/` (albo wcale). Nie liczy się jako mechanika.
  - **BRAK** — brak wiązania w sesji.
- Wzorce wyszukiwania Rust (grep, `src/` + `tests/` + `benches/`): `auto_?explor|scout_?explor|autoExplore`, `advance_production\(|enqueue\(|city_prod_by_city|TurnPhase::Production|ProductionTick`, `revolt|rebel|bunt|REBEL_FACTION|compute_order_lane|order_mult_map|run_economy_tick_for_game`, `village|wioska|chatk|reward|nagrod`, `complete_wonder|placed_world_wonders|pick_wonder_hex|WONDER_PROD|ProductionKind`, `HUMAN_OWNER_ID|HUMAN_PLAYER_ID|active_seat|human_owner|seat`.

## Podsumowanie

| # | Mechanika | Web (wyzwalacz) | Rust w sesji | Co już jest w Rust (klocki) | Ocena |
|---|---|---|---|---|---|
| 1 | Auto-eksploracja zwiadowcy | przycisk „Zwiedzaj” → koniec tury gracza, po animacji marszu | BRAK (klocek bez wiązania) | `run_scouts_auto_explore` i pomocnicze, tylko `tests/p6_4_scout.rs` | BRAK, klocek gotowy |
| 2 | Produkcja i rekrutacja gracza | `runWorldEndTurn`, faza ECONOMY/produkcja per miasto | BRAK dla gracza; AI JEST dla rekrutacji i zakupu (faza Ai) | kolejka (`enqueue`, `dequeue`, `filter_queue`, `insert_at_front`): `enqueue` JEST dla AI (`exec_build`, `exec_ai_unit_purchase` → `enqueue_recruitment`); `advance_recruitment_gated` JEST dla AI (`complete_ai_recruitment`); `advance_production` i `advance_recruitment` (bez gated) tylko testy | BRAK dla gracza (brak komend gracza, brak ticku produkcji); AI: rekrutacja i zakup są w sesji, brak ticku budowy AI |
| 3 | Bunt miasta | `runWorldEndTurn`, pętla porządku per miasto (tylko miasta człowieka) | BRAK | `compute_order_lane` (grace, wyzwolenie, zmiana właściciela na -99) tylko testy | BRAK, klocek z pełną logiką porządku |
| 4 | Nagrody z wiosek | wejście jednostki na hex z wioską (marsz, scout, instant) | BRAK | brak tabeli nagród i brak stanu wiosek w `PlayableTile`; mapgen generuje wioski, sesja ich nie niesie | BRAK, bez klocków nagród |
| 5 | Ukończenie cudu i zdarzenie | `applyProductionCompleted` (`__wonder__:`) i ścieżka mapowych budów | BRAK | `pick_wonder_hex_for_city` tylko testy; `WONDER_PROD_PREFIX` tylko filtr przy zdobyciu; brak kind „cud” w `ProductionKind` | BRAK |
| 6 | Hot seat (drugi gracz przy jednym komputerze) | flaga `hotSeatEnabled()`, przełączanie foteli w `endActiveHumanTurn` / `advanceSeat` | BRAK (model częściowy) | jeden gracz człowiek w `PlayableState`; `seat` w widokach renderu i w zapisie; `ctx.human_owner_ids` w porządku | BRAK przełączania foteli |

Wniosek ogólny: sesja Rust **nie symuluje fazy Economy** (`playable.rs:450-456`: „PlayableState NIE symuluje fazy Economy, więc wartość nie rośnie między turami (znana luka)”). Faza `Production` i `PlayerActions` w `advance_turn` nie mają logiki (`playable.rs:2333-2411`; obsługiwane są tylko Diplomacy, tykanie oblężenia, Victory i Ai). Przez to mechaniki 2, 3, 5 i 6 nie mają gdzie się wpiąć bez wcześniejszego wpięcia ekonomii (D6-17).

---

## K1. Reguły webu i stan Rust, per mechanika

### 1. Auto-eksploracja zwiadowcy (D6-28)

**A. Reguła webu (pin 07d2fbd72)**

- Włączenie: akcja HUD `scout-explore` w `gra/src/main.ts:26070-26125`. Przy włączeniu: `clearPlannedMarch(u.id, true)` (wymuszone, nadpisuje plan marszu), zdjęcie fortyfikacji w polu (`exitFieldFortify`), `u.autoExplore = true` (`main.ts:26094`), komunikat `showHintMessage` i zmiana zaznaczenia. Wyłączenie: `u.autoExplore = false` (`main.ts:26125`).
- Kto może: `isScoutUnit` = `category === 'zwiadowca'` lub `typeId === 'Zwiadowca'` (`gra/src/game/scout-auto-explore.ts:26-28`).
- Wykluczenia: fortyfikacja w polu i auto-eksploracja wzajemnie się wykluczają (`gra/src/game/armyMerge.ts:310-316` czyści `autoExplore` przy fortyfikacji; `main.ts` przy włączeniu zdejmuje fortyfikację). `next-active-unit.ts:30` i `army-cycle.ts:36` pomijają jednostki z `autoExplore === true` w cyklu.
- Wyzwalacz w turze: `endActiveHumanTurn` (`main.ts:43587`, faza ruchów gracza), blok „Zwiadowcy gracza” po zakończeniu animacji marszu (`main.ts:43670-43702`), **przed** `runPlannedMarchesAtPlayerEndTurn` (`main.ts:43717-43719`, fazy `PLAYER_MOVES_START/END`).
- Filtr w `runScoutsAutoExplore` (`scout-auto-explore.ts:257-270`): właściciel = gracz, `isScoutUnit`, `autoExplore === true`, `sentry !== true`.
- Ruch w `advanceScoutAutoExplore` (`scout-auto-explore.ts:205-252`): koniec, gdy `ruchLeft <= 0`, `inGarnizon` lub `oblegaCityId` (`:212`); pętla `while (ruchLeft > 0)`: wybór celu `pickScoutExploreTarget` (`:188`; najpierw znana chatka w widoku/zasięgu MP, potem maks. nowych czarnych heksów), ścieżka `computePath`, koszt kroku, bez zakończenia ruchu na własnej jednostce; limit 96 kroków (`:250`).
- Efekty w stanie: przesunięcie `unit.q/r`, odjęcie `ruchLeft`; hak `onAfterStep` po każdym kroku (`main.ts:43677-43700`): `revealAlongPathForStack` (odkrycie na trasie), `checkVillageRewardAt` (nagroda z wioski, patrz mechanika 4), `checkBarbCampDestroyedAt`, `applyCityVisitBonusesAtHex`. Po pętli: `syncUnitsRender`, `refreshFog`, dźwięk marszu bez animacji.
- Losowość: `Math.random` (`main.ts:43670-43690`, parametr `rng`). W Rust musi to być seedowany RNG, inaczej nie ma parytetu deterministycznego.
- Zapis: `autoExplore` nie ma osobnego pola w `save.ts`; jednostki zapisują się w całości (`save.ts:349-350`), więc flaga przechodzi przez zapis.
- Brak wpisu w WYDARZENIA. Są tylko toasty przy włączeniu/wyłączeniu (`showHintMessage`).

**B. Klocki w Rust**

- `pathfinding.rs:2779` `clear_scout_auto_explore`, `:2963` `pick_scout_explore_target`, `:2979` `advance_scout_auto_explore`, `:3057` `run_scouts_auto_explore` (z `on_after_step` i `rng`). Numery zweryfikowane na commicie 7476259. Wołane wyłącznie z `tests/p6_4_scout.rs:67,126,185,250`. Status: **KLOCEK**.
- `playable_movement.rs:136`: `auto_explore` jest w liście pól, których stan nie ma (web-falsy). Brak pola w `PlayableState`.
- `EngineCommand` (`bridge.rs:47-…`): brak wariantu do włączania/wyłączania zwiedzania.
- `advance_turn` (`playable.rs:2309-2413`): brak wywołania. `TurnEvent::PlayerTurnEnded` (`playable.rs:2837`) nie ma obsługi.
- Brak końcowego ruchu zaplanowanego w sesji: `planned_marches` są wykonywane tylko przy komendzie `MoveUnit` (`playable_movement.rs:798-902`), nie na końcu tury (web `runPlannedMarchesAtPlayerEndTurn`, `main.ts:31684`).

**C. Lista braków**

1. `EngineCommand` włączający/wyłączający zwiedzanie (z czyszczeniem planu marszu `force=true` i fortyfikacji).
2. Pole `auto_explore` w stanie jednostki (serializowane w zapisie, zgodnie z webem).
3. Hak w `advance_turn` po fazie ruchów gracza: `run_scouts_auto_explore` przed końcowymi marszami (kolejność web: zwiedzanie → marsze zaplanowane).
4. `on_after_step` podpięte do odkrycia na trasie, nagród z wiosek (mechanika 4), zniszczenia obozu barbarzyńców i bonusów wizyty w mieście.
5. Odświeżenie mgły po ruchu (`refreshFog`) i powiadomienie UI o liczbie ruszonych jednostek.
6. Seedowany RNG dla wyboru celu (parytet z `Math.random`, decyzja: seed sesji).

**D. Wersja AI**

- AI nie używa flagi `autoExplore`. Zwiadowcy AI idą wg `planScoutExploreStep` (`gra/src/game/ai.ts:1371`, wyścig o wioski `ai.ts:3870-3871`, `4426`).
- Rust: `ai_turn_core.rs:1271` (port `planScoutExploreStep`, z komentarzem „bez wiosek”); `ai_turn.rs:1258-1261`, `1347-1349` (wyścig o wioski w ruchu AI, bez nagród).

---

### 2. Produkcja i rekrutacja gracza (D6-29)

**A. Reguła webu (pin 07d2fbd72)**

- Wyzwalacz: `runWorldEndTurn(humanOwnerId)` (`gra/src/main.ts:38130`). Faza ECONOMY (`main.ts:38221`) liczy `econTick.doBudynkow` i `doPuli` na miasto. Pętla produkcji per miasto (`main.ts:39700-39830`).
- Praca na budynki: `pracaBudynki = econTick.doBudynkow * prodMult`, tylko gdy kolejka niepusta i `!wstrzymana` (`main.ts:39763-39764`).
- Posuw: `advanceProduction(prod0, pracaBudynki, civMatrixParamForOwner(ownerId, 'prod_szybkosc_budynku_proc'))` (`main.ts:39765`; funkcja `gra/src/game/production.ts:2016`). Zwraca `{prod, completed, overflowToPool}`.
- Nadwyżka (`overflowToPool`) idzie do puli Pracy właściciela: człowiek przez `setOwnerPracaPool` (`main.ts:39747`, `39777`), AI do `aiPracaPoolByOwner` (`main.ts:39755`, `39784`).
- Ukończenie: `applyProductionCompleted` (`main.ts:4399`, wywołanie `main.ts:39792`):
  - cud (prefiks `__wonder__:`, `main.ts:4022`): mechanika 5;
  - budynek: `applyCompletedBuildingIds` i flagi odblokowania, log `[Produkcja]`;
  - jednostka: (a) miasto oblężone → cofnięcie na front (`insertAtFront`, `requeueManpower: true`); (b) brak miejsca w stosie (`hexHasRoomFor`, `armyStackLimit`) → cofnięcie z komunikatem; (c) brak Manpower (`tryDeductUnitSpawnCostsEmpire`) → cofnięcie; (d) dopiero potem koszt i spawn. Część spawnu po odjęciu kosztu nie została w całości przeczytana (patrz „Czego nie sprawdzono”).
- Auto-budowa: po ukończeniu, gdy tryb `isAutoBudowaTryb` i kolejka pusta → `tryAutoEnqueueBuild` (`main.ts:39796`, def `9894`).
- Rekrutacja (osobna kolejka `rekrutacja`, `production.ts:184-196`): `advanceRecruitmentGated` (`main.ts:39813`; `production.ts:2244`), `advanceRecruitment` (`production.ts:2297`). Limit: `min(unitRecruitmentCapacityPerTurn(1, prod_szybkosc_jednostki_proc), wolne miejsca w stosie)` (`main.ts:39804-39807`); miasto w oblężeniu lub przy pełnym stosie: kolejka stoi, opłacone zostaje (`main.ts:39811`). `unitRecruitmentCapacityPerTurn` = `max(1, floor(1·(1+bonus)))` (`production.ts:1399`), więc przy premii szybkości poniżej 100% limit to 1 ukończenie na turę i miasto. Komentarz „Max 1 ukończenie / turę / miasto (v0.1)” (`production.ts:193`) i stała `RECRUIT_UNITS_PER_TURN = 1` (`production.ts:209`) to wartość domyślna parametru, nie limit używany przez `runWorldEndTurn`. Kolejkowanie: `enqueueRecruitment` (`production.ts:2199`; wołane z `main.ts:4778`, `4901`). Zakup: `purchaseRecruitmentUnit` (`main.ts:4610`), wrappery `30936-30942`, `44659-44665`. Koszt rekrutacji: `civRecruitmentDiscount` (`production.ts:674`), kapacita `unitRecruitmentCapacityPerTurn` (`production.ts:1399`).
- Wstrzymanie: `wstrzymana` blokuje posuw (`production.ts:188-191`).
- Sejw: `cityProd` (`save.ts:396`; zapis `main.ts:37175-37176`, `:37248`; odczyt `main.ts:46445-46450`) przechowuje `CityProduction` (`production.ts:184`: `kolejka`, `postep`, `wstrzymana`, `rekrutacja`). Tryb auto-budowy to pole miasta `budowaTryb` (`cities.ts:728-731`), zapisywane w `cities` (`main.ts:37238`). Pula Pracy gracza: `pracaPoolByHuman` w `meta` (`main.ts:37284`).

**B. Klocki w Rust**

- `production_queue.rs:152` `enqueue`, `:251` `dequeue`, `:288` `filter_queue`, `:330` `promote_to_front`, `:356` `insert_at_front`, `:394` `advance_production`. Wołanie `enqueue`: `ai_turn_exec.rs:421` (`exec_build`, z fazy Ai, `:397`). `advance_production`: **tylko** `tests/p6_8c_vectors.rs:363,518-549`. Status: `enqueue` = JEST tylko dla AI, `advance_production` = KLOCEK.
- `production_units.rs:373-379`: `CityProduction` ma pola `kolejka`, `postep`, `wstrzymana`, `rekrutacja` (struktura zgodna z webem).
- `ProductionTick` (`playable.rs:2840`) i faza `TurnPhase::Production` (`events.rs`): brak logiki w `advance_turn`.
- Łańcuch rekrutacji AI (JEST w ścieżce fazy Ai): `advance_turn`, faza `TurnPhase::Ai` (`playable.rs:2388`) → `run_ai_phase_session` (`playable.rs:2390`; definicja `ai_turn_exec.rs:705`) → `run_phase_with` (`ai_turn_exec.rs:711`) → `complete_ai_recruitment` (`ai_turn_exec.rs:717`; definicja `ai_turn_purchase.rs:503`) → `advance_recruitment_gated` (`ai_turn_purchase.rs:536`; definicja `production_units.rs:3247`). Limit na miasto: `min(unit_recruitment_capacity_per_turn(1.0, speed_bonus), stack_free)` (`ai_turn_purchase.rs:534-535`); miasto w oblężeniu lub przy pełnym stosie pomijane (`ai_turn_purchase.rs:531`). Status: **JEST (AI)**.
- Zakup AI (JEST w ścieżce fazy Ai): `execute_ai_commands_with` (`ai_turn_exec.rs:620`, wołane z `run_phase_with` `:739`) → `exec_ai_unit_purchase` (`ai_turn_exec.rs:644`; definicja `ai_turn_purchase.rs:358`) → bramki `should_ai_purchase_unit` (`ai_turn_purchase.rs:401`), `can_afford_building_stock` (`:443`), `try_deduct_unit_spawn_costs_empire` → `enqueue_recruitment` (`ai_turn_purchase.rs:486`). Ta ścieżka **nie** używa `validate_recruitment` ani `spend_recruitment`.
- `recruitment.rs`: `validate_recruitment` `:148`, `spend_recruitment` `:166`, `canonical_recruitment_costs` `:223`. Wołane przez: `can_afford_recruitment` (`:145`, re-eksport `lib.rs:40`) i metody `UnitRecruitment::validate` / `try_spend` (`:94`, `:99`); `spend_recruitment` dodatkowo tylko przez `ai_try_purchase_unit` (`ai_zakup_jednostki.rs:187,194`), a ten ← `run_ai_purchase_commands` (`war_turn_declare.rs:465-474`) ← wyłącznie `tests/p6_wire_war_declare.rs`. Status: **KLOCEK**. Brak komendy zakupu gracza.
- `advance_recruitment` (bez gated; definicja `production_units.rs:3219`) — wołane wyłącznie z `tests/p6_8b2_p2_vectors.rs:228`. Status: **KLOCEK**.
- `turn_economy.rs:1825-1893` (koszt/zapas rekrutacji) — funkcje czyste; brak wołającego z sesji poza ekonomią (martwe bez `run_economy_tick`).
- `EngineCommand`: brak wariantów `EnqueueProduction`, `Dequeue`, `Promote`, `Recruit`, `PurchaseRecruit`, `SetAutoBuild`, `Pause`.

**C. Lista braków**

1. Komendy gracza: kolejkowanie budynku/jednostki/rekrutacji, usuwanie, promocja na front, wstrzymanie, tryb auto-budowy (odpowiedniki `enqueue`, `dequeue`, `promote_to_front`, `pauza`).
2. Faza `Production` w `advance_turn`: `advance_production` per miasto z pracą z budżetu ekonomii (bez tego kolejka się nie posuwa).
3. Nadwyżka do puli Pracy właściciela (per gracz, zgodnie z `pracaPoolByHuman`).
4. Ukończenie: zastosowanie budynku (`applyCompletedBuildingIds` i flagi), spawn jednostki z kontrolą stosu, oblężenia i Manpower (cofnięcie na front).
5. Rekrutacja gracza: podpięcie `advance_recruitment_gated` (już wołane dla AI, `ai_turn_purchase.rs:536`) z limitem `min(unit_recruitment_capacity_per_turn(1.0, speed_bonus), stack_free)` (`ai_turn_purchase.rs:534-535`), zakup gracza z koszt-rabatem cywilizacji (`production.ts:674`), kapacytet rekrutacji.
6. Zależność od ekonomii: `doBudynkow`/`doPuli` z ticku ekonomii (brak, patrz D6-17).

**D. Wersja AI**

- AI wpisuje budowy przez `exec_build` (`ai_turn_exec.rs:397-425`) i zakupy jednostek przez `exec_ai_unit_purchase` (`ai_turn_exec.rs:644`, wpis do kolejki `ai_turn_purchase.rs:486`). Rekrutację opłaconą w poprzednich turach kończy `complete_ai_recruitment` w fazie Ai (`ai_turn_exec.rs:717`). W sesji nie jest liczony postęp budów AI (brak `advance_production` w ścieżce).
- Web: postęp AI idzie tą samą pętlą `runWorldEndTurn` (`main.ts:39765`); nadwyżka AI do `aiPracaPoolByOwner` (`main.ts:39784`).

---

### 3. Bunt miasta (D6-30)

**A. Reguła webu (pin 07d2fbd72)**

- Dotyczy wyłącznie miast człowieka: `isHuman(city.ownerId)` (`main.ts:39555-39566`, komentarz o granicy „tylko człowiek”; AI nie ma `markCityRebellionStarted`).
- Miejsce w turze: `runWorldEndTurn` → pętla porządku per miasto (`main.ts:39446` `loadRevoltParams`, `:39515` `tickRebelProtectionEndOfTurn`, `:39520`). Czyszczenie flag buntu z poprzedniej tury: `main.ts:38133-38135` (WORLD_START).
- Progi (`gra/src/game/society-breakdown.ts`): `REVOLT_CRITICAL_POR_PCT = 12` (`:192`), `REVOLT_GRACE_TURNS = 3` (`:193`), `FALLBACK_REVOLT_PARAMS` (`:201`), `loadRevoltParams` (`:1120` obszar).
- Ochrona przed buntem:
  - osiedle: `isOsiedleRevoltImmune` (`society-breakdown.ts:465-473`, populacja ≤ próg);
  - Prawo po podboju: `shouldSuppressRevoltDuringPostCaptureLaw` (`post-capture-law.ts:166`);
  - aktywna ochrona rebeliantów: `REBEL_PROTECTION_TURNS` przez `markCityRebellionStarted` (`post-capture-law.ts:47-50`), odliczana `tickRebelProtectionEndOfTurn` (`:104-112`).
- Kolejność i warunki przed licznikiem (`main.ts:39515-39552`, pętla porządku per miasto):
  - `tickRebelProtectionEndOfTurn(city)` (`main.ts:39515`);
  - `postCaptureLawActive = shouldSuppressRevoltDuringPostCaptureLaw(city)` (`main.ts:39517`, `post-capture-law.ts:166`); gdy `true`, `ordPct = applyPostCaptureLawOverride(...)` (`main.ts:39518-39519`): `porPct` przeliczone z `prawPct = POST_CAPTURE_LAW_PCT = 100` (`post-capture-law.ts:25`, `:134-135`), `revoltRisk` zerowane (`post-capture-law.ts:161`);
  - `effectiveRevoltRisk = 0` przy aktywnym Prawie (`main.ts:39534-39535`);
  - `osiedleImmune = isOsiedleRevoltImmune(...)` (`main.ts:39538`). Gdy `osiedleImmune || postCaptureLawActive`, licznik jest ustawiany na `null` i **nie jest tykany**, a wynik to `revoltWarning: false`, `shouldTriggerRebellion: false` (`main.ts:39543-39550`);
  - tylko w pozostałym przypadku `updateRevoltGrace(city.revoltGraceRemaining, ordPct.porPct, revoltParams)` (`main.ts:39552`), gdzie `porPct` jest już po override Prawa.
- Licznik łaski: `updateRevoltGrace` (`society-breakdown.ts:1120-1160`):
  - `porPct >= 12` → licznik `null`, brak ostrzeżenia;
  - licznik `null` → ustaw 3 i ostrzeżenie (pierwsza krytyczna tura);
  - licznik > 0 → zmniejsz o 1, ostrzeżenie;
  - licznik = 0 → `shouldTriggerRebellion = true` (buntuje się przy następnej krytycznej turze po wyczerpaniu łaski).
  Wniosek: przy ciągłej krytyczności bunt wypada na piątej turze z rzędu. Wniosek dotyczy wyłącznie miasta bez osiedla-immunitetu i bez aktywnego Prawa; przy któremkolwiek z nich licznik jest zerowany na `null` (`main.ts:39543-39544`) i bunt nie wypada.
- Wyzwolenie buntu (`main.ts:39561-39587`): `shouldTriggerRebellion && isHuman && !rebelState` → `markCityRebellionStarted` (poprzedni właściciel, 20 tur ochrony), `rebelState = true`, `ownerId = REBEL_FACTION_OWNER_ID` (−99, `society-breakdown.ts:206`, ustawienie `main.ts:39567`), `seedCityOwnerDefaults`, toast „zbuntowało się i ogłosiło niepodległość” (`main.ts:39582-39583`, 5500 ms).
- Migracja mieszkańców (inny skutek, `main.ts:39600-39617`): warunki `!osiedleImmune && !postCaptureLaw && !graceUpd.revoltWarning && !rebelState && revoltRisk > 0 && rng() < effectiveRevoltRisk`; `effectiveRevoltRisk = revoltRisk × conquestRevoltRiskMultiplier` (`conquest-stability.ts:183`) lub 0 pod ochroną Prawa; cel `pickRevoltMigrationTarget` (`order.ts:495`); skutek: −1 populacja w mieście, +1 w celu, wymagane `pop > 1`; flaga `bunt` w `cityOrderState`.
- UI: karta blokująca `revolt-warn-<cityId>` („KRYTYCZNE”, `main.ts:18863-18870`, kind `city`) gdy ostrzeżenie; karta `revolt-<cityId>` („Bunt: …”, „Migracja mieszkańców”, `main.ts:18873-18882`) gdy flaga `bunt`. Ikona 🔥 nad miastem (`render/cities.ts:339`).
- Sejw: `cities` zapisywane w całości (`main.ts:37238`; deserializacja `save.ts:724`). Pola miasta: `revoltGraceRemaining` (`cities.ts:973`), `rebelState` (`cities.ts:975`), `rebelProtectionTurnsRemaining` (`cities.ts:995`), `postCaptureLawTurnsRemaining` (`cities.ts:997`). `ownerId` (−99 po buncie) też jest polem miasta. `save.ts` bez specjalnej obsługi tych pól (komentarz `cities.ts:993`).

**B. Klocki w Rust**

- `order_effects_lane.rs:474` `compute_order_lane` (pętla porządku, odpowiednik `main.ts:35358-35789`): `tick_rebel_protection_end_of_turn` (`:765`), `should_suppress_revolt_during_post_capture_law` (`:766`), `update_revolt_grace` (`:805-830`), wyzwolenie z `ctx.human_owner_ids` (`:818-820`), `mark_city_rebellion_started` (`:822`), zmiana właściciela na −99 (`:827`), `rebelled_city_ids` (`:828`), migracja `pick_revolt_migration_target` (import `:70`).
- Odpowiednik warunków przed licznikiem w Rust (zgodny z webem): `post_active` (`order_effects_lane.rs:766`), `effective_revolt_risk` (`:798`), zerowanie licznika przy `osiedle_immune || post_active` bez `update_revolt_grace` (`:805-812`); `apply_post_capture_law_override` (`:193`).
- `order_effects_lane.rs:140-176`, `:203-208`: funkcje `mark_city_rebellion_started`, `should_suppress…`, `tick_rebel_protection…`, `load_revolt_params`, `por_pct_band`.
- Wołanie: `turn_economy_inputs_native.rs:343-352` (`order_mult_map`) → wołane **wyłącznie** z `tests/p6_order_lane.rs:1127`. Status: **KLOCEK** (cała pętla porządku).
- `run_economy_tick_for_game` (`turn_economy_wire.rs:234`): wołane wyłącznie z testów (`tests/p6_adv_q6_wire.rs`, `tests/p6_state_src.rs`).
- `rebelled_city_ids` (`order_effects_lane.rs:407`): jedyny konsument to test (`tests/p6_order_lane.rs:1201`). Komentarz `order_effects_lane.rs:19` mówi, że wołający wywołuje `seed_city_owner_defaults_podzial`, ale w `src/` nie ma takiego wołającego.
- `turn_economy_wire.rs:218` i `turn_economy_post.rs:40`: lokalna stała `REBEL_FACTION_OWNER_ID = -99` (filtr).

**C. Lista braków**

1. Wpięcie ekonomii (D6-17): `advance_turn` nie uruchamia Economy (`playable.rs:450-456`); bez niej `compute_order_lane` nie ma porPct z tury.
2. Stan miasta w `PlayableState` dla porządku: `revolt_grace_remaining`, `rebel_state`, pola Prawa po podboju (`post`), `bunt` (brak w stanie sesji).
3. Zastosowanie wyniku: zmiana właściciela na −99, `seed_city_owner_defaults_podzial`, aktualizacja `ever_owned`/terytorium.
4. Migracja mieszkańców (`pick_revolt_migration_target` + −1/+1) wpięta w stan miast.
5. Karty `revolt-warn-`/`revolt-` i toast z listą miast (wejście do WYDARZEŃ, patrz K4).
6. Zapis/odczyt stanu łaski (`save.ts`) i replay (zob. D6-10/11 SAVE-MIGRACJA-ID).

**D. Wersja AI**

- AI nie buntuje się: `main.ts:39555` (wyzwolenie tylko dla `isHuman`), komentarz o braku odpowiednika dla AI. Rust: `order_effects_lane.rs:818-820` (`ctx.human_owner_ids.contains`). Zgodne.
- Mechanika ochrony AI nie dotyczy.

---

### 4. Nagrody z wiosek (D6-31)

**A. Reguła webu (pin 07d2fbd72)**

- Wyzwalacz: wejście jednostki na hex z `hex.wioska.istnieje`. Miejsca wywołań: wynik marszu `main.ts:31643`, zakończenie animacji `main.ts:43644` (`checkVillageRewardsAlongPath`), hak zwiadowcy `main.ts:43693`, marsz natychmiastowy `main.ts:44139`, `44148`, AI `main.ts:42537` (`ownerId > 0`).
- Bramka: `villageRewardsEnabled` (parametr, domyślnie `true`, `main.ts:44757`, `44963`).
- Przebieg `checkVillageRewardAt` (`main.ts:31794-31970`):
  1. wioska znika: `hex.wioska.istnieje = false`, `ludnosc = 0`, `lootedVillageHexKeys.add` (zapis po przeładowaniu, audyt #13);
  2. era do skali: gracz `player.era`, AI `empireEpochForOwner`;
  3. wybór kategorii: `pickVillageReward(Math.random(), {excludeUnit})` (`villageRewards.ts:79`), wagi: złoto 0.5, nauka 0.3, jednostka 0.2 (`villageRewards.ts:33-35`). Bez wykluczenia progi: złoto `< 0.5`, nauka `< 0.8`, jednostka reszta (`villageRewards.ts:85-87`). **Gałąź wykluczenia:** `excludeUnit = shouldExcludeUnitReward({hasSpawnHex, spawnHexOwnerId, playerOwnerId, rewardUnitIsMilitary})` (`main.ts:31846-31851`); funkcja (`villageRewards.ts:113-121`) daje `true` tylko gdy jest heks spawnu, jednostka-nagroda jest wojskowa, właściciel terytorium spawnu nie jest `null` i różni się od gracza; `false` przy braku heksu spawnu lub terenie niczyim. Przy `excludeUnit` losowanie jest renormalizowane (`villageRewards.ts:81-84`): złoto `r < 5/8` (0.5/0.8), reszta nauka (3/8), jednostki nie ma.
- Złoto: `villageGoldAmount(era)` = losowa liczba całkowita 20-50 × era (`villageRewards.ts:133`, stałe `:38-42`).
- Nauka: `villageTechProgress(era)` = 25 × era (`villageRewards.ts:141`, `:44-48`). Gracz: `player.nauka += …`, potem `researchStep` i przeliczenie epoki przez pełną bramkę (`reconcilePlayerEraFromResearch`); AI: `setOwnerNaukaPool` i `runAiResearchForOwner`. Brak aktywnych badań → złoto „w zamian”.
- Jednostka: `villageUnitForEra(era)` (`villageRewards.ts:147`, tabela `:57`); miejsce spawnu `findVillageRewardSpawnHex` (promień 2, `villageRewards.ts:157`, `:181`); wykluczenie wojskowej jednostki na obcym terytorium (`shouldExcludeUnitReward`, `villageRewards.ts:113`). Brak miejsca lub jednostki → złoto „w zamian”. Jednostka dostaje `id = 'wioska_<turn>_<q>_<r>_…'`, `ruchLeft: 0`.
- Po nagrodzie: `refreshFog({skipVeteranEducation: true})`; gracz: `showHintMessage` (5000 ms, chyba że awans epoki), wpis `villageEventLog` (`id: 'village-<turn>-<q>-<r>'`, max 6, `main.ts:31963`; log czyszczony w `runWorldEndTurn`, `main.ts:38176`, i przy przełączeniu fotela, `main.ts:13983`); AI: tylko `console.log`.
- Sejw: `lootedVillageHexKeys` w `meta` (zapis `main.ts:37436`; odczyt i ponowne nałożenie zrabowania na mapie `main.ts:46706-46712`). Stan `istnieje` wioski poza tym nie jest zapisywany osobno (mapa regenerowana z `seed`). `villageEventLog` NIE jest zapisywany (brak w zakresie `buildSaveGameSnapshot`, `main.ts:37171-37480`).

**B. Klocki w Rust**

- Brak: nie ma `pick_village_reward`, `village_gold_amount`, `village_tech_progress`, `village_unit_for_era`, `find_village_reward_spawn_hex` ani `should_exclude_unit_reward` (grep `village|wioska|chatk|reward|nagrod` w `src/`).
- `playable_movement.rs:75-77`: „wioska = false (brak wiosek)” w adapterze ruchu; `:627-629`: „chatki” poza zakresem stanu.
- `mapgen/villages.rs` generuje wioski na mapie (stałe `:22-36`), ale `PlayableTile` nie ma pola wioski i sesja jej nie czyta.
- Status: **BRAK** (bez klocków nagród).

**C. Lista braków**

1. Stan wiosek w `PlayableTile` (istnieje/ludność, `looted`), zapisywany i odtwarzany.
2. Port `villageRewards.ts` (czyste funkcje) z seedowanym RNG.
3. Hak w marszu: `execute_march_segment_for_unit` i `MoveUnit` (`playable_movement.rs:632`, `:902`) oraz w ruchu zwiadowcy (mechanika 1).
4. Nagroda złotem (`economy.treasury`), nauką (`player.nauka` + era), jednostką (spawn z kontrolą stosu i terytorium).
5. Odkrycie mgły po nagrodzie i wpis WYDARZEŃ (K4).
6. Gałąź AI (pula skarbca/nauki AI) albo jawny brak, z zapisem decyzji.

**D. Wersja AI**

- Web: AI dostaje nagrody przez ten sam kod (`ownerId > 0`, `main.ts:42537`) — skarbiec `setOwnerTreasury`, nauka `setOwnerNaukaPool`.
- Rust: AI wyścig do wiosek to tylko ruch (`ai_turn.rs:1258-1261`, `1347-1349`), bez nagród.

---

### 5. Ukończenie cudu i zdarzenie (D6-32)

**A. Reguła webu (pin 07d2fbd72)**

- Dwie ścieżki ukończenia:
  1. Kolejka miasta: produkcja z prefiksem `__wonder__:` (`main.ts:4022`, `4096`) → `advanceProduction` → `applyProductionCompleted` (`main.ts:4399`) → `parseWonderProdId`.
  2. Mapowe budowy cudu: `wonderBuildSites`, `advanceOwnerWonderMapBuilds(ownerId, praca)` (`main.ts:5318-5331`) → `completeWonderOnHex(done, city)`; start `tryBeginWonderMapBuild` (`main.ts:5333`, bramka `wonderGateOk`).
- Wyścig przegrany: gdy `completedWorldWonders` zawiera id → log „wyścig przegrany”, postęp przepada, notatka „rival” (`main.ts:4405-4420`).
- Ukończenie: `completeWonderBuilt` (`main.ts:4320`): `pickWonderHexForCity` (wolny heks w terytorium, bez zajętych cudów i miast). Brak heksa → cud tylko na liście ukończonych (bez modelu mapy, `console.warn`).
- `completeWonderOnHex` (`main.ts:5245-5316`):
  - `completedWorldWonders.push(id)`; `placedWorldWonders.push({wonderId, q, r, ownerId, ruin: false})`;
  - kronika `noteWonderBuilt(civChronicleByOwner, ownerId, turn)`;
  - `hideDecorAtHex`, `syncWonderRender`;
  - przeliczenie epoki gracza (`reconcilePlayerEraFromResearch`) lub AI (`syncOwnerEraFromResearch`), bo cuda E wpływają na epokę;
  - powiadomienie modalne: wariant `mine` (własny, z efektami, dostep E = „ekskluzywny”) lub `rival` (`showWonderCompletedNoticeDeferred`, `main.ts:12757`, kolejka `emitOrDeferNotice('wonder-completed')`);
  - odświeżenie panelu miasta i listy cudów.
- Bonusy: aktywne do końca Średniowiecza (`isWonderBonusActive`, `gra/src/game/wonders-data.ts:171`, `:211`); potem atrakcja (+10 podatku, utrzymanie ÷2, tekst `main.ts:5279-5283`).
- Przeniesienie przy zmianie terytorium: `wonder-transfer.ts` (R-WEB-WONDER-TRANSFER-ON-CONQUEST-Q1).
- Sejw: `completedWorldWonders`, `placedWorldWonders`, `wonderBuildSites` w `meta` (zapis `main.ts:37449-37451`; odczyt `main.ts:46456-46464`). `SaveGame` ma `meta?: any` (`save.ts:440`), więc pola cudów nie są typowane w `save.ts`.

**B. Klocki w Rust**

- `wonder_placement.rs:132` `pick_wonder_hex_for_city`: wołane **wyłącznie** z `tests/p6_m14_wonder.rs:71`. KLOCEK.
- `production_units.rs:356-360` `ProductionKind` = {`Budynek`, `Jednostka`}: brak rodzaju „cud”; brak kolejki cudu.
- `city_capture_apply.rs:1022` `WONDER_PROD_PREFIX` i `:1415`: filtr przy zdobyciu miasta, nie ukończenie.
- `placed_world_wonders` (`playable.rs:812`): zapisywane tylko przez wczytanie (`save_load.rs:1389`) i przeniesienie właściciela przy zdobyciu (`city_capture_apply.rs:399-439`). Brak wstawiania przy ukończeniu.
- `turn_economy_inputs_wonders.rs:135` `build_wonder_city_yields_by_owner_map` i `turn_economy_wire.rs:270,300`: liczą efekty cudów, ale wołane tylko z ekonomii, której sesja nie uruchamia.
- `siege_wonder_watch.rs`, `siege_wonder_wrappers.rs:91,137`: przeniesienie cudu przy zdobyciu (notyfikacja zdobywcy), nie ukończenie.
- Status: **BRAK** ukończenia (klocki gotowe: wybór heksa, efekty, przeniesienie).

**C. Lista braków**

1. Rodzaj „cud” w `ProductionKind` i kolejce miasta, z prefiksem lub osobnym polem.
2. Ukończenie cudu: wstawienie do `placed_world_wonders`, `completed_world_wonders`, wybór heksa, wyścig przegrany (utrata postępu, zdarzenie rival).
3. Ścieżka mapowych budów cudu (`wonderBuildSites`), o ile zostaje w zakresie.
4. Przeliczenie epoki po cudzie E (zależne od D6-18 nauki).
5. Kronika i zdarzenie (K4).
6. Efekty cudu w ekonomii (po wpięciu ticku, D6-17).

**D. Wersja AI**

- AI też buduje cuda przez `applyProductionCompleted` → `completeWonderBuilt` bez sprawdzenia `isHuman` (`main.ts:4420-4426`, `completeWonderOnHex` obsługuje `site.ownerId` dowolnego właściciela, `main.ts:5289-5305`). Rust: AI nie ma ścieżki cudów (brak `wonder` w `ai_turn_exec.rs`).

---

### 6. Hot seat — drugi gracz przy jednym komputerze (D6-33)

**A. Reguła webu (pin 07d2fbd72)**

- Flaga: `hotSeatEnabled()` (`gra/src/main.ts:12837-12845`): `VITE_CIV_HOTSEAT` = `1`/`true` albo `?hotseat=1`. Domyślnie wyłączona.
- Model foteli: `gra/src/game/human-owners.ts`: `HUMAN_OWNER_PRIMARY = 0` (`:21`), `HumanSeats {humanOwnerIds, activeHumanOwnerId}` (`:28`), `isAiOwner` (`:47`, wyklucza człowieka, barbarzyńców −1, rebeliantów −99; wołane w 17 miejscach pinu), `nextHumanSeat` (`:59`), `isHotSeat` (`:69`).
- Przełączanie: `switchActiveHuman(newActiveOwnerId)` (`main.ts:13896`): leniwe tworzenie `exploredByHuman`, `playerStateByHuman`, `pracaPoolByHuman` dla fotela; ustawienie aktywnego.
- Tura: `endActiveHumanTurn` (`main.ts:43587`; `PLAYER_TURN_BEGIN` `main.ts:43572` jest w poprzedzającej fazie) → ruchy aktywnego fotela (`main.ts:43717` `PLAYER_MOVES`) → `advanceSeat` (`main.ts:43815`; woła `endActiveHumanTurn` tylko dla ostatniego fotela rundy) → ruchy kolejnego fotela (`main.ts:43864` `SEAT_MOVES`) → `switchActiveHuman(nextSeat)` (`main.ts:43870`). Początek nowej rundy: `switchActiveHuman(humanOwnerIds[0])` (`main.ts:43739`, po `runWorldEndTurn` wewnątrz `endActiveHumanTurn`).
- Osłona przekazania: `gra/src/ui/hotSeatHandoff.ts` (pełnoekranowa zasłona, bez Escape, wymaga „Kontynuuj”).
- Zapis: wersja 3, `exploredByHuman` jako pary `[ownerId, hexy]` (`gra/src/game/save.ts:356-363`), `humanOwnerIds`, `activeHumanOwnerId`.
- Plan zatwierdzony: `docs/decyzje/PLAN-HOT-SEAT-2-GRACZY.md`.

**B. Klocki w Rust**

- `playable.rs:1664-1672`: jedyny gracz to `HUMAN_PLAYER_ID = PlayerId::new(1)` (`playable.rs:48`), `is_human: true`. Web: fotel główny = 0. Rozbieżność identyfikatorów (zob. `turn_war_inputs.rs:82` `HUMAN_OWNER_ID = 1`) — do rozstrzygnięcia w D6-10/11 (SAVE-MIGRACJA-ID).
- `playable.rs:1452-1455` `PlayableFogSession.active_seat`: pole tylko odczytywane; w `src/` nie ma przypisania po utworzeniu sesji (brak przełącznika).
- `dto_bridge.rs:396-408` `session_render_layers(seat)` i `render_frame.rs:1567`: seat parametrem, z kontrolą `UnknownSeat`. Zgodne z webem (`ME()`).
- `save_load.rs:1047-1055` `active_human_owner_id` (odczyt/zapis); `playable.rs:1092-1097` pozostałe fotele z zapisu (`AWAITING-SEAT-R1`).
- `order_effects_lane.rs:818-820`: `ctx.human_owner_ids` (porządek już wielofotelowy, ale wołany tylko z testów).
- `playable.rs:1364` `EconomyOwnerIsHuman`: skarbiec tylko jeden (`economy.treasury`); brak `playerStateByHuman`, `pracaPoolByHuman`.
- Brak komendy przełączenia fotela i zakończenia tury fotela w `EngineCommand` (`bridge.rs:47-…`); brak fazy `SEAT_MOVES` w `advance_turn`.
- Status: **BRAK** przełączania foteli (model częściowy: widoki, zapis i porządek przyjmują fotele).

**C. Lista braków**

1. Ujednolicenie identyfikatorów fotela z webem (0 vs 1) albo jawny mapping (D6-10/11).
2. Stan per fotel: skarbiec, pula Pracy, `playerState` (nauka, badania), eksploracja (`exploredByHuman` w sesji i zapisie).
3. Pętla tury fotel po fotelu w `advance_turn` (ruchy aktywnego, `endActiveHumanTurn`, kolejny fotel, nowa runda).
4. Komendy: przełączenie aktywnego fotela, zakończenie tury fotela, odczyt `ME()`.
5. Zdarzenie przekazania (fotel A → B) i zachowanie osłony UI (K4).
6. Zapis wersji 3 (`humanOwnerIds`, `activeHumanOwnerId`, `exploredByHuman` jako tablica par) i odczyt; zob. `save.ts`.
7. Zależności: ekonomia per fotel (D6-17), marsze per fotel (D6-23), bunt dla każdego fotela (mechanika 3).

**D. Wersja AI**

- Web: AI to każdy właściciel spoza `humanOwnerIds`, barbarzyńcy i rebelianci (`isAiOwner`, `human-owners.ts:47-55`).
- Rust: porządek i widoki już rozróżniają `ctx.human_owner_ids` / `seat`; AI ma osobną pulę (`aiPracaPoolByOwner` w webie) — w Rust brak odpowiednika w stanie.

---

## K2. Szkice dispatchów (GOAL, kryteria binarne, pliki, rozmiar, zależności)

Rozmiar: S = jeden moduł i jedna komenda; M = kilka modułów, jeden hak w turze; L = nowa faza lub stan per fotel, wymaga podziału.

### K2.1 Auto-eksploracja (D6-28), rozmiar M
- GOAL: w sesji Rust włączenie „Zwiedzaj” na zwiadowcy przesuwa go na koniec tury gracza po nieużytym ruchu, tak jak w webie.
- Kryteria:
  1. `EngineCommand` ustawia i zdejmuje zwiedzanie; zwiadowca w fortyfikacji nie może być zwiedzający (wzajemne wykluczenie jak `armyMerge.ts:316`).
  2. Włączenie zwiedzania czyści plan marszu (`force=true`).
  3. `advance_turn` wywołuje `run_scouts_auto_explore` po ruchach gracza, przed końcowymi marszami (kolejność web `main.ts:43670` → `:43717`).
  4. Pole `auto_explore` jest w stanie i zapisie; zapis→odczyt zachowuje flagę.
  5. Test: seedowany RNG daje tę samą trasę co web przy tym samym seedzie (parytet kolejności kroków, nie wartości `Math.random`).
- Pliki: `rust-port/engine/src/bridge.rs`, `src/domain/playable.rs` (`advance_turn`, stan jednostki), `src/domain/playable_movement.rs`, `src/domain/save_load.rs`, `src/domain/pathfinding.rs` (wiązanie, bez zmiany algorytmu).
- Zależności: D6-23 (kolejność marszów końca tury), D6-26 (mgła na trasie), D6-31 (nagrody z wiosek w hakach zwiadowcy).

### K2.2 Nagrody z wiosek (D6-31), rozmiar M
- GOAL: wejście jednostki gracza na wioskę daje nagrodę złotem, nauką lub jednostką z tymi samymi wagami i formułami co web.
- Kryteria:
  1. Stan wiosek w `PlayableTile` (istnieje, ludność, zbiór zrabowanych) zapisywany i odtwarzany.
  2. Port `villageRewards.ts` jako czyste funkcje: `pick_village_reward(roll, exclude_unit)` (bez wykluczenia progi 0.5/0.8; z wykluczeniem renormalizacja: złoto `r < 5/8`, nauka reszta, jednostki brak; `villageRewards.ts:79-88`), `should_exclude_unit_reward` (`villageRewards.ts:113-121`: brak heksu spawnu albo właściciel spawnu `null` daje `false`), złoto 20-50×era, nauka 25×era, tabela jednostek, spawn r≤2.
  3. Hak w `MoveUnit` i w marszu segmentami (`execute_march_segment_for_unit`) oraz w ruchu zwiadowcy.
  4. Brak miejsca/jednostki → złoto „w zamian” (`main.ts:31917`); wojskowa jednostka na obcym terytorium nie jest losowana: test tabeli prawdy `should_exclude_unit_reward` oraz rozkładu 5/8 : 3/8 przy wykluczeniu (sama odmowa spawnu nie wystarcza).
  5. Zdarzenie `village-<turn>-<q>-<r>` trafia do WYDARZEŃ (K4) i zdejmuje wioskę tylko raz.
- Pliki: `src/domain/playable_movement.rs`, `src/domain/playable.rs` (`PlayableTile`), nowy `src/domain/village_rewards.rs`, `src/domain/save_load.rs`, `src/bridge.rs` (zdarzenie w odpowiedzi).
- Zależności: D6-23 (marsze), D6-18 (nauka, awans epoki), mgła D6-26.

### K2.3 Produkcja i rekrutacja gracza (D6-29), rozmiar L (podział na 3)
- GOAL: gracz może kolejkować, przestawiać i kasować budowy oraz jednostki, a kolejka posuwa się co turę z pracą z ekonomii.
- Podział:
  - a) komendy kolejki (`EnqueueProduction`, `DequeueProduction`, `PromoteProduction`, `PauseProduction`, `SetAutoBuild`) i ukończenie budynku (`applyCompletedBuildingIds`) — M;
  - b) rekrutacja gracza: ukończenie przez już działający `advance_recruitment_gated` (wołany dla AI w `complete_ai_recruitment`, `ai_turn_purchase.rs:503-536`; `advance_recruitment` bez gated to tylko klocek testowy), zakup gracza `PurchaseRecruit` wzorowany na `exec_ai_unit_purchase` (`ai_turn_purchase.rs:358`, bez ścieżki gracza), koszt i kapacyt — M;
  - c) faza `Production` w `advance_turn` z pracą z ekonomii i pulą Pracy właściciela — wymaga D6-17.
- Kryteria: 1) po `EnqueueProduction` kolejka ma pozycję i ETA; 2) faza Production dodaje postęp zgodny z `advanceProduction` (`production.ts:2016`); 3) ukończona jednostka przy oblężeniu, pełnym stosie lub braku Manpower wraca na front; 4) nadwyżka idzie do puli Pracy; 5) rekrutacja gracza używa tego samego klocka co AI (`advance_recruitment_gated`, `ai_turn_purchase.rs:536`) z limitem `min(unit_recruitment_capacity_per_turn(1.0, speed_bonus), stack_free)` (`ai_turn_purchase.rs:534-535`, jak web `main.ts:39804-39807`); przy premii szybkości poniżej 100% to 1 ukończenie na turę i miasto (nie stała 1 z `production.ts:209`).
- Pliki: `src/bridge.rs`, `src/domain/playable.rs`, `src/domain/production_queue.rs`, `src/domain/recruitment.rs`, `src/domain/turn_economy*.rs` (wejście pracy), `src/domain/production_units.rs`.
- Zależności: D6-17 (ekonomia: `doBudynkow`), D6-21 (budowa ulepszeń), D6-18 (koszt nauki w budowach, o ile występuje).

### K2.4 Bunt miasta (D6-30), rozmiar M po D6-17
- GOAL: miasta gracza buntują się na zasadach webu (łaska 3 tury, próg 12%, Prawo, osiedle, migracja).
- Kryteria: 1) `compute_order_lane` wołany z `advance_turn` w fazie Economy po ticku; wejściem jest `porPct` PO override Prawa (`applyPostCaptureLawOverride`, `post-capture-law.ts:125-135`; Rust `apply_post_capture_law_override`, `order_effects_lane.rs:193`), a `revoltRisk` = 0 przy aktywnym Prawie; 2) licznik łaski i flagi buntu są w stanie miasta i zapisie; przy osiedle-immunitecie lub aktywnym Prawie licznik jest ustawiany na `null` bez tykania (`main.ts:39543-39544`; Rust `order_effects_lane.rs:805-812`); bez obu warunków 5 krytycznych tur z rzędu daje bunt w 5. turze (`null`→3→2→1→0→trigger, `society-breakdown.ts:1120-1160`); 3) zmiana właściciela na −99 i `seed_city_owner_defaults_podzial` wykonane; 4) migracja −1/+1 z `pop > 1`; 5) AI nigdy nie buntuje się (`ctx.human_owner_ids`).
- Pliki: `src/domain/order_effects_lane.rs` (wiązanie, bez zmiany wzorów), `src/domain/playable.rs`, `src/domain/turn_economy_inputs_native.rs`, `src/domain/save_load.rs`.
- Zależności: D6-17 (ekonomia z tury, konieczna), D6-10/11 (identyfikatory przy zapisie).

### K2.5 Ukończenie cudu i zdarzenie (D6-32), rozmiar L
- GOAL: cud ukończony w kolejce miasta (lub mapowo) trafia na mapę, do listy ukończonych i do kroniki, z wyścigiem przegranym na koniec.
- Kryteria: 1) `ProductionKind::Cud` albo prefiks zgodny z `city_capture_apply.rs:1022`; 2) ukończenie wstawia `placed_world_wonders` i `completed_world_wonders`, wybór heksa przez `pick_wonder_hex_for_city`; 3) wyścig przegrany usuwa postęp i wysyła zdarzenie `rival`; 4) cud E przelicza epokę gracza; 5) zdarzenie `cud` w WYDARZENIA (K4).
- Pliki: `src/domain/production_units.rs`, `src/domain/wonder_placement.rs`, `src/domain/playable.rs`, `src/domain/production_queue.rs`, `src/domain/state.rs` (epoka).
- Zależności: D6-29 (kolejka i posuw), D6-17 (praca), D6-18 (epoka i nauka).

### K2.6 Hot seat (D6-33), rozmiar L (podział na 3)
- GOAL: dwóch graczy-ludzi przy jednym komputerze, tura fotel po fotelu, z osłoną przekazania i zapisem wersji 3.
- Podział:
  - a) model foteli i stan per fotel (skarbiec, pula Pracy, `playerState`, eksploracja) — L, zależy od D6-17;
  - b) pętla tury fotel po fotelu w `advance_turn` + komendy `SwitchSeat`/`EndSeatTurn` — M;
  - c) zapis wersji 3 i zdarzenie przekazania (K4) — M.
- Kryteria: 1) `humanOwnerIds=[0,N]` i `activeHumanOwnerId` przełączane komendą; 2) skarbiec i pula Pracy są osobne per fotel; 3) runda kończy się dopiero po obu fotelach; 4) zapis v3 odtwarza fotele i `exploredByHuman`; 5) AI nie dostaje tury człowieka (`isAiOwner`).
- Pliki: `src/domain/playable.rs`, `src/domain/economy*`, `src/domain/save_load.rs`, `src/bridge.rs`, `src/domain/human_owners.rs` (nowy, port `human-owners.ts`).
- Zależności: D6-10/11 (identyfikatory), D6-17 (ekonomia), D6-23 (marsze per fotel).

---

## K3. Proponowana kolejność sześciu tematów

1. **Auto-eksploracja (D6-28)** — klocek gotowy i przetestowany (`tests/p6_4_scout.rs`), wpięcie to jeden hak i jedna komenda. Najmniejsze ryzyko, ale wymaga D6-23 dla kolejności marszów; można zacząć od samego zwiedzania bez nagród.
2. **Nagrody z wiosek (D6-31)** — czyste funkcje do przeniesienia, hak w marszach z D6-23; nie wymaga ekonomii. Wspólny hak z zwiedzaniem.
3. **Produkcja i rekrutacja gracza (D6-29)** — największa wartość, ale wymaga D6-17 (faza Economy); podział na a/b/c. Pierwsza mechanika zależna od ekonomii.
4. **Bunt miasta (D6-30)** — pełny klocek `compute_order_lane` istnieje; wpięcie zależy od D6-17 i stanu miasta z pkt 3.
5. **Ukończenie cudu (D6-32)** — wymaga kolejki (pkt 3) i epoki (D6-18); klocki wyboru heksa i efektów gotowe.
6. **Hot seat (D6-33)** — dotyka wszystkiego (ekonomia, marsze, zapis, identyfikatory); na końcu, po D6-10/11 i D6-17.

Uwaga: D6-17 (ekonomia) i D6-23 (marsze) są warunkami wstępnymi dla 3-6 i dla 1; warto je zaplanować przed startem tematów 3-6.

---

## K4. Zdarzenia tury dla działu D3 (co powstaje i jakie pola)

Stan obecny: `TurnEvent` w Rust (`events.rs`) to wyłącznie fazy (`TurnStarted`, `PlayerTurnEnded`, `DiplomacyTick`, `EconomyTick`, `ProductionTick`, `AiTurn`, `BarbariansTick`, `VictoryCheck`, `TurnEnded`, `Custom`). Brak zdarzeń domenowych. Web: `SidePanelEvent` (`gra/src/ui/sidePanelHud.ts:49-80`): `id`, `icon`, `title`, `subtitle`, `kind`, `blocking`, `negative`, `hex?`, `cityId?`, `ownerId?`, `turnCreated`.

| Mechanika | Zdarzenie tury | Web (kanał) | Pola | Powód i uwagi |
|---|---|---|---|---|
| 1. Zwiedzanie | brak wpisu w WYDARZENIA; tylko toast przy włączeniu/wyłączeniu | `showHintMessage` (`main.ts:26095`, wyłączenie w tej samej gałęzi `scout-explore`) | `unitId`, `typeId`, `hex` (pozycja), `steps` | Ruch zwiadowcy nie tworzy karty. Dane do D3: liczba ruszonych jednostek i kroków (`scoutExplore.movedUnitIds`, `totalSteps`) |
| 2. Produkcja/rekrutacja | karta „Produkcja: <miasto>” (kolejka pusta, blokująca) | `prod-empty-<cityId>` (`main.ts:18890`) | `cityId`, `ownerId` | Ukończenie budynku/jednostki nie daje karty (tylko log i `markCityStateDirty`). Brakujące: karta „wyprodukowano” — do decyzji D3 |
| 3. Bunt — ostrzeżenie | karta blokująca KRYTYCZNE | `revolt-warn-<cityId>` (`main.ts:18863-18870`) | `cityId`, `graceTurnsLeft`, `porPct`, `hex?` | Pojawia się od pierwszej krytycznej tury |
| 3. Bunt — skutek | karta blokująca „Bunt: <miasto>” + toast | `revolt-<cityId>` (`main.ts:18873-18882`); toast `main.ts:39582` | `cityId`, `ownerId` (poprzedni), `prevOwnerId`, `pop` (migracja), `targetCityId`, `hex` | Flaga `bunt` ważna jednorazowo (czyszczenie WORLD_START, `main.ts:38133`) |
| 3. Bunt — przejście | (wejście w WYDARZENIA: zmiana właściciela) | toast + log `[Rebelia]` (`main.ts:39567-39583`) | `cityId`, `prevOwnerId`, `newOwnerId = -99`, `turn` | Brak osobnej karty trwałej; do decyzji D3 czy wpis w WYDARZENIA |
| 4. Nagroda z wioski | wpis sesyjny (max 6, bez zapisu w save; czyszczony w `runWorldEndTurn`, `main.ts:38176`) | `village-<turn>-<q>-<r>` (`main.ts:31956`); link „Pokaż na mapie” (`side-panel-event-link.ts:110-120`) | `hex` (q, r), `kind` (zloto/tech/jednostka), `amount`, `unitTypeId?`, `spawnHex?`, `ownerId`, `turnCreated` | `icon` zależna od kategorii (💰, 🔬, ⚔️, 🎁); `kind` info/city/science/unit |
| 5. Cud — własny | modal (nie WYDARZENIA) | `showWonderCompletedNotice` variant `mine` (`main.ts:5289`) | `wonderId`, `nazwa`, `cityId`, `hex` (q, r), `ownerId`, `turn`, `dostep` (E/R) | Kronika `noteWonderBuilt(civChronicleByOwner, ownerId, turn)` |
| 5. Cud — cudzy / wyścig | modal `rival` (lub przegrany wyścig) | `main.ts:4415`, `5301` | `wonderId`, `ownerId`, `civLabel`, `cityId?` | Wyścig przegrany: utrata postępu w kolejce |
| 6. Hot seat — przekazanie | zasłona (nie WYDARZENIA) | `hotSeatHandoff.ts` | `fromSeat`, `toSeat`, `turn` | Wymaga „Kontynuuj”, brak Escape |

Dane do D3 razem: `turn` (tura), `ownerId`, `cityId` (miasto), `hex` (q, r), `unitId`/`unitTypeId` (jednostka), `reason` (powód: `porzadek_krytyczny`, `wioska_nagroda`, `cud_ukonczony`, `wyscig_przegrany`, `przekazanie_fotela`). Zalecenie: jednolity typ `TurnEvent::Domain(kind, fields)` w `events.rs` z polami powyżej.

---

## Czego nie sprawdzono (NIE_SPRAWDZONO)

- Web `applyProductionCompleted` — część spawnu jednostki po `tryDeductUnitSpawnCostsEmpire` (`main.ts` ok. 4450-4500) nieczytana w całości.
- Web `advanceRecruitmentGated` (`production.ts:2244`) i `purchaseRecruitmentUnit` (`main.ts:4610-4640`) — koszt i limity przeczytane tylko w nagłówkach.
- Web `isAutoBudowaTryb` / `tryAutoEnqueueBuild` (`main.ts:9894`) — logika trybu nieczytana.
- Web `checkBarbCampDestroyedAt` i `applyCityVisitBonusesAtHex` (hak zwiadowcy) — nieczytane, tylko nazwy.
- Web `docs/decyzje/PLAN-HOT-SEAT-2-GRACZY.md` i `ui/hotSeatHandoff.ts` poza nagłówkiem — nieczytane w całości.
- Rust `compute_order_lane` migracja populacji (ok. `order_effects_lane.rs:830-860`) — nieczytana w całości (wiadomo, że wołana z tej pętli przez import `:70`).
- Rust: czy któryś test integracyjny wiąże pełną sesję z `run_scouts_auto_explore` — sprawdzone wzorcami, nie pełnym przeglądem `tests/`.
- Rust `bridge.rs:902-923` (`let _ = seat;`) — stub adaptera; nie sprawdzono, który adapter go używa.
- Wszystkie numery linii pinu są z `git show`/`git grep` na 07d2fbd72; kopia `main.ts` w scratchpadzie. Numery w `gra/src/main.ts` mogą być przesunięte o kilka wierszy względem wcześniejszych notatek; sprawdzono je w pinie.

## Granice

- Zero zmian w `gra/` i poza katalogiem runu. Web czytany wyłącznie przez `git show`/`git grep`.
- Brak `cargo`, brak uruchomienia Tauri, brak `npm`.
- Brak push, merge, PR, deployu.
