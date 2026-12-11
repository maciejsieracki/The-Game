#!/usr/bin/env python3
# Tabela K4 r3: per plik (tag, scen, tryb) -> wygrane/limit, mediana rund, straty, ciosy, obrazenia, zabici. Uzycie: bm3-table.py plik.json [plik2.json ...]
import json,sys,statistics as st
def med(x): return st.median(x) if x else None
for f in sys.argv[1:]:
    D=json.load(open(f))
    groups={}
    for d in D: groups.setdefault((d['tag'],d['scen'],d['mode'],d.get('shim'),d.get('mut')),[]).append(d)
    for k,L in groups.items():
        win={'atakujacy':0,'obronca':0,'remis':0,'limit':0}
        for d in L:
            r=d['result'] or {}
            if r.get('capped') or d.get('timedOut'): win['limit']+=1
            else: win[r.get('winner') or 'remis']=win.get(r.get('winner') or 'remis',0)+1
        n=len(L)
        def endhp(d,side):
            return sum(u['hp'] for u in (d['endHp'] or []) if u['side']==side and u['alive'])
        def alive(d,side): return sum(1 for u in (d['endHp'] or []) if u['side']==side and u['alive'])
        print(f"{f.split('/')[-1]} | {k[0]} shim={k[3]} mut={k[4]} {k[2]} | {k[1][:22]} | n={n} | atk/obr/limit {win['atakujacy']}/{win['obronca']}/{win['limit']} | rundy med {med([d['rounds'] for d in L])} (min {min(d['rounds'] for d in L)} max {max(d['rounds'] for d in L)}) | zywi na koncu atk {[alive(d,'atk') for d in L]} obr {[alive(d,'def') for d in L]} | rozkazy gracza med {med([d['playerOrders'] for d in L])} | ciosy atk {sum(d['blowsAtk'] for d in L)/n:.0f} obr {sum(d['blowsDef'] for d in L)/n:.0f} | obrazenia atk {sum(d['dmgAtk'] for d in L)/n:.0f} obr {sum(d['dmgDef'] for d in L)/n:.0f} | zabici przez atk {sum(d['killsAtk'] for d in L)/n:.1f} przez obr {sum(d['killsDef'] for d in L)/n:.1f} | errors {sum(len(d['errors']) for d in L)}")
