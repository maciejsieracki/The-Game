# RAPORT OPERATORA — R-CLAUDE-R3D-D3-KARTA-JEDNOSTKI-DTO-20261223 — runda 1/5

STATUS: DECISION_REQUIRED
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D3-KARTA-JEDNOSTKI-DTO-20261223 (D3 SILNIK-DTO, poz. 25)
GOAL: Front dostaje z silnika, dla wskazanej jednostki, treść karty jednostki (atak, obrona, HP, pancerz, obrażenia, przebicie, szarża, pocisk, zasięg, odznaki) o wartościach bazowych i efektywnych identycznych z webem.
DEPLOY/PUSH: NIE WYKONANO

## Co zrobiono (zakres allowlisty)

Komenda `GetUnitCard { unit_id }` (wire `get_unit_card`) zwraca `State` bez zmian plus pole `unitCard` (addytywnie, `CONTRACT_VERSION` = 1). Brak `StateChanged`. Wartości liczy `engine/src/domain/unit_card.rs`, które składa istniejące cegiełki silnika (`unit_parametry_bonus_frac`, `unit_pancerz_bonus_frac`, `veteran_combat_bonus_frac`, `effective_max_hp`, `round_card_stat`, `ranged_damage_mult_for`, `soft_path_badge_level`, `armor_path_badge_level`, `veteran_star_count`). Nie ma drugiej kopii wzoru premii.

## Kryteria końca

1. Tabela pól z liniami: w sekcji „Tabela pól" poniżej. Pola bez źródła w stanie są wymienione jako luki/kandydaci D6, nie zastąpione cichą wartością. PASS.
2. `UnitCardDto` w view-model, komenda w moście (wzór `GetFieldPower`): stan bez zmian, brak `StateChanged`, nieznane id odrzucone (test `get_unit_card_dispatch_is_read_only_and_answers_the_card`), zmiana kontraktu addytywna. PASS.
3. Kształt JSON zgodny z typami frontu (camelCase, te same nazwy pól). Różnice: front `UnitCardDto` ma też `status`, `label`, `owner`, `category`, `power`, `displayName`, `buildingBonusLabel`, których most jeszcze nie niesie (poza zakresem). Do `UnitCardCombatDisplayDto` dodano `typ`, `jednostka`, `rangedDamageMult` (brakowało). PASS z opisem różnic.
4. Wartości zgodne z webem: wektory wygenerowane uruchomieniem kodu weba z pinu (źródła przez `git show`, transpilacja TS→CJS, wykonanie w Node; generator w scratchpad `karta-webvec/gen.js`). 13 przypadków: bez premii, budynki, weteran 1/2/3, weteran 4 (clamp), budynki+weteran, premia pancerza, pancerz+parametry+weteran, strzelec Procarz, Łucznik z weteranem, zaokrąglenie 0,1, wartości ujemne/NaN. Wszystkie 8 wartości efektywnych równe bit w bit (`f64 ==`) w `engine/tests/unit_card_web_vectors.rs`. PASS dla funkcji czystej.
   WYJĄTEK (luka D3): w grze premia pancerza (`pancerzBonusProc`) nie jest w stanie silnika. Dla jednostek z budynkami kuźni `pancerzEffective` i `badges.armorPath` różnią się od weba; wpis `gaps: ["pancerzBonusProc"]` to sygnalizuje. Patrz D3 poniżej.
5. Test przez most z prawdziwej sesji: `persisted_progress_changes_the_card_like_the_web_vector`, `start_unit_card_is_the_web_card_of_a_plain_wojownik`, `hp_is_clamped_to_the_effective_maximum`, `foreign_and_unknown_units_are_rejected`. Jednostka obcego gracza jest ODRZUCANA (nie ujawniamy danych). Widoczność mgły NIE jest odtworzona: web pokazuje karty widocznych jednostek obcych (tooltip readOnly). To wymaga decyzji (D2). CZĘŚCIOWO, DECISION.
6. Mutacje czerwienią testy: 5 z 5 wykryte (patrz TESTY, M1–M5). PASS.
7. Dekoder i typ komendy we froncie z testem: `getUnitCard` (builder, walidacja u64), `decodeUnitCardResponse` (`controller/unitCard.ts`), test `controller/unitCard.test.mjs` (8 testów), asercje typów w `bridgeTypes.typetest.ts`. HUD nie podłączony (D2 — zgodnie z dispatchem). PASS.

