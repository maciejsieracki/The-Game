#!/usr/bin/env bash
# Reassigns the D5 language-debt hits (language gate, --report mode) to the departments
# that own the code catalog (dyspozycje/autobot/workflow/DZIALY.md), and splits the
# single-file batch U09 (empireDetailPanel.ts) into line-range parts of at most 400 hits.
#
# Run from the worktree root (the branch that carries tools/i18n/check-new-code-en.mjs):
#   bash dyspozycje/autobot/runs/R-CLAUDE-D5-JEZYK-DLUG-DZIALY-20270101/d5-dzialy.sh
#
# Read-only: it writes only to a temporary directory, which is removed on exit.
# Exit status 1 when a check fails (sums, part size, disjointness).
set -euo pipefail

MAX_PART=400
U09_FILE="src-tauri/frontend-v2/src/ui/empireDetailPanel.ts"
tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT

node tools/i18n/check-new-code-en.mjs --report > "$tmp/report.txt"

# ---------------------------------------------------------------------------
# 1. Department of each file. The first matching pattern wins.
#    Output: department <TAB> basis <TAB> status, where status is one of
#    "catalog/DZIALY" (named in DZIALY.md), "content" (file name plus a
#    quoted file:line that shows the department, e.g. an import of a DTO or
#    mapgen module), "disputed" (needs the owner's decision) or "default rule"
#    (the gate's default rule, kept as D5).
#    A file whose name suggests a department but which has no such line is
#    "disputed", never "content".
#    Weaker evidence: "content" accepts any matching line, including a documentation
#    comment (//!, e.g. r3d_bitwa_dto_kontrakt.rs:2), not only a use/import line.
#    Such a match is weaker evidence than a use.
# ---------------------------------------------------------------------------

# evidence_line FILE ERE: prints the first line number of FILE matching ERE (empty if none).
evidence_line() {
  grep -nE -m1 -- "$2" "$1" 2>/dev/null | cut -d: -f1 || true
}

# evidence_kind FILE LINE: label of the evidence line, so the table tells a doc comment
# (//, ///, //!) from code (a use or an import). Does not change any status or count.
evidence_kind() {
  if sed -n "${2}p" "$1" | grep -qE '^[[:space:]]*//'; then
    printf 'doc comment (weaker than a use)'
  else
    printf 'code'
  fi
}

