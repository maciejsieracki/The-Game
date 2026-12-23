# RAPORT OPERATORA, runda 3/5: R-CLAUDE-R3D-D3-KARTA-JEDNOSTKI-DTO-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D3-KARTA-JEDNOSTKI-DTO-20261223 (D3 SILNIK-DTO, poz. 25)
GOAL: Naprawić ustalenia 1-5 Final Control r2 (bramka fmt, opis kolizji nazw DTO, poprawny opis stanu danych w raporcie, zawężenie doc i test odrzucenia, zarzut 5) bez zmiany zakresu tematu. Front dostaje z silnika kartę jednostki (GetUnitCard), zgodną z webem na pinie 07d2fbd72.

ZMIANY/COMMIT: Gałąź `claude-wip/d3-karta`, worktree `/tmp/claude-0/s/895838939024/scratchpad/wt-karta`. Kod i ten raport w jednym commicie; pełny SHA w polu `commit` wyniku. Pliki (allowlista tematu, `git add` konkretnych plików):
- `rust-port/engine/tests/bridge_contract.rs`: tylko `cargo fmt` (3 wstawienia, 5 usunięć).
- `rust-port/engine/src/bridge.rs`: doc `GetUnitCard` i `unit_card_for_unit` zawężone do faktycznego zachowania; nowy test `unit_without_a_map_entry_is_hidden_with_fog_when_foreign`.
- `rust-port/engine/src/domain/unit_card.rs`: doc `scaled` (dwie kopie wzoru premii, prawdziwe); nowy test `hp_max_uses_the_same_formula_as_the_card_multiplier`.
- `rust-port/view-model/src/unit_card.rs`: doc `UnitCardDto` z opisem różnicy względem typu frontu.
- `src-tauri/frontend-v2/src/controller/bridgeTypes.ts`: doc `GetUnitCard` (ta sama korekta co w bridge.rs).
- `src-tauri/frontend-v2/src/viewmodel/types.ts`: doc `UnitCardDto` (opis kolizji nazwy, bez zmiany pól).
- `dyspozycje/autobot/runs/R-CLAUDE-R3D-D3-KARTA-JEDNOSTKI-DTO-20261223/18-operator-r3.md` (ten raport).
Bez zmian w zachowaniu kodu: brak nowych wariantów komend, brak nowych miejsc dopasowań (kompilator nie wymagał nowych gałęzi). Nieśledzony `17-final-control-r2.md` NIE dodany do commita. Stałe (`WEB_CARD_ZASIEG`, zasięg 0) bez zmian.

## PUNKTY NAPRAW

### 1. Bramka fmt [NAPRAW]
- PRZED: `cargo fmt --check` w `rust-port/engine` EXIT 1; hunki `bridge_contract.rs:1934` (`let command: EngineCommand = serde_json::from_str(...)`) i `:1981` (`EngineCommand::GetUnitCard { unit_id: 9_999_999 }`).
- PO: `cargo fmt` (zmiana tylko w `bridge_contract.rs`, `git diff --stat` potwierdza jeden plik), `cargo fmt --check` EXIT 0. Ponowne testy zielone (patrz TESTY).

### 2. Kolizja nazw DTO [NAPRAW, opis]
- Rust `UnitCardDto` (view-model) i front `UnitCardDto` (`types.ts`, P5-0 §6.8) mają tę samą nazwę i różny kształt. Wspólne: `combat` (= `UnitCardCombatDisplayDto`), `badges`, `vitals` (te same klucze JSON).
- Różnice opisane teraz w obu doc: front wymaga `label`, `category`, `owner`, `status`, `displayName`, `buildingBonusLabel`, których silnik nie niesie; `power` idzie przez `GetFieldPower`; Rust DTO ma `gaps` (luki `GAP_*`, dziś `pancerzBonusProc`), którego front nie zna.
- Dekoder mostu używa `UnitCardBridgeDto` (`controller/bridgeTypes.ts`, `controller/unitCard.ts`), nie `UnitCardDto`, więc działanie nie zależy od tej kolizji.
- Nazwa nie została zmieniona: kryterium 3 wymaga opisu różnicy, a zmiana nazwy dotknęłaby eksporty view-model i most (poza zakresem). Typ frontu nie został uzupełniony (kandydaci D6).

