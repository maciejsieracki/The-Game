#!/usr/bin/env python3
# K4 r3: tabela zbiorcza (scenariusz x wariant), liczby z surowych JSON (dowody/r3-*.json). Uzycie: python3 pomiary/bm3-k4.py > dowody/r3-k4-tabela.md
import json,os,statistics as st
D='dowody/'
def load(*names):
    out=[]
    for n in names:
        if os.path.exists(D+n): out+=json.load(open(D+n))
    return out
VAR=[
 ('AUTO kandydat (ed46bfefe)',['r3-B-cand-auto.json']),
 ('AUTO baza (1a571aee1)',['r3-B-base-auto.json']),
 ('RECZNA B7+B5 (ce03de1b3), produkcja, rozkaz attack',['r3-C-b7-B5-shim0.json']),
 ('RECZNA B7 bez B5 (ebfb05805), produkcja (shim=0), attack',['r3-E-b7-noB5-shim0.json','r3-E2-b7-noB5-shim0-s456.json']),
 ('RECZNA B7 bez B5 + komputer jak AUTO (shim=1), attack',['r3-C-b7-noB5-shim1.json']),
 ('RECZNA kandydat z MUTACJA nofmr (poprawka), attack',['r3-F-cand-nofmr-attack.json']),
]
SC=['piechota lustro: Hastati 6 vs Hastati 6','mieszana: Hastati 6 + Lucznik 4 vs Hastati 6 + Lucznik 4']
def alive(d,s): return sum(1 for u in (d['endHp'] or []) if u['side']==s and u['alive'])
def hp(d,s): return sum(u['hp'] for u in (d['endHp'] or []) if u['side']==s and u['alive'])
print('# K4 r3 - tabela zbiorcza (poziom maksymalny: speedIdx 9, trudnosc 1,05 symetrycznie; ziarna jak w kolumnie n; cap 30 rund)')
print('Wynik bitwy: A=wygrywa atakujacy (strona gracza w recznej), O=obronca (komputer), L=limit tur (nierozstrzygnieta). Zywi/HP = stan KONCOWY. Obrazenia = suma zadanych w calej bitwie.\n')
for sc in SC:
    print('\n## '+sc+'\n')
    print('| wariant | n | A/O/L | rundy med (min-max) | zywi atk (koniec, srednia) | zywi obr (koniec, srednia) | HP zywych obroncow na koncu (suma, srednia; max na start 228 lustro / 268 mieszana) | ciosy atk/obr | obrazenia atk/obr | zabici przez atk / przez obr | rozkazy gracza med |')
    print('|---|---|---|---|---|---|---|---|---|---|---|')
    for name,files in VAR:
        L=[d for d in load(*files) if d['scen']==sc]
        if not L: print(f'| {name} | 0 | NIE ZMIERZONO | | | | | | | | |'); continue
        w={'A':0,'O':0,'L':0,'R':0}
        for d in L:
            r=d['result'] or {}
            if r.get('capped') or d.get('timedOut'): w['L']+=1
            else: w[{'atakujacy':'A','obronca':'O'}.get(r.get('winner'),'R')]+=1
        n=len(L); R=[d['rounds'] for d in L]
        f=lambda g: sum(g(d) for d in L)/n
        print(f"| {name} | {n} | {w['A']}/{w['O']}/{w['L']} | {st.median(R)} ({min(R)}-{max(R)}) | {f(lambda d:alive(d,'atk')):.1f} | {f(lambda d:alive(d,'def')):.1f} | {f(lambda d:hp(d,'def')):.0f} | {f(lambda d:d['blowsAtk']):.0f}/{f(lambda d:d['blowsDef']):.0f} | {f(lambda d:d['dmgAtk']):.0f}/{f(lambda d:d['dmgDef']):.0f} | {f(lambda d:d['killsAtk']):.1f}/{f(lambda d:d['killsDef']):.1f} | {st.median([d['playerOrders'] for d in L])} |")
print("\nUwaga: w wierszach AUTO nie ma rozkazow gracza (0); atk=strona gracza (reczna) albo atakujacy AI (AUTO), obr=komputer. n=6 ziaren (1-6) w kazdym wierszu.")