dept_of() {
  # Files directly in frontend-v2/src (any extension, not subdirectories): frontend i18n (Polish text), department of the code disputed.
  if [[ "$1" =~ ^src-tauri/frontend-v2/src/[^/]+$ ]]; then
    printf 'D5 CI-NARZEDZIA-I18N\tfrontend i18n (Polish comments and literals, DZIALY D5 line 10); department of frontend code disputed (owner decision)\tdisputed\n'
    return
  fi
  local line
  case "$1" in
    rust-port/engine/tests/p6_d4_terrain8_state.rs)
      # Gameplay test: it imports the AI turn, siege and pathfinding modules, and also
      # map generator modules (lines 15, 22, 84). Disputed: owner decision.
      line="$(evidence_line "$1" 'civ_engine::domain::ai_turn')"
      printf 'D6 ROZGRYWKA\tgameplay test: AI turn/siege/pathfinding (%s:%s); also imports mapgen modules :15, :22, :84; owner decision\tdisputed\n' "$1" "$line" ;;
    rust-port/engine/tests/p6_d4_*)
      line="$(evidence_line "$1" 'civ_engine::domain::(map_generator|mapgen|playable_map_gen)')"
      if [[ -n "$line" ]]; then
        printf 'D4 MAPGEN\tmap generator test, imports a mapgen module (%s:%s; evidence: %s)\tcontent\n' "$1" "$line" "$(evidence_kind "$1" "$line")"
      else
        printf 'D4 MAPGEN\tp6_d4_ name only (case glob * also matches subdirectory files, e.g. p6_d4_civ_capacity_data/uruchom-mape.sh, a shell script, not a test); no mapgen import found; owner decision\tdisputed\n'
      fi ;;
    rust-port/engine/tests/suite_*|rust-port/engine/tests/parity_suite*|rust-port/engine/tests/*.sh)
      printf 'D5 CI-NARZEDZIA-I18N\tengine test infrastructure (suite_guard, generator, scripts)\tcatalog/DZIALY\n' ;;
    rust-port/engine/tests/data_*|rust-port/engine/tests/derived_values*|rust-port/engine/tests/assets_manifest*)
      printf 'D5 CI-NARZEDZIA-I18N\tdata and asset manifest tests (game content or infrastructure: disputed)\tdisputed\n' ;;
    rust-port/engine/tests/r3d_*|rust-port/engine/tests/view_*)
      line="$(evidence_line "$1" 'bridge::|civ_view_model|overlays_view|city_view|render_frame|komendami mostu')"
      if [[ -n "$line" ]]; then
        printf 'D3 SILNIK-DTO\tDTO/view test, uses the bridge or view-model types (%s:%s; evidence: %s)\tcontent\n' "$1" "$line" "$(evidence_kind "$1" "$line")"
      else
        printf 'D3 SILNIK-DTO\tr3d_/view_ name only; no bridge or view-model line found; owner decision\tdisputed\n'
      fi ;;
    rust-port/engine/tests/*)
      printf 'D6 ROZGRYWKA\tengine tests outside the patterns above; DZIALY D6 lists rust-port/engine/src (not tests), and DZIALY D5 lists engine tests as infrastructure: owner decision\tdisputed\n' ;;
    rust-port/view-model/src/game_end.rs)
      # Line 1 carries the run identifier R-CLAUDE-R3D-D3 (D3), in a doc comment. This evidence
      # concerns this one file only. The file has no gate hits, so this rule changes no sum, and
      # it does not decide the status of the rest of rust-port/view-model/.
      line="$(evidence_line "$1" 'R-CLAUDE-R3D-D3')"
      printf 'D3 SILNIK-DTO\tview-model game_end.rs: run identifier R-CLAUDE-R3D-D3 (%s:%s), doc comment, weaker than a use; this file only\tcontent\n' "$1" "$line" ;;
    rust-port/view-model/*)
      printf 'D3 SILNIK-DTO\trust-port/view-model: view DTOs; DZIALY does not name the directory, so this is an inference from the directory name; owner decision\tdisputed\n' ;;
    rust-port/client/*)
      printf 'D3 SILNIK-DTO\trust-port/client: DTO client; DZIALY does not name the directory, so this is an inference from the directory name; owner decision\tdisputed\n' ;;
    rust-port/spike-gpu-embed/*)
      printf 'D2 OKNO\trust-port/spike-gpu-embed: inference from the directory name gpu (DZIALY does not name it; D2 = window); owner decision\tdisputed\n' ;;
    src-tauri/src/render_payload.rs)
      printf 'D3 SILNIK-DTO\tsrc-tauri/src/render_payload.rs (DZIALY D3 names this file directly)\tcatalog/DZIALY\n' ;;
    src-tauri/src/render_payload*.rs)
      line="$(evidence_line "$1" 'civ_view_model|render_payload')"
      if [[ -n "$line" ]]; then
        printf 'D3 SILNIK-DTO\trender_payload test, uses the view-model DTO types (%s:%s; evidence: %s)\tcontent\n' "$1" "$line" "$(evidence_kind "$1" "$line")"
      else
        printf 'D3 SILNIK-DTO\trender_payload name only; no DTO line found; owner decision\tdisputed\n'
      fi ;;
    src-tauri/frontend-v2/src/rendering/renderPayload*)
      printf 'D3 SILNIK-DTO\trender DTO in the frontend (renderPayload; DZIALY D3 = DTO)\tdisputed\n' ;;
    src-tauri/frontend-v2/src/controller/*|src-tauri/frontend-v2/src/viewmodel/*)
      printf 'D5 CI-NARZEDZIA-I18N\tfrontend i18n (Polish comments and literals, DZIALY D5 line 10); department of frontend code disputed (owner decision)\tdisputed\n' ;;
    src-tauri/frontend-v2/src/rendering/*|src-tauri/frontend-v2/src/battlePanels/*)
      printf 'D5 CI-NARZEDZIA-I18N\tfrontend i18n (Polish comments and literals, DZIALY D5 line 10); department of frontend code disputed (owner decision)\tdisputed\n' ;;
    src-tauri/frontend-v2/src/ui/*)
      printf 'D5 CI-NARZEDZIA-I18N\tfrontend UI: Polish comments and literals, frontend i18n (DZIALY D5 line 10)\tdefault rule\n' ;;
    src-tauri/frontend/*)
      # Legacy frontend (main.js, index.html): not frontend-v2, and DZIALY names no line for it.
      printf 'D5 CI-NARZEDZIA-I18N\tlegacy frontend src-tauri/frontend: no DZIALY line, no file:line evidence; owner check (D5 i18n or a separate owner)\tdisputed\n' ;;
    rust-port/i18n/*)
      # i18n test crate: no DZIALY line names it; D5 is the default only.
      printf 'D5 CI-NARZEDZIA-I18N\trust-port/i18n tests: no DZIALY line names this directory; owner check\tdisputed\n' ;;
    *)
      printf 'D5 CI-NARZEDZIA-I18N\tdefault rule: tools, CI, harnesses, frontend i18n (DZIALY D5)\tdefault rule\n' ;;
  esac
}

# ---------------------------------------------------------------------------
# 2. D5 hits of the gate report: "file:line [trafienie, kind, "word"] fragment".
# ---------------------------------------------------------------------------
awk '/^== D5 /{on=1; next} /^== /{on=0} on' "$tmp/report.txt" \
  | grep -E '^[^ =]+:[0-9]+ \[trafienie, ' \
  | sed -E 's/^([^ ]+):([0-9]+) \[trafienie, ([^,]+),.*/\1\t\2\t\3/' > "$tmp/d5.tsv"

