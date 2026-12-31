#!/usr/bin/env python3
"""Pomiar konfliktow pliku tools/bramki-przed-push.map.json w historii git (K1)
oraz symulacja dwoch wariantow formatu na tych samych, zmierzonych konfliktach (K2).

Uruchomienie (z katalogu worktree tematu):
    python3 -I dyspozycje/autobot/runs/R-CLAUDE-D5-BRAMKI-MAPA-KONFLIKTY-20261231/mapa_konflikty_pomiar.py

Zakres: WSZYSTKIE merge'y historii (`rev-list --all --merges`), nie tylko wip i gałęzie -fc z dispatchu.
Podział wyników (wip / gałąź z '-fc' / gałąź z 'd5') jest w statystykach.

Metoda K1:
  - kandydat = merge z dwoma rodzicami, w ktorym plik zmieniony jest po OBU stronach
    wzgledem merge-base (jesli tylko jedna strona zmienila plik, git scala go czysto);
  - dla kandydatow: `git merge-tree --write-tree` na parach rodzicow (ground truth);
  - konflikt w pliku = plik na liscie konfliktowanych plikow zwroconej przez merge-tree.

Metoda K2 (te same pary rodzicow, te same konflikty z K1):
  V0  bazowy format (obecny), `git merge-file` na trzech wersjach pliku (kontrola zgodnosci z K1)
  V1  kluczy slownika posortowane, jeden element listy/wpis slownika = jedna linia
      (kolejnosc elementow list zachowana)
  V2  "plik per wpis": tozsamosc wpisu = klucz bramki / opis reguly / tekst pozaCrate;
      konflikt tylko gdy obie strony zmienily ten sam wpis (roznie od bazy i od siebie)
"""
import collections
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile

FILE = "tools/bramki-przed-push.map.json"
WIP_REF = "origin/rust-port-wip/civ3-claude-20261220"
RUN_DIR = os.path.dirname(os.path.abspath(__file__))
OUT_JSON = os.path.join(RUN_DIR, "mapa-konflikty-wyniki.json")
SCRATCH = os.environ.get("SCRATCHPAD_TMP") or tempfile.gettempdir()


def run(args, check=True):
    r = subprocess.run(args, capture_output=True)
    if check and r.returncode != 0:
        raise RuntimeError(f"{args}: {r.stderr.decode(errors='replace')}")
    return r


def git_text(*a, check=True):
    return run(["git", *a], check=check).stdout.decode("utf-8", errors="replace")


def blob_id(commit):
    r = run(["git", "rev-parse", "--verify", "-q", f"{commit}:{FILE}"], check=False)
    return r.stdout.decode().strip() if r.returncode == 0 else ""


def blob_bytes(oid):
    return run(["git", "cat-file", "blob", oid]).stdout


def first_merge_base(p1, p2):
    r = run(["git", "merge-base", "--all", p1, p2], check=False)
    bases = r.stdout.decode().split()
    return bases[0] if bases else None, len(bases)


def conflict_hunks(text):
    """Zwraca liste konfliktow (hunkow) z tekstu z markerami; kazdy = zbior kluczy JSON w regionie."""
    hunks, cur, in_hunk = [], None, False
    for line in text.splitlines():
        if line.startswith("<<<<<<<"):
            cur, in_hunk = set(), True
        elif line.startswith(">>>>>>>") and in_hunk:
            hunks.append(sorted(cur))
            in_hunk = False
        elif in_hunk:
            m = re.match(r'^\s*"([^"]+)"\s*:', line)
            if m:
                cur.add(m.group(1))
    return hunks


def merge_file_count(o_bytes, b_bytes, t_bytes, tmpdir):
    paths = {}
    for name, data in (("o", o_bytes), ("b", b_bytes), ("t", t_bytes)):
        p = os.path.join(tmpdir, f"{name}.json")
        with open(p, "wb") as fh:
            fh.write(data)
        paths[name] = p
    r = run(["git", "merge-file", "-p", "--quiet", paths["o"], paths["b"], paths["t"]], check=False)
    return r.returncode  # liczba konfliktow (0 = czysto), zgodnie z git merge-file


def dumps(o):
    return json.dumps(o, sort_keys=True, ensure_ascii=False)


