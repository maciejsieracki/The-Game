# UI texts moved by tools/i18n-codemod.mjs (R-CLAUDE-I18N-TEKSTY-UI-B-20261222); English draft.

# src/ui/armyStackPrompt.ts
ast-your-army = your army
ast-army-here = An army is already on this hex
ast-what-to-do = {"."} What should happen to {""}
ast-title = Hex occupied
ast-keep = Do not merge
ast-merge = Merge armies

# src/ui/turnTransitionOverlay.ts
ttr-turn = Transition · turn { $n }
ttr-actor-player = Now playing: Player
ttr-actor = Now playing: { $who }
ttr-preparing = Preparing…
ttr-player = Player

# src/ui/mapToolbarHud.ts
mtb-cities = Cities — list and production
mtb-science = Research
mtb-inter-human = Diplomacy between seats
mtb-diplomacy = Diplomacy
mtb-army = Army
mtb-build = Build improvements

# src/ui/powerOverlayHud.ts
pow-subtitle = Empire strength — objective points · ranking · Respect %
pow-your-position = Your position: {""}
pow-of = {"."} of {""}
pow-civs = {""} civilisations (including undiscovered)
pow-respect = Respect towards {""}
pow-your-power = % (your power { $mine } vs { $theirs })
pow-col-civ = Civ.
pow-col-power = Power
pow-col-cities = Cities
pow-col-work = Labour
pow-col-queue-empty = Queue ∅
pow-col-queue-active = Queue ▶
pow-close = Close

# src/ui/diplomacyPendingHud.ts
dph-next = Next
dph-accept = Accept
dph-reject = Reject

# src/ui/diplomacyProposalBanner.ts
dpb-accepted = Accepted
dpb-rejected = Rejected

# src/ui/improvementBuildConfirm.ts
imp-removed = Will be removed: {""}
imp-title = Replace the improvement?
imp-build-before = Build {""}
imp-build-after = {""} on this hex?
imp-cancel = Cancel
imp-replace = Replace

# src/ui/armySplitPanel.ts
asl-title = Split army
asl-hex = Hex {""}
asl-pick-units = Choose units to detach
asl-units-aria = Units to detach
asl-target = Target hex
asl-keep-one = At least 1 unit must stay on the source hex.
asl-city-note = {""} In a city you can detach a unit without leaving the city.
asl-cancel = Cancel
asl-split = Split
asl-select-one = Select at least 1 unit to detach.
asl-selected = Selected {""}
asl-of = {""} of {""}
asl-stays = {""} · staying on the hex: {""}

# src/ui/armyMergePanel.ts
amg-moves = {""} moves
amg-title = Army merge
amg-hex = Hex {""}
amg-separate = Keep separate
amg-merge = Merge armies
amg-on-tile-count = On the hex: {""}
amg-joining-count = {""} · Joining: {""}
amg-total = {""} · Total: {""}
amg-on-tile-head = On the hex ({ $n })
amg-on-tile-aria = Units on the hex: {""}
amg-joins = joins
amg-arriving-head = Arriving ({ $n })
amg-arriving-aria = Units joining: {""}
amg-more = ▼ more: {""}
amg-scroll-more = Scroll down, more: {""}

# src/ui/mapLoadingOverlay.ts
mlo-unknown-error = unknown error (no error value)
mlo-no-message = Error (no message)
mlo-rejected = rejected: { $s }
mlo-load-title = Loading the save
mlo-loading = Loading…
mlo-create-title = Creating the world
mlo-preparing = Preparing…
mlo-elapsed-zero = Elapsed: 0:00
mlo-elapsed = Elapsed: { $time }
mlo-retry = Try again
mlo-save-label = “{ $label }”

