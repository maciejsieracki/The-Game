import sys
# Kontrola D/E: hak giveBuildings (darmowe budynki typowe dla miast AI w miescie gracza) -- TYLKO w kopii poza repo.
p = 'gra-p/src/main.ts'
s = open(p, encoding='utf8').read()
a = "      setOwnerRation: (oid: number, lvl: number) =>"
assert s.count(a) == 1
hook = ("      giveBuildings: (oid: number, ids: string[]) => { let n = 0; for (const c of cities as any[]) { if (c.ownerId !== oid) continue;"
        " const arr = cityBuilt.get(c.id) || []; for (const id of ids) { if (!arr.includes(id)) { arr.push(id); n++; } } cityBuilt.set(c.id, arr); }"
        " if ((player as any).skarbiec < 500) (player as any).skarbiec = 500; if (n) markCityStateDirty(); return n; },\n")
s = s.replace(a, hook + a)
if len(sys.argv) > 1 and sys.argv[1] == 'ctrl':
    x = "requireFlowBalance: isHuman(ownerId) && !autoRationsStockpileOwners.has(ownerId),"
    y = "requireProductionSurplus: isHuman(ownerId) && !autoRationsStockpileOwners.has(ownerId),"
    z = "                  if (cur > maxSafe) {\n                    city.poziomRacji = maxSafe;"
    assert s.count(x) == 1 and s.count(y) == 1 and s.count(z) == 1
    s = s.replace(x, "requireFlowBalance: false,").replace(y, "requireProductionSurplus: false,").replace(z, "                  if (false && cur > maxSafe) {\n                    city.poziomRacji = maxSafe;")
open(p, 'w', encoding='utf8').write(s)
