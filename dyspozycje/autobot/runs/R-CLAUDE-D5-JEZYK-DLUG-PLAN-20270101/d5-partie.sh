#!/usr/bin/env bash
# Reproduces the split of D5 hits (language gate, --report mode) into translation batches.
# Run from the worktree root (on the branch that carries tools/i18n/check-new-code-en.mjs):
#   bash dyspozycje/autobot/runs/R-CLAUDE-D5-JEZYK-DLUG-PLAN-20270101/d5-partie.sh
# Output: hit totals per batch, file counts per batch, dominant kinds per batch, and the
# kind x batch table. Counts blocking hits only; warnings are not counted.
set -euo pipefail

tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT

node tools/i18n/check-new-code-en.mjs --report > "$tmp/report.txt"

# D5 section: from the "== D5 " header to the next "== " header.
awk '/^== D5 /{on=1; next} /^== /{on=0} on' "$tmp/report.txt" \
  | grep -E '^[^ =]+:[0-9]+ \[trafienie, ' > "$tmp/d5.txt"

# File -> batch. Rules are ordered: the first matching pattern wins, so the
# catch-all patterns at the end of each group must stay last.
batch_of() {
  case "$1" in
    # ---- rust-port/engine/tests (E) ----
    rust-port/engine/tests/p6_k5loop_wiring_a_pin*) echo E01 ;;
    rust-port/engine/tests/p6_k5loop_wiring_a_gen*) echo E02 ;;
    rust-port/engine/tests/p6_k5loop_wiring_a.rs|rust-port/engine/tests/p6_k5loop_wiring_b*) echo E03 ;;
    rust-port/engine/tests/p6_k5loop_siege*) echo E04 ;;
    rust-port/engine/tests/p6_k5loop_close*|rust-port/engine/tests/p6_k5loop_outcome*) echo E05 ;;
    rust-port/engine/tests/p6_k5loop*) echo E06 ;;
    rust-port/engine/tests/p4_417a*) echo E07 ;;
    rust-port/engine/tests/p4_1i*) echo E08 ;;
    rust-port/engine/tests/p4_364*|rust-port/engine/tests/p4_371*|rust-port/engine/tests/p4_404*|rust-port/engine/tests/p4_407*|rust-port/engine/tests/p4_415*|rust-port/engine/tests/p4_416*) echo E09 ;;
    rust-port/engine/tests/p4_*) echo E10 ;;
    rust-port/engine/tests/p6_siege_tactics_*) echo E11 ;;
    rust-port/engine/tests/p6_siege_*) echo E12 ;;
    rust-port/engine/tests/p6_repin*) echo E13 ;;
    rust-port/engine/tests/p6_k5doc*|rust-port/engine/tests/p6_k5_*) echo E14 ;;
    rust-port/engine/tests/p6_wire*|rust-port/engine/tests/p6_w6s*) echo E15 ;;
    rust-port/engine/tests/p6_battle*|rust-port/engine/tests/p6_combat*|rust-port/engine/tests/p6_tura*) echo E16 ;;
    rust-port/engine/tests/p6_zdobycie*|rust-port/engine/tests/p6_wieze*|rust-port/engine/tests/p6_tower*|rust-port/engine/tests/p6_oblezenie*|rust-port/engine/tests/p6_szturm*|rust-port/engine/tests/p6_kapitulacja*) echo E17 ;;
    rust-port/engine/tests/p6_zapis*|rust-port/engine/tests/p6_stan*|rust-port/engine/tests/p6_sesja*|rust-port/engine/tests/p6_zloze*|rust-port/engine/tests/p6_ulepszenia*|rust-port/engine/tests/p6_produkcja*|rust-port/engine/tests/p6_m01*|rust-port/engine/tests/p6_m12*) echo E18 ;;
    rust-port/engine/tests/p6_victory*|rust-port/engine/tests/p6_player*|rust-port/engine/tests/p6_city*|rust-port/engine/tests/p6_unit*|rust-port/engine/tests/p6_adv*|rust-port/engine/tests/p6_cred*|rust-port/engine/tests/p6_dyplo*|rust-port/engine/tests/p6_tickdiplo*) echo E19 ;;
    rust-port/engine/tests/p6_[1-8]*) echo E20 ;;
    rust-port/engine/tests/p6_m[0-9]*|rust-port/engine/tests/p6_r7k7*|rust-port/engine/tests/p6_power*|rust-port/engine/tests/p6_ai*|rust-port/engine/tests/p6_econ*|rust-port/engine/tests/p6_cred*|rust-port/engine/tests/p6_empirefood*|rust-port/engine/tests/p6_eliminacja*|rust-port/engine/tests/p6_wojna*|rust-port/engine/tests/p6_ustaw*|rust-port/engine/tests/p6_aipeace*) echo E21 ;;
    rust-port/engine/tests/p6_*) echo E26 ;;
    rust-port/engine/tests/r3d_*) echo E22 ;;
    rust-port/engine/tests/data_*|rust-port/engine/tests/assets_manifest*|rust-port/engine/tests/derived_values*|rust-port/engine/tests/suite_guard*|rust-port/engine/tests/parity_suite*) echo E23 ;;
    rust-port/engine/tests/view_*|rust-port/engine/tests/diplo_list*) echo E24 ;;
    rust-port/engine/tests/*) echo E25 ;;
    # ---- src-tauri/frontend-v2/tools/dom-harness (H) ----
    */dom-harness/run-repin-ui2[a-c]*) echo H01 ;;
    */dom-harness/run-repin-ui2[d-g]*|*/dom-harness/run-repin-ui2e*) echo H13 ;;
    */dom-harness/run-repin-ui3*) echo H14 ;;
    */dom-harness/mutate-repin-ui2*) echo H02 ;;
    */dom-harness/mutate-repin-ui3*) echo H15 ;;
    */dom-harness/run-k0[1-4]*) echo H03 ;;
    */dom-harness/run-k0[56]*) echo H04 ;;
    */dom-harness/run-k07*|*/dom-harness/run-k08[ab]*) echo H16 ;;
    */dom-harness/run-k08[cd]*) echo H17 ;;
    */dom-harness/run-k08e*|*/dom-harness/run-k09*) echo H18 ;;
    */dom-harness/mutate-k0[1-4]*) echo H05 ;;
    */dom-harness/mutate-k0[5-7]*) echo H06 ;;
    */dom-harness/mutate-k0[89]*) echo H19 ;;
    */dom-harness/verify-*) echo H07 ;;
    */dom-harness/i18n-*|*/dom-harness/mutate-i18n-*) echo H08 ;;
    */dom-harness/gen-*|*/dom-harness/build-*|*/dom-harness/png-*|*/dom-harness/capture-*|*/dom-harness/chromium*|*/dom-harness/esbuild*) echo H09 ;;
    */dom-harness/run-cycles*|*/dom-harness/run-level*|*/dom-harness/mutate-cycles*|*/dom-harness/mutate-level*) echo H10 ;;
    */dom-harness/run-c4*|*/dom-harness/run-cityux*|*/dom-harness/run-hud-empire*|*/dom-harness/mutate-c4*|*/dom-harness/mutate-cityux*|*/dom-harness/mutate-hud-empire*) echo H11 ;;
    */dom-harness/run-*|*/dom-harness/mutate-*) echo H20 ;;
    */dom-harness/plural*|*/dom-harness/measure*|*/dom-harness/select*) echo H12 ;;
    */dom-harness/repin*|*/dom-harness/k-*|*/dom-harness/k.*) echo H21 ;;
    */dom-harness/*) echo H22 ;;
    # ---- src-tauri/frontend-v2/tools, other than dom-harness (T) ----
    */frontend-v2/tools/i18n-plural-odmiana.test.mjs) echo T05 ;;
    */frontend-v2/tools/i18n-*|*/frontend-v2/tools/k-odstepstwa*) echo T01 ;;
    */frontend-v2/tools/verify-repin-ui3*) echo T02 ;;
    */frontend-v2/tools/verify-repin-*|*/frontend-v2/tools/repin-ui2-overlay*|*/frontend-v2/tools/selftest-verify-repin*|*/frontend-v2/tools/verify-pin-copies*) echo T03 ;;
    */frontend-v2/tools/*) echo T04 ;;
    # ---- src-tauri/frontend-v2/src/ui (U) ----
    */frontend-v2/src/ui/cityPanel/k01*) echo U01 ;;
    */frontend-v2/src/ui/cityPanel/k0[234]*) echo U02 ;;
    */frontend-v2/src/ui/cityPanel/k05*) echo U03 ;;
    */frontend-v2/src/ui/cityPanel/k0[67]*) echo U04 ;;
    */frontend-v2/src/ui/cityPanel/*) echo U05 ;;
    */frontend-v2/src/ui/entityCards/renderer*) echo U06 ;;
    */frontend-v2/src/ui/entityCards/*Adapter*) echo U07 ;;
    */frontend-v2/src/ui/entityCards/*) echo U08 ;;
    */frontend-v2/src/ui/empireDetailPanel*) echo U09 ;;
    */frontend-v2/src/ui/empireDetail*) echo U10 ;;
    */frontend-v2/src/ui/diplomacyTradeBasket*) echo U11 ;;
    */frontend-v2/src/ui/diplomacyAudience*) echo U12 ;;
    */frontend-v2/src/ui/diplo*|*/frontend-v2/src/ui/diplomacy*|*/frontend-v2/src/ui/interHuman*|*/frontend-v2/src/ui/rivals*) echo U13 ;;
    */frontend-v2/src/ui/hud*|*/frontend-v2/src/ui/hudChip*) echo U14 ;;
    */frontend-v2/src/ui/sidePanel*|*/frontend-v2/src/ui/sideListHud*) echo U15 ;;
    */frontend-v2/src/ui/hex*|*/frontend-v2/src/ui/hover*|*/frontend-v2/src/ui/contextPanel*|*/frontend-v2/src/ui/building*|*/frontend-v2/src/ui/cityUxFrame*|*/frontend-v2/src/ui/escape*) echo U16 ;;
    */frontend-v2/src/ui/army*|*/frontend-v2/src/ui/cityListHud*|*/frontend-v2/src/ui/cityForeignPick*|*/frontend-v2/src/ui/cityAttackChoice*|*/frontend-v2/src/ui/cityUnitPick*|*/frontend-v2/src/ui/orderPanel*) echo U17 ;;
    */frontend-v2/src/ui/unit*|*/frontend-v2/src/ui/mapUnit*|*/frontend-v2/src/ui/improvementBuildConfirm*) echo U18 ;;
    */frontend-v2/src/ui/minimap*|*/frontend-v2/src/ui/bottomBar*|*/frontend-v2/src/ui/mapToolbar*|*/frontend-v2/src/ui/powerOverlay*|*/frontend-v2/src/ui/empireOverlay*|*/frontend-v2/src/ui/leaderBanners*|*/frontend-v2/src/ui/mapLoading*|*/frontend-v2/src/ui/buildMode*|*/frontend-v2/src/ui/buildStamp*) echo U19 ;;
    */frontend-v2/src/ui/tech*|*/frontend-v2/src/ui/naukaLabel*) echo U20 ;;
    */frontend-v2/src/ui/science*|*/frontend-v2/src/ui/wikiHub*) echo U21 ;;
    */frontend-v2/src/ui/newGame*|*/frontend-v2/src/ui/aiCivPicker*|*/frontend-v2/src/ui/hotSeat*|*/frontend-v2/src/ui/mainMenu*|*/frontend-v2/src/ui/portNewGame*) echo U22 ;;
    */frontend-v2/src/ui/saveLoad*|*/frontend-v2/src/ui/gamePauseMenu*|*/frontend-v2/src/ui/end*|*/frontend-v2/src/ui/victory*|*/frontend-v2/src/ui/foundFirstCity*) echo U23 ;;
    */frontend-v2/src/ui/preBattle*|*/frontend-v2/src/ui/postBattle*|*/frontend-v2/src/ui/battleHudTheme*|*/frontend-v2/src/ui/cityCapture*|*/frontend-v2/src/ui/civElim*|*/frontend-v2/src/ui/triumph*|*/frontend-v2/src/ui/wonderCompleted*|*/frontend-v2/src/ui/turnTransition*|*/frontend-v2/src/ui/siege*) echo U24 ;;
    */frontend-v2/src/ui/format*|*/frontend-v2/src/ui/i18nValues*|*/frontend-v2/src/ui/treasury*|*/frontend-v2/src/ui/plural*|*/frontend-v2/src/ui/power-labels*|*/frontend-v2/src/ui/engineTextKeys*|*/frontend-v2/src/ui/markdown*|*/frontend-v2/src/ui/dataText*|*/frontend-v2/src/ui/resourceColors*|*/frontend-v2/src/ui/leaderPortraits*|*/frontend-v2/src/ui/kolorHex*|*/frontend-v2/src/ui/brand*|*/frontend-v2/src/ui/iconRegistry*|*/frontend-v2/src/ui/civBrandDisplay*|*/frontend-v2/src/ui/uiParams*|*/frontend-v2/src/ui/perfReport*|*/frontend-v2/src/ui/sceneTiming*|*/frontend-v2/src/ui/viewErrors*|*/frontend-v2/src/ui/cityPanelUxBridge*|*/frontend-v2/src/ui/port*|*/frontend-v2/src/ui/hexTile*) echo U25 ;;
    */frontend-v2/src/ui/empire*) echo U26 ;;
    */frontend-v2/src/ui/*) echo U27 ;;
    # ---- src-tauri/frontend-v2/src, outside ui (S) ----
    */frontend-v2/src/controller/*.test.mjs|*/frontend-v2/src/controller/*.fixture.mjs) echo S01 ;;
    */frontend-v2/src/controller/cityPanel*|*/frontend-v2/src/controller/cityIdAdapter*|*/frontend-v2/src/controller/k0*Wiring*) echo S02 ;;
    */frontend-v2/src/controller/turnEvents*|*/frontend-v2/src/controller/diploList*|*/frontend-v2/src/controller/diplomacyQueries*|*/frontend-v2/src/controller/empireQueries*|*/frontend-v2/src/controller/entityCardRules*|*/frontend-v2/src/controller/fieldPower*|*/frontend-v2/src/controller/hex*|*/frontend-v2/src/controller/foundFirstCity*|*/frontend-v2/src/controller/unitCard*|*/frontend-v2/src/controller/unitThumbnails*) echo S04 ;;
    */frontend-v2/src/controller/*) echo S03 ;;
    */frontend-v2/src/viewmodel/*|*/frontend-v2/src/rendering/*) echo S05 ;;
    */frontend-v2/src/main*|*/frontend-v2/src/viewRefresh*|*/frontend-v2/src/newGameWizard*) echo S06 ;;
    */frontend-v2/src/*) echo S07 ;;
    # ---- rust-port/view-model, tools/, .github/, rest (V, K, R) ----
    rust-port/view-model/*) echo V01 ;;
    tools/*) echo K01 ;;
    .github/*) echo G01 ;;
    *) echo R01 ;;
  esac
}

: > "$tmp/partie.tsv"
while IFS= read -r line; do
  file="${line%%:*}"
  kind="${line#*, }"; kind="${kind%%,*}"
  printf '%s\t%s\t%s\n' "$(batch_of "$file")" "$kind" "$file" >> "$tmp/partie.tsv"
done < "$tmp/d5.txt"

echo "D5 hits total: $(wc -l < "$tmp/d5.txt")"
echo
echo "Batch  hits  files  dominant kinds (kind: hits)"
cut -f1 "$tmp/partie.tsv" | sort | uniq -c | while read -r n b; do
  pl="$(awk -F'\t' -v b="$b" '$1==b {print $3}' "$tmp/partie.tsv" | sort -u | wc -l)"
  top="$(awk -F'\t' -v b="$b" '$1==b {c[$2]++} END{for(k in c) printf "%s\t%d\n", k, c[k]}' "$tmp/partie.tsv" | sort -t"$(printf '\t')" -k2,2nr | awk -F'\t' '{printf "%s: %s; ", $1, $2}')"
  printf '%-6s %5d %6d  %s\n' "$b" "$n" "$pl" "$top"
done
echo
echo "Kind x batch table"
batches="$(cut -f1 "$tmp/partie.tsv" | sort -u | tr '\n' ' ')"
kinds="$(cut -f2 "$tmp/partie.tsv" | sort -u | tr '\n' '|')"
awk -F'\t' -v bl="$batches" -v kl="$kinds" '{c[$2"|"$1]++} END{
  n=split(bl, bs, " "); printf "%-26s", "kind";
  for (i=1;i<=n;i++) printf "%6s", bs[i]; print "";
  m=split(kl, ks, "|");
  for (r=1;r<=m;r++) { if (ks[r]=="") continue; printf "%-26s", ks[r]; for (i=1;i<=n;i++) printf "%6d", c[ks[r]"|"bs[i]]+0; print "" }
}' "$tmp/partie.tsv"
