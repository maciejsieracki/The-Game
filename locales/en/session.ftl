# Start screen and session view (R-CLAUDE-I18N-TEKSTY-UI-A-20261222); English draft.

# src/main.ts: boot and start screen.
boot-connecting = Connecting to the game engine…
boot-rust-unavailable-title = Game engine unavailable
boot-rust-unavailable-text = Run the desktop application. Test mode does not replace a normal start.
boot-rust-connect-failed = Could not connect to the game engine
start-title = Civ The Game — new game
start-catalog-read = Starting data loaded.
start-new-game = New game
start-opening-wizard = Opening the new-game wizard…
start-wizard-closed = Wizard closed. No new session.
start-sending = Creating the new game…
start-wizard-open-failed = Could not open the wizard: { $message }
start-notice = The number of rivals cannot be edited: the engine uses the default value 6 and this field does not work yet. The number of city-states stays a separate parameter. The settings "Require resolving offers before ending the turn", "Era war involving the player" and "Build automation" are disabled in this wizard and will not be applied to the game. Preview and hot-seat are not available.
error-missing-epochs = The engine catalogue has no start eras for civilisation: { $civId }
error-missing-civ = No civilisation entry in the engine catalogue: { $civKey }
error-no-session-id = The engine returned a response without a session ID; the outcome of the change is ambiguous. Creating the game is not repeated.
error-no-generation = The engine did not return a session generation number for this change. Creating the game is not repeated.
error-stale-render = A map or frame from another session was received.
new-game-failed-title = The game could not be created
new-game-failed-text = The new game did not start, but your settings are kept. Return to the wizard and try again.
new-game-failed-busy = The previous attempt to create a game is still running. Wait a moment, return to the wizard and try again: your settings are kept.
new-game-failed-return = Return to the wizard
new-game-failed-details = Details for a bug report

# src/main.ts: session view.
session-title = Game created
session-id = Session ID: { $id }
session-civ-id = Civilisation ID (engine response): { $value }
session-civ-id-missing = no civilisation ID in the engine response
session-civ-name = Civilisation (engine response): { $value }
session-civ-name-missing = no civilisation name in the engine response
session-turn = Turn: { $turn }
session-map-summary = The engine returned a { $width } × { $height } map ({ $count } { $countNum ->
    [one] hex
   *[other] hexes
  }).
session-map-count-missing = count missing
session-map-missing = The response contained no map size.
session-unsupported-missing = No list of unsupported features in the engine response.
session-notice-founded = City founded.
session-notice-loaded = Game loaded.
session-unplaced-civs = Civilisations that did not fit on the map: { $count }.
session-render-info = Received the { $width } × { $height } map and the first frame of turn { $turn } (session { $generation }).
session-map-preview = The map below is built from the map preview data. It is an SVG preview, not the native 3D scene.
session-map-error = Cannot draw the map: { $message }
session-map-aria = Map { $width } × { $height }, session generation { $generation }
session-click-hex = Click the map to select a hex.
session-render-data = Map data and the first preview frame
session-unsupported-title = Settings the engine does not support yet

# src/ui/foundFirstCityPanel.ts.
found-city-own = Player city: { $name }{ $where }.
found-city-unnamed = unnamed
found-city-none = You have no city yet. Starting hex: ({ $x }, { $y }){ $capital }.
found-city-capital = , capital "{ $name }"
found-city-target-hex = Target: selected hex ({ $q }, { $r }).
found-city-target-start = Target: starting hex ({ $x }, { $y }); click the map to choose another hex.
found-city-button = Found city
found-city-founding = Founding the city…
found-city-failed = Could not found the city: { $message }

# src/ui/rivalsPanel.ts.
rivals-title = AI rivals ({ $ai }) and city-states ({ $cityStates })
rivals-player-fallback = Player { $id }
rivals-city-state-fallback = City-state { $id }
rivals-cities = cities: { $names }
rivals-no-cities = no cities yet
rivals-kind-ai = AI rival
rivals-kind-city-state = city-state

# src/ui/saveLoadPanel.ts.
save-game = Save game
load-game = Load game
save-none = No saved game
save-saving = Saving…
save-saved = Game saved ({ $count } { $countNum ->
    [one] character
   *[other] characters
  }).
save-failed = Could not save: { $message }
load-loading = Loading…
load-failed = Could not load: { $message }

# src/controller/saveKeys.ts and saveLabel.ts: Ctrl+S and Ctrl+L. Web pin 07d2fbd72: main.ts:37515-37523,
# :26198, :46028, :46160, :46185; game/save-label.ts.
quicksave-done = Quick save (turn { $turn })
quicksave-failed = Save failed: { $message }
quickload-done = Loaded: «{ $label }» (turn { $turn })
quickload-missing = This save cannot be loaded.
quickload-failed = The save could not be loaded.
savelabel-quick = Quick save
savelabel-year = { $year } BC
savelabel-turn = turn { $turn }
savelabel-game = Game

# src/ui/hexInfoPanel.ts.
hex-title = Hex q={ $q }, r={ $r }
hex-off-map = Hex outside the map.
hex-visibility = Visibility
hex-fog-unseen = Undiscovered
hex-fog-explored = Explored (out of sight)
hex-fog-visible = Visible
hex-fog-missing = no fog data in the engine response
hex-terrain = Terrain
hex-data-missing = no data
terrain-laka = Grassland
terrain-rownina = Plains
terrain-wzgorza = Hills
terrain-gory = Mountains
terrain-plytkie_morze = Shallow sea
terrain-morze = Sea
terrain-pustynia = Desert
terrain-polarny = Polar
hex-river = River
hex-river-edges = yes (edges: { $edges })
hex-none = none
hex-overlay = Overlay
hex-deposit = Deposit
hex-improvement = Improvement
hex-village = Village
hex-yes = yes
hex-road = Road
hex-territory = Territory
hex-nobody = unclaimed
hex-owner = { $name } (id { $id })
hex-owner-unnamed = player with id { $id }
hex-city = City
hex-city-fallback = city #{ $id }
hex-city-population = , population { $population }
hex-units = Units
hex-field-power = Field power
hex-field-power-unit = Field power: { $unit }
hex-field-power-value = Attack { $attack } · Defence { $defense } · Total { $total }
hex-field-power-failed = could not load: { $message }
army-list-stack = army
army-list-moves-used = No moves left this turn
