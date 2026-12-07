import sys
# Dodatkowe poprawki KOPII (poza repo), stosowane PO patch-dump.py i PRZED patch-build.py:
#  (1) szLines/szPct/szMax/prawPct w zrzucie miasta (rozbicie Szczescia),
#  (2) kosztJednostekPace w startNewGame sterowane przez window.__growthUnitPace (domyslnie 'wysoki' jak w bazie).
# Uzycie (z katalogu zawierajacego gra-p/): python3 -I patch-extra.py
p = 'gra-p/src/main.ts'
s = open(p, encoding='utf8').read()
a = "o.szczescie = os.szczescie ?? null;"
assert s.count(a) == 1
s = s.replace(a, a + " o.szLines = (os.szLines || []).map((l: any) => ({ id: l.id, label: l.label, value: l.value })); o.szPct = os.szPct ?? null; o.szMax = os.szMax ?? null; o.prawPct = os.prawPct ?? null;")
b = "          kosztJednostekPace: 'wysoki',\n          wzrostLudnosciPace: 'wysoki',\n          ruchSwiataPace: 'krotki',\n          landFractionPercent: 30,"
assert s.count(b) == 1
s = s.replace(b, b.replace("kosztJednostekPace: 'wysoki',", "kosztJednostekPace: ((window as any).__growthUnitPace ?? 'wysoki'),"))
open(p, 'w', encoding='utf8').write(s)
