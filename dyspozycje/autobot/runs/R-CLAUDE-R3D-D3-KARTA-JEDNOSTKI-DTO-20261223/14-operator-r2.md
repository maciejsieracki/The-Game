# RAPORT OPERATORA — R-CLAUDE-R3D-D3-KARTA-JEDNOSTKI-DTO-20261223 — runda 2/5

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D3-KARTA-JEDNOSTKI-DTO-20261223 (D3 SILNIK-DTO, poz. 25)
GOAL: Front dostaje z silnika, dla wskazanej jednostki, treść karty jednostki (atak, obrona, HP, pancerz, obrażenia, przebicie, szarża, pocisk, zasięg, odznaki) o wartościach bazowych i efektywnych identycznych z webem.
ZMIANY/COMMIT: gałąź `claude-wip/d3-karta`, worktree `/tmp/claude-0/s/895838939024/scratchpad/wt-karta`, baza kodu `4ef2ead66` (runda 1). SHA końcowego commita jest w polu `commit` wyniku (raport jest w tym samym commicie, więc nie może podać własnego SHA). Drzewo kodu tego commita przeszło `git merge-tree` (sekcja 6).
DEPLOY/PUSH: NIE WYKONANO

Allowlista rundy 2 (zmienione pliki):
- `rust-port/engine/src/bridge.rs`: `unit_card_for_unit` (aktywny fotel, bramka mgły, jeden komunikat odrzucenia), wywołania w `CivEngineAdapter::unit_card` i `MockEngineAdapter::unit_card`, moduł testów `unit_card_bridge_tests`.
- `rust-port/engine/src/domain/unit_card.rs`: tylko komentarz przy `WEB_CARD_ZASIEG` (zmiana wymaga decyzji właściciela).
- `rust-port/engine/tests/unit_card_web_vectors.rs`: tylko nagłówek (odniesienie do generatora, linia weba `:97` zamiast `:87`).
- `rust-port/engine/tests/unit_card_gen_web_vectors.mjs` (NOWY): generator wektorów z pinu, ścieżki względne do repo.
- `dyspozycje/autobot/runs/R-CLAUDE-R3D-D3-KARTA-JEDNOSTKI-DTO-20261223/14-operator-r2.md` (ten raport).
Bez zmian w tej rundzie: `view-model`, `controller/*`, `viewmodel/types.ts`, `gra/`, HUD. Zmiany z rundy 1 (view-model `validate.rs`, `commands.ts`, front) pozostają jak w `10-operator-r1.md`.

## 1. Ustalenia Final Control z rundy 1 (punkty 1-4 i 8)

1. Dopisek „RUNDA 2/5” wykonany. Pytania D1-D5 rozstrzygnięte wg dispatchu, nie zwracane jako DECISION_REQUIRED.
2. `bridge.rs`: stałe `PlayerId::new(1)` usunięto. Właściciel karty to aktywny fotel ludzki: `fog.active_seat` (`PlayableFogSession`, odpowiednik web `ME()`). Test drugiego fotela: `owner_of_the_card_is_the_active_human_seat` (fotel 2 jest właścicielem, fotel 1 nie widzi tej jednostki).
3. Karta jednostki obcego gracza: bramka to istniejąca reguła mgły silnika, bez drugiej kopii:
   - `civ_engine::domain::terrain::visibility::units_visible_on_map` (web `unitsVisibleOnMap`, `visibility.ts:319`) nad `civ_engine::domain::terrain::visibility::fog_view::current_visible` (web `currentVisible()`), wejścia z `civ_engine::domain::dto_bridge::fog_inputs_of`,
   - bramka działa tylko przy `fog.fog_on` (web `fogOn ? visibleUnitsList(...) : units`, `main.ts:14452`); przy wyłączonej mgle widać wszystkie jednostki,
   - jednostka własna jest zawsze widoczna (reguła `owner == player`),
   - nieznana jednostka, jednostka ukryta i jednostka bez wpisu na mapie dostają JEDEN komunikat: `get_unit_card: unit {id} is not available` (`EngineRejected`). Test porównuje odpowiedzi dla tego samego id (komunikat zawiera echo żądanego id, więc porównanie z innym id nie ma sensu).
   - Zmieniono też zachowanie wobec rundy 1: widoczna obca jednostka dostaje kartę (test `visible_foreign_unit_gets_its_card`), ukryta jest odrzucona (test `hidden_foreign_and_unknown_units_get_the_same_rejection`), a przy wyłączonej mgle każda jednostka dostaje kartę (test `fog_off_answers_a_foreign_unit_like_the_web_unit_list`).
   - Funkcje użyte przez most są `pub`; `state.rs` pozostaje prywatne, nic poza allowlistą nie zmieniono.
