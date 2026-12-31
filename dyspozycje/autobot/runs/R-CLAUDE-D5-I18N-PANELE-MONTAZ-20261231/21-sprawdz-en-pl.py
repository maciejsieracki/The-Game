# Sprawdzenie: klucze EN, których wartość jest identyczna z PL (bez wielokrotnych linii Fluent), oraz EN z polskimi znakami.
# Użycie: python3 21-sprawdz-en-pl.py <katalog locales> ; wynik na stdout, kod 0 zawsze (lista do przeglądu).
import glob, os, re, sys
root = sys.argv[1]
def load(lang):
    out = {}
    for f in sorted(glob.glob(os.path.join(root, lang, '*.ftl'))):
        for line in open(f, encoding='utf-8'):
            m = re.match(r'^([A-Za-z0-9_-]+) = (.*)$', line.rstrip('\n'))
            if m:
                out.setdefault(m.group(1), m.group(2).strip())
    return out
en, pl = load('en'), load('pl')
same = sorted(k for k in en if k in pl and en[k] == pl[k])
polish = sorted(k for k, v in en.items() if re.search(r'[ąćęłńóśźżĄĆĘŁŃÓŚŹŻ]', v))
print(f'klucze EN: {len(en)}, PL: {len(pl)}, wspolne: {len([k for k in en if k in pl])}')
print(f'EN == PL (identyczna wartosc): {len(same)}')
for k in same: print('  SAME', k, '=', en[k])
print(f'EN z polskimi znakami: {len(polish)}')
for k in polish: print('  PLCHAR', k, '=', en[k])
