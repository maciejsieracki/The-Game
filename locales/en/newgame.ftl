# New game wizard (R-CLAUDE-I18N-TEKSTY-UI-A-20261222): src/ui/newGameFlow.ts; English draft.

# Header, steps, navigation.
ng-title = New Game Wizard
ng-heading-new-game = NEW GAME
ng-intro-sub = 4X civilization game • { $stage } v{ $version } • Stone, Bronze &amp; Iron
ng-intro-start = Start setup →
ng-menu-back = Main menu
ng-step-intro = Intro
ng-step-epoch = Epoch
ng-step-civ = Civilization
ng-step-settings = Settings
ng-step-start = Start
ng-step-counter = Step { $step } of 5
ng-back = Back
ng-next = Next
ng-start-game = Start game
ng-head-epoch = Starting Epoch
ng-head-civ = Choose a Civilization
ng-head-seat2 = Seat 2 — Second Player
ng-head-settings = Game Settings
ng-info-aria = Information: { $text }
ng-loading = Loading the Rust catalog…
ng-load-error = Could not read the start data from Rust: { $message }
ng-retry = Retry reading the data
ng-return = Back

# Epoch step.
ng-epoch-kamien = Stone Age
ng-epoch-kamien-flavor = First settlements, stone tools. The foundations of an empire.
ng-epoch-braz = Bronze Age
ng-epoch-braz-flavor = Metallurgy and the first armies. Chariots, walls, early diplomacy.
ng-epoch-zelazo = Iron Age
ng-epoch-zelazo-flavor = Tempered blades, mighty legions, trade routes. Start: all of Stone and Bronze already researched.
ng-epoch-civ-count = { $count } civs
ng-epoch-no-civs = No civilizations
ng-epoch-tech-kamien = No earlier epochs — you research Stone technologies from scratch.
ng-epoch-tech-braz = You already have <strong>all Stone Age technologies</strong>. You research the Bronze Age from scratch.
ng-epoch-tech-zelazo = You already have <strong>all Stone and Bronze technologies</strong>. You research the Iron Age from scratch.
ng-epoch-navhint = Epoch selected — click "Next" to choose a civilization available in this epoch.

# Civilization step.
ng-civ-available-count = { $epoch } — civilizations available: { $count }
ng-civ-none = No civilizations available in this epoch (epokaWejscia + cascade).
ng-civ-pick-hint = Choose a civilization from the grid<br>to see its parameters and special unit.
ng-civ-label = Civilization
ng-civ-params = Civilization parameters
ng-civ-style = Style: { $value }
ng-civ-religion = Religion: { $value }
ng-civ-type = Type: { $value }
ng-civ-special-unit = Special unit
ng-civ-show-params = Show civilization parameters
ng-civ-hide-params = Hide civilization parameters
ng-cluster-title = Start in a cluster of type
ng-cluster-capital = Capital: { $name }
ng-cluster-rivals = Rivals ({ $count }): { $names }
ng-cluster-foreign = Foreign types on the map: { $count }

# Civilization matrix.
ng-polarity-beneficial = higher value = better
ng-polarity-harmful = lower value = better
ng-polarity-neutral = profile/description — no advantage badge
ng-matrix-cell-aria = { $param }: { $label }, { $status }, strength { $intensity }
ng-matrix-label-aria = Label: { $label }
ng-matrix-value = Value: { $value }
ng-matrix-baseline = Normal median: { $value }
ng-matrix-intensity = Strength: { $value } / 10
ng-matrix-status-aria = Consumer status: { $status }
ng-matrix-explanation = { $reason } The panel shows the Normal identity only.
ng-matrix-profile-aria = Normal civilization parameters: { $name }
ng-matrix-title = Civilization parameters — Normal
ng-matrix-note = { $count } { $countNum ->
    [one] indicator
   *[other] indicators
  } · median of all 15 civilizations · active by default: { $active }
