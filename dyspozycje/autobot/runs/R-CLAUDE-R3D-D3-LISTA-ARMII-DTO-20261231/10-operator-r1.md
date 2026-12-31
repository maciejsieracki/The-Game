STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D3-LISTA-ARMII-DTO-20261231 (D3-69)
GOAL: Most udostępnia zapytanie o listę armii gracza (stos, ruch, HP, garnizon, czuwanie, auto-eksploracja) liczoną przez silnik, zgodnie z webem (pin 07d2fbd72: main.ts ok. 8218, ui/armyListHud.ts ok. 24). Tylko dane i komenda; bez UI i rysowania (D2).

ZMIANY/COMMIT: 1fda3547715baba57ad2c3cc60bf67b05962524a (gałąź claude-wip/d3-lista-armii, worktree /tmp/claude-0/s/895838939024/scratchpad/wt-armie), baza a8df7c34d4 (eb3ec8d7ba to commit z dispatchem, nie zmieniony).
Allowlista (zmieniono tylko te pliki):
- rust-port/engine/src/bridge.rs: wariant EngineCommand::GetArmyList, pole BridgeResponse.army_list, trait default army_list, army_list_for_state (walidacja), gałęzie w CivEngineAdapter i MockEngineAdapter, test get_army_list_wire_shape_and_read_only_answer.
- rust-port/engine/src/domain/army_list_view.rs (nowy): army_list_dto, czysta funkcja.
- rust-port/engine/src/domain/mod.rs: pub mod army_list_view.
- rust-port/engine/tests/army_list_view.rs (nowy, 5 testów) + rust-port/engine/tests/suites/g11.rs (wygenerowane przez tests/suites/generate.py).
- rust-port/engine/tests/bridge_contract.rs: COMMAND_KINDS 39 -> 40 (get_army_list), indeks 39, próbka w every_command.
- rust-port/view-model/src/army_list.rs (nowy): ArmyListDto, ArmyListEntryDto, validate_army_list, KNOWN_ARMY_LIST_GAPS (9 luk).
- rust-port/view-model/src/lib.rs: eksporty.
- rust-port/view-model/tests/army_list_dto.rs (nowy, 6 testów).
- src-tauri/frontend-v2/src/controller/bridgeTypes.ts: EngineCommand get_army_list, BridgeResponse.armyList, typy ArmyListEntryBridgeDto / ArmyListBridgeDto, getArmyList().
- src-tauri/frontend-v2/src/controller/bridgeTypes.typetest.ts: 27 rodzajów komend, _CmdArmyList, pole armyList w odpowiedziach.
- src-tauri/frontend-v2/src/controller/commands.ts: typ armyList w odpowiedzi.
- src-tauri/frontend-v2/src/controller/armyList.ts (nowy): decodeArmyListResponse, KNOWN_ARMY_LIST_GAPS (kopia listy Rust), ArmyListDecodeError.
- src-tauri/frontend-v2/src/controller/armyList.test.mjs (nowy, 10 testów).
- dyspozycje/autobot/runs/R-CLAUDE-R3D-D3-LISTA-ARMII-DTO-20261231/10-operator-r1.md (ten raport).
Nie dotknięto: gra/, WERSJE.md, playbook.json, render_frame.rs, render_payload.rs, src-tauri/src/ (rejestracja niepotrzebna: bramka listy komend mostu jest zielona bez zmian w Tauri).

K1 - TABELA PÓL (web pin 07d2fbd72 -> silnik -> stan)
| pole weba | linia weba | reguła | źródło w porcie | stan |
| filtr właściciela (isMe) | main.ts:8219 | tylko jednostki fotela | PlayableUnit.owner_id == viewer | JEST (viewerOwnerId, filtr) |
| id (lead.id) | main.ts:8240-8260 | id pierwszej jednostki stosu (group[0]) | PlayableUnit.id | JEST (id) |
| unitCount | main.ts:8270ff (group.length) | liczba jednostek na heksie | liczność grupy | JEST (unitCount) |
| hexLabel (lead.q, lead.r) | main.ts ok. 8268 | heks reprezentanta | PositionDto x,y | JEST (hexX, hexY) |
| ruchLeft | armyMerge.ts:717 planningStackRuchLeft | min po stosie | PlayableUnit.movement | JEST (ruchLeft) |
| ruchMax | main.ts ok. 8268 Math.max(...ruch) | max po stosie | PlayableUnit.movement_max | JEST (ruchMax) |
| typy / metaLine | main.ts ok. 8258 types | unikalne typeId | base_type_id(kind) = Wojownik | JEST (unitTypeIds), tylko Wojownik: luka typyJednostekPozaWojownikiem |
| name / baseName (xN, formatArmiaLabel) | main.ts:8286-8292 | tekst; składa front | dane: unitTypeIds + unitCount | CZĘŚCIOWO: tekst składa front (decyzja: teksty nie są w DTO) |
| detailLine (armia, Ruch wykorzystany) | main.ts ok. 8270-8276 | pochodne: unitCount > 1, ruchLeft = 0 | j.w. | POCHODNE (front) |
| hp / hpMax | main.ts:8240-8249 | suma effectiveRuntimeUnitMaxHp | brak HP w PlayableUnit | BRAK: luka zdrowieStosu |
| inGarnizon | main.ts:8252 | flaga garnizonu | brak w PlayableUnit | BRAK: luka garnizonJednostki (D6-74) |
| ufortyfikowanyWPolu | main.ts:8253 | flaga | brak | BRAK: luka ufortyfikowanyWPolu (D6-74) |
| sentry | main.ts:8254 | czuwanie | brak | BRAK: luka czuwanieJednostki (D6-28) |
| autoExplore | main.ts:8255 | auto-eksploracja | brak | BRAK: luka autoEksploracja |
| generalInGroup, tytuł wodza, wódz na górze | main.ts:8243-8246, 8286-8292 | rola w stosie | brak isGeneral | BRAK: luka generalWStosie |
| grupowanie stosu (stackRenderKey) | main.ts:8226-8232 | tożsamość stosu + pozycja + garnizon | brak stackGroupId i garnizonu; grupa = heks | BRAK: luka grupowanieStosu |
| sortowanie localeCompare 'pl' | main.ts:8292 | po nazwie | port: bajtowo po typach, liczności, id | BRAK: luka sortowanieNazwPl (front sortuje) |

