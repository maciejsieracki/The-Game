STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D3-PREBATTLE-DTO-20261224
GOAL: Przed bitwą front dostaje z silnika szanse, składy i warunki obrony z wartościami jak w webie; „Auto” rozstrzyga regułą zgodną z webem; oddział wodza niesie nazwę jak w webie. Czego silnik nie zna, jest nazwane.

Wynik w skrócie:
- Podgląd działa komendą `GetPreBattle` dla ataku w polu i szturmu. Porównany z wykonanym kodem weba w 23 scenariuszach, bez różnic.
- Atak przychodzący liczy funkcja silnika (te same wektory), ale komenda go nie wystawia: tura AI nie zapamiętuje, kto kogo atakuje (luka, D6).
- „Auto” NIE powstało. Silnik nie ma rozstrzygnięcia zgodnego z webem dla żadnej drogi (tabela 2, kandydaci D6).
- Nazwa wodza: pole jest i działa według reguły weba, ale w grze zawsze puste, bo stan nie zna generałów (luka, D6).

## 1. Tabela pól (web @ 07d2fbd72, `gra/src/main.ts`)

Drogi: P = atak w polu (`openPlayerMapUnitAttackCore` :33404, info :33429), I = atak przychodzący (`launchIncomingMapFieldBattle` :34046, info :34117), S = szturm (`launchSiegeStormFromMap` :36799, info :36861).

| Pole weba | Reguła weba | Port | Stan |
| --- | --- | --- | --- |
| `szanseAtkPct` (P :33421, I :34075, S :36845) | `preBattleSzanseAtkPct` :33287 → `autoBattleWinPct` (`auto-battle-power.ts:138`) na `rosterFieldPowerM` :33785 i `effectiveDefenderM` :33802; S dodaje `rosterSiegeMachinePowerM` :33793 | `pre_battle_view::auto_battle_win_pct` (przeniesiony wzór) na `army_field_power`, `field_power`, `terrain_defense_multiplier`, `city_gated_terrain_multiplier`, `wall_defense_totals` | PODAJE; bez `ufortyfikowanie`, `zaokretowanie` |
| skład atakującego | P, I: `collectBattleRoster` (`battleRoster.ts:92`), P z `combatAnchorFor` (`stack-leader.ts:53`); S: `collectSiegeAtkRoster` + machiny podejrzane, nie zużyte | `collect_atk_roster_near_city`, `collect_siege_rosters` | PODAJE |
| skład obrońcy | P, I: jak wyżej; S: `collectSiegeDefRoster` :34802 z Milicją i sojusznikami | `collect_def_roster_near_city`, `collect_siege_rosters` | PODAJE; `odnowaMilicji`: Milicja zawsze pełna |
| wspólna walka z barbarzyńcami | `collectBarbarianAwareBattleRoster` :33248 | brak barbarzyńców w stanie | LUKA `barbarzyncyWBitwie` |
| `units[].nazwa, kategoria, hp, maxHp, atak, moc` | `preBattleUnitFromRuntime` :33266 | `effective_max_hp`, `unit_parametry_bonus_frac`, `army_field_power` | PODAJE |
| `units[].veteranBadge` | `veteranBadgeLabel` (`veteran.ts:160`) | liczby `veteranStars`, `veteranBonusPct`; tekst składa front | PODAJE |
| `nazwa` strony | „Skład (n)”, „Twoja obrona (n)”, „X — atak”, „Szturm (n)”, `defenderSideTitle` (`siegeDefenders.ts:410`) | front, z rodzaju drogi, liczby jednostek i `isMilitia` | PODAJE |
| `cywilizacja` | `ownerDiploLabel` :10500 | `owner_labels`; dla człowieka `civ_display_name` | PODAJE |
| `wodz` | `leaderNameForOwnerId` :33307 | pula `wodzowiePula` z `civs.json` | PODAJE |
| `civId` | `civTypeForOwner` :4031 | rekord gracza, rejestr AI | PODAJE |
| `era` | `empireEpochForOwner` :2419 | `empire_epoch_for_owner`: zawsze epoka startu | PODAJE z luką `awansEpoki` |
| `isCityState` | `portraitForceCultureIcon` :10442 | `should_force_culture_icon_for_owner` | PODAJE; `flagaMiastaPanstwaStartowa` |
| `isBarbarian` | `isBarbarian(ownerId)` | brak | LUKA `barbarzyncyWBitwie` |
| chipy bonusów cywilizacji | `effectiveCombatBonusChipTexts` (`civ-bonuses.ts:213`) | `bonusParamIds` | PODAJE |
| `teren` | `hex.terenBazowy` | 4 tereny stanu; las = równina, jak nakładka w webie | PODAJE; `terenBazowy` |
| `miejsce`, `lokacja` | P, I: `fieldBattlePlaceInfo` :10812; S: „X (mur)” :36874 | `place` (rodzaj, heks, nazwa miasta) | PODAJE |
| `tura` | `turn` | `state.turn` | PODAJE |
| `warunki` | `cityDefenseBreakdownFor` :33351; S osobno dla każdego właściciela | `defenseModifiers`: weteran, bonus cywilizacji, trudność, garnizon | PODAJE; garnizon nieosiągalny (`ufortyfikowanie`) |
| `canRetreat` | P, S `true`; I `false` | `canRetreat` | PODAJE |
| `defenderCanRetreat`, `retreatExhaustedThisTurn` (I) | `inGarnizon`, `retreatedThisTurn` :34128 | brak obu flag w stanie | LUKA `wycofanieObroncy` |
| `modyfikatory`, `prognoza`, `werdykt`, `bonusyAtakujacy/Obronca`, `portretEmoji`, `ilosc` | żadna z trzech dróg ich nie ustawia | nie przenoszone | nie dotyczy |
| opcja `manualControlAllowed` | generał w składzie gracza | brak generałów | LUKA `generalWSkladzie` |
| opcja `automaticOnly` | `playerBattleAutomaticOnly` :33385 | stan nie ma `battleModeSettingVersion` | LUKA `trybBitwy` |

