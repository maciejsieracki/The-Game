import json
L = lambda p: json.load(open(p))
c = L('/tmp/aisd3-out5/egipt-s4242-T25-wwysoki-control.json')
s = L('/tmp/aisd3-out5/egipt-s4242-T25-wwysoki-save.json')
m = L('/tmp/aisd3-out5m/egipt-s4242-T25-wwysoki-save.json')
print('zero pre(save) n=', len(s['pre']['zeroSnap']), 'post(save, po wczytaniu) n=', len(s['post']['zeroSnap']))
print('zero 4>7 pre', s['pre']['zeroSnap'].get('4>7'), 'post', s['post']['zeroSnap'].get('4>7'), 'mut post', m['post']['zeroSnap'].get('4>7'))
for t in ['25', '26', '27', '28', '29', '30', '31']:
    f = lambda x: {k: x['perTurn'][t]['treasury'].get(k) for k in ['4', '7']}
    print(t, 'ctrl', f(c), 'save', f(s), 'MUT', f(m), 'treaty47 C/S/M',
          [4, 7] in c['perTurn'][t]['gate']['treaty'], [4, 7] in s['perTurn'][t]['gate']['treaty'], [4, 7] in m['perTurn'][t]['gate']['treaty'])


def alleq(a, b):
    out = []
    for t in sorted(k for k in a['perTurn'] if k.isdigit()):
        if a['perTurn'][t]['treasury'] != b['perTurn'][t]['treasury']:
            out.append(t)
    return out


print('treasury diff turns save vs ctrl', alleq(c, s), ' MUT vs ctrl', alleq(c, m))