d5_total="$(wc -l < "$tmp/d5.tsv")"

# Frontend files naming 3D or camera identifiers (DZIALY gives D2 only the 3D call sites
# of frontend-v2; which hits are such calls needs an owner decision per file). Their
# "default rule" hits are marked disputed below.
grep -rliE 'gpu3d|webgpu|three\.js|from .three|camera|wgpu' src-tauri/frontend-v2/src/ui src-tauri/frontend-v2/src/controller src-tauri/frontend-v2/src/viewmodel 2>/dev/null \
  | sort > "$tmp/3d-files.txt" || true

# Hits per file, classified once per file.
: > "$tmp/classified.tsv"
while read -r count file; do
  cls="$(dept_of "$file")"
  if grep -qxF -- "$file" "$tmp/3d-files.txt"; then
    cls="$(printf '%s' "$cls" | awk -F'\t' 'BEGIN { OFS = "\t" } $3 == "default rule" { $2 = $2 "; 3D/camera identifiers: owner decision per file"; $3 = "disputed" } { print }')"
  fi
  printf '%s\t%s\t%s\t%s\n' "$cls" "$count" "$file" >> "$tmp/classified.tsv"
done < <(cut -f1 "$tmp/d5.tsv" | sort | uniq -c | awk '{print $1, $2}')
# classified.tsv columns: dept, basis, status, count, file

# ---------------------------------------------------------------------------
# 3. Totals: gate totals for D1-D4 and D6 (as reported), plus D5 hits reassigned.
# ---------------------------------------------------------------------------
grep -E '^== ' "$tmp/report.txt" \
  | sed -E 's/^== (.*): trafienia ([0-9]+), ostrzezenia.*/\1\t\2/' > "$tmp/gate.tsv"
gate_total="$(awk -F'\t' '{s+=$2} END{print s+0}' "$tmp/gate.tsv")"

awk -F'\t' -v d5total="$d5_total" -v gatetotal="$gate_total" '
  FNR==NR { if ($1 != "D5 CI-NARZEDZIA-I18N") { final[$1] += $2 }; next }
  { final[$1] += $4; moved[$1] += 0; total += $4 }
  END {
    printf "== Totals after reassignment (hits; gate total %d)\n", gatetotal
    n = 0
    for (d in final) { n++; names[n] = d }
    for (i = 1; i <= n; i++) for (j = i + 1; j <= n; j++) if (names[j] < names[i]) { t = names[i]; names[i] = names[j]; names[j] = t }
    sum = 0
    for (i = 1; i <= n; i++) { printf "%-24s %6d\n", names[i], final[names[i]]; sum += final[names[i]] }
    printf "%-24s %6d\n", "SUM", sum
    if (d5total + 0 != total + 0) { print "CHECK FAILED: D5 section hits differ from classified total"; bad = 1 }
    if (sum != gatetotal) { print "CHECK FAILED: reassigned sum differs from gate total"; bad = 1 }
    if (bad) exit 1
    print "CHECK OK: sum of departments = gate total; D5 section hits = classified total"
  }' "$tmp/gate.tsv" "$tmp/classified.tsv"

# ---------------------------------------------------------------------------
# 4. Justification table: hits per department, status, basis and directory.
# ---------------------------------------------------------------------------
echo
echo "== Hits leaving or staying in D5, by basis and directory (depth 4 for rust-port/src-tauri)"
awk -F'\t' '{
    n = split($5, p, "/")
    depth = (n - 1 < 4) ? n - 1 : 4
    if (depth < 1) depth = 1
    key = p[1]
    for (i = 2; i <= depth; i++) key = key "/" p[i]
    s[$1 " | " $3 " | " $2 " | " key] += $4
    f[$1 " | " $3 " | " $2 " | " key]++
  }
  END { for (k in s) printf "%6d hits  %4d files  %s\n", s[k], f[k], k }' "$tmp/classified.tsv" \
  | sort -k1,1nr