Uwaga o froncie (rozpoznanie, bez zmian kodu): dziś lista armii składa się w src-tauri/frontend-v2/src/controller/cameraFocusPanels.ts:128 (armyEntries) z RenderSessionSnapshot, nie z silnika. Ta ścieżka ma hp, hpMax, inGarnizon, ruchLeft i ruchMax, ale nie ma sentry, autoExplore ani generała (RENDER_FRAME_STATE_DEFAULTS w render_frame.rs). Czyli render frame już niesie HP i garnizon; luki w DTO mówią o PlayableState. D2 może zdecydować, czy wpiąć te dane z klatki, czy dodać je do stanu (D6-74, D6-28). Front nie został przepięty na nowy DTO (to D2).

TESTY (dokładne wyniki, wszystko na commicie 1fda354):
- cargo +1.88.0 check --locked (rust-port/engine): OK.
- cargo +1.88.0 test --locked --lib (engine): 277 passed, 0 failed.
- cargo +1.88.0 test --locked --test suite_g11 army_list_view:: : 5 passed (tests/army_list_view.rs).
- cargo +1.88.0 test --locked --test bridge_contract : 67 passed, 0 failed (w tym get_army_list_wire_shape_and_read_only_answer).
- view-model: cargo +1.88.0 test --locked --test army_list_dto : 6 passed.
- cargo +1.100.1 fmt --check (engine i view-model): czysto.
- cargo +1.100.1 clippy --all-targets -- -D warnings (engine i view-model): czysto.
- Front: npx tsc --noEmit: OK. node --test armyList.test.mjs: 10 pass. turnEvents.test.mjs: pass (regresja).
- Mutacja K3: w army_list_view.rs usunięto filtr właściciela (filter(|_u| true)): test only_the_viewer_units_are_listed_and_foreign_units_never_appear CZERWONY (FAILED, 4 passed, 1 failed). Plik przywrócony z kopii (grep: 1 wystąpienie owner_id == viewer); potem już tylko fmt i zmiana komentarzy.
- node tools/bramki-przed-push.mjs --base a8df7c34d4 (szybkie bramki): WSZYSTKIE ZIELONE, exit 0: git-diff-check, i18n-kod-en, ignorowane-testy, bridge-contract-engine (293 s), bridge-contract-listy-komend, frontend-v2-szybkie (tsc, typecheck:harness, check, harness:i18n, harness:i18n:mutate), frontend-v2-newgame-rust-path, frontend-ci-sciezki-testy, engine-grupy-testy, view-model-testy, engine-inputs-clippy.
- git diff --check: czysto.

BLOKADY:
- Bramki DŁUGIE NIE URUCHOMIONO lokalnie (wymagają --pelne albo CI): gpu3d-lokalnie, frontend-v2-testy-node (pełny zestaw node), bridge-contract-cjs (pełny, nie --handlers-only), engine-clippy i engine-testy w wersji bramki (zastąpione ręcznie: clippy 1.100.1 na engine i view-model, cargo test --lib, suite_g11 army, bridge_contract), client-testy, client-clippy, renderer-clippy, renderer-testy, src-tauri-clippy, view-model-clippy (ręcznie zielone). Pełny zestaw tests/ silnika nie był uruchamiany poza grupą g11 i bridge_contract.
- Brak wpięcia w HUD: armyEntries (cameraFocusPanels.ts) dalej składa listę z klatki renderu (to D2).
- Luki w DTO (9) są jawne; nie zostały wypełnione zerami ani wymyślonymi wartościami.
- Konflikt atrybucji: zadanie wymagało stopki bez nazwy modelu (Co-Authored-By: Claude <noreply@anthropic.com>), a system wymaga nazwy modelu. Zastosowano wersję z zadania. Do decyzji orkiestratora.
- Konwencja języka: nowe komentarze i nazwy testów są po angielsku (wymóg zasad dispatchu i tools/i18n/check-new-code-en.mjs, zielony). Istniejące pliki zostają po polsku.

RUNDY: 1/10 (runda 1, bez poprawek po Final Control; zakres wykonany w jednej rundzie).
NASTĘPNY KROK: Evaluator i Final Control (ten sam ID), potem integracja przez orkiestrator. Przed integracją rozważyć uruchomienie długich bramek (--pelne) albo CI.
DEPLOY/PUSH: NIE WYKONANO (brak push, merge, PR; worktree tematu zachowany; .target usunięty po bramkach).
