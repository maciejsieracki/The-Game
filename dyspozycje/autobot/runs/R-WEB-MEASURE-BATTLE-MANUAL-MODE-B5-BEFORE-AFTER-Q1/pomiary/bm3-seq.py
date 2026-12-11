#!/usr/bin/env python3
# Krok 1: czy rozkaz ataku gracza (manualStrike) daje cios gracza (blow tej jednostki przed nastepna aktywacja)? Wejscie: plik(i) JSON z trace+seq (r3-A2-*).
import json,sys
for fn in sys.argv[1:]:
  for d in json.load(open(fn)):
    ms=[t for t in d['trace'] if t['ev']=='manualStrike']; bl=d['blows']; produced=0
    for m in ms:
        nxt=min([t['seq'] for t in d['trace'] if t['ev']=='act' and t['seq']>m['seq']] or [10**9])
        produced+=any(b['seq']>m['seq'] and b['seq']<nxt and b['att']==m['id'] and b['side']=='atk' for b in bl)
    srt=sorted(bl,key=lambda b:b['seq']); cnt=0
    for i,b in enumerate(srt):
        if b['side']=='atk' and i>0 and srt[i-1]['side']=='def' and srt[i-1]['def']==b['att'] and srt[i-1]['att']==b['def']: cnt+=1
    print(fn.split('/')[-1],'seed',d['seed'],'mut',d.get('mut') or '-',': manualStrike',len(ms),'-> dalo cios gracza',produced,'| ciosy gracza razem',sum(1 for b in bl if b['side']=='atk'),'w tym kontry po ciosie obroncy',cnt)
