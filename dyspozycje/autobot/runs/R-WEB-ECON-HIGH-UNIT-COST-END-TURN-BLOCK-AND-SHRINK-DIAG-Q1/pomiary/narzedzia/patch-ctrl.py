p='gra-p/src/main.ts'
s=open(p,encoding='utf8').read()
a="requireFlowBalance: isHuman(ownerId) && !autoRationsStockpileOwners.has(ownerId),"
b="requireProductionSurplus: isHuman(ownerId) && !autoRationsStockpileOwners.has(ownerId),"
c="                  if (cur > maxSafe) {\n                    city.poziomRacji = maxSafe;"
assert s.count(a)==1 and s.count(b)==1 and s.count(c)==1
s=s.replace(a,"requireFlowBalance: false,").replace(b,"requireProductionSurplus: false,").replace(c,"                  if (false && cur > maxSafe) {\n                    city.poziomRacji = maxSafe;")
open(p,'w',encoding='utf8').write(s)
