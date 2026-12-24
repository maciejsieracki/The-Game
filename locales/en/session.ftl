# Start screen and session view (R-CLAUDE-I18N-TEKSTY-UI-A-20261222); English draft.

# src/main.ts: boot and start screen.
boot-connecting = Connecting to the Rust engine…
boot-rust-unavailable-title = Rust engine unavailable
boot-rust-unavailable-text = Run the Tauri application. MOCK mode does not replace a normal start.
boot-rust-connect-failed = Could not connect to Rust
start-title = Civ The Game — Rust session
start-catalog-read = Start catalog read from Rust.
start-new-game = New game
start-opening-wizard = Opening the wizard with the Rust catalog…
start-wizard-closed = Wizard closed. No new session.
start-sending = Sending a single CreateSession to Rust…
start-wizard-open-failed = Could not open the wizard: { $message }
start-notice = The rivals field cannot be edited: serde uses the Rust default 6 and marks it NOT_IMPLEMENTED. The number of city-states stays a separate parameter. The settings "Require resolving offers before ending the turn", "Epoch war involving the player" and "Build automation" are not part of CreateSession; in this wizard they are disabled and will not be applied to the session. Preview and hot-seat are not available.
error-missing-epochs = The Rust catalog has no start epochs for civilization: { $civId }
error-missing-civ = No civilization entry in the Rust catalog: { $civKey }
error-no-session-id = Rust returned a response without sessionId; the outcome of the mutation is ambiguous. CreateSession is not repeated.
error-no-generation = Rust did not return a sessionGeneration token for this mutation. CreateSession is not repeated.
error-stale-render = RenderClient returned a map/frame from another or unmarked session generation.
create-unconfirmed-title = CreateSession did not confirm the result
create-unconfirmed-text = The outcome may be ambiguous. The mutation was not repeated. { $message }

# src/main.ts: session view.
session-title = Session created by Rust
session-id = sessionId: { $id }
session-civ-id = Civilization ID (Rust response): { $value }
session-civ-id-missing = no civId field in the Rust response
session-civ-name = Civilization (Rust response): { $value }
session-civ-name-missing = no civName field in the Rust response
session-turn = Turn: { $turn }
session-map-summary = Rust returned a { $width } × { $height } map ({ $count } { $countNum ->
    [one] tile
   *[other] tiles
  }).
session-map-count-missing = count missing
session-map-missing = The response contained no map size.
session-unsupported-missing = No unsupportedFeatures list in the Rust response.
session-notice-founded = City founded.
session-notice-loaded = Game loaded.
session-render-info = RenderClient received the { $width } × { $height } map and the first frame of turn { $turn } for sessionGeneration { $generation }.
session-map-preview = The map below is built from the DTO of this RenderClient response. It is an SVG preview, not the native 3D scene.
session-map-error = Cannot draw the map: { $message }
session-map-aria = Map { $width } × { $height }, sessionGeneration { $generation }
session-click-hex = Click the map to select a hex.
session-render-data = Map data and the first RenderClient frame
session-unsupported-title = Settings marked by Rust as not implemented

# src/ui/foundFirstCityPanel.ts.
found-city-own = Player city: { $name }{ $where }.
found-city-unnamed = unnamed
found-city-none = You have no city yet. Starting tile: ({ $x }, { $y }){ $capital }.
found-city-capital = , capital "{ $name }"
found-city-target-hex = Target: selected hex ({ $q }, { $r }).
found-city-target-start = Target: starting tile ({ $x }, { $y }); click the map to choose another hex.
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

# src/ui/hexInfoPanel.ts.
hex-title = Tile q={ $q }, r={ $r }
hex-off-map = Hex outside the map.
hex-visibility = Visibility
hex-fog-unseen = Undiscovered
hex-fog-explored = Explored (out of sight)
hex-fog-visible = Visible
hex-fog-missing = no fog data in the DTO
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
hex-field-power-value = Attack { $attack } · Defense { $defense } · Total { $total }
hex-field-power-failed = could not load: { $message }
army-list-stack = army
army-list-moves-used = No moves left this turn
