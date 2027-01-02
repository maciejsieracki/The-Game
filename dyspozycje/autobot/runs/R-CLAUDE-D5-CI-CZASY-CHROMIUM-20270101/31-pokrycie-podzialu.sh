#!/usr/bin/env bash
# Sprawdzenie pokrycia propozycji podziału P1 (K2): każdy nazwany krok z przebiegu referencyjnego
# musi być przydzielony do co najmniej jednego jobu A/B/C. Tylko odczyt: gh api GET.
# Użycie: bash 31-pokrycie-podzialu.sh
set -euo pipefail
REF_RUN=53212311461
REPO="maciejsieracki/The-Game"

# Przydziały z 14-operator-r2.md, tabela „Propozycja podziału” (numery kroków z przebiegu REF_RUN)
A="4 5 6 7 8 9 10 11 12 13 14 15 16 17 18 22 29 30 31"
B="5 19 20 21 23 24 25 29 30 31"
C="5 19 26 27 28 29 30 31"

# Kroki nazwane z API: numer, nazwa (bez setup 1–3 i Post/Complete 61–63)
named=$(gh api "repos/$REPO/actions/runs/$REF_RUN/jobs" --paginate \
  --jq '.jobs[0].steps[] | select(.number >= 4 and .number <= 60) | .number' | sort -n | uniq)
nnamed=$(echo "$named" | wc -l)

covered=$(printf '%s\n' $A $B $C | sort -n | uniq)
echo "nazwanych krokow w przebiegu $REF_RUN (nr 4..60 z API): $nnamed"
echo "numery przydzielone do A/B/C (unikalne): $(echo "$covered" | wc -l)"
echo "zakres nazwanych: $(echo "$named" | head -1)..$(echo "$named" | tail -1)"
missing=$(comm -23 <(echo "$named") <(echo "$covered"))
extra=$(comm -13 <(echo "$named") <(echo "$covered"))
echo "BRAKUJACE w podziale (nazwany krok bez jobu): [${missing}]"
echo "NADMIAROWE w podziale (numer, ktorego nie ma w API): [${extra}]"
if [ -z "$missing" ] && [ -z "$extra" ]; then echo "WYNIK: pokrycie 28/28, bez brakow i bez nadmiarow"; else echo "WYNIK: NIEZGODNOSC"; exit 1; fi
echo "liczba przydzialow na krok (krok: A B C):"
for n in $named; do
  a=$(echo " $A " | grep -q " $n " && echo A || echo -)
  b=$(echo " $B " | grep -q " $n " && echo B || echo -)
  c=$(echo " $C " | grep -q " $n " && echo C || echo -)
  echo "  $n: $a $b $c"
done
