# ALLYDIAG: zestawienie wszystkich partii kandydata (dane/kand-*). Uzycie: python3 zestawienie-allydiag.py <katalog-run>
import sys, os, glob, json, collections

def load_rows(d):
    p = glob.glob(os.path.join(d, 'seed*.jsonl'))[0]
    recs = [json.loads(l) for l in open(p, encoding='utf-8') if l.strip()]
    rows = [(r['turn'], r['allyDiag']) for r in recs if r.get('allyDiag') and 'err' not in r['allyDiag']]
    return recs, rows

def main(run):
    dane = os.path.join(run, 'dane')
    for d in sorted(glob.glob(os.path.join(dane, 'kand-*'))):
        recs, rows = load_rows(d)
        if not rows:
            print(os.path.basename(d), 'brak allyDiag')
            continue
        last = rows[-1][1]
        gw = [p[2] for _, a in rows for p in a.get('probki', [])]
        zs = [a['zaufanie']['maks'] or 0 for _, a in rows]
        rs = [a['relacja']['maks'] or 0 for _, a in rows]
        print(os.path.basename(d), 'tura', rows[-1][0], 'rekordy', len(recs), 'pary', last['pary'])
        print('  zaufanie maks %.2f | relacja maks %.2f | >=90 maks %d | >=130 maks %d | oba maks %d' % (
            max(zs), max(rs), max(a['zaufanie']['ge'] for _, a in rows), max(a['relacja']['ge'] for _, a in rows),
            max(a['oboje90i130'] for _, a in rows)))
        print('  probki toru %d, gotowosc>0: %d, gotowosc maks %s' % (len(gw), sum(1 for g in gw if g > 0), max(gw) if gw else None))
        print('  wojny AI-AI pary maks %d | sojusze AI-AI maks %d | ulga pary maks %d | naiwne trojki suma %d | naiwne pary maks %d' % (
            max(a['wojnyAiAiPary'] for _, a in rows), max(a['sojuszeAiAi'] for _, a in rows), max(a['ulgaPary'] for _, a in rows),
            sum(a['naiwneTrojki'] for _, a in rows), max(a['naiwnePary'] for _, a in rows)))
        print('  tor AI->AI proby %d, odmowy %d, powody %s' % (last['probyToru'], last['odmowyToru'], last['powodyOdmowToru']))
        print('  sw:', {k: v for k, v in last['liczniki'].items() if k.startswith('sw_') or k.startswith('offer') or k.startswith('joinAlly')})

if __name__ == '__main__':
    main(sys.argv[1])
