STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-FIELD-POWER-DTO-A1-20261221
GOAL: FieldPowerDto + zapytanie mostu zwracające Moc pola jednostki/stosu (parytet web fieldPower, pin 07d2fbd72), bez terenu/rzek.
ZMIANY/COMMIT: 9c285acbe0035f9079d207bc40cd7c303767a20a (gałąź claude-wip/field-power-a1). Pliki: rust-port/view-model/src/{units,lib,validate}.rs, view-model/tests/field_power_dto.rs (nowy), engine/src/bridge.rs, engine/tests/bridge_contract.rs. Wszystko w allowliście.
 - view-model: FieldPowerDto{attack,defense,total}, UnitFieldPowerDto, FieldPowerQueryDto (camelCase, deny_unknown_fields), validate_field_power.
 - bridge: EngineCommand::GetFieldPower{unit_ids}; wynik w BridgeResponse.fieldPower (pole siostrzane, bez nowego BridgeResult - nie psuje testów client); trait EnginePort::field_power + CivEngineAdapter + Mock; read-only, bez StateChanged; nieznane id = odrzucone.
 - builder field_power_for_units: definicja units.json skalowana jak combatPowerFullDisplayDefFor (weteran, mnożnik trudności AI), potem unit_power::field_power.
TESTY: PRZED: bridge_contract 30 passed (view-model: brak testów DTO). PO: bridge_contract 31 passed (nowy get_field_power_command_wire_shape_and_response z wektorem webowym Wojownik 10.0/17.0/27.0; COMMAND_KINDS 22), view-model field_power_dto 4 passed, reszta testów view-model zielona; cargo clippy --all-targets -D warnings (engine, view-model) czysto; cargo fmt --check OK; git diff --check OK; cargo check client --tests OK.
BLOKADY: brak.
UWAGI: (1) Luka jawna: bonusy budynków (pancerz/soft path) z tooltipowych *Effective nie są zastosowane - stan nie niesie postępu budynków; tak samo StackVitalsDto.fieldPowerM. (2) Builder zduplikowany w bridge.rs (difficulty/veteran) bo render_frame.rs::full_display_def jest prywatny, a render_frame.rs poza allowlistą; do dedupe w A2/B (wystawić pub). (3) Zapytanie zwraca wpis na każde żądane id (stos = lista członków); sumy stosu (sumRosterFieldM) nie ma. (4) Część B (front, typ BridgeResponse.fieldPower w commands.ts) osobno.
RUNDY: 1/5
NASTĘPNY KROK: Evaluator
DEPLOY/PUSH: NIE WYKONANO
