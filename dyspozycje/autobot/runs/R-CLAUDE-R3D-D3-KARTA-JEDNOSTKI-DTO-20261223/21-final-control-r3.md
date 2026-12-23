# 21 · FINAL CONTROL · runda 3/5

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D3-KARTA-JEDNOSTKI-DTO-20261223
GOAL: front dostaje z silnika treść karty jednostki (bazowe i efektywne wartości zgodne z webem) przez komendę odczytu `GetUnitCard` w moście; stan bez zmian, bez `StateChanged`, nieznane id odrzucone.
ZMIANY/COMMIT: FC nie zmienił kodu. Badany stan: `a5cb6eec1335a4c96eaefea7c52f5dfef2f795a4` (gałąź `claude-wip/d3-karta`). Baza `e8aefbbc07286b963c82e5f733b2193b66e0a208` jest przodkiem; zakres = `git diff` bazy..a5cb6, worktree kontrolny `/tmp/claude-0/s/895838939024/scratchpad/kontrola/fc-A-JEDNOSTKI-DTO-20261223-r3` (usunięty po pomiarach).
  - W allowliście (r1 + dopiski r2): engine `bridge.rs`, `domain/mod.rs`, `domain/unit_card.rs` (nowy), `tests/bridge_contract.rs`, `tests/unit_card_gen_web_vectors.mjs` (nowy), `tests/unit_card_web_vectors.rs` (nowy); view-model `lib.rs`, `unit_card.rs` (nowy), `validate.rs` (tylko `validate_unit_card`), `tests/unit_card_dto.rs` (nowy); front `controller/bridgeTypes.ts`, `controller/commands.ts` (tylko pole `unitCard`), `controller/unitCard.ts` (nowy), `controller/unitCard.test.mjs` (nowy), `viewmodel/types.ts` (tylko karta); katalog runs tematu.
  - POZA literalną allowlistą: `src-tauri/frontend-v2/src/controller/bridgeTypes.typetest.ts` (+8/-1, zarzut 3).
  - Nietknięte: `gra/` (pusty diff), `WERSJE.md`, `src-tauri/src/**`, `rust-port/renderer/**`, `ui/**`, `rust-port/engine/src/domain/unit_health.rs`, `rust-port/engine/data/**`.
  - `git status` worktree czysty po pomiarach; `git diff --check` bazy..a5cb6 czysty.
TESTY: patrz sekcja „Bramki” niżej (wszystkie EXIT 0).
BLOKADY: brak blokad kodowych. Decyzje człowieka (nie naprawa): zarzut 3 (typetest poza literalną allowlistą) oraz odchylenie od weba w mgle (uwaga U1).
RUNDY: 3/5
NASTĘPNY KROK: decyzja człowieka w sprawie zarzutu 3 i U1; następnie integracja przez orkiestratora (FC nie integruje).
DEPLOY/PUSH: NIE WYKONANO

---

## 1. Tabela kryteriów końca (K1)

Źródła kryteriów: dispatch r1 (kryteria 1-7), dopisek r2 (pkt 1-8), bramki dispatchu. Pomiary wykonane na `a5cb6eec1`.