ng-matrix-search = Search by parameter, domain or status…
ng-matrix-search-aria = Search the civilization parameters
ng-matrix-filter-aria = Filter the civilization parameters
ng-matrix-filter-all = All
ng-matrix-filter-active = Active
ng-matrix-filter-display = UI only
ng-matrix-filter-inactive = Inactive
ng-matrix-filter-positive = Positive
ng-matrix-filter-negative = Negative
ng-matrix-filter-neutral = Neutral
ng-matrix-more = Other information ({ $count })
ng-matrix-legend = The badge shows the direction relative to the Normal median. The status says whether a consumer exists; the label is not saved and grants no bonus.
ng-matrix-visible = Shown: { $visible } / { $total }. The badge shows the direction relative to the Normal median; the status separates the description from an active effect.

# Hot-seat second seat.
ng-seat2-hint = Seat 2 (hot-seat) — choose the second player's civilization. The civilization of seat 1 is unavailable.
ng-seat1-civ-blocked = Civilization of seat 1 — unavailable for seat 2.
ng-seat2-no-other = No other civilization available in this epoch for seat 2.
ng-seat2-pick = Choose the civilization of seat 2 from the grid.
ng-seat2-civ = Civilization of seat 2
ng-seat2-distance = Distance of the seat 2 starting hex
ng-distance-blisko = Close
ng-distance-daleko = Far
ng-distance-losowo = Random

# Difficulty tooltips.
ng-difficulty-desc-easy = The player pays ×1 (AI/city-states ×2 for buildings/units/research) and grows normally (AI ×2 slower). AI without production/science/combat bonus, less aggressive. Barbarians do not capture cities. City-state difficulty has its own setting under Advanced.
ng-difficulty-desc-normal = Symmetric costs and growth pace — player and AI use the same multipliers (×1). AI: +10% production, +1 science/turn, no combat bonus. Moderate aggression and barbarian frequency. City-state difficulty has its own setting under Advanced.
ng-difficulty-desc-hard = The player pays ×2 for buildings/units/research and grows ×2 slower (AI grows ×2 faster). AI: +25% production, +2 science/turn, +5% combat. In addition: AI is more aggressive diplomatically and militarily, stricter diplomacy thresholds, more barbarians (they can capture an empty city) and more frequent sea raids. City-state difficulty has its own setting under Advanced.

# Settings step: rows outside ui-params.
ng-land-share = Land share of the map
ng-land-share-hint = The rest is sea. Default: Pangaea 60%, Continents 30%, Islands 50%. The Earth type is a continent template (~21%, no slider).
ng-land-share-opt = { $land }% land / { $sea }% sea
ng-victory = Victory conditions
ng-victory-hint = Power = tech + rocket · Domination = >50% Power in the last epoch.
ng-victory-power = Power only
ng-victory-domination = Domination only
ng-victory-both = Power + domination
ng-cs-difficulty = City-state difficulty
ng-cs-difficulty-hint = Starting trust, sister alliance threshold and defensive reinforcements of city-states — independent of the main game difficulty. Default: Normal. Disabled = city-states are not generated at all, the map has civilizations only.
ng-level-easy = Easy
ng-level-normal = Normal
ng-level-hard = Hard
ng-level-off = Disabled
ng-level-none = None
ng-barbarians = Barbarians
ng-barbarians-hint = Density of barbarian factions on the map — independent of the main game difficulty. Easy = there are always some, never zero. None = fully disabled.
ng-unsupported-deals = Require resolving offers before ending the turn
ng-unsupported-epoch-war = Epoch war involving the player
ng-unsupported-auto-build = Build automation
ng-unsupported-note = Unavailable with the Rust start: { $label }. This setting is not part of CreateSession and will not be applied to this session. The saved value stays unchanged.

# Advanced options.
ng-adv-title = Advanced options
ng-adv-sub = Rarely changed parameters — outside the main grid of step 4.
ng-adv-apply = Apply
ng-movement = Movement range
ng-movement-hint = Movement point multiplier for ALL units on the world map — battles unchanged. Base = Short (×1).
ng-movement-short = Short
ng-movement-long = Long
ng-city-limit = Founded city limit (base)
ng-city-limit-hint = Base number of cities you can found yourself — the actual limit per epoch = base + (epoch−1)×5. Captured cities do not use the limit. Default = 10.
ng-city-limit-opt = { $count } { $countNum ->
    [one] city
   *[other] cities
  }