4. Zasięg zostaje 0 (parytet z webem, `main.ts:6940` czyta `Zasięg`/`Zasieg`, a units.json przy pinie ma tylko `Zasięg ataku (hex)`). Komentarz przy `WEB_CARD_ZASIEG` mówi o nieistniejącym kluczu i że zmiana wymaga decyzji właściciela. Generator wektorów jest w repo: `rust-port/engine/tests/unit_card_gen_web_vectors.mjs` (punkt 8). Uruchomiony na pinie `07d2fbd72` daje 13 przypadków, których pola `web` są identyczne z wektorami rundy 1 (porównanie JSON, 13/13).

## 2. Ścieżka kliknięcia obcej jednostki w webie (ZAMKNIĘTA w obronie rundy 2)

Odczyt z pinu `07d2fbd72` (uzupełnienie po zarzucie Evaluatora 2): hit mapy to `pickMapTarget` (`main.ts:32384`; `main.ts:2184-2190`, bez bramki mgły). `cu = unitAtRepresentative(hit.q, hit.r, units, ...)` (`main.ts:32671`) bierze pełną listę jednostek (`armyMerge.ts:649`, bez filtra widoczności). Gdy nic nie jest zaznaczone, obca `cu` trafia do `offerForeignUnitInteraction(cu)` (`main.ts:32713`, definicja `main.ts:13308`) -> `onInfo: inspectForeignUnit(u)` (`main.ts:13322`, `main.ts:7073`) -> karta `buildUnitContextPanelMessage` (`main.ts:6993`) bez sprawdzenia `currentVisible()`. Bramka widoczności (`Cel niewidoczny (mgła).`) jest dopiero w gałęzi ataku, gdy coś jest zaznaczone (`main.ts:32692`).

Wniosek: web pokazuje kartę obcej jednostki stojącej we mgle po kliknięciu; port ją odrzuca zgodnie z decyzją D2 dispatchu. To świadome odstępstwo, nie parytet. Jest opisane wprost w doc `unit_card_for_unit` (`rust-port/engine/src/bridge.rs`) i w doc `GetUnitCard` (`bridgeTypes.ts`). Przejście na parytet wymagałoby decyzji właściciela.

## 3. Podział pól karty: stan silnika niesie / nie niesie

Źródło pól karty: web `unitCardCombatFor` (`main.ts:33134-33148`), `unitCardCombatDisplay` (`game/unit-card-stats.ts:97` @ `07d2fbd72`), karta `buildUnitContextTooltipForUnit` (`main.ts:6932-6972`).

