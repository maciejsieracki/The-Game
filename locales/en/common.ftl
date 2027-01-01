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

# Tile panel yields (R-CLAUDE-TILE-YIELD-B-20261222); English draft.
tile-yield-head = City yields — breakdown (with 👤)
tile-yield-food = Food
tile-yield-labor = Labour
tile-yield-tax = Tax
tile-yield-part-terrain = base terrain
tile-yield-part-forest = forest
tile-yield-part-river = river
tile-yield-part-improvement = { $name } (built)
tile-yield-per-worker = with 👤
tile-yield-none-label = Yields
tile-yield-none = 0 — useless
tile-yield-total = Total (city):
tile-yield-foot = Food · Labour · Tax → city economy (with 👤). Resources from improvements (Sawmill, Quarry…) are in the production line of the improvement; wood/stone/clay from terrain need 👤 or the city centre.
tile-yield-error = Could not load the yields: { $message }
tile-terrain-resources-head = Resources from terrain (with 👤)
tile-resource-worked = +{ $amount } { $resource }/turn · with 👤
tile-resource-produced = +{ $amount } { $resource }/turn
tile-resource-drewno = Wood
tile-resource-kamien = Stone
tile-resource-glina = Clay
tile-resource-ruda = Ore
tile-resource-ruda_zelaza = Iron ore
tile-resource-ruda_cyny = Tin ore
tile-resource-sol = Salt
tile-resource-zloto = Gold
tile-resource-kon = Horse
stock-resource-zloto = Gold (resource)
stock-resource-braz = Bronze
stock-resource-zelazo = Iron
stock-resource-cegla = Brick
stock-resource-ceramika = Pottery
stock-resource-stal = Steel
stock-resource-wegiel = Coal
tile-improvements-built = Built improvements:
tile-improvement-built-tag = built
tile-improvement-none-label = Improvement: { $none }
tile-improvement-none = none — bare terrain
tile-improvement-city-yields = → city yields:
tile-improvement-farma = Farm
tile-improvement-irygacja = Irrigation
tile-improvement-bydlo = Cattle
tile-improvement-owce = Sheep
tile-improvement-lama = Llama
tile-improvement-stadnina = Stud farm
tile-improvement-glinianka = Clay pit
tile-improvement-kamieniolom = Quarry
tile-improvement-oboz_lowiecki = Hunting camp
tile-improvement-wyrab = Logging
tile-improvement-tartak = Sawmill
tile-improvement-tarasy = Farming terraces
tile-improvement-lodzie_rybackie = Fishing boats
tile-improvement-warzelnia_soli = Saltworks
tile-improvement-fort = Fort
tile-improvement-droga = Road
tile-improvement-droga_brukowana = Paved road
tile-improvement-kopalnia_miedzi = Copper mine
tile-improvement-kopalnia_zelaza = Iron mine
tile-improvement-kopalnia_cyny = Tin mine
tile-improvement-kopalnia_zlota = Gold mine
tile-improvement-posterunek = Outpost (Watchtower)

# Language selection (R-CLAUDE-I18N-WYBOR-JEZYKA-A-20261222); port-only, no web counterpart.
# Language names are endonyms (identical in every language).
language-label = Language
language-name-pl = Polski
language-name-en = English
language-save-error = Could not save the language choice: { $message }
window-title-map3d = Civ The Game - 3D map
window-title-battle-panels = Civ The Game - battle panels

# Label over a besieged city in the 3D window (R-CLAUDE-R3D-D2-NAPISY-OBLEZENIA-20261231);
# Polish text copied from web pin 07d2fbd72 (gra/src/main.ts:17574).
siege-label-title = UNDER SIEGE
