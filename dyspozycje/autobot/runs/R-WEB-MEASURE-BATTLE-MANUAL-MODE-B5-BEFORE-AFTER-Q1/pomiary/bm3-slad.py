#!/usr/bin/env python3
# Slad kazdego ataku gracza (z r3-A3-*.json): wejscie _doAttack (struckRound==roundNo, fmr) i wynik (cios gracza albo POLKNIETY).
import json
print("# Slad kazdego ataku gracza (kandydat ed46bfefe, lustro Hastati 6 vs 6, rozkaz move, poziom max: speedIdx 9, trudnosc 1,05; ziarna 1 i 2; rundy 1-4)")
print("Zrodlo: dowody/r3-A3-cand-plain.json (produkcja) i r3-A3-cand-nofmr.json (mutacja: regula pelnego ruchu wylaczona dla jednostek gracza w recznym).")
print("Kolumny: runda | jednostka -> cel | struckRound==roundNo przy wejsciu w _doAttack | fmr (_fullMoveRuleActive) | wynik")
for fn,lab in (('dowody/r3-A3-cand-plain.json','PRODUKCJA'),('dowody/r3-A3-cand-nofmr.json','MUTACJA nofmr')):
    for d in json.load(open(fn)):
        print(f"\n## {lab}, ziarno {d['seed']}")
        print("| runda | jednostka -> cel | struckRound==roundNo | fmr | wynik |")
        print("|---|---|---|---|---|")
        for a in [a for a in d['attackLog'] if a['side']=='atk' and a['via']=='_doAttack']:
            nxt=min([t['seq'] for t in d['trace'] if t['ev']=='act' and t['seq']>a['seq']] or [10**9])
            bl=[b for b in d['blows'] if b['seq']>a['seq'] and b['seq']<nxt and b['att']==a['id'] and b['side']=='atk']
            if a.get('syncDone') and not bl: res='POLKNIETY: done() wywolane synchronicznie, 0 ciosow'
            else:
                res='; '.join(('rzut' if b['ranged'] else 'wrecz')+f" k100={b['roll']:.1f} {'trafienie' if b['hit'] else 'chybienie (szansa '+(str(b['missPct'])+'%' if b['missPct'] else 'n/d')+')'} dmg={b['dmg']}" for b in bl) or 'brak ciosu w oknie'
            print(f"| {a['round']} | {a['id']} -> {a['target']} | {a['struckRoundAtEntry']==a['roundNo']} | {a['fmr']} | {res} |")
