# Panels over the 3D battle: ui/siegeHud1E.ts, battlePanels/page.ts (R-CLAUDE-R3D-D2-BITWA-WARSTWA-A-20261224).
# Texts of the web pin 07d2fbd72, `gra/src/battle/siegeHud1E.ts` and `battleScene.ts:7846-7848`, unless marked "port only".
bpan-wall = Integralność murów
bpan-storm-points = Punkty szturmu
bpan-gate-breach = Wyłom bramy
bpan-gate-open = otwarty
bpan-gate-ready = gotowy
bpan-ladders = Drabiny (wsch.) · Wieża oblężnicza
bpan-needs-catapults = Mur nie niszczy się sam — potrzebne katapulty.
bpan-wall-loss = −{ $pct }% / turę
bpan-forces = Siły oblężnicze
bpan-wall-defence = Obrona muru
bpan-defenders = Obrońcy na murach
bpan-units =
    { $count ->
        [one] { $count } oddział
        [few] { $count } oddziały
        [many] { $count } oddziałów
       *[other] { $count } oddziałów
    }
bpan-breach-hint = Szturm przez wyłom omija bonus muru.
bpan-catapults = Katapulty
bpan-rams = Tarany
bpan-infantry = Piechota
bpan-garrison = Garnizon: { $count }
bpan-gate-breached = Wyłom w bramie głównej
bpan-segment-damaged = Uszkodzenie segmentu muru
bpan-city-wall = Mur miejski
# Port only: the engine does not give the value.
bpan-no-data = brak danych
# Tempo + minimap: battlePanels/tempoMinimap.ts; web `battleScene.ts:11802-11813`, `:11883-11904`.
bpan-tempo = Tempo
bpan-pause = Pauza / Wznów (P)
bpan-slower = Zwolnij (teraz { $speed })
bpan-faster = Przyspiesz (teraz { $speed })
# Port only: the web button changes the mode, here there is only one.
bpan-auto = AUTO-rozegranie bitwy (ręczne dowodzenie niedostępne)
# The layer over the field: battlePanels/battleLayer.ts; web `battleScene.ts:2907`, `:3044`, `:7561`, `:7649`, `:10142`,
# `:11968-12109` and `battleTerrainTooltip.ts:45-89`.
bpan-paused-key = || PAUZA (P)
bpan-paused = || PAUZA
bpan-turn = Tura { $turn }
bpan-wall-loss-tile = { $loss } (mur)
bpan-wall-fallen = MUR WYBURZONY!
# The category of the engine (`category_of`); the web shows it as it is.
bpan-category-super = super
bpan-category-rydwan = rydwan
bpan-category-konnica = konnica
bpan-category-falanga = falanga
bpan-category-legionista = legionista
bpan-category-wlocznik = wlocznik
bpan-category-miecznik = miecznik
bpan-category-lucznik = lucznik
bpan-category-procarz = procarz
bpan-category-oszczepnik = oszczepnik
bpan-category-maczuga = maczuga
bpan-category-topor = topor
bpan-category-obleznicza = obleznicza
bpan-category-zwiadowca = zwiadowca
bpan-category-galera = galera
bpan-category-domyslny = domyslny
bpan-role-mounted = Mounted
bpan-role-ranged = Dystans
bpan-role-front = Frontalne
bpan-stance = Postawa
bpan-stance-out = Poza walką
bpan-stance-routed = Ucieczka (rozbici)
bpan-stance-no-order = Bez rozkazu
bpan-group = Grupa
bpan-terrain = Teren
bpan-terrain-ford = W brodzie: −25% atak/obrona, ruch ×0,5
bpan-terrain-shore = Obrona brzegu: +15% obrony
bpan-terrain-defence = Obrona broniącego: +{ $pct }%
bpan-terrain-defence-ranged = Obrona broniącego: +{ $pct }% vs dystans
bpan-terrain-range = Zasięg (dystans): { $delta } hex
bpan-terrain-blocked = Przejazd: NIEDOSTĘPNE
bpan-terrain-blocked-mounted = Przejazd (konnica): NIEDOSTĘPNE
bpan-terrain-cost = Koszt ruchu: { $cost } pkt
bpan-terrain-cost-mounted = Koszt ruchu (konnica): { $cost } pkt (×{ $mult })
bpan-health = Zdrowie
bpan-morale = Morale
bpan-ammo = Amunicja
