#!/usr/bin/env python3
"""Buduje pliki CZESC-<dział>.md z tabel SPIS.md (runda 1, widoczność).

Uruchomienie z katalogu tego runu:
    python3 -I buduj-czesci-r1.py [--spis ../R-CLAUDE-D5-I18N-TEKSTY-3D-RUST-SPIS-20261230/SPIS.md]

Zasada (K3 dispatchu): do pliku działu trafiają wyłącznie wpisy o widoczności
ROZSTRZYGNIĘTEJ jako WIDOCZNE (w tej rundzie: 0) oraz osobna lista
NIE DA SIĘ USTALIĆ = wpisy NIEROZSTRZYGNIĘTE (łańcuch do ekranu nie prześledzony).
Wpisy NIEWIDOCZNE OBECNIE i NIE TEKST GRY nie trafiają do CZESC (K3).
Skrypt tylko czyta SPIS.md i zapisuje pliki CZESC-*.md w katalogu tego runu.
"""
import argparse
import collections
import os
import re

HERE = os.path.dirname(os.path.abspath(__file__))
DEFAULT_SPIS = os.path.join(HERE, '..', 'R-CLAUDE-D5-I18N-TEKSTY-3D-RUST-SPIS-20261230', 'SPIS.md')


def parse(spis_path):
    rows = []
    sec = None
    with open(spis_path, encoding='utf-8') as fh:
        for line in fh:
            if line.startswith('## Tabela A'):
                sec = 'A'
            elif line.startswith('## Tabela B'):
                sec = 'B'
            elif line.startswith('## '):
                sec = None
            if sec and re.match(r'\| \d+ \|', line):
                cols = [c.strip() for c in line.strip().strip('|').split(' | ')]
                if len(cols) == 11:
                    rows.append((sec, cols))
    return rows


def esc(s):
    return s.replace('|', '\\|')


def verdict(cols):
    v = cols[4]
    if v.startswith('NIEROZSTRZYGNIĘTE'):
        return 'NIEROZSTRZYGNIĘTE'
    if v.startswith('NIEWIDOCZNE'):
        return 'NIEWIDOCZNE'
    if v.startswith('NIE TEKST GRY'):
        return 'NIE TEKST GRY'
    return 'INNE'


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--spis', default=DEFAULT_SPIS)
    ap.add_argument('--zapisz', action='store_true', help='zapisz pliki CZESC-*.md')
    args = ap.parse_args()

    rows = parse(args.spis)
    stats = collections.Counter()
    by_dzial = collections.defaultdict(list)
    for sec, cols in rows:
        vd = verdict(cols)
        stats[(sec, vd)] += 1
        if vd == 'NIEROZSTRZYGNIĘTE':
            dzial = cols[10].split(' ')[0]
            by_dzial[dzial].append((sec, cols))

    print('PRZED/PO (wiersze tabel SPIS):')
    for k in sorted(stats):
        print('  tabela %s %-20s %d' % (k[0], k[1], stats[k]))
    tot = sum(v for k, v in stats.items() if k[1] == 'NIEROZSTRZYGNIĘTE')
    print('  NIEROZSTRZYGNIĘTE razem: %d' % tot)
    for d in sorted(by_dzial):
        print('  dział %s: %d' % (d, len(by_dzial[d])))

    if not args.zapisz:
        return

    for d in sorted(by_dzial):
        items = by_dzial[d]
        path = os.path.join(HERE, 'CZESC-%s.md' % d)
        out = []
        out.append('# CZESC-%s — wpisy NIEROZSTRZYGNIĘTE (runda 1, R-CLAUDE-D5-I18N-TEKSTY-3D-WIDOCZNOSC-20261230)' % d)
        out.append('')
        out.append('- Źródło: `R-CLAUDE-D5-I18N-TEKSTY-3D-RUST-SPIS-20261230/SPIS.md` (tabele A i B), generator `buduj-czesci-r1.py`.')
        out.append('- WIDOCZNE potwierdzone w tej rundzie: **0**.')
        out.append('- NIE DA SIĘ USTALIĆ (łańcuch do ekranu nieprześledzony; brak werdyktu = nie da się ustalić, reguła przeciw samooszukiwaniu): **%d**.' % len(items))
        out.append('- Kolumna „powód” to dotychczasowy zapis SPIS (1 skok); nie jest dowodem widoczności.')
        out.append('')
        out.append('| # | plik:linia | treść PL | klucz locales (istn./proponowany) | web (gra/) | tabela | powód nierozstrzygnięcia (SPIS) |')
        out.append('|---|---|---|---|---|---|---|')
        for sec, cols in items:
            reason = cols[4][:200]
            out.append('| %s | %s | %s | %s | %s | %s | %s |' % (
                cols[0], esc(cols[1]), esc(cols[2][:120]), esc(cols[9][:120]),
                esc(cols[6][:40]), sec, esc(reason)))
        out.append('')
        with open(path, 'w', encoding='utf-8') as fh:
            fh.write('\n'.join(out))
        print('zapisano %s (%d wierszy)' % (path, len(items)))


if __name__ == '__main__':
    main()
