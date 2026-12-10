#!/usr/bin/env bash
# Obrona r1 (zarzuty 1 i 5): dowod z kodu, bez zmiany gra/ i bez builda.
# Porownuje literalne linie main.ts (baza 12af28608 vs kandydat 12e5e5eb4) i mapy terenow.
B=12af28608
C=12e5e5eb4
echo "== 1. Lista ofert: wyrazenie w main.ts (ilosc xN, takze x0)"
echo "-- baza:"
git show "$B:gra/src/main.ts" | grep -n "g.label + ' ×' + g.ilosc"
echo "-- kandydat:"
git show "$C:gra/src/main.ts" | grep -n "priceableGoodOptionLabel(g)"
echo "-- formatTradeGoodDisplayLabel (kandydat, ta sama logika):"
git show "$C:gra/src/game/diplomacy-goods.ts" | grep -n -A2 "export function formatTradeGoodDisplayLabel"
echo "== 2. Teren w podpowiedzi ruchu: lokalna mapa w bazie vs TEREN_LABEL_PL"
echo "-- baza (lokalna mapa terrainNames):"
git show "$B:gra/src/main.ts" | grep -n "polarny: 'Śnieg'"
echo "-- kandydat (liczba wystapien wpisu Snieg w main.ts):"
git show "$C:gra/src/main.ts" | grep -c "polarny: 'Śnieg'"
echo "-- TEREN_LABEL_PL.polarny (kandydat):"
git show "$C:gra/src/map/terrain-names.ts" | grep -n "'Polarny'"
echo "== 3. eventViewport.ts (tsc TS2488) - zmiany wzgledem bazy"
git diff --stat "$B" "$C" -- gra/src/ui/eventViewport.ts
echo "(pusty = plik nietkniety)"
