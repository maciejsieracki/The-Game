import sys
for root in sys.argv[1:]:
    f = root + '/gra/src/battle/testBattle.ts'
    s = open(f).read()
    if 'oblezenie_machiny' in s:
        print('already', root); continue
    s = s.replace("'bitwa_duza_pole' | 'oblezenie_duze';", "'bitwa_duza_pole' | 'oblezenie_duze' | 'oblezenie_machiny';", 1)
    a = "  oblezenie_duze: {"
    b = """  oblezenie_machiny: {
    label: 'R3 K4: duze oblezenie Z MACHINAMI (katapulty + taran + wieze)',
    teren: 'Rownina',
    attackerCivLabel: 'Rzym',
    defenderCivLabel: 'Grecja',
    attacker: [
      { unitTypeId: 'Hastati', count: 10 },
      { unitTypeId: 'Łucznik', count: 10 },
      { unitTypeId: 'Konnica', count: 8 },
      { unitTypeId: 'Katapulta', count: 3 },
      { unitTypeId: 'Taran', count: 1 },
      { unitTypeId: 'Wieża oblężnicza', count: 2 },
    ],
    defender: [
      { unitTypeId: 'Falanga', count: 10 },
      { unitTypeId: 'Łucznik', count: 10 },
      { unitTypeId: 'Konnica', count: 8 },
    ],
  },

  oblezenie_duze: {"""
    assert s.count(a) == 1
    s = s.replace(a, b, 1)
    open(f, 'w').write(s)
    print('ok', root)