def canon_v1(obj):
    lines = ["{"]
    for k in sorted(obj):
        v = obj[k]
        if isinstance(v, dict):
            lines.append(f"  {json.dumps(k, ensure_ascii=False)}: {{")
            for kk in sorted(v):
                lines.append("    " + dumps({kk: v[kk]})[1:-1])
            lines.append("  }")
        elif isinstance(v, list):
            lines.append(f"  {json.dumps(k, ensure_ascii=False)}: [")
            for el in v:
                lines.append("    " + dumps(el))
            lines.append("  ]")
        else:
            lines.append(f"  {json.dumps(k, ensure_ascii=False)}: {dumps(v)}")
    lines.append("}")
    return ("\n".join(lines) + "\n").encode("utf-8")


def entries_v2(obj):
    e = {}
    for k, v in obj.items():
        if isinstance(v, dict):
            for kk, vv in v.items():
                e[f"{k}/{kk}"] = dumps(vv)
        elif isinstance(v, list):
            seen = collections.Counter()
            for el in v:
                ident = el["opis"] if isinstance(el, dict) and "opis" in el else dumps(el)
                seen[ident] += 1
                e[f"{k}[{ident}]#{seen[ident]}"] = dumps(el)
        else:
            e[k] = dumps(v)
    return e


def v2_conflicts(b, o, t):
    """Zwraca liste identyfikatorow wpisow, w ktorych obie strony zmienily wpis inaczej niz baza."""
    out = []
    for i in sorted(set(b) | set(o) | set(t)):
        bv, ov, tv = b.get(i), o.get(i), t.get(i)
        if ov == tv or ov == bv or tv == bv:
            continue
        out.append(i)
    return out