| kryterium | pomiar (polecenie i wynik) | wynik |
|---|---|---|
| R1-1. Tabela pól z liniami w raporcie; pola nieniesione jako kandydaci D6 | Treści raportów nie czytałem (zakaz czytania katalogu raportów). W kodzie pola D6 wymienione: `unit_card.rs` doc `UnitCardDto` (pola label, category, owner, power, status, displayName, buildingBonusLabel) oraz `bridgeTypes.ts:165-168`. | NIEMIERZALNE w tym zakresie (sekcja 4) |
| R1-2. `UnitCardDto` w view-model i jedna komenda odczytu (wzór GetFieldPower); stan bez zmian, bez StateChanged, nieznane id odrzucone; zmiana kontraktu addytywna | `bridge.rs`: `EngineCommand::GetUnitCard`; gałąź dispatch zwraca `events: Vec::new()` i `result: State`. `CONTRACT_VERSION = 1` (`bridge.rs:23`), brak hunka na tę stałą w `git diff` bazy..a5cb6. G1 `bridge_contract`: `get_unit_card_dispatch_is_read_only_and_answers_the_card` OK; `hidden_foreign_and_unknown_units_get_the_same_rejection` OK. | SPEŁNIONE |
| R1-3. Kształt JSON zgodny z typami frontu; różnice opisane; typ frontu uzupełniony tylko o brakujące | Porównanie nazw pól (bez wartości): Rust `UnitCardDto` (unitId, unitType, combat, badges, vitals, gaps) = TS `UnitCardBridgeDto`; Rust `UnitCardCombatDisplayDto` 19 pól = TS 19 pól (dodane typ, jednostka, rangedDamageMult). G3 `unit_card_json_uses_the_front_field_names_and_round_trips` OK; F3 `unitCard.test.mjs` 8/8. Różnice względem pełnego `UnitCardDto` frontu opisane w doc (D6). | SPEŁNIONE |
| R1-4. Wartości zgodne z webem: wektory z kodu weba; przypadki: bez premii, budynki, weteran, budynki+weteran, pancerz, strzelec, zaokrąglenie 0,1 | Generator `node rust-port/engine/tests/unit_card_gen_web_vectors.mjs` (pin 07d2fbd72): EXIT 0, 13 przypadków. Skrypt `/tmp/claude-0/s/895838939024/scratchpad/kontrola/r3/fc-r3-vec-compare.py` porównał tabelę `WEB_CASES` (`unit_card_web_vectors.rs`) z wyjściem generatora: 13/13 zgodne (bases, web, rangedDamageMult, progress). G1 `unit_card_combat_display_matches_web_vectors` OK. Przypadki obejmują wszystkie wymagane kategorie. | SPEŁNIONE (Falanga nie jest w wektorach, uwaga U2) |
| R1-5. Test przez most: karta z prawdziwej sesji; obca i niewidoczna jednostka; zachowanie jak w webie | G2/G1: 9 testów `bridge::unit_card_bridge_tests` OK (m.in. `visible_foreign_unit_gets_its_card`, `unit_without_a_map_entry_is_hidden_with_fog_when_foreign`, `hidden_foreign_and_unknown_units_get_the_same_rejection`). Pin: ścieżka kliknięcia obcej jednostki nie sprawdza widoczności (`main.ts:13308-13322` `offerForeignUnitInteraction` → `inspectForeignUnit`; `main.ts:7001-7010` `buildUnitContextPanelMessage`). Port bramkuje mgłą przy fog on, odchylenie udokumentowane w `bridge.rs` (DELIBERATE DEVIATION). | SPEŁNIONE technicznie; zgodność z webem w punkcie mgły NIESPEŁNIONA świadomie → decyzja człowieka (U1) |
| R1-6. Mutacje czerwienią testy | `/tmp/claude-0/s/895838939024/scratchpad/kontrola/r3/M-summary.txt`, test `unit_card_web_vectors`: M1 pełna premia weaponDamage → exit 101 (2 FAILED); M2 pełna premia piercing → exit 101 (2 FAILED); M3 premia pancerza z parametrów → exit 101 (1 FAILED); M4 brak zaokrąglenia → exit 101 (1 FAILED). Plik przywrócony z kopii; `cmp` identyczny; worktree czysty. | SPEŁNIONE |
| R1-7. Dekoder/typ komendy we froncie z testem; HUD nie podłączony | `bridgeTypes.ts` (`getUnitCard`), `unitCard.ts` (`decodeUnitCardResponse`), `unitCard.test.mjs` 8/8; `bridgeTypes.typetest.ts` (`_KindsMatchRust`, `_TwentyThreeKinds`, `_CmdUnitCard`, pole `unitCard`) — `tsc --noEmit` EXIT 0. Diff nie obejmuje `ui/**`. | SPEŁNIONE |
| R2-1 (D1). Zasięg = parytet z webem; komentarz przy stałej | `WEB_CARD_ZASIEG = 0.0` z komentarzem (`unit_card.rs`). Pin `gra/data/units.json`: dokładnie 0 rekordów z kluczem „Zasięg” lub „Zasieg” (75 rekordów ma „Zasięg ataku (hex)”). Web `main.ts:6940` czyta `def['Zasięg'] ?? def['Zasieg']`. | SPEŁNIONE |
| R2-2 (D2). Karta obcej jednostki tylko wg istniejącej reguły mgły; niewidoczna i nieznana — to samo odrzucenie; bez kopii reguły | `unit_card_for_unit`: `units_visible_on_map` i `current_visible` z silnika; `unavailable()` ten sam komunikat dla nieznanego i niewidocznego; test `hidden_foreign_and_unknown_units_get_the_same_rejection` OK. Założenie D2 („web bramkuje widoczność”) nie potwierdza się w pinie — patrz U1. | SPEŁNIONE (wykonanie D2); założenie D2 błędne → U1 |
| R2-3 (D3). Aktywny fotel, nie id 1; test drugiego fotela | `owner_of_the_card_is_the_active_human_seat` OK: fotel 2 dostaje kartę własnej jednostki, fotel 1 dostaje „is not available”. | SPEŁNIONE |
| R2-4 (D3 luka). `pancerzBonusProc` jako wpis `gaps`, nie cicha wartość | `unit_card_dto`: `gaps.push(GAP_PANCERZ_BONUS_PROC)` gdy brak; test `start_unit_card_is_the_web_card_of_a_plain_wojownik` sprawdza `gaps == [GAP]` OK. | SPEŁNIONE |
| R2-5 (D4). Dane units.json nie zmieniane | `git diff` bazy..a5cb6 nie obejmuje `rust-port/engine/data/**` ani `gra/**`. | SPEŁNIONE |
| R2-6 (D5). Pola statusu/nazwy/właściciela/kategorii/mocy/etykiety wymienione w raporcie z podziałem | Treść raportu nie czytana. W kodzie doc `unit_card.rs` rozdziela: co silnik niesie, czego nie (label, category, owner, status, displayName, buildingBonusLabel; power przez GetFieldPower). | NIEMIERZALNE w raporcie (sekcja 4) |
| R2-7 (pkt 7). Allowlista r2: `unitCard.ts` (+test), `commands.ts` (tylko pole `unitCard`), `validate.rs` (tylko `validate_unit_card`) | `commands.ts`: +3 linie (typ importu i pole `unitCard`). `validate.rs`: jedna nowa funkcja `validate_unit_card`. `unitCard.ts` i `unitCard.test.mjs` obecne. Wyjątek: `bridgeTypes.typetest.ts` poza literalną listą → zarzut 3. | SPEŁNIONE z wyjątkiem typetest (zarzut 3) |
| R2-8 (pkt 8). Generator wektorów w `rust-port/engine/tests/`, nazwa `unit_card_*`, odtwarzalny z pinu | `unit_card_gen_web_vectors.mjs` i `unit_card_web_vectors.rs`; generator EXIT 0, wynik identyczny z tabelą (R1-4). | SPEŁNIONE |

