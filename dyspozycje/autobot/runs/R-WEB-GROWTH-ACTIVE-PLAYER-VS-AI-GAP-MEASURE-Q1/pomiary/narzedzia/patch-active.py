import sys
# Kontrola E_active (R-WEB-GROWTH-ACTIVE-PLAYER-VS-AI-GAP-MEASURE-Q1, runda 2): TYLKO w kopii poza repo.
# Dodaje hak setStockpile(oid, en) do window.__growthAudit (zapas "Korzystaj z zapasow" = autoRationsStockpileOwners).
# Stosowac PO patch-dump.py, patch-extra.py; kotwica ta sama co w patch-build.py (setOwnerRation).
p = 'gra-p/src/main.ts'
s = open(p, encoding='utf8').read()
a = "      setOwnerRation: (oid: number, lvl: number) =>"
assert s.count(a) == 1, 'anchor'
hook = ("      setStockpile: (oid: number, en: boolean) => { if (en) autoRationsStockpileOwners.add(oid); else autoRationsStockpileOwners.delete(oid); markCityStateDirty(); return autoRationsStockpileOwners.has(oid); },\n")
s = s.replace(a, hook + a)
open(p, 'w', encoding='utf8').write(s)
print('patched setStockpile')
