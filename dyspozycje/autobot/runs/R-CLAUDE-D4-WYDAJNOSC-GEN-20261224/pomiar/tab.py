import re,os,glob
O='/tmp/claude-0/s/130721666475/scratchpad/wydajnosc-run/out/'
def rd(n):
    d={}
    try: L=open(O+n).read().split('\n')
    except: return d
    for l in L:
        m=re.match(r'phase (\S+) cpu=(\S+) wall=(\S+)',l)
        if m: d['P '+m[1]]=(float(m[2]),float(m[3])); continue
        m=re.match(r'(count )?([^=]+)=(.*)',l)
        if m: d[('C ' if m[1] else '')+m[2]]=m[3]
    return d
N=['m-20-1','m-40-1','m-60-17','m-70-20','m-80-8','m-80-17','m-80-3','m-80-18','s-kont-1','s-pang-1']
if __name__=='__main__':
  for n in N:
    w,p,wc,pc,wp,pp,pr=[rd(f'{a}-{n}.txt') for a in ('web-phase','port-phase','web-count','port-count','web-plain','port-plain','port-proto')]
    if 'user_s' not in w: print(n,'BRAK'); continue
    fulls=[x.get('full') for x in (w,p,wc,pc,wp,pp,pr) if x.get('full')]
    print(f"\n{n}: web user {w['user_s']} wall {w['wall_s']} | port plain user {pp.get('user_s')} wall {pp.get('wall_s')} phase user {p.get('user_s')} | proto {pr.get('user_s')} | rand {w['rand_calls']} | hashes {len(fulls)} equal={len(set(fulls))==1} {fulls[0]} genopts={p.get('genopts_equal')} port map={pp.get('map')}")
    ph=lambda d,k: sum(d.get('P '+x,(0,0))[0] for x in k)
    for k in [['prep','terrain','prep+terrain'],['landSea'],['relief'],['coast'],['riversMain'],['riversFill'],['forest'],['deposits'],['starts']]:
        print(f"   {k[-1]:14} web {ph(w,k):9.3f} port {ph(p,k):8.3f}")
    ks=sorted(k for k in set(wc)|set(pc) if k.startswith('C '))
    if wc.get('full'):
      df=[(k[2:],wc.get(k),pc.get(k)) for k in ks if wc.get(k)!=pc.get(k)]
      print('   counters',len(ks),'differ:',df); print('   ',[(k[2:],pc.get(k)) for k in ks if k[2:4] in('d.','x.') or 'tryPlaceGrid' in k])