## 2. Bramki (dispatch) — wyniki na a5cb6eec1

Cargo: `CARGO_TARGET_DIR` własny katalog FC, `CARGO_INCREMENTAL=0`, debug wyłączone (katalog usunięty po bramkach). Toolchain cargo 1.97.0, node v22.24.0.

| bramka | polecenie | wynik |
|---|---|---|
| engine testy | `cargo test --no-fail-fast --test unit_card_web_vectors --test bridge_contract --test p6_5a_display --test p6_heal_maxhp_wire` (w `rust-port/engine`) | EXIT 0: bridge_contract 44/44, p6_5a_display 13/13, p6_heal_maxhp_wire 9/9, unit_card_web_vectors 3/3 |
| engine lib | `cargo test --lib unit_card` | EXIT 0, 1 test (`domain::unit_card::tests::hp_max_uses_the_same_formula_as_the_card_multiplier`) |
| view-model | `cargo test --no-fail-fast` (w `rust-port/view-model`) | EXIT 0 (w tym `unit_card_dto`) |
| clippy | `cargo clippy --all-targets -- -D warnings` (engine, view-model) | EXIT 0, 0 ostrzeżeń. Dług `incompatible_msrv` (poz. 16) nie wystąpił na tym toolchainie. |
| fmt | `cargo fmt --check` (engine, view-model) | EXIT 0 |
| client | `cargo check --all-targets` (`rust-port/client`) | EXIT 0 |
| src-tauri | `cargo check --lib` (`src-tauri`) | EXIT 0 |
| front typy | `npx tsc --noEmit` (`src-tauri/frontend-v2`) | EXIT 0 |
| front check | `npm run check` | EXIT 0 |
| front testy | `node --test src/controller/unitCard.test.mjs src/controller/fieldPower.test.mjs` | 12/12 |
| front controller | `node --test src/controller/*.test.mjs` | 116/116 |
| whitespace | `git diff --check` bazy..a5cb6 | czysty |
| merge-tree (świeży wip) | `git merge-tree --write-tree` a5cb6 z: `claude-wip/d3-sejw` (e7f05ee3e), `claude-wip/d3-wyspy` (03d9db7d4), `rust-port-wip/civ3-claude-20261220` (017eafde0) | EXIT 0 we wszystkich trzech, bez konfliktów. Dispatch nie wskazuje jednoznacznie „wip”, więc sprawdzono wszystkie trzy. |
| generator, sprzątanie | `node …/unit_card_gen_web_vectors.mjs` (domyślnie, `TMPDIR` własny, ścieżka błędu `--pin` z błędnym sha) | EXIT 0 / EXIT 1 (błąd oczekiwany); wpisy w katalogu tymczasowym po każdym przebiegu: 0; liczba `/tmp/unit-card-web-*` bez zmian (3, z wcześniejszych przebiegów, nie z tego generatora) |

