#!/usr/bin/env python3
"""Przenosi zakresy linii webu z tabeli P6-25 (M00-M18, pin edb8fb56) do pinu 07d2fbd72.

Użycie: python3 licz_linie.py <katalog pakietu typescript>      (z dowolnego miejsca w repo)
Wyniki obok skryptu: zakresy.json, funkcje.tsv, roznice.tsv. Wyjście != 0, gdy kontrola zawiedzie.

Metoda (bez stałego przesunięcia):
1. AST TypeScript obu wersji daje deklaracje top-level z komentarzem nad nimi.
2. Właściciela starej deklaracji daje stary zakres tabeli zawierający jej pierwszą linię.
3. Deklaracja pinu o tej samej nazwie w tym samym pliku dziedziczy właściciela.
4. Nowa deklaracja dostaje właściciela z tabeli NOWE (przypisanie jawne, z powodem).
5. Linie poza deklaracjami (puste, importy, nagłówki) dziedziczą właściciela starej linii przez
   dopasowanie treści (difflib); linia bez pary dostaje właściciela linii poprzedniej.
"""
import difflib, json, re, subprocess, sys, tempfile
from collections import defaultdict
from pathlib import Path

HERE = Path(__file__).resolve().parent
OLD, NEW = "edb8fb56115e9dec0a58614dfb23ca6173d60c9a", "07d2fbd72f758705f8e1d59cc4968027ffbafe75"
ROOT = Path(subprocess.check_output(["git", "-C", str(HERE), "rev-parse", "--show-toplevel"], text=True).strip())
TABLE = ROOT / "dyspozycje/autobot/runs/R-RUSTPORT-P6-M00-MAPGEN-SZKIELET-Q1/p6-25-sec6-rows-m00-m18.txt"

# Deklaracje, których stary web nie miał: (plik, nazwa) -> (moduł, powód).
NOWE = json.loads((HERE / "nowe-przypisania.json").read_text())

def git(*a):
    return subprocess.check_output(["git", "-C", str(ROOT), *a], text=True)

def load(ref, ts):
    with tempfile.TemporaryDirectory() as d:
        src = {}
        for p in git("ls-tree", "-r", "--name-only", ref, "gra/src/map").split():
            src[Path(p).name] = git("show", f"{ref}:{p}")
            (Path(d) / Path(p).name).write_text(src[Path(p).name])
        sp = json.loads(subprocess.check_output(["node", str(HERE / "spans.cjs"), ts, d], text=True))
    return src, [s for s in sp if s["kind"] != "EOF"], {s["file"]: s["lines"] for s in sp if s["kind"] == "EOF"}

def parse_table(text):
    rows = {}
    for l in text.splitlines():
        m = re.match(r"\| `R-RUSTPORT-P6-(M\w+?)-(.*?)` \|", l)
        if not m: continue
        cols = l.split(" | ")
        rows[m[1]] = [(f, int(a), int(b)) for f, a, b in re.findall(r"`([\w.-]+\.ts)`:(\d+)-(\d+)", cols[3])]
    return rows

def owners(rows):
    own, err = {}, []
    for m, rs in rows.items():
        for f, a, b in rs:
            for i in range(a, b + 1):
                if (f, i) in own: err.append(f"nakładanie {f}:{i}: {own[f, i]} i {m}")
                own[f, i] = m
    return own, err

