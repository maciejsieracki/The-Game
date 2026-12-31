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

# Tile panel yields (R-CLAUDE-TILE-YIELD-B-20261222); Polish text copied from web pin 07d2fbd72
# (gra/src/ui/hexContextTooltip.ts, gra/data/terrain-improvements.json `nazwa`).
tile-yield-head = Plony miasta — rozbicie (przy 👤)
tile-yield-food = Żywność
tile-yield-labor = Praca
tile-yield-tax = Podatek
tile-yield-part-terrain = teren bazowy
tile-yield-part-forest = las
tile-yield-part-river = rzeka
tile-yield-part-improvement = { $name } (postawione)
tile-yield-per-worker = przy 👤
tile-yield-none-label = Plony
tile-yield-none = 0 — nieużyteczne
tile-yield-total = Razem (miasto):
tile-yield-foot = Żywność · Praca · Podatek → ekonomia miasta (przy 👤). Surowce z ulepszeń (Tartak, Kamieniołom…) — w wierszu produkcji przy ulepszeniu; drewno/kamień/glina z terenu — przy 👤 lub centrum.
tile-yield-error = Nie udało się pobrać plonów: { $message }
tile-terrain-resources-head = Surowce z terenu (przy 👤)
tile-resource-worked = +{ $amount } { $resource }/t · przy 👤
tile-resource-produced = +{ $amount } { $resource }/t
tile-resource-drewno = Drewno
tile-resource-kamien = Kamień
tile-resource-glina = Glina
tile-resource-ruda = Ruda
tile-resource-ruda_zelaza = Ruda żelaza
tile-resource-ruda_cyny = Ruda cyny
tile-resource-sol = Sól
tile-resource-zloto = Złoto
tile-resource-kon = Koń
stock-resource-zloto = Złoto (surowiec)
stock-resource-braz = Brąz
stock-resource-zelazo = Żelazo
stock-resource-cegla = Cegła
stock-resource-ceramika = Ceramika
stock-resource-stal = Stal
stock-resource-wegiel = Węgiel
tile-improvements-built = Ulepszenia postawione:
tile-improvement-built-tag = postawione
tile-improvement-none-label = Ulepszenie: { $none }
tile-improvement-none = brak — goły teren
tile-improvement-city-yields = → plony miasta:
tile-improvement-farma = Farma
tile-improvement-irygacja = Irygacja
tile-improvement-bydlo = Trzoda
tile-improvement-owce = Owce
tile-improvement-lama = Lama
tile-improvement-stadnina = Stadnina
tile-improvement-glinianka = Glinianka
tile-improvement-kamieniolom = Kamieniołom
tile-improvement-oboz_lowiecki = Obóz łowiecki
tile-improvement-wyrab = Wycinka
tile-improvement-tartak = Tartak
tile-improvement-tarasy = Tarasy uprawne
tile-improvement-lodzie_rybackie = Łodzie rybackie
tile-improvement-warzelnia_soli = Warzelnia soli
tile-improvement-fort = Fort
tile-improvement-droga = Droga
tile-improvement-droga_brukowana = Droga brukowana
tile-improvement-kopalnia_miedzi = Kopalnia miedzi
tile-improvement-kopalnia_zelaza = Kopalnia żelaza
tile-improvement-kopalnia_cyny = Kopalnia cyny
tile-improvement-kopalnia_zlota = Kopalnia złota
tile-improvement-posterunek = Posterunek (Strażnica)

# Language selection (R-CLAUDE-I18N-WYBOR-JEZYKA-A-20261222); port-only, no web counterpart.
# Language names are endonyms (identical in every language).
language-label = Język
language-name-pl = Polski
language-name-en = English
language-save-error = Nie udało się zapisać wyboru języka: { $message }
window-title-map3d = Civ The Game - mapa 3D
window-title-battle-panels = Civ The Game - panele bitwy

# Label over a besieged city in the 3D window (R-CLAUDE-R3D-D2-NAPISY-OBLEZENIA-20261231);
# Polish text copied from web pin 07d2fbd72 (gra/src/main.ts:17574).
siege-label-title = OBŁĘŻENIE
