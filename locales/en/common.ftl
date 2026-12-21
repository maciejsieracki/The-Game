# Probe keys exercising Fluent arguments and plurals.
turn-counter = Turn { $turn }
units-count = { $count ->
    [one] { $count } unit
   *[other] { $count } units
}

# Map view switch (R-CLAUDE-R3D-FRONT-PRZELACZNIK-A-20261221).
map-view-switch-to-2d = 2D view
map-view-switch-to-3d = 3D view
map-view-3d-unavailable = This build has no 3D map window