def main():
    osrc, osp, olen = load(OLD, sys.argv[1])
    nsrc, nsp, nlen = load(NEW, sys.argv[1])
    old = parse_table(TABLE.read_text())
    oown, err = owners(old)
    for m, rs in old.items():
        for f, a, b in rs:
            if b > olen.get(f, 0): err.append(f"stara tabela {m} {f}:{a}-{b} poza plikiem ({olen.get(f)})")
    key = lambda s: (s["file"], ",".join(s["names"]))
    decl = lambda sp: [s for s in sp if s["kind"] != "Import"]
    # klucz musi być jednoznaczny
    omap, nmap = {}, {}
    for sp, mp in ((osp, omap), (nsp, nmap)):
        for s in decl(sp):
            k = key(s)
            if k in mp: k = (k[0], k[1] + "#" + s["kind"])
            if k in mp: err.append(f"klucz niejednoznaczny {k}")
            s["k"] = k; mp[k] = s
    for s in decl(osp):
        o = {oown.get((s["file"], i)) for i in range(s["start"], s["end"] + 1)}
        if len(o) != 1: err.append(f"stara deklaracja {s['k']} przecięta granicą modułu {o}")
        s["own"] = oown.get((s["file"], s["start"]))
    diffs, nown, moved = [], {}, []
    used = set()
    for s in decl(nsp):
        o = omap.get(s["k"])
        if o:
            s["own"] = o["own"]
            if o["text"] != s["text"]:
                add = [x for x in s["nested"] if x not in o["nested"]]
                rem = [x for x in o["nested"] if x not in s["nested"]]
                diffs.append(("zmieniona", s, o, "; ".join(filter(None, ["+wewn. " + ", ".join(add) if add else "", "-wewn. " + ", ".join(rem) if rem else ""]))))
        else:
            j = f"{s['file']}:{s['k'][1]}"
            if j not in NOWE and s["file"] not in osrc: j = f"{s['file']}:*"
            if j not in NOWE: err.append(f"nowa deklaracja bez przypisania: {j}"); s["own"] = None; continue
            used.add(j); s["own"] = NOWE[j][0] if NOWE[j][0] in old else None
            diffs.append(("dodana", s, None, NOWE[j][1]))
    for j in NOWE:
        if j not in used: err.append(f"zbędne przypisanie {j}")
    for s in decl(osp):
        if s["k"] not in nmap: diffs.append(("usunięta", None, s, ""))
    for f in nsrc:
        ol, nl = osrc.get(f, "").splitlines(), nsrc[f].splitlines()
        pair = {}
        for a, b, n in difflib.SequenceMatcher(None, ol, nl, autojunk=False).get_matching_blocks():
            for i in range(n): pair[b + i + 1] = a + i + 1
        ind = {}
        for s in decl(nsp):
            if s["file"] == f:
                for i in range(s["doc"], s["end"] + 1): ind[i] = s["own"]
        prev = None
        for i in range(1, len(nl) + 1):
            if i in ind: o = ind[i]
            elif i in pair: o = oown.get((f, pair[i]))
            else: o = prev if f in osrc else NOWE[f + ":*"][0]
            if o not in old: o = None
            if o: nown[f, i] = o
            if i in pair and oown.get((f, pair[i])) != o:
                moved.append((f, pair[i], i, oown.get((f, pair[i])), o, nl[i - 1].strip()[:80]))
            prev = o
    new = {m: [] for m in old}
    for f in sorted(nsrc):
        i, n = 1, nlen[f]
        while i <= n:
            o, a = nown.get((f, i)), i
            while i <= n and nown.get((f, i)) == o: i += 1
            if o: new[o].append((f, a, i - 1))
    # --- kontrole wyniku, liczone od nowa z gotowych zakresów ---
    chk, e2 = owners(new); err += e2
    for f, i in chk:
        if i > nlen[f]: err.append(f"{f}:{i} poza plikiem")
    fo, fn = defaultdict(set), defaultdict(set)
    for s in decl(osp): fo[s["own"]].add(s["k"])
    for s in decl(nsp):
        o = {chk.get((s["file"], i)) for i in range(s["start"], s["end"] + 1)}
        if len(o) != 1: err.append(f"deklaracja {s['k']} przecięta {o}")
        fn[o.pop()].add(s["k"])
    added = defaultdict(set); removed = defaultdict(set)
    for t, s, o, _ in diffs:
        if t == "dodana": added[s["own"]].add(s["k"])
        if t == "usunięta": removed[o["own"]].add(o["k"])
    for m in set(fo) | set(fn):
        if (fo[m] - removed[m]) | added[m] != fn[m]: err.append(f"{m}: inny zbiór deklaracji: {(fo[m]-removed[m]) ^ (fn[m]-added[m])}")
    loc = lambda r, src: sum(1 for f, a, b in r for l in src[f].splitlines()[a-1:b] if l.strip())
    poza = [(f, [s["k"][1] for s in decl(nsp) if s["file"] == f and not s["own"]]) for f in sorted(nsrc)]
    res = {"stary": OLD, "nowy": NEW, "dlugosci": {f: [olen.get(f), nlen[f]] for f in sorted(nlen)},
           "moduly": {m: {"stare": old[m], "nowe": new[m], "loc": [loc(old[m], osrc), loc(new[m], nsrc)],
                          "deklaracji": [len(fo[m]), len(fn[m])],
                          "funkcji": [sum(1 for s in decl(x) if s["own"] == m and "Function" in s["kind"]) for x in (osp, nsp)]} for m in old},
           "poza": {f: n for f, n in poza if n}}
    # niezmienione linie, które zmieniły moduł (np. komentarz deklaracji przecięty starą granicą)
    res["przeniesione"] = moved
    (HERE / "zakresy.json").write_text(json.dumps(res, ensure_ascii=False, indent=1) + "\n")
    with open(HERE / "funkcje.tsv", "w") as h:
        print("modul", "plik", "linia_od", "linia_do", "rodzaj", "nazwa", sep="\t", file=h)
        for s in decl(nsp): print(s["own"] or "-", s["file"], s["start"], s["end"], s["kind"], s["k"][1] or "-", sep="\t", file=h)
    with open(HERE / "roznice.tsv", "w") as h:
        print("typ", "modul", "plik", "linie_stare", "linie_pin", "rodzaj", "nazwa", "uwaga", sep="\t", file=h)
        for t, s, o, u in diffs:
            x = s or o
            r = lambda y: f"{y['start']}-{y['end']}" if y else "-"
            print(t, x["own"] or "-", x["file"], r(o), r(s), x["kind"], x["k"][1] or "-", u or "-", sep="\t", file=h)
    print(f"deklaracje: stary {len(decl(osp))}, pin {len(decl(nsp))}; dodane {sum(d[0]=='dodana' for d in diffs)}, "
          f"usunięte {sum(d[0]=='usunięta' for d in diffs)}, zmienione {sum(d[0]=='zmieniona' for d in diffs)}")
    print(f"linie w modułach: stary {len(oown)}, pin {len(chk)}; błędy kontroli: {len(err)}")
    print(f"niezmienione linie w innym module niż w starej tabeli: {len(moved)}")
    for x in moved: print("  ", x)
    for e in err: print("BŁĄD", e)
    sys.exit(bool(err))

if __name__ == "__main__":
    main()