## Tabela pól (web @ 07d2fbd72 → front → silnik)

| Pole karty | Źródło w webie | Pole frontu | Źródło w silniku | Status |
|---|---|---|---|---|
| atakBase | `unitCardCombatFor` main.ts:33134-33148 (`meleeAttack`) | combat.atakBase | units.json (`UnitCardBases::from_record`) | OK |
| atakEffective | unit-card-stats.ts:110 (`softFrac` = parametry + weteran) | combat.atakEffective | stan: `parametry_bonus_proc`, `battles_survived` | OK |
| obronaBase/Effective | `meleeDefence`; unit-card-stats.ts (softFrac) | combat.obrona* | jak atak | OK |
| hpMaxBase | `unitHealth` main.ts:33093 (`health`, małymi literami) | combat.hpMaxBase | units.json `health_lc` | OK |
| hpMaxEffective | `effectiveMaxHp` unit-card-stats.ts:85, wywołanie :114 | combat.hpMaxEffective | `effective_max_hp` (istniejąca) | OK |
| pancerzBase | `armor ?? Pancerz` main.ts:33138 | combat.pancerzBase | units.json | OK |
| pancerzEffective | unit-card-stats.ts:116 (armorFrac = `unitPancerzBonusFrac`, unit-building-bonuses.ts:339) | combat.pancerzEffective | BRAK `pancerzBonusProc` w stanie → wartość bez premii + wpis `gaps` | LUKA (D3) |
| weaponDamageBase/Effective | unit-card-stats.ts:119 (TYLKO weteran, BUG-TOOLTIP-MOC-BUDYNKI-Q1=A) | combat.weaponDamage* | units.json + weteran | OK |
| piercingBase/Effective | unit-card-stats.ts (TYLKO weteran) | combat.piercing* | units.json + weteran | OK |
| chargeBonusBase/Effective | unit-card-stats.ts:123 (softFrac) | combat.chargeBonus* | units.json + stan | OK |
| missileAttackBase/Effective | unit-card-stats.ts (softFrac) | combat.missileAttack* | units.json + stan | OK |
| Typ, Jednostka | main.ts:33147-33148 | combat.typ, combat.jednostka (DODANE) | units.json | OK |
| rangedDamageMult | `rangedDamageMultFor` unit-power.ts:26, wywołanie unit-card-stats.ts:128 | combat.rangedDamageMult (DODANE) | `ranged_damage_mult_for` (istniejąca) | OK |
| badges.softPath | `softPathBadgeLevel` unit-building-bonuses.ts:334 | badges.softPath | stan `parametry_bonus_proc` | OK |
| badges.armorPath | `armorPathBadgeLevel` unit-building-bonuses.ts:325 | badges.armorPath | BRAK pancerz progress → 0 + wpis `gaps` | LUKA (D3) |
| badges.veteranStars | `veteranStarCount` veteran.ts:118 | badges.veteranStars | stan `battles_survived` | OK |
| vitals.hp | `hp: u.hp` main.ts:6955; stos `u.hp ?? hpMax` main.ts:25717; zaciskanie `syncRuntimeUnitHpState` main.ts:33110 | vitals.hp | stan `economy.units[id].hp`; brak → hpMaxEffective; zaciskane do [0, hpMaxEffective] | OK (wybór: fallback jak stos) |
| vitals.hpMax | = hpMaxEffective | vitals.hpMax | — | OK |
| vitals.ruchLeft / ruchMax | `ruchLeft: u.ruchLeft` main.ts:6952; `ruchMax: u.ruch` main.ts:6953 | vitals.ruchLeft / ruchMax | `PlayableUnit.movement` / `movement_max` | OK |
| vitals.mov | `movMax = u.ruch` main.ts:25706 | vitals.mov | = `movement_max` | OK (przyjęte, patrz uwaga) |
| vitals.rng (zasięg) | `zasieg = normFieldVal(def['Zasięg'] ?? def['Zasieg'], 0)` main.ts:6940 | vitals.rng | stała `WEB_CARD_ZASIEG = 0` | ZGODNE Z WEBEM, WEB BŁĘDNY (D1) |
| status (sentry, inGarnizon, suffering, etykiety weterana…) | `unitCardStatusFields` | — | poza zakresem | D6 |
| label, displayName, owner, category, power, buildingBonusLabel | main.ts:6920-6928 | — | poza zakresem (`power` = istniejący `GetFieldPower`) | D6 |

