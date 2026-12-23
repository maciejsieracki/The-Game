#!/usr/bin/env python3
"""Składa dyspozycje/rust-port/p6/P6-25-MAPGEN-LINIE-07D2FBD72.md z zakresy.json, roznice.tsv, porty.tsv i stany.json.

Przerywa, gdy SHA ze stany.json nie leży w historii HEAD, brak pliku portu lub testu albo moduł „zrobiony" ma funkcję BRAK.
"""
import csv, json, re, subprocess, sys
from collections import defaultdict
from pathlib import Path
HERE = Path(__file__).resolve().parent
ROOT = Path(subprocess.check_output(["git", "-C", str(HERE), "rev-parse", "--show-toplevel"], text=True).strip())
DOC = ROOT / "dyspozycje/rust-port/p6/P6-25-MAPGEN-LINIE-07D2FBD72.md"
TABLE = ROOT / "dyspozycje/autobot/runs/R-RUSTPORT-P6-M00-MAPGEN-SZKIELET-Q1/p6-25-sec6-rows-m00-m18.txt"
E = ROOT / "rust-port/engine"
Z = json.loads((HERE / "zakresy.json").read_text())
ST = json.loads((HERE / "stany.json").read_text())
def tsv(n):  # "-" w polu uwaga = puste
    rows = list(csv.DictReader(open(HERE / n), delimiter="\t", quoting=csv.QUOTE_NONE))
    for r in rows: r["uwaga"] = "" if r["uwaga"] == "-" else r["uwaga"]
    return rows
R, P = tsv("roznice.tsv"), tsv("porty.tsv")
IDS = {m[1]: m[0].strip("`") for l in TABLE.read_text().splitlines() if (m := re.search(r"`R-RUSTPORT-P6-(M\w+?)-[^`]*`", l))}
assert set(IDS) == set(Z["moduly"]) == set(ST), "zbiory modułów różne"
err = []
def rng(rs):
    by = {}
    for f, a, b in rs: by.setdefault(f, []).append(f"{a}-{b}" if a != b else str(a))
    return "<br>".join(f"`{f}`: {', '.join(v)}" for f, v in by.items()) or "brak"
ports = defaultdict(list); brak = defaultdict(list); fn = defaultdict(list)
for p in P:
    m = p["modul"]
    fn[m].append(p)
    if p["port"] == "BRAK": brak[m].append(p["funkcja"])
    for f in re.findall(r"([\w/]+\.rs):\d+", p["port"]):
        if f not in ports[m]: ports[m].append(f)
        if not (E / "src/domain" / f).exists(): err.append(f"brak pliku {f}")
ports["M00"] = ["mod.rs", "mapgen/mod.rs"]
def dowod(x):
    if x.startswith("D4-"): return x
    if subprocess.run(["git", "-C", str(ROOT), "merge-base", "--is-ancestor", x, "HEAD"]).returncode: err.append(f"{x} poza historią")
    return f"`{x}`"
rows, tst = [], []
for m, v in Z["moduly"].items():
    s, d, u = ST[m]
    if s == "zrobiony" and brak[m]: err.append(f"{m} zrobiony, a brakuje {brak[m]}")
    t = sorted(p.name for p in (E / "tests").glob(f"p6_{m.lower()}*.rs"))
    if not t: err.append(f"{m} bez testów")
    pl = "<br>".join(f"`{f}`" for f in sorted(ports[m]))
    rows.append(f"| {m} | {rng(v['stare'])} | {rng(v['nowe'])} | {v['loc'][0]} → {v['loc'][1]} | {pl} | **{s}** | {', '.join(map(dowod, d))} | {u} |")
fun = lambda r: "Function" in r["rodzaj"]
port_of = {(p["plik"], p["funkcja"]): p for p in P}
def pt(r):
    if r["modul"] == "-": return "poza zakresem"
    if re.fullmatch(r"[A-Z0-9_]+", r["nazwa"]):
        for f in ports[r["modul"]]:
            for i, l in enumerate((E / "src/domain" / f).read_text().splitlines(), 1):
                if re.match(rf"(pub )?const {r['nazwa']}\b", l): return f"{f}:{i} `{r['nazwa']}`"
    if r["nazwa"].endswith("_TERRITORY_RADIUS"): return "`zasieg_terytorium` w `rust-port/engine/data/terrain-improvements.json`"
    p = port_of.get((r["plik"], r["nazwa"]))
    return "" if not p else p["port"] + (f" ({p['uwaga']})" if p["uwaga"] and p["port"] in ("nie dotyczy", "wchłonięte") else "")
