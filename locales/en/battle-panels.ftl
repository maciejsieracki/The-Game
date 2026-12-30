# Panels over the 3D battle: ui/siegeHud1E.ts, battlePanels/page.ts (R-CLAUDE-R3D-D2-BITWA-WARSTWA-A-20261224).
# English of the texts in pl/battle-panels.ftl.
bpan-wall = Wall integrity
bpan-storm-points = Storm points
bpan-gate-breach = Gate breach
bpan-gate-open = open
bpan-gate-ready = ready
bpan-ladders = Ladders (east) · Siege tower
bpan-needs-catapults = The wall does not fall by itself — catapults are needed.
bpan-wall-loss = −{ $pct }% / turn
bpan-forces = Siege forces
bpan-wall-defence = Wall defence
bpan-defenders = Defenders on the walls
bpan-units =
    { $count ->
        [one] { $count } unit
       *[other] { $count } units
    }
bpan-breach-hint = Storming through the breach ignores the wall bonus.
bpan-catapults = Catapults
bpan-rams = Rams
bpan-infantry = Infantry
bpan-garrison = Garrison: { $count }
bpan-gate-breached = Main gate breached
bpan-segment-damaged = Wall segment damaged
bpan-city-wall = City wall
# Port only: the engine does not give the value.
bpan-no-data = no data
# Tempo + minimap: battlePanels/tempoMinimap.ts.
bpan-tempo = Tempo
bpan-pause = Pause / Resume (P)
bpan-slower = Slow down (now { $speed })
bpan-faster = Speed up (now { $speed })
# Port only: the web button changes the mode, here there is only one.
bpan-auto = The battle runs by itself (manual command is not available)
# The layer over the field: battlePanels/battleLayer.ts; web `battleScene.ts:2907`, `:3044`, `:7561`, `:7649`, `:10142`,
# `:11968-12109` and `battleTerrainTooltip.ts:45-89`.
bpan-paused-key = || PAUSED (P)
bpan-paused = || PAUSED
bpan-turn = Turn { $turn }
bpan-wall-loss-tile = { $loss } (wall)
bpan-wall-fallen = WALL BREACHED!
# The category of the engine (`category_of`); the web shows it as it is.
bpan-category-super = elite
bpan-category-rydwan = chariot
bpan-category-konnica = cavalry
bpan-category-falanga = phalanx
bpan-category-legionista = legionary
bpan-category-wlocznik = spearman
bpan-category-miecznik = swordsman
bpan-category-lucznik = archer
bpan-category-procarz = slinger
bpan-category-oszczepnik = javelineer
bpan-category-maczuga = mace
bpan-category-topor = axe
bpan-category-obleznicza = siege
bpan-category-zwiadowca = scout
bpan-category-galera = galley
bpan-category-domyslny = standard
bpan-role-mounted = Mounted
bpan-role-ranged = Ranged
bpan-role-front = Front line
bpan-stance = Stance
bpan-stance-out = Out of the fight
bpan-stance-routed = Fleeing (routed)
bpan-stance-no-order = No order
bpan-group = Group
bpan-terrain = Terrain
bpan-terrain-ford = In a ford: −25% attack/defence, movement ×0.5
bpan-terrain-shore = Shore defence: +15% defence
bpan-terrain-defence = Defender's defence: +{ $pct }%
bpan-terrain-defence-ranged = Defender's defence: +{ $pct }% vs ranged
bpan-terrain-range = Range (ranged): { $delta } hex
bpan-terrain-blocked = Passage: IMPASSABLE
bpan-terrain-blocked-mounted = Passage (cavalry): IMPASSABLE
bpan-terrain-cost = Movement cost: { $cost } pts
bpan-terrain-cost-mounted = Movement cost (cavalry): { $cost } pts (×{ $mult })
bpan-health = Health
bpan-morale = Morale
bpan-ammo = Ammunition
