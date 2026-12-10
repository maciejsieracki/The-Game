# ALLYDIAG (obrona r1, zarzut 2): tabela rozkladu Zaufania/Relacji par AI<->AI per tura.
# Zrodlo: dane/kand-*/seed*.jsonl.gz, pole allyDiag.parZR = [a, b, Zaufanie, Relacja] per para.
# Uzycie: python3 -I rozklad-zaufania-tabela.py <katalog-run>
import sys, os, glob, gzip, json, statistics as st

def load(path):
    rows = {}
    with gzip.open(path, 'rt', encoding='utf-8') as f:
        for line in f:
            if not line.strip():
                continue
            r = json.loads(line)
            a = r.get('allyDiag')
            if a and 'err' not in a and 'parZR' in a:
                rows[r['turn']] = a['parZR']
    return rows

def main(run):
    for path in sorted(glob.glob(os.path.join(run, 'dane', 'kand-*', 'seed*.jsonl.gz'))):
        name = os.path.basename(os.path.dirname(path)) + '/' + os.path.basename(path)
        rows = load(path)
        print(name, 'tury z pomiarem:', len(rows))
        for t in [10, 20, 30, 40, 50, 60, 70, 80, 90, 100]:
            if t not in rows:
                continue
            pz = rows[t]
            z = [x[2] for x in pz]
            rl = [x[3] for x in pz]
            print('  T%d n=%d | Zaufanie maks %.2f mediana %.2f | >=90: %d | Relacja maks %.2f mediana %.2f | >=130: %d | oba: %d | Zaufanie=0: %d' % (
                t, len(pz), max(z), st.median(z), sum(1 for v in z if v >= 90),
                max(rl), st.median(rl), sum(1 for v in rl if v >= 130),
                sum(1 for x, y in zip(z, rl) if x >= 90 and y >= 130), sum(1 for v in z if v == 0)))

if __name__ == '__main__':
    main(sys.argv[1])