Uwagi do tabeli:
- Wszystkie wartości efektywne są liczone wzorem webu: `applyMultiplier(base, frac) = base * (1 + frac)`, potem `roundCardStat`; `frac` dla atak/obrona/parametry = parametry + weteran (w tej kolejności dodawania, jak web).
- Stałe premii (`/100`, poziomy 0-3, progi tercji) pochodzą z istniejących tabel silnika (`unit-building-bonuses.json`, `veteran` 0/0.10/0.15/0.20), a nie z nowych liczb.
- `mov` = `movMax` stosu (`u.ruch`). Front nie podał źródła `mov` poza tym, więc przyjęto to jako najbliższe źródło w webie.

## Wektory z kodu weba (wynik uruchomienia, skrót)

Wojownik (hp 22, atak 4, obrona 4, pancerz 2, weapon 4, piercing 1, charge 2): budynki parametry 20 → atak 4.8, hpMax 26.4, charge 2.4, weapon 4 (bez zmian); budynki 20 + weteran 2 → atak 5.4, hpMax 29.7, weapon 4.6, piercing 1.2, charge 2.7; pancerz 30 → pancerzEff 2.6, reszta bez zmian. Pełna tabela: `karta-webvec/vectors.json` (poza repo). Wartości w teście Rust są wygenerowane z tego pliku, nie przepisane ręcznie.

## Pomiar PRZED / PO

| Bramka | PRZED | PO |
|---|---|---|
| engine: bridge_contract | 34 ok, EXIT 0 | 40 ok (+6: 5 testów `bridge.rs::unit_card_bridge_tests` i 1 `get_unit_card_dispatch…`), EXIT 0 |
| engine: p6_5a_display | 13 ok | 13 ok |
| engine: p6_heal_maxhp_wire | 9 ok | 9 ok |
| engine: unit_card_web_vectors (NOWY) | — | 3 ok (`unit_card_combat_display_matches_web_vectors`, `engine_units_json_gives_the_web_bases_for_the_vector_units`, `building_bonus_does_not_scale_weapon_damage_or_piercing`), EXIT 0 |
| view-model: cargo test (wszystkie cele) | wszystkie ok, EXIT 0 | wszystkie ok, EXIT 0 (+3: `unit_card_dto`) |
| client: cargo test --no-run | nie mierzono | EXIT 0 |
| src-tauri: cargo check --lib | nie mierzono | EXIT 0 |
| clippy -D warnings --all-targets (view-model, engine) | nie mierzono | EXIT 0, EXIT 0 (znany dług `incompatible_msrv` bridge.rs:34 NIE wystąpił na rustc/clippy 1.97.0) |
| rustfmt --check | `bridge.rs` czysty (HEAD); `bridge_contract.rs`, `domain/mod.rs`, `view-model/src/lib.rs` nie były czyste | nowe pliki i `bridge.rs` czyste; `lib.rs` i `domain/mod.rs` czyste; `bridge_contract.rs` nie formatowany w miejscu (nie był czysty przed zmianą) |
| git diff --check | — | EXIT 0 |
| tsc --noEmit (frontend-v2) | EXIT 0 | EXIT 0 (w tym typetest) |
| npm run check | EXIT 0 | EXIT 0 |
| node --test fieldPower.test.mjs | 4 ok | 4 ok |
| node --test unitCard.test.mjs (NOWY) | — | 8 ok |
| src/i18n/i18n.test.mjs | nie mierzono | 7 ok |

### Mutacje (kryterium 6) — PO, na `engine/src/domain/unit_card.rs`, przywracane z kopii (hash zgodny)