add = [r for r in R if r["typ"] == "dodana"]; chg = [r for r in R if r["typ"] == "zmieniona"]; rem = [r for r in R if r["typ"] == "usunięta"]
o = []
w = o.append
w("# P6.25 generator map: zakresy linii webu w pinie 07d2fbd72 i stan modułów M00-M18\n")
head = subprocess.check_output(["git", "-C", str(ROOT), "merge-base", "HEAD", "a10691f043266e8d050438450dea9eceb604975b"], text=True).strip()
w(f"""Temat: R-CLAUDE-D4-PLAN-P6-25-20261223 (D4, pozycja 16). Web: `gra/src/map/` w pinie `{Z['nowy']}`. Port: baza `{head}`.

Ten dokument zastępuje numery linii i statusy z dwóch starszych źródeł, które zostają bez zmian:

- tabela modułów w `{TABLE.relative_to(ROOT)}`; czyta ją test `rust-port/engine/tests/p6_m00_skeleton.rs`, więc nie wolno jej usuwać,
- dawny plan `dyspozycje/rust-port/p6/P6-25-MAPA-GAP.md`, dostępny tylko w historii: `git show ae36d9ded:dyspozycje/rust-port/p6/P6-25-MAPA-GAP.md`.

Oba podawały linie webu z pinu `{Z['stary'][:9]}`. Opisy tematów, zależności i kolejność prac nadal są w dawnym planie.

## 1. Tabela modułów

Zakresy obejmują też komentarze, puste linie i deklaracje inne niż funkcje. LOC to niepuste linie zakresu, stary pin → nowy. Ścieżki portu są względem `rust-port/engine/src/domain/`. SHA leżą w historii bazy, a `D4-n` to pozycja działu D4 w `dyspozycje/autobot/workflow/ZADANIA-DZIALOW.md`.

- **zrobiony**: każda funkcja modułu z pinu ma odpowiednik w kodzie portu (sekcja 5) albo jawne „nie dotyczy".
- **częściowy**: brakuje funkcji lub reguły z pinu albo znana jest nienaprawiona różnica wyniku w zakresie modułu.
- **otwarty**: brak kodu. Żaden moduł nie ma dziś tego stanu.

| Moduł | Stary zakres (`{Z['stary'][:9]}`) | Nowy zakres (`{Z['nowy'][:9]}`) | LOC | Pliki portu | Stan | Dowód | Uwagi |
|---|---|---|---|---|---|---|---|""")
o += rows
w("\nPełne ID tematów:\n")
for m, i in IDS.items(): w(f"- {m}: `{i}`")
w(f"""
## 2. Zmiany w webie między pinami

Deklaracje poziomu pliku: dodane {len(add)} (w tym funkcji {sum(map(fun, add))}), usunięte {len(rem)}, zmienione {len(chg)}. „Zmieniona" znaczy inną treść po pominięciu komentarzy i odstępów. Moduł „-" oznacza plik spoza tabeli P6-25.

### Dodane

| Moduł | Plik | Linie w pinie | Nazwa | Powód przypisania | Port |
|---|---|---|---|---|---|""")
for r in sorted(add, key=lambda r: (r["modul"] == "-", r["modul"], r["plik"], int(r["linie_pin"].split("-")[0]))):
    w(f"| {r['modul']} | `{r['plik']}` | {r['linie_pin']} | `{r['nazwa']}` | {r['uwaga']} | {pt(r) or 'stała lub typ, bez osobnego wpisu'} |")