# src/ui/saveLoadDialog.ts
sld-units-short = {""} units / {""}
sld-cities-short = {""} cities
sld-disk = {""} (disk)
sld-save-title = Save game
sld-save-hint-1 = Enter a save name. Each new name creates a {""}
sld-save-hint-2 = separate
sld-save-hint-3 = {""} save — other games are not overwritten. {""}
sld-save-hint-4 = The same name as an existing save = only that slot is overwritten (with confirmation).
sld-name-label = Save name
sld-existing = Existing saves ({ $count }): { $names }
sld-cancel = Cancel
sld-save = Save
sld-overwrite-1 = Overwrite the existing save “{ $label }”?
sld-overwrite-2 = Other saves will not change.
sld-load-title = Load game
sld-load-hint = Choose a save from the list. Delete the ones you do not need with ✕.
sld-idb-warning = ⚠ The main browser save storage is not available in this tab — the list may show OUTDATED saves (fallback read from older storage).
sld-empty = No saves on this device.
sld-empty-hint = Save the game in the pause menu (Ctrl+S = quick save).
sld-last-played = last played
sld-turn = Turn {""}
sld-delete = Delete save
sld-load = Load

# src/ui/unitReplacePicker.ts
urp-title = Replace — {""}
urp-hint = Surcharge = new cost − old cost · uses up this turn’s movement
urp-cancel = Cancel
urp-empty = No replacements of this type are available.
urp-stats = Attack { $atk } · Defence { $def } · HP { $hp }
urp-free = no surcharge
urp-no-money = Not enough Money ({ $skarb }/{ $surcharge })

# src/ui/victoryScreen.ts
vsc-title-domination = VICTORY — domination (turn { $turn })
vsc-title-science = SCIENCE VICTORY (turn { $turn })
vsc-title-defeat = DEFEAT (turn { $turn })
vsc-share = Your Power: { $share }% of the world (threshold { $pct }%). {""}
vsc-sub-domination = Domination in the last era — you do not have to eliminate every nation.
vsc-sub-science = Every technology in the game is researched. A rocket with robots has left for the nearest planet.
vsc-sub-defeat = Your reign has ended. You have lost all your cities.
vsc-cond-domination = Condition: domination (Power)
vsc-cond-science = Condition: science victory
vsc-cond-defeat = Condition: loss of the empire
vsc-kind-domination = Victory by Domination
vsc-kind-science = Science victory
vsc-kind-defeat = Your empire has fallen
vsc-game-over = Game over
vsc-head-victory = VICTORY
vsc-head-science = SCIENCE VICTORY
vsc-head-defeat = DEFEAT
vsc-head-game-over = GAME OVER
vsc-flavor-civ-domination = { $civ } rules the known world
vsc-flavor-domination = Domination in the last era achieved.
vsc-flavor-civ-science = { $civ } sets out for the stars
vsc-flavor-science = Every technology mastered — the rocket is on its way.
vsc-flavor-civ-defeat = { $civ } — the end of an era
vsc-flavor-defeat = Your reign has ended.
vsc-turns-survived = Turns survived
vsc-last-era = Last era
vsc-civ = Civilisation
vsc-turns = Turns
vsc-era = Era
vsc-world-power = World Power
vsc-technologies = Technologies
vsc-retry = Try again
vsc-new-game = New game
vsc-footer-win = The Game · Game over · 1E
vsc-footer-lose = The Game · Game over — defeat · 1E

# src/ui/empireRecruitPanel.ts
erp-no-city = No city can recruit
erp-cities = {""} ¤ · cities: {""}
erp-queued = in queues: {""}
erp-less = Decrease the number of {""}
erp-count = Number of {""}
erp-more = Increase the number of {""}
erp-go = Recruit
erp-title = Recruitment — whole civilisation
erp-close = Close
erp-hint-1 = An order is spread evenly over the cities that can produce the type. {""}
erp-hint-2 = Counters are independent and are not reset after “Recruit”.
erp-empty = No military units are available.

