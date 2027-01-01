#!/usr/bin/env bash
# Odtwarza podział trafień działu D5 (język, tryb --report) na partie z raportu 10-operator-r1.md.
# Uruchom z korzenia worktree (na gałęzi z bramką tools/i18n/check-new-code-en.mjs):
#   bash dyspozycje/autobot/runs/R-CLAUDE-D5-JEZYK-DLUG-PLAN-20270101/d5-partie.sh
# Wynik: sumy partii i tabela rodzaj × partia. Liczy tylko trafienia (blokujące), bez ostrzeżeń.
set -euo pipefail

tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT

node tools/i18n/check-new-code-en.mjs --report > "$tmp/raport.txt"

# Sekcja działu D5: od nagłówka "== D5" do następnego nagłówka "== ".
awk '/^== D5 /{on=1; next} /^== /{on=0} on' "$tmp/raport.txt" \
  | grep -E '^[^ =]+:[0-9]+ \[trafienie, ' > "$tmp/d5.txt"

# Przypisanie pliku do partii (kolejność reguł = kolejność rozłączności).
batch_of() {
  case "$1" in
    rust-port/engine/tests/p6_k5loop*) echo B01 ;;
    rust-port/engine/tests/p4_*) echo B02 ;;
    rust-port/engine/tests/*) echo B03 ;;
    src-tauri/frontend-v2/tools/dom-harness/*) echo B04 ;;
    src-tauri/frontend-v2/tools/*) echo B05 ;;
    src-tauri/frontend-v2/src/ui/cityPanel/*|src-tauri/frontend-v2/src/ui/entityCards/*) echo B06 ;;
    src-tauri/frontend-v2/src/ui/empireDetail*|src-tauri/frontend-v2/src/ui/diplo*) echo B07 ;;
    src-tauri/frontend-v2/src/ui/*) echo B08 ;;
    src-tauri/frontend-v2/src/*) echo B09 ;;
    rust-port/view-model/*) echo B10 ;;
    tools/*) echo B11 ;;
    .github/*) echo B12 ;;
    *) echo B13 ;;
  esac
}

: > "$tmp/partie.tsv"
while IFS= read -r line; do
  file="${line%%:*}"
  kind="${line#*, }"; kind="${kind%%,*}"
  printf '%s\t%s\t%s\n' "$(batch_of "$file")" "$kind" "$file" >> "$tmp/partie.tsv"
done < "$tmp/d5.txt"

echo "Trafienia D5 razem: $(wc -l < "$tmp/d5.txt")"
echo
echo "Partia  trafienia  pliki"
cut -f1 "$tmp/partie.tsv" | sort | uniq -c | while read -r n b; do
  pl="$(awk -F'\t' -v b="$b" '$1==b {print $3}' "$tmp/partie.tsv" | sort -u | wc -l)"
  printf '%-7s %9d  %5d\n' "$b" "$n" "$pl"
done
echo
echo "Rodzaj trafienia (kolumny: partie B01..B13)"
awk -F'\t' '{c[$2"|"$1]++; k[$2]=1} END{
  split("B01 B02 B03 B04 B05 B06 B07 B08 B09 B10 B11 B12 B13", bs, " ");
  printf "%-26s", "rodzaj"; for (i=1;i<=13;i++) printf "%6s", bs[i]; print "";
  for (r in k) { printf "%-26s", r; for (i=1;i<=13;i++) printf "%6d", c[r"|"bs[i]]+0; print "" }
}' "$tmp/partie.tsv" | { read -r header; echo "$header"; sort; }
