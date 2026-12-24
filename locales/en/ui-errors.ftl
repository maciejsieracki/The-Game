# Errors of the front-end controllers (R-CLAUDE-I18N-TEKSTY-UI-B-20261222); English draft.

# src/controller/fieldPower.ts
err-field-power-fields = Field power: the power of unit no. { $where } must have exactly the fields: attack, defense, total.
err-field-power-finite = Field power: the power of unit no. { $where } must be a finite number, got { $value }.
err-field-power-not-number = Field power: the power of unit no. { $where } has a field that is not a number.
err-field-power-not-object = Field power: the engine response is not an object.
err-field-power-missing = Field power: the engine response has no field-power data (an older engine version?).
err-field-power-units = Field power: the data must have exactly the list of units.
err-field-power-count = Field power: asked for { $asked } { $askedNum ->
    [one] unit
   *[other] units
  }, the engine returned { $got }.
err-field-power-entry = Field power: unit no. { $where } must have exactly the fields: unit ID and power.
err-field-power-unit-id = Field power: unit no. { $where }: unit ID must be a non-negative integer.
err-field-power-order = Field power: unit no. { $where }: unit ID = { $got }, expected { $expected } (request order).
err-field-power-no-entry = Field power: no entry for unit { $id }.

# src/controller/foundFirstCity.ts
err-found-city-no-state = There is no session state.
err-found-city-has-city = The player already has a city.
err-found-city-no-plan = The session has no start plan for the first city.
err-found-city-no-response-state = The engine returned a response without state after founding the first city; the command is not sent again.
err-found-city-generation = The response to founding the first city belongs to another session generation; the command is not sent again.
err-found-city-frame = The preview after founding the first city returned a frame from another session generation.

# src/controller/saveLoad.ts
err-load-no-save = There is no save to load.
err-save-no-text = The engine returned a game-saving response without the save text; nothing was saved.
err-load-no-state = The engine returned a game-loading response without state; the command is not sent again.
err-load-no-generation = The engine returned no session generation number after loading the game; the command is not repeated.
err-load-frame = The preview after loading the game returned a frame from another session generation.
