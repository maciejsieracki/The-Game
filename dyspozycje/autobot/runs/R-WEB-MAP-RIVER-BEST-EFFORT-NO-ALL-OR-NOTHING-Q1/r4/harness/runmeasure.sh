#!/bin/bash
S=/tmp/claude-0/s/280692961569/scratchpad/rv
ES=/home/user/The-Game/.claude/worktrees/wf_99f20bd3-7a8-1/gra/node_modules/esbuild
cd $S
mkdir -p res
rm -f res/std-*.jsonl res/mal-*.jsonl res/lm-*.jsonl
echo "start $(date +%T) load $(cut -d' ' -f1-3 /proc/loadavg)" > res/progress.txt
for v in v032 v3f5 v4; do
  ESBUILD_PATH=$ES SIZE=Standardowy node rv-measure3.cjs $S/$v/gra $S/res/std-$v.jsonl 42,7,123 kontynenty,wyspy,pangea high > res/log-std-$v.txt 2>&1
  echo "std-$v done $(date +%T) load $(cut -d' ' -f1-3 /proc/loadavg)" >> res/progress.txt
done
for v in v032 v4; do
  ESBUILD_PATH=$ES SIZE=Standardowy node rv-measure3.cjs $S/$v/gra $S/res/lm-$v.jsonl 42 kontynenty,wyspy,pangea low,medium > res/log-lm-$v.txt 2>&1
  echo "lm-$v done $(date +%T)" >> res/progress.txt
done
for v in v032 v4; do
  ESBUILD_PATH=$ES SIZE=Mały node rv-measure3.cjs $S/$v/gra $S/res/mal-$v.jsonl 42,7,123 kontynenty,wyspy,pangea high > res/log-mal-$v.txt 2>&1
  echo "mal-$v done $(date +%T)" >> res/progress.txt
done
echo ALLDONE >> res/progress.txt