## 3. Zarzuty — orzeczenia

**1. NAPRAW (wykonane w a5cb6).** Zarzut trafny. Potwierdzone na danych: pola karty (meleeAttack, meleeDefence, piercing, Atak, Obrona, Przebicie) różnią się między pinem a `rust-port/engine/data/units.json` tylko w Falandze (pin 7/12/4, port 5/10/2; legacy Atak 7/6, Obrona 12/10, Przebicie 4/2); `fieldPower` różni się w 9 rekordach: Falanga, Procarz, Procarz (Huaracoc), Łucznik, Łucznik akadyjski, Łucznik asyryjski, Łucznik egipski, Łucznik nubijski, Łucznik sumeryjski. Wiersz 14 został zmieniony w a5cb6 (`git` stat: 1 linia). Treści nowego zdania FC nie odczytał (zakaz katalogu raportów); zakładana poprawka zawiera kwalifikator „w polach karty”, co jest zgodne z danymi.

**2. NAPRAW (wykonane w a5cb6, zweryfikowane).** `rust-port/view-model/src/unit_card.rs` (doc `UnitCardDto`): zdanie brzmi „który ma dokładnie te same klucze co ten DTO”. Klucze `UnitCardBridgeDto` (TS) i Rust `UnitCardDto` to te same sześć pól: unitId, unitType, combat, badges, vitals, gaps. Komentarz `bridgeTypes.ts:165-168` poprawiony na „NIE jest podzbiorem”; to zgodne z różnicami (most ma `gaps`; front ma label, category, owner, power, status, displayName, buildingBonusLabel).

**3. DO DECYZJI CZŁOWIEKA (rekomendacja FC: zatwierdzić).** `src-tauri/frontend-v2/src/controller/bridgeTypes.typetest.ts` istnieje w bazie, w a5cb6 zmieniony (+8/-1, commit `4ef2ead66`, runda 1). Literalna allowlista r1 wymienia `bridgeTypes.ts` „z testami”; r2 tego pliku nie dopisuje. Zawartość to wyłącznie asercje typów: rodzaj `get_unit_card`, licznik 22→23, fixture, pole `unitCard` w odpowiedzi. Plik jest objęty `tsc --noEmit` (EXIT 0) i pasuje do bramki „testy bridgeTypes”. Teza obrony r2 „nie zmieniano go” była błędna; r3 ją koryguje. Rekomendacja: zatwierdzić jako test typów bridgeTypes i zapisać to w decyzjach tematu. Alternatywa (cofnąć 8 linii) traci asercję typu komendy `get_unit_card`.

