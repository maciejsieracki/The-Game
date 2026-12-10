import re
f = '/home/user/vb-siege-r3/gra/src/battle/battleScene.ts'
s = open(f).read()
def rep(a, b):
    global s
    assert s.count(a) == 1, a
    s = s.replace(a, b)
M = "((globalThis as any).__MUT ?? {})"
# CS: canShoot ignoruje hybryde
rep("return ru.rangedBase && ru.ammoLeft > 0 && !isHybridSalvo(ru.bu);",
    "return ru.rangedBase && ru.ammoLeft > 0 && (!isHybridSalvo(ru.bu) || !!%s.CS);" % M)
# UC: _unitCanRangedAttack
rep("if (isHybridSalvo(ru.bu)) return false; // B3: hybryda",
    "if (isHybridSalvo(ru.bu) && !%s.UC) return false; // B3: hybryda" % M)
# A: stepAllowed
rep("const stepAllowed = (col: number): boolean => meleeLine && this._effectiveMetaForUnit(ru).doctrine === 'steady'",
    "const stepAllowed = (col: number): boolean => !!%s.A || meleeLine && this._effectiveMetaForUnit(ru).doctrine === 'steady'" % M)
# M2HYB: hybryda niezwiazana zakazem M2
rep("if (ru.primaryRanged && canShoot(ru) && ru.shootingEnabled !== false) return false; // strzelec (luk/proca) -- nie wrecz",
    "if (ru.primaryRanged && canShoot(ru) && ru.shootingEnabled !== false) return false; // strzelec (luk/proca) -- nie wrecz\n    if (%s.M2H && isHybridSalvo(ru.bu)) return false;" % M)
open(f, 'w').write(s)
# entry: parametr mut
e = '/home/user/vb-siege-r3/gra/tools/r3-siege-entry.ts'
t = open(e).read()
t = t.replace("const siege = q.has('siege');", "(globalThis as any).__MUT = Object.fromEntries((q.get('mut') ?? '').split(',').filter(Boolean).map(k => [k, true]));\nconst siege = q.has('siege');", 1)
open(e, 'w').write(t)
print('ok')