Web ma jeszcze czwartą drogę, której dispatch nie wymienia: atak na miasto bez muru (`battle/mapFieldBattle.ts:302`). Port nie ma na nią rozkazu. Podgląd odmawia tym samym błędem co `StartSiegeStorm` (`CityWithoutWall`), luka `miastoBezMuru`.

## 2. „Auto”

Web we wszystkich drogach: `resolveAutoBattleByPower` (`auto-battle-power.ts:151`) z `Math.random` tylko na niespodziankę (stosunek sił poniżej 1,15: 20% szans na odwrócenie), potem skutki na mapie.

| Droga | Web: skutki po rozstrzygnięciu | Port dziś | Czego brakuje (kandydat D6) |
| --- | --- | --- | --- |
| P `doMapAutoResolve` :33500 → `applyMapBattleOutcome` :34431 | straty HP wg wag linii, odwrót przegranego, wejście zwycięzcy na heks, awans weterana, łupy, kara wiarygodności, punkty mocy, przejęcie fortu, kronika | brak rozkazu. `MoveUnit` z `attack_unit_id` kończy się na `attack_pending`. `exec_ai_attack` służy tylko AI, jego nagłówek (`ai_turn_attack.rs`, punkty 2-4) wymienia brak: struktur, premii trudności, łupów, odwrotu, wejścia na heks, awansu | rozkaz ataku gracza i pełne skutki |
| I `doMapAutoResolveIncoming` :34251 | jak P, potem wznowienie tury AI | `exec_ai_attack` zwraca `Deferred`; raport tury ma tylko licznik `deferred` | zapamiętany atak (atakujący, cel) i wznowienie tury AI, potem jak P |
| S `doSiegeAutoResolve` :36930 → `finishSiegeStormBattle` | zużycie machin, straty z mocy, przy machinie automatyczny wyłom i zdobycie, zakaz zdobycia bez wyłomu, remis kończy oblężenie, odnowa Milicji | `StartSiegeStorm` + `SkipSiegeBattle` = webowe „Pomiń” (bitwa taktyczna), nie „Auto” | rozstrzygnięcie mocą i te skutki |

Pomiar, że „Pomiń” nie jest „Auto” (scenariusz `szturm-palisada`, 2 Wojowników na 1, palisada, bez machin):
- Reguła „Auto”: moc 54 do 44, wygrywa atakujący, straty 32,85% i 67,15%, HP z 22 na 14 (każdy atakujący) i 7 (obrońca).
- `Start` + `Skip` + `Finish` w porcie: remis po 150 rundach, nikt nie traci HP (22, 22, 22), oblężenie zakończone.