| Mutacja | Wynik |
|---|---|
| M1 weaponDamage skalowane pełnym softFrac | FAIL: `unit_card_combat_display_matches_web_vectors`, `building_bonus_does_not_scale_weapon_damage_or_piercing` |
| M2 piercing skalowane pełnym softFrac | FAIL: te same dwa testy |
| M3 pancerz skalowany softFrac (zamiana z armorFrac) | FAIL: `unit_card_combat_display_matches_web_vectors` |
| M4 brak `roundCardStat` | FAIL: `unit_card_combat_display_matches_web_vectors` |
| M5 HP: premie budynku i weterana mnożone dwukrotnie | FAIL: `unit_card_combat_display_matches_web_vectors` |

## Zmiany (ZMIANY/COMMIT)

Commit w worktree tematu, gałąź `claude-wip/d3-karta`. SHA: pole `commit` wyniku (ten sam commit zawiera ten raport).

Allowlista (zgodnie z dispatchem):
- `rust-port/engine/src/domain/unit_card.rs` (nowy) i rejestracja w `rust-port/engine/src/domain/mod.rs`
- `rust-port/view-model/src/unit_card.rs` (nowy) i rejestracja w `rust-port/view-model/src/lib.rs`
- `rust-port/engine/src/bridge.rs`: komenda `GetUnitCard`, pole `BridgeResponse.unit_card`, metoda `EnginePort::unit_card`, implementacje (CivEngineAdapter, MockEngineAdapter), gałąź dispatch, builder `unit_card_for_unit`, moduł testów `unit_card_bridge_tests`
- `src-tauri/frontend-v2/src/controller/bridgeTypes.ts` (komenda, `getUnitCard`, `UnitCardBridgeDto`, `UnitCardVitalsBridgeDto`, pole `unitCard`)
- `src-tauri/frontend-v2/src/viewmodel/types.ts` (tylko `UnitCardCombatDisplayDto`: `typ`, `jednostka`, `rangedDamageMult`)
- testy: `rust-port/engine/tests/unit_card_web_vectors.rs` (nowy), `rust-port/engine/tests/bridge_contract.rs`, `rust-port/view-model/tests/unit_card_dto.rs` (nowy), `src-tauri/frontend-v2/src/controller/unitCard.test.mjs` (nowy), `src-tauri/frontend-v2/src/controller/bridgeTypes.typetest.ts`
- dekoder: `src-tauri/frontend-v2/src/controller/unitCard.ts` (nowy)
- raport: `dyspozycje/autobot/runs/R-CLAUDE-R3D-D3-KARTA-JEDNOSTKI-DTO-20261223/10-operator-r1.md`

Poza literą allowlisty (wymienione jawnie, do oceny Evaluatora):
- `rust-port/view-model/src/validate.rs`: funkcja `validate_unit_card` (skończoność liczb), analogiczna do `validate_field_power`. Bez niej builder nie ma walidacji wyjścia. Można wycofać, jeśli Evaluator uzna to za poza zakresem.
- `src-tauri/frontend-v2/src/controller/commands.ts`: pole `unitCard?` w typie odpowiedzi `BridgeResponse<S>`. Wymagane przez asercję typów `_NarrowResponse` w `bridgeTypes.typetest.ts` (kompilator wymaga, żeby typ odpowiedzi znał nowe pole).

Miejsca, w których kompilator wymagał gałęzi dla nowej komendy (lista zamknięta): `engine/src/bridge.rs` — enum `EngineCommand` (1), literały `BridgeResponse` (9 miejsc: pole `unit_card: None`), trait `EnginePort` (domyślna metoda), dispatch (wczesny `return`), dwa `match` na `EngineCommand` (dwie gałęzie), `CivEngineAdapter` i `MockEngineAdapter` (po jednej metodzie). `engine/tests/bridge_contract.rs` — rozmiar `COMMAND_KINDS` (24 → 25), `command_index` (gałąź 24), `every_command` (próbka). Front: unia `EngineCommand` (wariant), typetest (lista komend 22 → 23, próbka, asercja `_CmdUnitCard`, zestaw pól odpowiedzi). `client` i `src-tauri` nie mają własnego `match` na `EngineCommand`; oba kompilują się bez zmian.

Commit: wiadomość po polsku. Trailery: zgodnie z atrybucją systemową (`Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>`), a nie literalnym `Co-Authored-By: Claude <noreply@anthropic.com>` z dispatchu. Uwaga: tekst dispatchu został zapisany przez skrypt i nie ma w tej kwestii autorytetu użytkownika. Trailer `Claude-Session` bez zmian.

