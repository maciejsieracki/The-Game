STATUS: FAIL
DOMAIN: GAME
TEMAT: R-CLAUDE-D6-MARSZ-ATAK-BITWA-20261224 (pozycja 38 D6, część A)
GOAL: Po odcinku marszu z atakiem silnik otwiera bitwę w polu jak web (`tryLaunchMarchAttack` -> `openPlayerMapUnitAttack`, pin 07d2fbd72), a gracz może ją rozstrzygnąć automatycznie z tym samym skutkiem na mapie co w webie.
ZMIANY/COMMIT: Oceniany commit 8f1dd3cb435d23028b41dc2fdc549ec776b3135c (claude-wip/d6-marsz-bitwa). Diff względem 386c03bc9: 21 plików, +1383/-57. Wszystkie w allowliście dispatchu (bridge.rs; domain/**; tests/**; bridgeTypes.ts, bridgeTypes.typetest.ts, commands.ts; runs/**). Brak zmian w gra/, render, mapgen, gpu3d, WERSJE.md. Evaluator nie zmieniał kodu ani nie commitował.

TESTY (wykonane przez Evaluatora w świeżym worktree `--detach 8f1dd3cb4`, CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR):
- `cargo test --locked -p civ-engine --test suite_g08` (zawiera p6_marsz_bitwa): 357 passed, 0 failed, 1 ignored.
- `cargo test --locked -p civ-engine --test suite_g01` (zawiera p4_1h_move_q6): 531 passed, 0 failed, 0 ignored.
- `cargo test --locked -p civ-engine --test suite_g12` (zawiera r3d_ruch_sciezka_kontrakt): 489 passed, 0 failed, 1 ignored.
- `cargo test --locked -p civ-engine --test bridge_contract`: 67 passed, 0 failed.
- `python3 tests/suites/generate.py --check`: OK, exit 0.
- `cargo fmt -- --check` (engine): exit 0.
- `git diff --check 59b222ed9 HEAD`: exit 0.
- `tsc --noEmit` (src-tauri/frontend-v2, node_modules dowiązane z worktree operatora): exit 0.
- NIE_ZMIERZONO: pełny `cargo test --no-fail-fast`, clippy (engine, client, src-tauri), MSRV 1.88.0, `tools/bramki-przed-push.mjs`, testy frontu i18n. Operator raportuje je jako zielone; Evaluator ich nie powtórzył.
- Pomiar ręczny wobec pinu: web `main.ts:31132-31143` (currentVisible, dystans <= 1, clearPlannedMarch force), `main.ts:33396-33402` (withPlayerWarConsent), `main.ts:33630-33632` (onCancel = hidePreBattle) — zgodne z opisem w kodzie portu.

BLOKADY:
- Kryteria końca (K1-K8 z dispatchu) nie są spełnione w całości. Szczegóły w ustaleniach 1-8.
- Naruszenie reguły procesowej (ustalenie 9): operator użył `pkill -f` wbrew zakazowi z dispatchu.
- Brak wektorów z generatora pinu dla K3 (wymóg dispatchu „bez ręcznej edycji").

KRYTERIA (stan po weryfikacji Evaluatora):
- K1 CZĘŚCIOWO: otwarcie bitwy przy dystansie <= 1 i kasowanie planu z force działa (testy k1_cel_w_zasiegu..., p4_1h cel_wroga_w_zasiegu...). Brak bramki widoczności celu i brak testu przypadku „niewidoczny cel".
- K2 NIE SPEŁNIONE: składy bez współpracy barbarzyńców, brak kotwicy `combatAnchorFor`, brak szans i danych okna, miasto i fort na heksie odrzucane zamiast odwzorowania.
- K3 CZĘŚCIOWO: rozstrzygnięcie przez `resolve_auto_battle_by_power`, straty `apply_losses`, ruch zwycięzcy i odwrót zaimplementowane z ponownym użyciem funkcji. Brak wektorów z generatora pinu, geometria oparta na ręcznych oczekiwaniach.
- K4 SPEŁNIONE: `cancel_field_battle` zamyka okno bez zmiany stanu poza sesją (test k4_rezygnacja_zamyka_okno_bez_zmiany_stanu).
- K5 CZĘŚCIOWO: blokady dla move_unit, select_unit, cancel_planned_march, advance_turn. Nieblokowany StartSiegeStorm i inne komendy mapy.
- K6 CZĘŚCIOWO: odmowa `WarConsentRequired` przed zmianą stanu działa (test k6). Kod maszynowy nie dociera do frontu (bridge zwraca ogólny `engine_rejected`).
- K7 CZĘŚCIOWO: test p4_1h przypięty z uzasadnieniem z webu, bridge_contract zielony, tsc zielony. Brak typu `fieldBattle` w stanie frontu, brak wektorów z generatora.
- K8 NIEPEŁNA: lista istnieje, ale pomija współpracę barbarzyńców i nieblokowany StartSiegeStorm.

ZMIANY WYMAGANE (ustalenia dla Operatora, runda 2):
1. K1 widoczność: `rust-port/engine/src/domain/field_battle.rs:105-178` (open_field_battle) i `rust-port/engine/src/domain/playable_movement.rs:802-840` (plan_march_to) nie sprawdzają widoczności celu; web `main.ts:31134` robi `currentVisible().has(keyOf(def.q, def.r))`. Oczekiwana poprawka: sprawdzenie mgły przed otwarciem bitwy (mgła jest w `PlayableGame`, więc bramkę wpiąć w `move_unit_with_attack` w `rust-port/engine/src/domain/playable.rs` ok. 2239) oraz test „niewidoczny cel nie otwiera bitwy" przez komendę MoveUnit w `rust-port/engine/tests/p6_marsz_bitwa.rs`.
2. K2 współpraca barbarzyńców: `field_battle.rs:148-149` używa `collect_roster` (odpowiednik web `collectBattleRoster`), a web `main.ts:33415-33416` używa `collectBarbarianAwareBattleRoster` (definicja `main.ts:33248-33262`, z `collectBarbarianCooperationUnits` i `mergeBattleRosterWithBarbarianCooperation`). Oczekiwana poprawka: odwzorować współpracę albo, jeśli port ma już odpowiedni helper, użyć go; w każdym razie wpis w K8 z linią webu. Pominięcie jest cichym odstępstwem, którego nie ma w liście K8.
3. K2 kotwica ataku: `field_battle.rs:162` (`attacker_unit_id: attacker`) zamiast `combatAnchorFor` i `unitAttackScore` (web `main.ts:33406-33409`). Oczekiwana poprawka: port `combatAnchorFor` z pinu i test „zwiadowca nie jest kotwicą" (wyjątek R-WEB-ARMY-SCOUT-NOT-LEADER-Q1).
4. K2 szanse i dane okna: `field_battle.rs:48-66` (PlayableFieldBattle) oraz `field_battle.rs:80-90` (FieldBattleOutcome) nie zawierają `preBattleSzanseAtkPct`, `cityDefenseBreakdownFor` ani `preBattlePlaceInfo`. Oczekiwana poprawka: dodać pola addytywnie (zgodnie z pinem) do stanu lub odpowiedzi mostu i przypiąć testem.
5. K2/K3 miasto i fort na heksie bitwy: `field_battle.rs:122-147` odrzuca rozkaz (`FieldBattleUnsupported`) zamiast odwzorować bonus fortu i posterunku (web `main.ts:32961-32990`) oraz bitwę o miasto. Odstępstwo jest w K8 pkt 4-5, ale kryteria K2 i K3 wymagają „jak web". Oczekiwana poprawka: odwzorować bonus fortu i posterunku; zakres zdobycia miasta rozstrzygnąć z właścicielem (D6-53/D6-54) jako jawną decyzję, a nie cichą odmowę.
6. K3 wektory z generatora: `rust-port/engine/tests/p6_marsz_bitwa.rs:334-410` (k3_*) mają oczekiwania ręczne. Dispatch wymaga wektorów z generatora uruchamiającego kod pinu bez ręcznej edycji. Oczekiwana poprawka: generator (node, `git show 07d2fbd72`, `resolveAutoBattleByPower` / `applyPostBattleMap`) produkujący wektory w `rust-port/engine/tests/`, podpięty do testów, z bramką `generate.py --check`.
7. K5 blokady okna: `rust-port/engine/src/bridge.rs:1414` (`StartSiegeStorm`) i `rust-port/engine/src/domain/playable.rs` (ok. 2339) nie mają `ensure_no_field_battle`. Oczekiwana poprawka: ustalić z pinu, które komendy web blokuje w modalnym oknie, dopisać bramki i testy; każdą nieodwzorowaną komendę wpisać do K8.
8. K6 kod maszynowy: `rust-port/engine/src/bridge.rs:2052-2055` oraz `:2295-2303` mapują `PlayableError::WarConsentRequired` na `BridgeError::engine_rejected(error.to_string())` (`bridge.rs:931-937`). Front dostaje ogólny kod i tekst. Oczekiwana poprawka: osobny kod `BridgeErrorCode` albo pole w `BridgeError` dla odmowy wojny, test w `rust-port/engine/tests/bridge_contract.rs` i odpowiedni typ w `src-tauri/frontend-v2/src/controller/bridgeTypes.ts`.
9. Proces (ważne, poza kodem): raport operatora (`10-operator-r1.md`, sekcja BLOKADY) przyznaje, że operator uruchomił `pkill -f` z wzorcami „bramki-przed-push.mjs", „cargo test --locked" i „cargo clippy" przed przeczytaniem zakazu PROCESY z dispatchu (commit 386c03bc9). Nie sprawdzono listy procesów, więc możliwe przerwanie testów innych tematów. Oczekiwana poprawka: orkiestrator sprawdza i wznawia przebiegi innych tematów; operator w rundzie 2 zatrzymuje wyłącznie własne PID-y. Ocena, czy to naruszenie granicy R-PROC-AUTOBOT §9, należy do Final Control i orkiestratora; Evaluator zgłasza to jako ustalenie.
10. Nit: `rust-port/engine/src/domain/playable.rs:2288` — komentarz „D-WIRB-2: bramka komend mapy w trakcie bitwy oblezniczej" wisi nad `ensure_no_field_battle` (ok. 2289) zamiast nad `ensure_no_siege_battle`. Poprawka: przenieść komentarz.
11. Nit K7: stan frontu (`EngineState`) nie typuje pola `fieldBattle` (operator to przyznaje). `src-tauri/frontend-v2/src/controller/bridgeTypes.ts` i `bridgeTypes.typetest.ts`: dopisać typ i próbkę typetest.
12. Nit wydajność: `rust-port/engine/src/domain/playable_movement.rs:802-812` kopiuje cały `PlayableState` przy każdym rozkazie marszu (operator to zgłasza). Do rozważenia po naprawie kryteriów, bez wpływu na werdykt.

DEFENSE: TAK (ustalenia 1-9 są do naprawy w rundzie 2; 10-12 do decyzji).
PRZYJĘTE BEZ ZASTRZEŻEŃ: testy k1..k6 są na ścieżce MoveUnit (`move_unit_with_attack` z `playable.rs`), a nie na ręcznie ustawionej bitwie; test K1 jest czerwony na bazie przez błąd kompilacji (nowe pole `field_battle`), co uznano za akceptowalne.

RUNDY: 1/5
NASTĘPNY KROK: Operator (runda 2/5, ten sam ID) naprawia ustalenia 1-9 na gałęzi claude-wip/d6-marsz-bitwa; następnie Evaluator r2 i Final Control. Bez zmian w gra/, bez push, bez merge.
DEPLOY/PUSH: NIE WYKONANO