### 3. Raport r2, zdanie o danych [NAPRAW, raport]
Sprawdzone na danych: pin `gra/data/units.json` @ `07d2fbd72` (75 rekordów) vs `rust-port/engine/data/units.json` (75 rekordów).
- Pole `fieldPower` różni się w 9 rekordach (pin / silnik): Falanga 58.5 / 52.5; Procarz 16 / 12; Procarz (Huaracoc) 16 / 12; Łucznik 19 / 17.5; Łucznik akadyjski 18 / 15.5; Łucznik asyryjski 19 / 17; Łucznik egipski 18 / 15; Łucznik nubijski 19 / 16; Łucznik sumeryjski 14 / 12. Czyta je `field_power_cache` (`brake_power_army.rs`), nie karta.
- Pola karty (`meleeAttack`, `meleeDefence`, `health`, `armor`/`Pancerz`, `weaponDamage`, `piercing`, `chargeBonus`, `missileAttack`, `Typ`, `Jednostka`) różnią się WYŁĄCZNIE w Falandze: `meleeAttack` 7 / 5, `meleeDefence` 12 / 10, `piercing` 4 / 2; legacy `Atak` 7 / 6, `Obrona` 12 / 10, `Przebicie` 4 / 2.
- Skutek dla karty: karta Falangi w porcie pokazuje atak 5, obronę 10, przebicie 2 zamiast 7, 12, 4 z weba. To rozbieżność DANYCH, nie kodu karty. Zgodnie z D4 dane nie zmienione; korekta danych Falangi DO DECYZJI CZŁOWIEKA.
- Poprawne zdanie dla raportu r2: „w polach karty jedyna rozbieżność to Falanga; `fieldPower` różni się dodatkowo w 9 rekordach (lista wyżej)”. Poza kartą różnią się też pola tekstowe i epoki (Epoka, Tech, teksty „Top3”, „Historia”, „iButho z iklwa”); nie dotyczą karty.

### 4. Doc odrzucenia jednostki bez wpisu na mapie [NAPRAW w zakresie kodu]
- PRZED: doc mówił, że jednostka bez wpisu na mapie dostaje to samo odrzucenie co nieznane id. W kodzie `unit_card_for_unit` nie ma wprost sprawdzenia wpisu na mapie; `ruch_jednostki_from_state` zwraca każdą jednostkę stanu. Odrzucenie wynika z reguły mgły (`units_visible_on_map` + `current_visible`), więc:
  - mgła włączona, jednostka OBCA spoza widocznych heksów (także bez wpisu na mapie): odrzucenie, ten sam komunikat co dla nieznanego id;
  - mgła wyłączona: każda jednostka stanu dostaje kartę (web `units`);
  - jednostka WŁASNEGO fotela: zawsze odpowiadana (`units_visible_on_map` zachowuje `owner_id == player`), także spoza mapy.
- PO: doc poprawione w `bridge.rs` (`GetUnitCard` i `unit_card_for_unit`) i w `bridgeTypes.ts` (`GetUnitCard`). Nowy test `unit_without_a_map_entry_is_hidden_with_fog_when_foreign` (moduł `unit_card_bridge_tests`, binarka `bridge_contract`) sprawdza: obca off-map przy mgle = ten sam błąd co nieznane id; własna off-map = karta; mgła wyłączona = karta.
- MUTACJA: bramka mgły wyłączona (`if false && fog.fog_on`) → 3 testy CZERWONE (`hidden_foreign_and_unknown_units_get_the_same_rejection`, `owner_of_the_card_is_the_active_human_seat`, `unit_without_a_map_entry_is_hidden_with_fog_when_foreign`). Plik przywrócony z kopii (`cmp` identyczny), testy ponownie zielone.

### 5. Zarzut 5 [NAPRAW, z zastrzeżeniem]
- ZASTRZEŻENIE: w zleceniu był tylko werdykt i lista linii (`unit_card.rs:19`, `:81-83`, `civ_bonuses.rs:375-377`), bez treści zarzutu. Nie czytałem katalogu raportów (zakaz z ustalenia 4), więc interpretacja jest moja, oparta na kodzie.
- Ustalenie w kodzie: komentarz przy `scaled` mówił „jedna kopia wzoru w silniku”, a to nieprawda dla HP maksymalnego. `hp_max_effective` idzie przez `unit_health::effective_max_hp` (`unit_health.rs:158-160`, ta sama funkcja co HP w walce), który ma WŁASNĄ kopię `base * (1 + frac)`. Druga kopia to `civ_bonuses::apply_multiplier` (`civ_bonuses.rs:375-377`).
- PO: komentarz w `domain/unit_card.rs` przepisany (dwie kopie, skąd i dlaczego HP idzie tą drogą). Nowy test `hp_max_uses_the_same_formula_as_the_card_multiplier`: dla 6 wartości bazowych i 6 par premii `effective_max_hp == scaled(base, parametry + veteran)`.
- MUTACJA: usunięcie zaokrąglenia w `scaled` → test CZERWONY (`panicked at src/domain/unit_card.rs:210`). Plik przywrócony z kopii (`cmp` identyczny).
- Odwołania do weba zweryfikowane na pinie: `civ-bonuses.ts:229` (`applyMultiplier`), `unit-card-stats.ts:71` (`roundCardStat`), `:97` (`unitCardCombatDisplay`), `main.ts:33134` (`unitCardCombatFor`), `main.ts:6940` (`rng`). BŁĄD POZA ALLOWLISTĄ: `unit_health.rs:157` cytuje `unit-card-stats.ts:79`; w pinie `effectiveMaxHp` stoi w linii 85. Nie zmieniono.
- NIE zrobiono: usunięcia drugiej kopii wzoru (wymaga zmiany `unit_health.rs` i `civ_bonuses.rs`, poza allowlistą; osobny temat, kandydat D6). Jeśli zarzut 5 dotyczy czegoś innego, Final Control musi go doprecyzować.