# src/ui/unitRecruitCard.ts
urc-manpower = Recruits: available { $a } / needed { $r }
urc-short = {""} — missing { $n }
urc-missing = missing { $n }
urc-recruit-cost = Recruit cost
urc-upkeep = Resource upkeep per turn
urc-quantity-hint = Choosing a number does not reserve resources before confirmation
urc-quantity = Quantity
urc-less-aria = Decrease the number of recruited units
urc-less = Decrease the number of units
urc-count-aria = Number of recruited units
urc-more-aria = Increase the number of recruited units
urc-more = Increase the number of units
urc-needs-engine = Requires engine support (in preparation)
urc-no-gold = Not enough gold ({ $skarb }/{ $koszt })
urc-buy-many = Recruit { $q } { $qNum ->
    [one] unit
   *[other] units
  } for { $cost } from the treasury
urc-buy = Recruit for { $cost } from the treasury
urc-recruit = Recruit

# src/ui/armyStackHud.ts
ahd-prev = Previous unit (any, regardless of movement) — Space: next ACTIVE unit
ahd-next = Next unit (any, regardless of movement) — Space: next ACTIVE unit
ahd-army = Army · {""}
ahd-on-hex = {""} on the hex
ahd-list = List
ahd-split = Split
ahd-split-title = Split the stack onto a neighbouring hex
ahd-split-need = At least 2 units are needed
ahd-merge = Merge
ahd-merge-title = Merge army stacks
ahd-merge-none = There is no second stack to merge
ahd-deselect = Deselect
ahd-card-moves = {""} moves
ahd-atk-def = Attack / defence
ahd-armor = Armour
ahd-move = Movement
ahd-range = Range
ahd-hp = Hit points
ahd-base = (base { $n })

# src/ui/unitPanelHud.ts
uph-close = Close panel
uph-attack = Attack
uph-defense = Defence
uph-move = Movement
uph-range = Range

# src/ui/gamePauseMenu.ts
gpm-title = Game menu
gpm-sub = The game is paused. Choose an action or return to play.
gpm-music-toggle = Music ON/OFF
gpm-music-volume = Music volume
gpm-music = Music
gpm-nature-toggle = Nature sounds ON/OFF
gpm-nature-volume = Nature sound volume
gpm-nature = Nature sounds
gpm-units-toggle = Unit sounds ON/OFF
gpm-units-volume = Unit sound volume
gpm-units = Unit sounds
gpm-autobuild-toggle = Build automation ON/OFF
gpm-autobuild = Build automation
gpm-autobuild-hint = Automatic buildings and automatic hex improvements for the player. Off by default.
gpm-autosave-aria = Autosave every how many turns
gpm-autosave = Autosave every N turns
gpm-autosave-hint = Rotation: the last 10 autosaves are kept (autosave-1…10).
gpm-resume = Back to game
gpm-save = Save game
gpm-no-save = No save
gpm-load = Load game
gpm-new = Start a new game
gpm-main = Go to the main menu

# src/ui/mainMenu.ts
mm-soon = SOON
mm-thanks = Thank you for playing. Your progress is saved.
mm-close-1 = The browser does not let a page close a tab that you opened yourself — {""}
mm-close-2 = close it with {""}
mm-close-3 = {""} or with the cross on the tab.
mm-back-to-menu = Back to the menu
mm-more = More {""}
mm-emblem-tag = Civilisation
mm-version = Version {""}
mm-settings = Settings
mm-back = {""} Back to the menu
mm-start = {""} Start game
mm-continue = Continue
mm-no-saves = no saves
mm-campaign-soon = Campaign — soon
mm-campaign = Campaign
mm-multiplayer-soon = Multiplayer — soon
mm-quit = Quit
mm-load = Load game
mm-about = About
mm-perf = {""} Performance test
# D2-33 GEN-STATUS-EKRAN: map generation phase labels for the engine progress (web MAP_GEN_PHASE_LABELS, gra/src/map/mapGenProgress.ts:12-23)
mg-phase-prep = Preparing the grid
mg-phase-terrain = Climate and base terrain
mg-phase-land-sea = Land and ocean
mg-phase-relief = Relief (mountains and hills)
mg-phase-coast = Shallow sea
mg-phase-rivers-main = Rivers — main
mg-phase-rivers-fill = Rivers — filling
mg-phase-forest = Forest and vegetation
mg-phase-deposits = Mineral deposits
mg-phase-starts = Start positions
mg-phase-done = Done