def main():
    wip = set(git_text("rev-list", WIP_REF).split())
    merges = [ln.split() for ln in git_text("rev-list", "--all", "--merges", "--parents").splitlines()]
    stats = collections.Counter()
    stats["merges_wszystkie"] = len(merges)
    cands, conflicts = [], []
    for parts in merges:
        if len(parts) != 3:
            stats["osmiornice_pominiete"] += 1
            continue
        c, p1, p2 = parts
        stats["merges_2_rodzicow"] += 1
        h1, h2 = blob_id(p1), blob_id(p2)
        if h1 == h2:
            continue
        base, nbases = first_merge_base(p1, p2)
        hb = blob_id(base) if base else ""
        if h1 == hb or h2 == hb:
            continue  # tylko jedna strona zmienila plik: czysta scalka
        stats["kandydaci_obie_strony_zmienily"] += 1
        mt = run(["git", "merge-tree", "--write-tree", "--name-only", "--no-messages", p1, p2], check=False)
        if mt.returncode not in (0, 1):
            raise RuntimeError(f"merge-tree {p1} {p2}: {mt.stderr.decode(errors='replace')}")
        out_lines = mt.stdout.decode(errors="replace").splitlines()
        tree = out_lines[0].strip()
        conf_names = []
        for ln in out_lines[1:]:
            if not ln.strip():
                break
            conf_names.append(ln.strip())
        rec = {
            "merge": c, "p1": p1, "p2": p2, "base": base, "liczba_baz": nbases,
            "wip": c in wip,
        }
        if FILE in conf_names:
            stats["konflikt_w_pliku"] += 1
            txt = run(["git", "show", f"{tree}:{FILE}"]).stdout.decode("utf-8", errors="replace")
            hunks = conflict_hunks(txt)
            rec["hunki"] = len(hunks)
            rec["klucze_w_hunkach"] = hunks
            rec["_blobs"] = (h1, hb, h2)
            conflicts.append(rec)
        else:
            stats["kandydaci_bez_konfliktu_w_pliku"] += 1
        cands.append(rec)

    # klasyfikacja gałęzi (nazwy przez name-rev, tylko do raportu)
    if conflicts:
        ids = "\n".join(r["merge"] for r in conflicts) + "\n"
        proc = subprocess.run(["git", "name-rev", "--name-only", "--stdin"],
                              input=ids.encode(), capture_output=True)
        for r, name in zip(conflicts, proc.stdout.decode().splitlines()):
            r["gałąź"] = name

    # K1 podsumowanie
    stats["konflikty_wip"] = sum(1 for r in conflicts if r["wip"])
    stats["konflikty_poza_wip"] = sum(1 for r in conflicts if not r["wip"])
    stats["konflikty_gałąź_fc"] = sum(1 for r in conflicts if "-fc" in r.get("gałąź", ""))
    stats["konflikty_gałąź_d5"] = sum(1 for r in conflicts if "d5" in r.get("gałąź", ""))
    key_counter = collections.Counter(k for r in conflicts for h in r["klucze_w_hunkach"] for k in h)
    hunk_total = sum(r["hunki"] for r in conflicts)

    # K2: warianty na tych samych konfliktach z K1
    tmpdir = tempfile.mkdtemp(prefix="mapa-sim-", dir=SCRATCH if os.path.isdir(SCRATCH) else None)
    k2 = {"V0_bazowy": {"merge_z_konfliktem": 0, "konflikty_razem": 0},
          "V1_posortowane_klucze_linia_na_element": {"merge_z_konfliktem": 0, "konflikty_razem": 0,
                                                     "nieparsowalne": 0},
          "V2_plik_per_wpis": {"merge_z_konfliktem": 0, "konflikty_razem": 0, "nieparsowalne": 0}}
    zgodnosc_v0 = {"zgodne_z_merge_tree": 0, "rozne": []}
    try:
        for r in conflicts:
            h1, hb, h2 = r["_blobs"]
            o_b = blob_bytes(h1)
            t_b = blob_bytes(h2)
            b_b = blob_bytes(hb) if hb else b""
            n0 = merge_file_count(o_b, b_b, t_b, tmpdir)
            k2["V0_bazowy"]["konflikty_razem"] += n0
            if n0 > 0:
                k2["V0_bazowy"]["merge_z_konfliktem"] += 1
            if n0 == r["hunki"]:
                zgodnosc_v0["zgodne_z_merge_tree"] += 1
            else:
                zgodnosc_v0["rozne"].append({"merge": r["merge"], "merge_file": n0, "merge_tree": r["hunki"]})
            try:
                oj, bj, tj = json.loads(o_b), json.loads(b_b or b"{}"), json.loads(t_b)
            except ValueError:
                k2["V1_posortowane_klucze_linia_na_element"]["nieparsowalne"] += 1
                k2["V2_plik_per_wpis"]["nieparsowalne"] += 1
                continue
            n1 = merge_file_count(canon_v1(oj), canon_v1(bj), canon_v1(tj), tmpdir)
            k2["V1_posortowane_klucze_linia_na_element"]["konflikty_razem"] += n1
            if n1 > 0:
                k2["V1_posortowane_klucze_linia_na_element"]["merge_z_konfliktem"] += 1
            wpisy2 = v2_conflicts(entries_v2(bj), entries_v2(oj), entries_v2(tj))
            r["v2_wpisy_konfliktowe"] = wpisy2
            n2 = len(wpisy2)
            k2["V2_plik_per_wpis"]["konflikty_razem"] += n2
            if n2 > 0:
                k2["V2_plik_per_wpis"]["merge_z_konfliktem"] += 1
    finally:
        shutil.rmtree(tmpdir, ignore_errors=True)

    # zapis wynikow (bez wewnetrznych pol)
    for r in conflicts:
        r.pop("_blobs", None)
    result = {
        "plik": FILE,
        "zakres": "wszystkie merge'y (rev-list --all --merges), podział: wip / gałąź z '-fc' / gałąź z 'd5'",
        "statystyki": dict(stats),
        "hunki_razem": hunk_total,
        "klucze_w_konfliktach": key_counter.most_common(),
        "k2": k2,
        "zgodnosc_V0_z_merge_tree": zgodnosc_v0,
        "konflikty": conflicts,
    }
    with open(OUT_JSON, "w", encoding="utf-8") as fh:
        json.dump(result, fh, ensure_ascii=False, indent=1)

    print(json.dumps({k: v for k, v in result.items() if k != "konflikty"}, ensure_ascii=False, indent=1))
    print("zapisano:", OUT_JSON)
    return 0


if __name__ == "__main__":
    sys.exit(main())