| Pole (front `UnitCardDto`) | Źródło w webie | Stan silnika niesie? | Skąd / uwaga |
|---|---|---|---|
| combat.atakBase, obronaBase, hpMaxBase, pancerzBase, weaponDamageBase, piercingBase, chargeBonusBase, missileAttackBase, typ, jednostka | `unitCardCombatFor` | TAK | units.json (`UnitCardBases::from_record`) |
| combat.atakEffective, obronaEffective, chargeBonusEffective, missileAttackEffective | `unitCardCombatDisplay` (softFrac = parametry + weteran) | TAK | `parametryBonusProc`, `battlesSurvived` ze stanu ekonomii |
| combat.hpMaxEffective | `effectiveMaxHp` | TAK | j.w. |
| combat.pancerzEffective | armorFrac = `pancerzBonusProc` | NIE | LUKA: `PlayableReplaceUnit` nie niesie `pancerzBonusProc` (`playable.rs:578-600`); wpis `gaps: ["pancerzBonusProc"]` |
| combat.weaponDamageEffective, piercingEffective | tylko weteran (BUG-TOOLTIP-MOC-BUDYNKI-Q1=A) | TAK | `battlesSurvived` |
| combat.rangedDamageMult | `rangedDamageMultFor(bases)` (`game/unit-card-stats.ts:128`); funkcja: `game/unit-power.ts:26` | TAK | port: `ranged_damage_mult_for` (`engine/src/domain/unit_power.rs:52`) na typ i jednostka z units.json |
| vitals.hp | `u.hp` (zaciskane do `[0, hpMaxEffective]`) | TAK | `economy.units[id].hp`; brak pola = pełne HP (jak `u.hp ?? hpMax`) |
| vitals.hpMax | = hpMaxEffective | TAK | wyliczone |
| vitals.ruchLeft, vitals.ruchMax | `ruchLeft`, `ruch` | TAK | `PlayableUnit.movement` / `movement_max` |
| vitals.mov | `movMax = u.ruch` (`main.ts:25706`, pośrednio) | TAK (przyjęte) | = `movement_max`; źródło pośrednie, do potwierdzenia |
| vitals.rng | `normFieldVal(def['Zasięg'] ?? def['Zasieg'], 0)` (`main.ts:6940`) | n/d | stała 0 (parytet, D1); stan nie ma zasięgu z tego klucza |
| badges.softPath | `softPathBadgeLevel` | TAK | `parametryBonusProc` |
| badges.armorPath | `armorPathBadgeLevel` | NIE | LUKA (pancerz) |
| badges.veteranStars | `veteranStarCount` | TAK | `battlesSurvived` |
| status: inGarnizon | `inGarnizon: u.inGarnizon === true` (`main.ts:6923`; pola statusu z `unitCardStatusFields`, `main.ts:6910-6929`) | CZĘŚCIOWO | `in_garnizon` w `RuchJednostka` (`engine/src/domain/pathfinding.rs:833`); nie w DTO (poza GOAL, kandydat D6) |
| status: oblegaCityName | `siegeCity?.name` z `u.oblegaCityId` (`main.ts:6927`) | CZĘŚCIOWO | `oblega_city_id` w `StosJednostka` (`engine/src/domain/recruitment.rs:412`) i w `siege_sortie.rs:68`; nazwa miasta to dane miasta; nie w DTO (kandydat D6) |
| status: sentry | `sentry: u.sentry === true` (`main.ts:6924`) | CZĘŚCIOWO | `sentry` w `StosJednostka` (`recruitment.rs:413`) i `siege_sortie.rs:66`; nie w DTO (kandydat D6) |
| status: ufortyfikowanyWPolu | `ufortyfikowanyWPolu: u.ufortyfikowanyWPolu === true` (`main.ts:6926`) | CZĘŚCIOWO | `ufortyfikowany_w_polu` w `StosJednostka` (`recruitment.rs:415`) i `siege_sortie.rs:67`; nie w DTO (kandydat D6) |
| status: autoExplore | `autoExplore: u.autoExplore === true` (`main.ts:6925`) | NIE SPRAWDZONO | nie zweryfikowano w stanie silnika; kandydat D6 |
| status: głód / złoto, atrycja (`glodWojska*`, `zlotoDeficyt*`) | `unitSufferingFields` (`main.ts:6884-6908`; `glod` i `zloto` w `main.ts:6889-6890`) | NIE SPRAWDZONO | liczone z `isArmyHungry` / `isGoldDeficit` po stronie weba; odpowiednika w stanie silnika nie zweryfikowano w tej rundzie; kandydat D6 |
| status: poziom trudności (`poziomTrudnosciLabel`) | `poziomTrudnosciLabelPl()` (`main.ts:6892`) | NIE SPRAWDZONO | kandydat D6 |
| label / displayName (nazwa) | `defName` z `def.nazwa` (`main.ts:6937`) | DANE, nie stan | poza DTO (D5) |
| owner | `ownerDiploLabel` | TAK (`owner_id`); etykieta relacji ze stanu dyplomacji (`war.diplomacy`) | tekst etykiety to warstwa UI; poza DTO (D5) |
| category | `u.category` | TAK | `RuchJednostka.category`; poza DTO (D5) |
| power | `GetFieldPower` (istniejąca komenda) | TAK | poza kartą, nie zmieniane (D5) |
| buildingBonusLabel | `unitBuildingBonusLabel` | CZĘŚCIOWO | parametry tak, pancerz nie (D5/D6) |

Wniosek: wszystkie pola z GOAL (staty, zasięg, odznaki) są w DTO. Dwa pola z GOAL nie są w pełni zasilone przez stan: `pancerzEffective` i `badges.armorPath` (luka `pancerzBonusProc`, `gaps`). Pola spoza GOAL są wymienione jako kandydaci D6.