## TESTY

PRZED (zmierzone w tej rundzie): `cargo fmt --check` w `rust-port/engine` EXIT 1 (2 hunki). Pozostałych bramek przed zmianami w tej rundzie nie uruchamiano; ich wyniki są niżej, po zmianach.

PO (wszystkie na aktualnym kodzie, po przywróceniu z mutacji):
- engine `cargo fmt --check`: EXIT 0.
- engine `cargo test --test bridge_contract`: 44 passed, 0 failed; w tym `bridge::unit_card_bridge_tests` 9/9 (`get_unit_card_wire_shape`, `hidden_foreign_and_unknown_units_get_the_same_rejection`, `fog_off_answers_a_foreign_unit_like_the_web_unit_list`, `start_unit_card_is_the_web_card_of_a_plain_wojownik`, `owner_of_the_card_is_the_active_human_seat`, `visible_foreign_unit_gets_its_card`, `persisted_progress_changes_the_card_like_the_web_vector`, `unit_without_a_map_entry_is_hidden_with_fog_when_foreign`, `hp_is_clamped_to_the_effective_maximum`).
- engine `cargo test --test p6_5a_display`: 13 passed, 0 failed.
- engine `cargo test --test p6_heal_maxhp_wire`: 9 passed, 0 failed.
- engine `cargo test --lib unit_card`: 1 passed (`hp_max_uses_the_same_formula_as_the_card_multiplier`).
- engine `cargo clippy --all-targets -- -D warnings`: EXIT 0. Znany dług `incompatible_msrv` (`bridge.rs:34`, poz. 16) w tym przebiegu NIE wystąpił; do potwierdzenia przez Final Control.
- view-model `cargo fmt --check`: EXIT 0; `cargo test`: EXIT 0 (wszystkie zestawy zielone); `cargo clippy --all-targets -- -D warnings`: EXIT 0.
- client `cargo check --all-targets`: EXIT 0.
- src-tauri (`civ-desktop`) `cargo check --lib`: EXIT 0. Natywnej aplikacji nie uruchamiano.
- front (`src-tauri/frontend-v2`): `node --test src/controller/unitCard.test.mjs` 8/8; `fieldPower.test.mjs` 4/4; `foundFirstCity.test.mjs` 13/13; `npx tsc --noEmit` EXIT 0; `npm run check` EXIT 0.
- `git diff --check`: EXIT 0.
- Cargo: `CARGO_TARGET_DIR` w katalogu roboczym tematu; katalog `.target` usunięty po bramkach. Pliki pomocnicze `karta-*` w scratchpad.

## BLOKADY
- Zarzut 5: treść zarzutu nie była w zleceniu. Poprawka oparta na wskazanych liniach. Potrzebne potwierdzenie Evaluatora/Final Control.
- Poza allowlistą, NIE zmienione: `unit_health.rs:157-160` (druga kopia wzoru, błędne odwołanie `:79` zamiast `:85`), `civ_bonuses.rs:375-377` (doc), dane Falangi w `units.json` (D4, decyzja człowieka), różnice tekstów i epok w `units.json` względem pina (poza kartą).
- Nie czytano katalogu raportów (zakaz z ustalenia 4). Ustalenia 1-5 wykonane na podstawie zlecenia i kodu.
- Atrybucja commita: zgodnie z systemową wytyczną użyto `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>` zamiast wersji `Claude <noreply@anthropic.com>` z zlecenia (wytyczna systemowa ma pierwszeństwo nad tekstem skryptu). Jeśli orkiestrator wymaga dosłownie wersji ze zlecenia, należy poprawić commit przed integracją.

## RUNDY
3/5. Poprzedni werdykt: Final Control r2 FAIL (bramka fmt oraz ustalenia 1-5). Decyzja właściciela nie jest wymagana, ale potwierdzenie interpretacji zarzutu 5 jest potrzebne przed integracją.

## NASTĘPNY KROK
Evaluator (runda 3) weryfikuje commit (SHA w polu `commit` wyniku), ze szczególnym sprawdzeniem: opisu zarzutu 5, zawężonego doc i nowego testu odrzucenia, oraz poprawności zdania o danych Falangi. Potem Final Control (runda 3). Integracja dopiero po Final Control.

DEPLOY/PUSH: NIE WYKONANO.