**4. ODDAL jako ustalenie blokujące ten temat (fakt potwierdzony).** `rust-port/engine/src/domain/unit_health.rs` nie jest zmieniany w temacie (pre-existing). Pin `07d2fbd72` `gra/src/game/unit-card-stats.ts`: `roundCardStat` w linii 71 (nie 65), `effectiveMaxHp` w linii 85 (nie 79). Dodatkowo, nie wymienione w zarzucie: `unit_health.rs:11` (doc modułu) cytuje `:79` — ta sama poprawka. Dług dokumentacyjny, plik poza allowlistą; zgłoszony jako osobny temat.

**5. NAPRAW (wykonane w a5cb6, zweryfikowane).** `rust-port/engine/tests/unit_card_gen_web_vectors.mjs:29-31`: `process.on('exit', () => fs.rmSync(outDir, { recursive: true, force: true }))` po `mkdtempSync`. Sprawdzone: przebieg z domyślnym `TMPDIR` i z `TMPDIR` własnym — 0 wpisów po przebiegu; przebieg z błędnym `--pin` — EXIT 1 i 0 wpisów. Liczba `/tmp/unit-card-web-*` nie rośnie.

## 4. Pomiary niemierzalne (z powodu)

- R1-1 (tabela pól w raporcie) i R2-6 (podział pól w raporcie): treść raportów nie była czytana (zakaz czytania katalogu raportów). Pokryte częściowo kodem (doc `unit_card.rs`, `bridgeTypes.ts`).
- Wyniki „PRZED” bramek i lista miejsc wymagających gałęzi kompilatora (r1): zapisane w raporcie operatora, nie czytane przeze mnie.
- Pkt 2 wymienionych miejsc kompilatora: zweryfikowano kompilację (`client`, `src-tauri --lib`), ale nie listę w raporcie.

## 5. Uwagi FC poza zarzutami

- **U1 (decyzja człowieka): odchylenie od weba w mgle.** Założenie rozstrzygnięcia D2 („web bramkuje widoczność — zrób to samo”) nie potwierdza się w pinie: ścieżka obcej jednostki z kliknięcia (`main.ts:13308-13322`, `:7001-7010`) nie sprawdza widoczności. Port bramkuje regułą silnika i odchylenie jest opisane w kodzie. Zachowanie chroni przed ujawnieniem niewidocznych danych, więc nie jest wadą, ale odchylenie od weba wymaga jawnego potwierdzenia przed podpięciem karty do HUD (D2 w tym temacie, HUD poza zakresem).
- **U2 (osobny temat): Falanga.** Dane silnika różnią się od pinu (meleeAttack 5 vs 7; meleeDefence 10 vs 12; piercing 2 vs 4; fieldPower 52.5 vs 58.5). Karta Falangi w porcie nie będzie zgodna z webem. Wektory nie obejmują tej jednostki. To dług D4, poza tematem; wymaga osobnego tematu danych.
- **U3:** dług `incompatible_msrv` (poz. 16) nie został odtworzony na cargo 1.97.0; clippy `-D warnings` przechodzi dla engine i view-model.
- **U4:** w mgle port nie wywołuje kopii reguły z web; test `hp_max_uses_the_same_formula_as_the_card_multiplier` pilnuje dwóch kopii wzoru HP (`unit_health.rs` i `scaled`), zgodnie z doc.

## 6. Werdykt

PASS-WITH-NOTES. defenseNeeded=false: w kodzie nie ma ustaleń do naprawy przed integracją. Przed integracją wymagane są decyzje człowieka: zarzut 3 (zatwierdzenie typetest jako testu bridgeTypes) i U1 (odchylenie od weba w mgle). U2 i zarzut 4 to osobne tematy.

DEPLOY/PUSH: NIE WYKONANO
