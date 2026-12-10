# ALLYDIAG: podsumowanie partii z pola `allyDiag` (jsonl). Uzycie: python3 analiza-allydiag.py <katalog-z-seed*.jsonl> [...]
# Liczniki w allyDiag sa SKUMULOWANE od startu partii; powody sumowane z ostatniej tury.
import sys, json, glob, os, collections

def load(d):
    recs = []
    for p in glob.glob(os.path.join(d, 'seed*.jsonl')):
        with open(p, encoding='utf-8') as f:
            for line in f:
                line = line.strip()
                if not line:
                    continue
                try:
                    recs.append(json.loads(line))
                except Exception:
                    pass
    recs.sort(key=lambda r: r.get('turn', 0))
    return recs

def diag_rows(recs):
    rows = []
    for r in recs:
        a = r.get('allyDiag')
        if not a or 'err' in a:
            continue
        rows.append((r.get('turn'), a))
    return rows

def summarize(d):
    recs = load(d)
    rows = diag_rows(recs)
    out = {'katalog': d, 'rekordy': len(recs), 'z_allyDiag': len(rows)}
    if not rows:
        out['uwaga'] = 'brak allyDiag (NIE ZMIERZONO)'
        return out
    tura_last, last = rows[-1]
    out['tura_koncowa'] = tura_last
    out['pary_AI'] = last.get('pary')
    # (c) rozklad w czasie: T10/T20/T30/T40/T50/T60
    siatka = []
    for t in (10, 20, 30, 40, 50, 60):
        hit = [a for (tt, a) in rows if tt == t]
        if hit:
            a = hit[0]
            siatka.append({'tura': t,
                           'zaufanie_maks': a['zaufanie']['maks'], 'zaufanie_mediana': a['zaufanie']['mediana'], 'zaufanie_ge90': a['zaufanie']['ge'],
                           'relacja_maks': a['relacja']['maks'], 'relacja_mediana': a['relacja']['mediana'], 'relacja_ge130': a['relacja']['ge'],
                           'oboje_90_130': a['oboje90i130'], 'wojny_AI_pary': a['wojnyAiAiPary'], 'naiwne_trojki': a['naiwneTrojki'],
                           'naiwne_pary_AX': a['naiwnePary'], 'sojusze_AI': a['sojuszeAiAi'], 'ulga_pary': a['ulgaPary']})
    out['rozklad_w_czasie'] = siatka
    # maksima po calym przebiegu
    out['max_zaufanie'] = max((a['zaufanie']['maks'] or 0) for _, a in rows)
    out['max_relacja'] = max((a['relacja']['maks'] or 0) for _, a in rows)
    out['max_oboje_90_130'] = max(a['oboje90i130'] for _, a in rows)
    out['max_ulga_pary'] = max(a['ulgaPary'] for _, a in rows)
    out['max_ulga_suma_zaufania'] = max(a['ulgaSumaZaufania'] for _, a in rows)
    out['sum_naiwne_trojki_po_turach'] = sum(a['naiwneTrojki'] for _, a in rows)
    out['max_naiwne_pary_AX'] = max(a['naiwnePary'] for _, a in rows)
    out['max_wojny_AI_pary'] = max(a['wojnyAiAiPary'] for _, a in rows)
    out['sojusze_AI_max'] = max(a['sojuszeAiAi'] for _, a in rows)
    # (b) tor AI->AI sojuszy: skumulowane proby/odmowy i powody (z ostatniej tury)
    out['proby_toru_lacznie'] = last['probyToru']
    out['odmowy_toru_lacznie'] = last['odmowyToru']
    out['powody_odmow_toru'] = last['powodyOdmowToru']
    # (a) liczniki wspolnej wojny i auto-wejscia (skumulowane)
    cnt = last.get('liczniki', {})
    out['liczniki'] = dict(sorted(cnt.items()))
    return out

if __name__ == '__main__':
    res = [summarize(d) for d in sys.argv[1:]]
    print(json.dumps(res, ensure_ascii=False, indent=1))