w("\n### Usunięte\n")
w("Brak usuniętych deklaracji poziomu pliku." if not rem else "\n".join(f"- {r['modul']} `{r['plik']}` `{r['nazwa']}`" for r in rem))
w("""
### Zmienione

W żadnej z nich nie przybyła ani nie ubyła nazwana funkcja wewnętrzna.

| Moduł | Plik | Linie stare | Linie w pinie | Nazwa |
|---|---|---|---|---|""")
if any(r["uwaga"] for r in chg): err.append("zmieniony zbiór funkcji wewnętrznych")
for r in chg: w(f"| {r['modul']} | `{r['plik']}` | {r['linie_stare']} | {r['linie_pin']} | `{r['nazwa']}` |")
w(f"""
## 3. Wyjątki

- Zakresy modułów nie nachodzą na siebie, a każda deklaracja leży w całości w jednym module, tym samym co w starej tabeli.
- Niezmienione linie, które przeszły do innego modułu: {len(Z['przeniesione'])}. Stara granica M06B i M07A przecinała komentarz nad `auditMapTerrainData` (stare linie {Z['przeniesione'][0][1]}-{Z['przeniesione'][-1][1]}, w pinie {Z['przeniesione'][0][2]}-{Z['przeniesione'][-1][2]}). Komentarz należy teraz do M07A, razem z funkcją.
- Zakresy jednoliniowe (np. w M02, M03, M11) pochodzą ze starego podziału; to głównie puste linie między deklaracjami.
- Poza modułami, jak w starej tabeli: importy i nagłówki części plików oraz deklaracje z listy niżej.

| Plik | Deklaracje bez modułu |
|---|---|""")
for f, n in Z["poza"].items(): w(f"| `{f}` | {', '.join('`' + (x or 'kod poziomu pliku') + '`' for x in n)} |")
w("""
## 4. Braki portu wykryte przy aktualizacji

| Moduł | Funkcja webu | Skutek |
|---|---|---|
| M16 | `builtStudHexKeys`, `hasBuiltOwnStudNeighbor` | od epoki Żelaza port pozwala postawić stadninę poza złożem konia, gdy jest trasa handlowa z końmi lub 50 koni w magazynie, bez sąsiedniej stadniny (`is_livestock_unlocked_for_placement_hex` nie zna tego warunku); web wymaga jej od 2026-11-11 (`8f67bbcc4`) |
| M16 | `getStadninaBuildBlockReason` | brak komunikatu, dlaczego stadniny nie da się postawić |
| M16 | `listTypes` wewnątrz `createImprovementBuildApi` (1655-1685) | port nie składa listy ulepszeń dla panelu budowy (nazwa, koszt, dostępność, powód blokady); pominięte świadomie w temacie M16 i odłożone do jego rundy 2. Brakuje też używanej tylko tam `getImprovementLockHint` (`gra/src/game/improvement-tech.ts`, poza zakresem M16) |
| M12 | `buildClusterSpawnPlan` | plan może powtórzyć nazwę miasta między cywilizacjami; nazwy w sesji były zgodne z webem w pomiarze D4-24 |

## 5. Funkcje modułów: linie w pinie i miejsce w porcie

Linie bez komentarza nad funkcją. „Wchłonięte" oznacza logikę wewnątrz wskazanej funkcji portu, a „nie dotyczy" kod, którego generator w porcie nie potrzebuje: diagnostykę, pasek postępu, mechanizmy przeglądarki, pamięć podręczną i indeksy wydajnościowe webu, funkcje używane tylko poza generatorem oraz funkcje bez wołających. Miejsce w porcie wskazuje odpowiednik; wierność opisuje Dodatek A w `dyspozycje/autobot/runs/R-CLAUDE-D4-STAN-MAPGEN-20261223/STAN-MAPGEN.md`.
""")
for m in Z["moduly"]:
    if not fn[m]: continue
    w(f"### {m} ({len(fn[m])})\n\n| Plik | Linie | Funkcja | Port | Uwaga |\n|---|---|---|---|---|")
    for p in fn[m]: w(f"| `{p['plik']}` | {p['linia_od']}-{p['linia_do']} | `{p['funkcja']}` | {p['port']} | {p['uwaga']} |")
    w("")
w(f"""## 6. Odtworzenie

Skrypty i dane leżą w `{HERE.relative_to(ROOT)}/`:

```bash
python3 licz_linie.py <katalog pakietu typescript>   # zakresy, dodane i zmienione deklaracje, kontrole
python3 porty.py                                     # miejsce funkcji w porcie
python3 zrob_dokument.py                             # ten plik
python3 kontrola_losowa.py                           # losowe funkcje z dokumentu wobec git show pinu
```

Skrypt dopasowuje deklaracje po nazwie z drzewa składni TypeScript, a linie poza deklaracjami po treści. Ręczne są trzy pliki: `nowe-przypisania.json` (moduł nowych deklaracji), `porty-wyjatki.tsv` (odpowiedniki o innej nazwie) i `stany.json` (stan i dowód).""")
if err: sys.exit("\n".join(["BŁĄD " + e for e in err]))
DOC.write_text("\n".join(o) + "\n")
print(DOC, len(o), "wierszy; funkcji w modułach:", sum(len(fn[m]) for m in Z["moduly"]), "BRAK:", {m: b for m, b in brak.items() if b and m != "-"})
