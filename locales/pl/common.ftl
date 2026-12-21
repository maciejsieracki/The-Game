# Probe keys exercising Fluent arguments and plurals.
turn-counter = Tura { $turn }
units-count = { $count ->
    [one] { $count } jednostka
    [few] { $count } jednostki
   *[other] { $count } jednostek
}