ng-battles = Battles
ng-battles-hint = Automatic battle — the result without entering the battlefield. Manual and automatic battle — before each battle you choose whether to enter the battlefield or resolve it automatically.
ng-battle-auto = Automatic battle
ng-battle-manual = Manual and automatic battle
ng-deals-hint = While an AI trade offer is pending you cannot end the turn — accept, change or reject it. Disabled: AI offers do not block the end of turn.
ng-growth = Population growth
ng-growth-hint = Multiplier of the 🍞 threshold for +1 citizen — base = High (×1).
ng-growth-high = High
ng-growth-slow = Slow
ng-building-cost = Building costs
ng-building-cost-hint = Multiplier of Labor for construction — base costs from the panel = Low (×1).
ng-unit-cost = Unit costs
ng-unit-cost-hint = Multiplier of recruitment gold — base costs from the panel = Low (×1).
ng-cost-low = Low
ng-cost-high = High
ng-map-quality-hint = 3D map render quality — low / medium / high (GPU).
ng-resources-hint = Density of all deposits (ore, cattle, clay…). Terrain rules unchanged.
ng-rivers-hint = Fair play: at least 1 river per grid cell (Low 10×10 · Normal 5×5 · High 5×5). A higher tier = a denser grid and possibly longer routes.
ng-desert-hint = Share of desert hexes.
ng-forest-hint = Fair play: at least 1 forest per grid cell (Low 15 · Normal 10 · High 5). A higher tier = a denser grid plus a noise forest bonus (more, evenly).
ng-relief-hint = Fair play: at least 2 mountains per iron cell + 2 hills per copper cell (Low 35/21 · Normal 25/15 · High 20/12). A higher tier = a denser grid plus a relief bonus.

# Opponent civilizations.
ng-ai-title = Opponent civilizations (optional)
ng-ai-empty = No opponent civilizations available in this epoch.
ng-ai-random = Nothing selected — the engine picks opponents at random (as before).
ng-ai-count = { $selected } of { $cap } selected with the current "Number of civilizations" setting.
ng-ai-cap = The "Number of civilizations" limit ({ $cap }) is reached — raise the slider or unselect another civilization.

# Settings step footer.
ng-preview-title = Your start (preview)
ng-hotseat-unavailable = Hot-seat is not available in the current Rust contract
ng-hotseat-add = Add a second player (hot-seat)
ng-settings-note = City-states = cities in your cluster (Sparta, Capua…). Number of civilizations = how many factions / foreign clusters on the map. World density — under Advanced.

# Summary step.
ng-summary-title = New Rust session summary
ng-sum-civ = Civilization
ng-sum-not-selected = (not selected)
ng-sum-epoch = Starting epoch
ng-sum-difficulty = Difficulty
ng-sum-map-size = Map size
ng-sum-world = World type
ng-sum-city-states = City-states
ng-sum-city-states-value = { $count } in the cluster
ng-sum-civ-count = Number of civilizations
ng-sum-civ-count-value = { $count } on the map
ng-sum-speed = Speed
ng-sum-resources = Resources
ng-sum-land-sea = Land / sea
ng-sum-earth = continent template (no slider)
ng-sum-densities = Rivers / deserts / forest / mountains
ng-sum-quality = Graphics quality
ng-sum-barbarians = Barbarians
ng-sum-easy = Easy
ng-sum-victory = Victory
ng-sum-building-cost = Building costs
ng-sum-growth = Population growth
ng-sum-movement = Movement range
ng-sum-cs-difficulty = City-state difficulty
ng-sum-cost-low = Low (x1)
ng-sum-cost-normal = Normal (x2)
ng-sum-cost-high = High (x4)
ng-sum-growth-high = High (x1 threshold)
ng-sum-growth-normal = Normal (x2 threshold)
ng-sum-growth-slow = Slow (x4 threshold)
ng-sum-movement-short = Short (x1)
ng-sum-movement-normal = Normal (x3)
ng-sum-movement-long = Long (x6)
ng-sum-as-main = { $difficulty } (as main)
ng-sum-no-preview = Start preview is not available in the current Rust contract.
ng-start-blocked = Start blocked
ng-create-session = Create session in Rust
