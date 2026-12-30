import re, os, sys
root = sys.argv[1]
pl_diac = re.compile('[ąćęłńóśźżĄĆĘŁŃÓŚŹŻ]')
pl_words = re.compile(r'\b(Sektor|Oblezenie|Wycofaj|Poziom|Miasto|Armia|Jednostka|Wojsko|Gracz|Tura|Zwyciestwo|Porazka|Wieza|Droga|Farma|Ulepszenie|srebro|Posterunek|Strazni|Zagroda|Stadnina|Owczarnia|Irygacja|Glinianka|Wycinka|Tartak|Zulusi|Rzymianie|Sumerowie|Egipcjanie|Inkowie|Aztekowie|Celtowie|Chinczycy|Kamieniolom|Lodzie|Obóz|Obóz|Kopalnia|Pole|Bitwa|Zamek|Wybierz|Kliknij|Zakoncz|Niedozwolone|Wioska|Dzialanie|Brak|Nie |Mozna|Zbyt|Wrog|Zniszczon|Zdobyt|Wzmocnij|Pokoj|Wojna|Sojusz)')
lit = re.compile(r'"((?:[^"\\\n]|\\.)*)"')
out = []
for dp, dn, fn in os.walk(root):
    if '/tests' in dp or '/test' in dp.replace(root,'') : continue
    for f in fn:
        if not f.endswith('.rs'): continue
        p = os.path.join(dp, f)
        rel = os.path.relpath(p, root)
        lines = open(p, encoding='utf-8', errors='replace').read().split('\n')
        test_start = None
        for i, l in enumerate(lines):
            if l.strip() == '#[cfg(test)]':
                test_start = i + 1; break
        for i, l in enumerate(lines):
            s = l.strip()
            if s.startswith('//'): continue
            if test_start is not None and i + 1 >= test_start: continue
            for m in lit.finditer(l):
                t = m.group(1)
                if pl_diac.search(t) or pl_words.search(t):
                    out.append((rel, i + 1, t))
for r in out: print('\t'.join([r[0], str(r[1]), r[2]]))
