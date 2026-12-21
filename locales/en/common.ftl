# Probe keys exercising Fluent arguments and plurals.
turn-counter = Turn { $turn }
units-count = { $count ->
    [one] { $count } unit
   *[other] { $count } units
}
