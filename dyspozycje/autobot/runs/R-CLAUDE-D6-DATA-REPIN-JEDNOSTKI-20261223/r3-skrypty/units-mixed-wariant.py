# Wariant mieszany (runda 3, kontrola PIN vs KONTROLA): units = baza 180c08305,
# z podmienionymi TYLKO wierszami 8 (Konnica) i 14 (Jeździec chiński) z 07d2fbd72.
# Uzycie: python3 -I units-mixed-wariant.py <units-180.json> <units-pin.json> <wyjscie.json>
import json, sys
a = json.load(open(sys.argv[1], encoding='utf8'))
b = json.load(open(sys.argv[2], encoding='utf8'))
m = [dict(x) for x in a]
for i in (8, 14):
    assert a[i]['Jednostka'] in ('Konnica', 'Jeździec chiński'), a[i]['Jednostka']
    m[i] = b[i]
json.dump(m, open(sys.argv[3], 'w', encoding='utf8'), ensure_ascii=False, indent=2)
print('zapisano', sys.argv[3])
