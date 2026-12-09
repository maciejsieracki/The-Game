import sys
# R3 (R-WEB-GROWTH-ACTIVE-PLAYER-VS-AI-GAP-MEASURE-Q1): CZYSTY hak gracza aktywnego, TYLKO w kopii poza repo.
# Usuwa FIXTURE z hakow testowych foundPlayerCity (pula Pracy = 1 000 000 i population>=10 dla miast gracza):
# zalozenie miasta idzie realna sciezka tryFoundPlayerCityAt (koszt Pracy + ludnosci z miasta-zrodla).
p = 'gra-p/src/main.ts'
s = open(p, encoding='utf8').read()
a1 = "        playerPracaPool = Math.max(playerPracaPool, 1_000_000);\n        // FIXTURE kosztu: miasto-zrodlo musi miec ludnosc (koszt zalozenia kolejnego miasta).\n        for (const c of cities) if (c.ownerId === ME()) c.population = Math.max(c.population, 10);\n"
a2 = "        playerPracaPool = Math.max(playerPracaPool, 1_000_000);\n        for (const c of cities) if (c.ownerId === ME()) c.population = Math.max(c.population, 10);\n"
assert s.count(a1) == 1 and s.count(a2) == 1
s = s.replace(a1, "").replace(a2, "")
open(p, 'w', encoding='utf8').write(s)
print('clean hooks')
# hak: lista jednostek gracza (do realnego „rozwiaz jednostki” przy blokadzie skarbca przez realne disbandPlayerUnit)
s = open(p, encoding='utf8').read()
a = "      setOwnerRation: (oid: number, lvl: number) =>"
assert s.count(a) == 1
hook = "      unitsOf: (oid: number) => units.filter((u: any) => u.ownerId === oid).map((u: any) => ({ id: u.id, typeId: u.typeId, civ: isCivilianUnit(u), q: u.q, r: u.r })),\n"
s = s.replace(a, hook + a)
open(p, 'w', encoding='utf8').write(s)
print('unitsOf hook')
# hak odrzucania ofert handlowych AI (bramka konca tury): __dealsLiveDebug dostepny takze bez ?playtest (tylko kopia pomiarowa)
s = open(p, encoding='utf8').read()
a = "const dealsLiveHookAllowed = import.meta.env.DEV"
assert s.count(a) == 1
s = s.replace(a, "const dealsLiveHookAllowed = true || import.meta.env.DEV")
open(p, 'w', encoding='utf8').write(s)
print('dealsLiveHook exposed')