Wartości „Auto” policzyła istniejąca funkcja portu `resolve_auto_battle_by_power` (rzut bez niespodzianki). Test pomiarowy był tymczasowy, nie ma go w commicie.

## 3. Skąd web bierze nazwę wodza

- Karta strony: `wodz` to WŁADCA państwa. Imię z `wodzowiePula` cywilizacji, indeks = pozycja właściciela wśród właścicieli tej samej cywilizacji (:33307-33316). Brak tylko u barbarzyńców.
- Oddział w bitwie: `runtimeToBattleUnit` :33167-33169. Jednostka z `isGeneral` dostaje „Wódz”, a przy Akademii wojskowej „Generał”. Każda inna ma nazwę typu.
- Port: `PlayableUnit` ma pola `id, owner_id, kind, position, movement, movement_max, selected`, a `PlayableReplaceUnit` `type_id, category, hp, hp_max, replace_used_this_turn, battles_survived, parametry_bonus_proc`. Generała nie ma w żadnym. `is_general` jest w starszym modelu (`state.rs`) i w adapterze oblężenia, gdzie mapowanie ze stanu zawsze daje `false` (nagłówek `siege_battle_adapter_playable.rs`).

ZMIANY/COMMIT: jeden commit na `claude-wip/d3-prebattle` (SHA w odpowiedzi etapu, bo raport jest jego częścią).
- view-model: nowy `pre_battle.rs` (DTO, walidacja, 13 luk) i `tests/pre_battle_dto.rs`; `battle.rs` pole `commanderTitle`; eksport w `lib.rs`.
- engine: nowy `domain/pre_battle_view.rs`; `bridge.rs` komenda `get_pre_battle` i pole `preBattle`, `CONTRACT_VERSION` zostaje 1; `siege_battle_apply.rs` tylko przekazanie pola `commanderTitle` (5-wierszowa funkcja obok `spawn_model_name`).
- testy silnika: `pre_battle_view.rs`, generator `pre_battle_gen_web_vectors.mjs`, `pre_battle_vectors.json` (wynik weba), `pre_battle_dto.json` (odpowiedzi silnika, czyta je też test frontu); `bridge_contract.rs` dopisane; `suites/g12.rs` i `README.md` z generatora.
- front: `bridgeTypes.ts`, `bridgeTypes.typetest.ts`, `commands.ts` (pole wymagane przez typ), nowe `preBattleInfo.ts` i test. Okno niepodłączone.
- Wymuszone przez kompilator, po jednym wierszu `commander_title: None`: `view-model/tests/common/mod.rs`, `engine/tests/p4_1i1_battle_outcome.rs`, `client/tests/siege_battle_client.rs`, `renderer/tests/view_adapter_battle.rs`.

Kryteria końca:
1. Tabele: wyżej. PRAWDA
2. Komenda odczytu: stan, zapis sesji i zdarzenia bez zmian; szturm odmawia identycznym błędem co rozkaz (8 przypadków porównanych). Atak w polu nie ma w porcie rozkazu bitwy, więc bramki są z weba: sąsiedztwo, ruch stosu (nie po marszu), wojna, widoczność. PRAWDA
3. Wartości z istniejących funkcji silnika. Nowe, czyste odczyty: wzór szans, `siegePower`, miejsce, imię władcy, zestawienie modyfikatorów. PRAWDA
4. „Auto”: luka i opis D6, bez własnego gameplayu. PRAWDA
5. Bez losowania: funkcje biorą `&PlayableState`; bitwa po trzech podglądach identyczna jak bez nich. PRAWDA
6. Tajność: cel we mgle i nieistniejący dają tę samą odmowę; cudzy atakujący odrzucony jak nieznany. Skład obejmuje sąsiadów celu bez filtra mgły, tak jak web (:33415-33416). Odpowiedź nie niesie mocy stron ani id jednostek. PRAWDA
7. Wektory z wykonanego kodu weba: równe siły, przewaga każdej strony, wzgórza, fort, posterunek, mur, weterani, stos mieszany, Milicja, sojusznik obrońcy, machiny, trudność, miasto-państwo. PRAWDA
8. Nazwa wodza: pole addytywne, pomijane; test braku zmyślenia i test reguły na wstrzykniętym generale. PRAWDA
9. Rust bez nowych polskich tekstów: DTO ma liczby i id, odmowy są po angielsku. PRAWDA
10. Mutacje czerwone (niżej), dekoder i typy z testem, lista luk porównana z plikiem Rust. PRAWDA

