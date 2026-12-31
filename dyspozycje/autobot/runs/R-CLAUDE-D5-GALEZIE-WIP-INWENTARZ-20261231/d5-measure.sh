#!/usr/bin/env bash
# d5-measure.sh — inwentarz gałęzi rust-port-wip/*-wip i *-fc względem celu.
# Użycie: bash d5-measure.sh <ścieżka-do-PEŁNEGO-bare-clone> <cel: ref lub SHA> <wyjście.tsv>
# Klon pełny (bez --filter, bez --depth): git clone --bare https://github.com/maciejsieracki/The-Game <dir>
# Wyjście: TSV z kolumnami BRANCH SHA STATUS HISTORIA AHEAD_NOMERGE CHERRY_PLUS CONTENT_IN_TARGET
# oraz podsumowanie i liczbę gałęzi z ls-remote na stdout (stan remote w chwili pomiaru).
set -euo pipefail

CLONE="$1"
TARGET_REF="$2"
OUT="$3"

T=$(git -C "$CLONE" rev-parse --verify "${TARGET_REF}^{commit}")
REMOTE_TOTAL=$(git -C "$CLONE" ls-remote --heads origin 'refs/heads/rust-port-wip/*' | wc -l)
REMOTE_WIP_FC=$(git -C "$CLONE" ls-remote --heads origin 'refs/heads/rust-port-wip/*' \
  | awk '{print $2}' | grep -cE -- '-(wip|fc)$' || true)
echo "# pomiar: $(date -u +%FT%TZ)"
echo "# cel: ${TARGET_REF} = ${T}"
echo "# ls-remote rust-port-wip/*: ${REMOTE_TOTAL} refów; z sufiksem -wip/-fc: ${REMOTE_WIP_FC}"

git -C "$CLONE" for-each-ref --format='%(refname:short)' refs/heads/rust-port-wip/ \
  | grep -E -- '-(wip|fc)$' > "${OUT}.branches"

printf 'BRANCH\tSHA\tSTATUS\tHISTORIA\tAHEAD_NOMERGE\tCHERRY_PLUS\tCONTENT_IN_TARGET\n' > "$OUT"

while read -r b; do
  tip=$(git -C "$CLONE" rev-parse "refs/heads/$b")
  if git -C "$CLONE" merge-base --is-ancestor "$tip" "$T"; then
    st=ANCESTOR
  else
    st=NOT_IN_TARGET
  fi
  if git -C "$CLONE" merge-base "$T" "$tip" >/dev/null 2>&1; then hist=HAS_MB; else hist=NO_MB; fi
  ahead=$(git -C "$CLONE" rev-list --no-merges --count "$T..$tip")
  if [ "$st" = ANCESTOR ]; then
    cp=0
    content=YES_ANCESTOR
  else
    cp=$(git -C "$CLONE" cherry "$T" "$tip" | awk '/^\+/{n++} END{print n+0}')
    if [ "$cp" = 0 ]; then content=YES_PATCHID; else content=NO; fi
  fi
  printf '%s\t%s\t%s\t%s\t%s\t%s\t%s\n' "$b" "${tip:0:10}" "$st" "$hist" "$ahead" "$cp" "$content" >> "$OUT"
done < "${OUT}.branches"

rm -f "${OUT}.branches"
echo "# podsumowanie (wiersze bez nagłówka):"
awk -F'\t' 'NR>1{n++; s[$3]++; c[$7]++} END{print "razem="n; for(k in s) print "STATUS " k "=" s[k]; for(k in c) print "CONTENT " k "=" c[k]}' "$OUT"
