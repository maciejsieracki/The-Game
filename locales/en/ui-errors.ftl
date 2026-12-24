# Errors of the front-end controllers (R-CLAUDE-I18N-TEKSTY-UI-B-20261222); English draft.

# src/controller/fieldPower.ts
err-field-power-fields = fieldPower: { $where } must have exactly the fields attack, defense, total.
err-field-power-finite = fieldPower: { $where } must be a finite number, got { $value }.
err-field-power-not-number = fieldPower: { $where } has a non-numeric field.
err-field-power-not-object = fieldPower: the bridge response is not an object.
err-field-power-missing = fieldPower: the bridge response has no fieldPower field (engine without GetFieldPower?).
err-field-power-units = fieldPower: the fieldPower field must have exactly the units array.
err-field-power-count = fieldPower: asked for { $asked } { $askedNum ->
    [one] unit
   *[other] units
  }, the engine returned { $got }.
err-field-power-entry = fieldPower: { $where } must have exactly the fields unitId and power.
err-field-power-unit-id = fieldPower: { $where }.unitId must be a non-negative integer.
err-field-power-order = fieldPower: { $where }.unitId={ $got }, expected { $expected } (request order).
err-field-power-no-entry = fieldPower: no entry for unit { $id }.

# src/controller/foundFirstCity.ts
err-found-city-no-state = There is no session state.
err-found-city-has-city = The player already has a city.
err-found-city-no-plan = The session has no start plan for the first city.
err-found-city-no-response-state = Rust returned a response without state after found_first_city; the command is not sent again.
err-found-city-generation = The found_first_city response belongs to another session generation; the command is not sent again.
err-found-city-frame = render_session after found_first_city returned a frame of another session generation.

# src/controller/saveLoad.ts
err-load-no-save = There is no save to load.
err-save-no-text = Rust returned a save_game response without the save text; nothing was saved.
err-load-no-state = Rust returned a load_game response without state; the command is not sent again.
err-load-no-generation = Rust returned no sessionGeneration after load_game; the command is not sent again.
err-load-frame = render_session after load_game returned a frame of another session generation.
