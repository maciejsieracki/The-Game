#!/usr/bin/env bash
# Pomiar czasów WSZYSTKICH kroków 60 ostatnich zielonych przebiegów workflow frontend-v2.
# Tylko odczyt: wyłącznie `gh api` GET na actions/runs/{id}/jobs. Bez rerunów, bez zmian w repo.
# Użycie: bash 30-pomiar-kroki-60.sh <katalog_runu>
# Wyniki: 23-kroki-wszystkie-60.tsv (jeden wiersz na krok), 24-statystyki-60.tsv (sumy per przebieg
# i mediana/maksimum per grupa oraz per nazwa kroku).
# Definicja grup (klasa) — patrz sekcja „Konwencja sum” w 14-operator-r2.md:
#   setup     : „Run actions/checkout@*”, „Run actions/setup-node@*”, „Instalacja zaleznosci frontendu” (npm ci)
#   ramka     : „Set up job”, „Post *”, „Complete job” (narzut runnera, nie krok testowy)
#   playwright: nazwa zawiera „Instalacja Playwright”
#   chromium  : nazwa zawiera „Chromium”
#   reszta    : wszystkie pozostałe kroki (w tym „Typecheck”, „Upload the PNG evidence”, kontrole, testy jsdom)
# Krok skipped ma started_at = completed_at, więc wchodzi jako 0 s.
# Suma per przebieg = suma kroków danej klasy w tym przebiegu; mediana i maksimum liczone z 60 sum.
set -euo pipefail

RUN_DIR="${1:?podaj katalog runu}"
REPO="maciejsieracki/The-Game"
OUT_STEPS="$RUN_DIR/23-kroki-wszystkie-60.tsv"
OUT_STATS="$RUN_DIR/24-statystyki-60.tsv"

printf 'run_id\tjob\tnumer\tnazwa\tconclusion\tstart_utc\tend_utc\tsekundy\tklasa\n' > "$OUT_STEPS"

for id in $(tail -n +2 "$RUN_DIR/22-dane-joby-60-zielonych.tsv" | cut -f1); do
  gh api "repos/$REPO/actions/runs/$id/jobs" --paginate --jq '
    .jobs[] as $j | $j.steps[] |
    (if .started_at and .completed_at
       then ((.completed_at | fromdateiso8601) - (.started_at | fromdateiso8601))
       else 0 end) as $s |
    [ "'"$id"'", $j.name, .number, .name, (.conclusion // ""), (.started_at // ""), (.completed_at // ""), $s ] | @tsv' \
  | python3 -c '
import sys
for line in sys.stdin:
    run, job, num, name, concl, st, en, sec = line.rstrip("\n").split("\t")
    if name == "Set up job" or name.startswith("Post ") or name == "Complete job":
        klasa = "ramka"
    elif name.startswith("Run actions/checkout") or name.startswith("Run actions/setup-node") or name == "Instalacja zaleznosci frontendu":
        klasa = "setup"
    elif "Instalacja Playwright" in name:
        klasa = "playwright"
    elif "Chromium" in name:
        klasa = "chromium"
    else:
        klasa = "reszta"
    print("\t".join([run, job, num, name, concl, st, en, sec, klasa]))
' >> "$OUT_STEPS"
done

python3 - "$OUT_STEPS" "$OUT_STATS" <<'PY'
import sys, csv, statistics as stt
from collections import defaultdict
steps_path, out_path = sys.argv[1], sys.argv[2]
rows = list(csv.DictReader(open(steps_path, encoding="utf-8"), delimiter="\t"))
runs = sorted({r["run_id"] for r in rows})
per_run = defaultdict(lambda: defaultdict(int))     # run -> klasa -> sekundy (suma per przebieg)
for r in rows:
    per_run[r["run_id"]][r["klasa"]] += int(r["sekundy"])
def stat(vals):
    return (stt.median(vals), max(vals), min(vals), len(vals))
lines = ["grupa\tmediana_s\tmaks_s\tmin_s\tn_przebiegow"]
for klasa in ["setup", "playwright", "chromium", "reszta", "ramka"]:
    vals = [per_run[r][klasa] for r in runs]
    m, mx, mn, n = stat(vals)
    lines.append(f"{klasa} (suma per przebieg)\t{m}\t{mx}\t{mn}\t{n}")
chromium_total = [per_run[r]["chromium"] for r in runs]
m, mx, mn, n = stat(chromium_total)
lines.append(f"chromium bez instalacji (suma per przebieg)\t{m}\t{mx}\t{mn}\t{n}")
# podgrupy Chromium (sumy per przebieg; brak kroku w przebiegu = 0 s)
GRA = ("Harness tile-yield", "Generatory danych testow gpu3d", "Harness mapy 168x120", "Harness nowej gry (newgame")
def suma(pred):
    d = defaultdict(int)
    for r in rows:
        if pred(r["nazwa"]):
            d[r["run_id"]] += int(r["sekundy"])
    return [d[x] for x in runs]
for label, pred in [("chromium gra (tile-yield, gpu3d, mapa, newgame)", lambda nm: nm.startswith(GRA)),
                    ("chromium repin (dwa kroki Harnesy repin)", lambda nm: nm.startswith("Harnesy repin"))]:
    m, mx, mn, n = stat(suma(pred))
    lines.append(f"{label} (suma per przebieg)\t{m}\t{mx}\t{mn}\t{n}")
for label, pred in [("krok: Fetch web pin objects", lambda nm: nm.startswith("Fetch web pin")),
                    ("krok: Mutacje harnessu i18n", lambda nm: nm.startswith("Mutacje harnessu")),
                    ("krok: K-series harnesses B", lambda nm: nm.startswith("K-series harnesses B"))]:
    m, mx, mn, n = stat(suma(pred))
    lines.append(f"{label} (suma per przebieg)\t{m}\t{mx}\t{mn}\t{n}")
# span joba (min start .. max koniec) liczony z 22-dane-joby-60-zielonych.tsv (kolumna span_job_s)
spans = [int(l.split("\t")[3]) for l in open(steps_path.replace("23-kroki-wszystkie-60.tsv", "22-dane-joby-60-zielonych.tsv"), encoding="utf-8").read().splitlines()[1:]]
m, mx, mn, n = stat(spans)
lines.append(f"span joba (min start..max koniec, z pliku 22)\t{m}\t{mx}\t{mn}\t{n}")
names = sorted({r["nazwa"] for r in rows})
lines.append("")
lines.append("nazwa_kroku\tklasa\tmediana_s\tmaks_s\tmin_s\tn_przebiegow")
for nm in names:
    vals = [int(r["sekundy"]) for r in rows if r["nazwa"] == nm]
    klasa = next(r["klasa"] for r in rows if r["nazwa"] == nm)
    # wartości per przebieg (brak kroku w przebiegu = brak wiersza, nie 0)
    m, mx, mn, n = stat(vals)
    lines.append(f"{nm}\t{klasa}\t{m}\t{mx}\t{mn}\t{n}")
# Reszta per przebieg: dokładnie definicja z nagłówka skryptu
open(out_path, "w", encoding="utf-8").write("\n".join(lines) + "\n")
print("\n".join(lines[:7]))
PY
