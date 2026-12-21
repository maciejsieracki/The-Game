# Probe keys exercising Fluent arguments and plurals.
turn-counter = Tura { $turn }
units-count = { $count ->
    [one] { $count } jednostka
    [few] { $count } jednostki
   *[other] { $count } jednostek
}

# Map view switch (R-CLAUDE-R3D-FRONT-PRZELACZNIK-A-20261221).
map-view-switch-to-2d = Widok 2D
map-view-switch-to-3d = Widok 3D
map-view-3d-unavailable = Ta wersja nie ma okna mapy 3D