Dopisek do GOAL dla Falangi (D4, pre_existing, uzupełnienie po zarzucie Evaluatora 3): karta czyta `meleeAttack`, `meleeDefence`, `piercing` z `engine/data/units.json` (`engine/src/data/units_combat.rs:149-156`). Dla Falangi ten plik różni się od pinu `gra/data/units.json`: `meleeAttack` 5 vs 7, `meleeDefence` 10 vs 12, `piercing` 2 vs 4 (porównanie obu plików skryptem, 75 rekordów: różnica w polach karty tylko w Falandze; `fieldPower` dodatkowo w 9 rekordach, lista w 18-operator-r3.md §3). Karta Falangi NIE jest więc identyczna z webem, mimo GOAL. Dane nie są zmieniane w tym temacie. Wektory `unit_card_web_vectors` pomijają Falangę. Te same dane czyta `GetFieldPower` (`field_power_for_units`, `bridge.rs:1018`, `parse_units`), więc rozbieżność dotyczy też Mocy pola. Kolumny legacy `Atak`, `Obrona`, `Przebicie` mają te same różnice (7/6, 12/10, 4/2); karta ich nie czyta. Rozbieżność jest sprzed tematu: żaden commit tematu nie zmienił `units.json` (`git log e8aefbbc0..69d1b9516` pusty dla tego pliku), a ostatnia zmiana pliku w bazie to `a53d46932`.

## 4. Zmiany w stosunku do rundy 1 (krótko)

- `unit_card_for_unit(state, fog, unit_id)`: kolejność sprawdzeń: istnienie jednostki i wpis w `ruch` -> bramka mgły (tylko przy `fog_on`) -> typ jednostki -> rekord units.json -> karta. Błędy po bramce (brak typu, brak rekordu) dotyczą już widocznych jednostek.
- Helpery testowe: `card_of`, `hidden_tile_for_active_seat`, `visible_tile_for_active_seat` (używają tych samych funkcji silnika co bramka; nie kopiują reguły).
- Testy: 8 w `unit_card_bridge_tests` (było 5): nowe `hidden_foreign_and_unknown_units_get_the_same_rejection`, `visible_foreign_unit_gets_its_card`, `fog_off_answers_a_foreign_unit_like_the_web_unit_list`, `owner_of_the_card_is_the_active_human_seat`; `foreign_and_unknown_units_are_rejected` zastąpiony pierwszym z nowych.
- Formatowanie: `rustfmt` na `bridge.rs` (zmiana wyłącznie układu linii w testach).

## 5. Testy PRZED / PO

PRZED = stan rundy 1 (`4ef2ead66`, wynik z `10-operator-r1.md`). PO = ta runda, po poprawce i sformatowaniu.

| Bramka | PRZED | PO |
|---|---|---|
| engine `cargo test --test bridge_contract` (w tym `unit_card_bridge_tests`, `#[path]` z `tests/bridge_contract.rs`) | 40 ok | 43 ok, EXIT 0 (34 bazowe + 1 dispatch + 8 karty) |
| engine `--test p6_5a_display` | 13 ok | 13 ok |
| engine `--test p6_heal_maxhp_wire` | 9 ok | 9 ok |
| engine `--test unit_card_web_vectors` | 3 ok | 3 ok |
| view-model `cargo test` | wszystkie ok | wszystkie ok, EXIT 0 |
| clippy `-D warnings --all-targets` engine | EXIT 0 | EXIT 0 |
| clippy `-D warnings --all-targets` view-model | EXIT 0 | EXIT 0 |
| client `cargo test --no-run` | EXIT 0 | EXIT 0 |
| src-tauri `cargo check --lib` | EXIT 0 | EXIT 0 |
| rustfmt `--check` (`unit_card.rs`, `unit_card_web_vectors.rs`, `bridge.rs`) | czysty | EXIT 0 (po formatowaniu `bridge.rs`) |
| front `node --test controller/unitCard.test.mjs` | 8 ok | 8 ok |
| front `tsc --noEmit` | EXIT 0 | EXIT 0 |
| front `npm run check` | EXIT 0 | EXIT 0 |
| `git diff --check` | EXIT 0 | EXIT 0 (także `git diff --cached --check` przed commitem) |

Pierwszy przebieg `bridge_contract` po zmianie dał 42 ok i 1 FAIL: `hidden_foreign_and_unknown_units_get_the_same_rejection`. Przyczyna: test porównywał komunikaty dla różnych id (echo id w komunikacie). Poprawiono TEST (nieznany wariant to ten sam id przy usuniętej jednostce z kopii stanu), kod bez zmian. Po poprawce 43/43.

