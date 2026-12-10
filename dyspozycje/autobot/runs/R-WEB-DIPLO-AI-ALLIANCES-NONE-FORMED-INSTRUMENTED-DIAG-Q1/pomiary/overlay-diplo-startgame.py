import sys
p=sys.argv[1]; s=open(p,encoding='utf-8').read()
a="kulturaReligiaLevelAI: o.kulturaReligiaLevelAI,"
assert s.count(a)==1, s.count(a)
s=s.replace(a, a+" diplomacyWarLevel: ((o as any).diplomacyWarLevel ?? 'latwa'),")
b="startGame: (o: { seed: number;"
assert s.count(b)==1, s.count(b)
s=s.replace(b,"startGame: (o: { diplomacyWarLevel?: string; seed: number;")
open(p,'w',encoding='utf-8').write(s); print('overlay ok', p)