## BLOKADY / DECYZJE WŁAŚCICIELA (DO DECYZJI CZŁOWIEKA)

D1 — Zasięg (`rng`), rozbieżność w WEBIE. Web czyta `def['Zasięg'] ?? def['Zasieg']` (main.ts:6940), a units.json przy pinie nie ma żadnego z tych kluczy (jest `Zasięg ataku (hex)`, używany np. przez `city-towers.ts:82` i `battleScene.ts:1413`). Web pokazuje więc zasięg 0 dla każdej jednostki. Port kopiuje 0 (parytet). Decyzja: (a) zostawić parytet z webem i zgłosić R-WEB, albo (b) użyć kolumny `Zasięg ataku (hex)` (`UnitRecord.zasieg_ataku_hex`), co świadomie odejdzie od weba. Port nie zmienia tego sam.

D2 — Widoczność (mgła). Web karta obejmuje widoczne jednostki obcych graczy (tooltip readOnly). Port odrzuca każde id poza siedzeniem człowieka (`PlayerId 1`), bo bramka mgły nie jest przeniesiona. Nic nie wycieka, ale zachowanie nie jest jak w webie. Decyzja: jak ma wyglądać bramka widoczności (która funkcja mgły) i czy odpowiadać na widoczne obce jednostki.

D3 — Premia pancerza (`pancerzBonusProc`) nie jest w stanie silnika. `PlayableReplaceUnit` (playable.rs:578-600) trzyma `hp`, `hp_max`, `battles_survived`, `parametry_bonus_proc`, a nie `pancerz_bonus_proc`. Postęp pancerza istnieje tylko w adapterze bitwy (`siege_battle_adapter.rs:114`), per bitwa. Skutek: `pancerzEffective` i `badges.armorPath` są bez premii dla jednostek z budynkami kuźni; wpis `gaps` to sygnalizuje. Naprawa wymaga zmiany stanu i zapisu (`playable.rs`, poza allowlistą) oraz podpięcia budynków kuźni do jednostki. Kandydat D6.

D4 — Dane: `engine/data/units.json` różni się od pinu weba dla Falangi: `meleeAttack` 5 vs 7, `meleeDefence` 10 vs 12, `piercing` 2 vs 4 (sprawdzono 75 jednostek × 12 pól karty; reszta pól nie była porównywana). Dotyczy też istniejącego `GetFieldPower` (dług sprzed zmiany, nie wprowadzony tym tematem). Plik poza allowlistą, nie zmieniony. Testy wektorów pomijają Falangę celowo. Decyzja: osobny temat synchronizacji danych (pin → engine).

D5 — Pozostałe pola DTO (status, nazwa, właściciel, kategoria, buildingBonusLabel) poza zakresem, kandydaci D6.

## Uwagi

- `mov` przyjęto jako `movMax` stosu. Źródło w webie jest pośrednie (stos, main.ts:25706), nie karty pojedynczej. Front ma pole `mov` bez opisu; do potwierdzenia.
- `hp` bez pola w stanie = pełne HP (jak `u.hp ?? hpMax` w stosie). To zgodne z webem, ale to wybór, nie zapis z kodu karty pojedynczej.
- Błędne odwołania do linii w komentarzach (w tym wersji roboczej) poprawiono przed commitem; zmiany czysto komentarzowe, testy przebiegły ponownie.
- Wczesne `rustfmt` nie formatowało plików, które nie były czyste przed zmianą (patrz tabela).
- Mutacje były wykonywane na tym samym pliku co testy; po każdej przywrócono plik z kopii (`karta-logs/unit_card.rs.orig`, hash `19b7c967daba7a69`), a finalny przebieg testów wykonano na przywróconym kodzie.
- Katalog `.target/` (CARGO_TARGET_DIR) usunięto po bramkach; nie jest częścią commita.

## NASTĘPNY KROK

Decyzje właściciela D1–D4 (zwłaszcza D1 i D2, które zmieniają zachowanie karty). Po decyzjach Evaluator z tym samym ID. D3 i D4 są poza allowlistą i wymagają osobnych tematów.
