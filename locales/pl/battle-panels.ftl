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
