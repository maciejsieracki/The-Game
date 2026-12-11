#!/usr/bin/env python3
# Slad ataku gracza (kandydat): per rekord: rozkazy, aktywacje, ciosy gracza (cel, rodzaj, rzut, szansa, obrazenia), przyczyna braku ciosu.
import json,sys,collections
f=sys.argv[1]
for d in json.load(open(f)):
    print('=== seed',d['seed'],'mode',d['mode'],'mut',d.get('mut'),'winner',(d['result'] or {}).get('winner'),'rounds',d['rounds'],'capped',(d['result'] or {}).get('capped'))
    bl=d['blows']; tr=d['trace']
    for side in ('atk','def'):
        b=[x for x in bl if x['side']==side]
        hit=[x for x in b if x['hit']]
        print(f" {side}: ciosow {len(b)} (wreczy {sum(1 for x in b if not x['ranged'])}, rzutow {sum(1 for x in b if x['ranged'])}), trafien {len(hit)}, obrazen {sum(x['dmg'] for x in b)}, zabitych {sum(1 for x in b if x['killed'])}, obrazen/trafienie {sum(x['dmg'] for x in b)/max(1,len(hit)):.2f}")
    # per aktywacja gracza: co zrobila
    acts=[t for t in tr if t['ev']=='act']
    routed_acts=sum(1 for t in acts if t['routed'])
    print(f" aktywacji gracza {len(acts)}, z tego rozbitych (ucieczka) {routed_acts}")
    strikes=[t for t in tr if t['ev']=='manualStrike']
    print(f" manualStrike (cios z rozkazu) {len(strikes)}")
    mv=collections.Counter(t['via'].split('<')[0]+'<'+t['via'].split('<')[1] for t in tr if t['ev']=='move')
    print(' ruchy gracza wg zrodla:',dict(mv))
    # kiedy pierwsza jednostka gracza rozbita
    first_r={}
    for t in acts:
        if t['routed'] and t['id'] not in first_r: first_r[t['id']]=(t['round'],t['hp'])
    print(' pierwsza rozbita (runda,hp):',first_r)
    print(' hp koniec:',[(u['id'],u['hp'],u['maxHp'],u['alive']) for u in d['endHp']])
    # pierwsze 8 ciosow gracza
    for x in [x for x in bl if x['side']=='atk'][:8]:
        print('   cios gracza r%d %s->%s %s dmg=%d roll=%s missPct=%s hp %s->%s'%(x['round'],x['att'],x['def'],'rzut' if x['ranged'] else 'wrecz',x['dmg'],None if x['roll'] is None else round(x['roll'],1),x['missPct'],x['hpBefore'],x['hpAfter']))