Mutacje (kryterium 6), na `bridge.rs`, przywracane z kopii (`cmp` identyczne):
- M1-M5 (runda 1, `domain/unit_card.rs`): 5/5 wykryte w rundzie 1, plik `unit_card.rs` zmieniono tylko komentarzem, nie powtarzano.
- M6: bramka mgły wyłączona (`if false && fog.fog_on`): CZERWONE 2 testy: `owner_of_the_card_is_the_active_human_seat`, `hidden_foreign_and_unknown_units_get_the_same_rejection`.
- M7: fotel stały `PlayerId::new(1)` zamiast `fog.active_seat`: CZERWONY 1 test: `owner_of_the_card_is_the_active_human_seat`.

Wykonanie: katalog `CARGO_TARGET_DIR=.../wt-karta/.target` usunięto po zakończeniu bramek cargo (`rm -rf`), w worktree nie ma go w `git status`.

## 6. Merge-tree ze świeżym wip

- Wip: `origin/rust-port-wip/civ3-claude-20261220` (`5121f10f9`); baza `e8aefbbc0` jest jego przodkiem; gałąź tematu jest 3 commity przed wip-em (dispatch, runda 1, dispatch rundy 2).
- Polecenie: `git merge-tree --write-tree --name-only --no-messages origin/rust-port-wip/civ3-claude-20261220 <tymczasowy commit drzewa kodu>`, drzewo kodu `08898f34ff1c70001481a6ff817adaafc804d719`.
- Wynik: exit 0, bez konfliktów, drzewo wynikowe `82d686f2abb72d2560454bd5294cb1d71d2b4223`.
- Plik raportu jest w katalogu runu, którego wip nie zawiera (`git ls-tree` pusty), a wip nie zmienił żadnego z czterech plików kodu od bazy. Commit końcowy (różni się od drzewa kandydata tylko katalogiem runu) przeszedł ponownie `git merge-tree`: exit 0, bez konfliktów. Wynikowe drzewo zależy od katalogu runu, więc nie jest podane w raporcie; wynik jest w polu `summary` wyniku.

## 7. Blokady i decyzje (do decyzji człowieka lub Evaluatora)

- D1 (zasięg): parytet 0 zostaje. Zmiana na `Zasięg ataku (hex)` wymaga decyzji właściciela (komentarz w kodzie).
- Luka `pancerzBonusProc` (D3): stan silnika nie niesie postępu pancerza, więc `pancerzEffective` i `badges.armorPath` są bez premii dla jednostek z kuźnią (`gaps`). Naprawa wymaga zmiany stanu i zapisu (`playable.rs`, poza allowlistą). Kandydat D6, osobny temat.
- D4 (dane): `engine/data/units.json` różni się od pinu dla Falangi (`meleeAttack` 5 vs 7, `meleeDefence` 10 vs 12, `piercing` 2 vs 4). Dotyczy też istniejącego `GetFieldPower`. Nie zmieniono (poza tematem, osobny temat synchronizacji danych); wektory pomijają Falangę.
- D5 (pola spoza GOAL): wymienione w tabeli sekcji 3, kandydaci D6.
- Obserwacja web (sekcja 2): ścieżka kliknięcia w mgle zamknięta w obronie rundy 2. Web pokazuje kartę obcej jednostki we mgle po kliknięciu; port to odrzuca (świadome odstępstwo D2, opisane w doc).
- Trailery commita: `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>` i `Claude-Session`, zgodnie z atrybucją systemową. Dispatch podawał `Co-Authored-By: Claude <noreply@anthropic.com>`; wybrano wariant systemowy (jak w rundzie 1).
- Plik raportu zapisano na wyraźne żądanie zadania (katalog runu jest częścią allowlisty); pełna treść jest też w polu `report` wyniku.

## NASTĘPNY KROK

Evaluator (ten sam ID, `R-CLAUDE-R3D-D3-KARTA-JEDNOSTKI-DTO-20261223`, gałąź `claude-wip/d3-karta`), potem Final Control, potem integracja przez orkiestratora. Operator nie integruje, nie pushuje i nie tworzy PR.

RUNDY: 2/5
DEPLOY/PUSH: NIE WYKONANO
