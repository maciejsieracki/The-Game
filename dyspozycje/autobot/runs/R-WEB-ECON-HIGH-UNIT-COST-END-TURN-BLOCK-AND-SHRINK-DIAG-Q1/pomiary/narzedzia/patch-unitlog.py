# Krok po patch-extra.py, PRZED snapshotem main.ts.post2 (dotyczy wariantu B i C).
# Dodaje do KOPII (gra-p, poza repo) dziennik skladu i kosztu jednostek gracza na kazda ture:
# window.__unitLog.push({turn, owner, rows:[{t: typeId, g: w garnizonie, zloto, zyw}]}).
# Uzycie (z katalogu zawierajacego gra-p/): python3 -I patch-unitlog.py
p = 'gra-p/src/main.ts'
s = open(p, encoding='utf8').read()
a = "const kosztArmiiForOwner = militaryFoodConsumptionWithSpichlerz("
assert s.count(a) == 1, s.count(a)
hook = '''if (isHuman(ownerId)) {
                 const __tblU = buildUnitUpkeepTable(data.units as unknown as Parameters<typeof buildUnitUpkeepTable>[0]);
                 const __paceU = paceUtrzymaniaWlasciciela(ownerId, kosztJednostekPaceUtrzymania());
                 const __w: any = window as any;
                 __w.__unitLog = __w.__unitLog || [];
                 __w.__unitLog.push({ turn, owner: ownerId, rows: econUnits.filter((u: any) => u.ownerId === ownerId).map((u: any) => ({ t: u.typeId, g: !!u.inGarnizon, zloto: unitUpkeep({ typeId: u.typeId } as any, __tblU, upkeepParams.jednostkaUtrzymanieStd, __paceU), zyw: unitFoodPerTurn(u as any, upkeepParams, unitFoodTbl, __paceU) })) });
               }
              '''
s = s.replace(a, hook + a)
open(p, 'w', encoding='utf8').write(s)
print('unitlog hook ok')