TESTY (PRZED = 577e79c77, PO = ta zmiana; zaliczone / nieudane):

| Bramka | PRZED | PO |
| --- | --- | --- |
| engine `--lib` | 266 / 0 | 268 / 0 |
| `bridge_contract` | 66 / 0 | 67 / 0 |
| `suite_guard`, `r3d_sejw_stan_3d`, `p4_save_load_bridge` | 7, 42, 65 / 0 | 7, 42, 65 / 0 |
| `suite_g01`…`g11` (w tym szturm i bitwy) | 4274 / 0 | 4274 / 0 |
| `suite_g12` | 475 / 0 | 523 / 0 (48 z `pre_battle_view`, w tym 35 testów mostu włączane z plikiem `bridge.rs`) |
| view-model `cargo test` | 160 / 0 | 162 / 0 |
| front `node --test` | 597 testów, 596 zaliczonych, 0 nieudanych | 601 testów, 600 zaliczonych, 0 nieudanych |
| front `tsc --noEmit`, `npm run check` | czysto | czysto |

Tylko PO, wszystkie kod 0: `cargo fmt --check` i `clippy --all-targets -D warnings` (engine, view-model), `cargo +1.88.0 check --locked` (engine, view-model), client `cargo check --all-targets`, renderer `cargo test --features gpu --no-run`, src-tauri `cargo check --lib` bez i z `gpu3d`, `git diff --check`, generator `--check`.

W trakcie pracy jeden nowy test `--lib` był czerwony: scenariusz ufortyfikowanego obrońcy nie rozróżniał luki (32% z flagą i bez). Zmieniłem scenariusz (web 49%, port bez flagi 50%) i powtórzyłem `--lib`, `clippy`, `fmt` i `bridge_contract`. Na tej różnicy widać też wielkość luki `ufortyfikowanie`.

Mutacje na kopii drzewa, każda czerwieni test:
- Rust (14): zamienione strony; zamienione składy; pominięty teren w polu; mur; wzniesienie miasta; weteran w liście; premia trudności w mocy; machiny; mgła jednostki; mgła miasta; usunięta luka; miasto-państwo z premią trudności; zmyślony tytuł wodza; cywil jako kotwica ataku.
- Front (3): usunięta luka, zamienione strony, pominięty modyfikator obrony.

Scalenie próbne z `origin/rust-port-wip/civ3-claude-20261220` (352db91fd): `git merge-tree` bez konfliktów. Bramek na scalonym drzewie nie uruchamiałem.

BLOKADY: brak dla podglądu. Do D6: (a) rozkaz ataku gracza z „Auto” i pełnymi skutkami, (b) zapamiętany atak przychodzący i wznowienie tury AI, (c) „Auto” szturmu, (d) generał w `PlayableUnit`, (e) flagi `ufortyfikowanyWPolu`, `inGarnizon`, `retreatedThisTurn`, (f) atak na miasto bez muru.

Uwagi dla następnych etapów:
1. Premia trudności: `pre_battle_view` wyłącza miasta-państwa, jak web (:9523). Trzy starsze kopie (`bridge.rs`, `render_frame.rs`, `siege_battle_apply.rs`) dają im premię. To czwarta kopia reguły, do scalenia w D3-48.
2. `exec_ai_attack` liczy las jako teren obronny „Las”. Web czyta `terenBazowy`, a las jest nakładką, więc premii nie daje. Rozbieżność w turze AI, poza allowlistą, kandydat D6.
3. Web pokazuje surowe id terenu („wzgorza przy X”), bo mapa `terrainLabelPl` ma klucze wielką literą. Front powtarza to 1:1.
4. Etykiety właścicieli w wektorach to znaczniki `<owner:ID>`; ich treść ma osobny port i testy (`playable_owner_labels.rs`).
5. Stopka commita: dispatch podaje linię bez nazwy modelu, a konfiguracja sesji wymaga linii z nazwą modelu i ustępuje tylko instrukcji użytkownika. Użyłem wersji z konfiguracji sesji; treść commita bez wpływu.

RUNDY: 1/5
NASTĘPNY KROK: Evaluator, runda 1.
DEPLOY/PUSH: NIE WYKONANO