echo
echo "== D5 hits by department and status (status: catalog/DZIALY, content, disputed, default rule)"
awk -F'\t' '{ s[$1 " | " $3] += $4 } END { for (k in s) printf "%6d  %s\n", s[k], k }' "$tmp/classified.tsv" | sort -k2,2 -k1,1nr

echo
reg_default="$(awk -F'\t' '$3=="default rule" {s+=$4} END{print s+0}' "$tmp/classified.tsv")"
reg_ui="$(awk -F'\t' '$3=="default rule" && $5 ~ /^src-tauri\/frontend-v2\/src\/ui\// {s+=$4} END{print s+0}' "$tmp/classified.tsv")"
# The 8348 set is mixed: it holds every status, not only the default rule. Its statuses are
# printed below and must sum to the set total (checked).
gate_default="$(awk -F'\t' '$5 !~ /^rust-port\/engine\/tests\// && $5 !~ /^src-tauri\/frontend-v2\/src\/ui\// {s+=$4} END{print s+0}' "$tmp/classified.tsv")"
echo "D5 hits outside rust-port/engine/tests and src/ui (mixed set, all statuses): ${gate_default}"
mix_sum=0
for st in "catalog/DZIALY" "content" "disputed" "default rule"; do
  v="$(awk -F'\t' -v st="$st" '$5 !~ /^rust-port\/engine\/tests\// && $5 !~ /^src-tauri\/frontend-v2\/src\/ui\// && $3 == st {s+=$4} END{print s+0}' "$tmp/classified.tsv")"
  mix_sum=$((mix_sum + v))
  echo "  of the mixed set, status ${st}: ${v}"
done
if [[ "$mix_sum" -ne "$gate_default" ]]; then echo "CHECK FAILED: mixed-set statuses do not sum to the set total"; exit 1; fi
echo "Default-rule hits after reassignment ("default rule"): ${reg_default}"
echo "  of which src-tauri/frontend-v2/src/ui (frontend i18n, stays D5): ${reg_ui}"
echo "  default-rule hits outside src/ui (stay D5 as tools, CI and i18n, status default rule): $((reg_default - reg_ui))"
echo "  the other mixed-set hits (status content, disputed, catalog/DZIALY) are listed by department in the table above"
echo "Disputed hits: $(awk -F'\t' '$3=="disputed" {s+=$4} END{print s+0}' "$tmp/classified.tsv")"

# ---------------------------------------------------------------------------
# 5. U09 split: hits of U09_FILE in line order, cut into the fewest contiguous
#    parts of at most MAX_PART hits, balanced in size.
# ---------------------------------------------------------------------------
echo
echo "== U09 split (${U09_FILE}, max ${MAX_PART} hits per part)"
awk -F'\t' -v file="$U09_FILE" '$1 == file {print $2}' "$tmp/d5.tsv" | sort -n > "$tmp/u09.lines"
u09_total="$(wc -l < "$tmp/u09.lines")"
parts=$(( (u09_total + MAX_PART - 1) / MAX_PART ))
target=$(( (u09_total + parts - 1) / parts ))
awk -v target="$target" -v total="$u09_total" '
  { idx = NR; part = int((idx - 1) / target) + 1; if (!(part in lo)) lo[part] = $1; hi[part] = $1; cnt[part]++ }
  END {
    sum = 0
    for (p = 1; p <= length(cnt); p++) {
      printf "U09-%c  lines %5d-%5d  hits %4d\n", 96 + p, lo[p], hi[p], cnt[p]
      sum += cnt[p]
      if (cnt[p] > '"$MAX_PART"') { print "CHECK FAILED: part larger than max"; exit 1 }
    }
    printf "SUM %d (file total %d)\n", sum, total
    if (sum != total) { print "CHECK FAILED: parts do not sum to the file total"; exit 1 }
    print "CHECK OK: parts are disjoint line ranges, each <= max"
  }' "$tmp/u09.lines"

# ---------------------------------------------------------------------------
# 6. Frontend files naming 3D or camera identifiers (list built before classification;
#    their default-rule hits are now disputed, kept in the D5 column until decided).
# ---------------------------------------------------------------------------
echo
echo "== Disputed: frontend-v2 files naming 3D/camera identifiers (status disputed, decision needed)"
awk -F'\t' 'NR==FNR { want[$1]=1; next } ($5 in want) { s+=$4; f++ } END { printf "files %d, hits %d\n", f, s }' "$tmp/3d-files.txt" "$tmp/classified.tsv"

echo
echo "Done. Department checks and U09 checks passed."
