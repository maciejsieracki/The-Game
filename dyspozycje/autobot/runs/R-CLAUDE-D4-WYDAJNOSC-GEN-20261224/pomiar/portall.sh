cd /tmp/claude-0/s/130721666475/scratchpad/wydajnosc-run
for f in cases/phase-*.json; do n=$(basename $f .json); n=${n#phase-}
[ -s out/port-plain-$n.txt ] || ./gm-port $f 2 > out/port-plain-$n.txt
[ -s out/port-phase-$n.txt ] || ./gm-instr $f 2 > out/port-phase-$n.txt
grep -q "count x" out/port-count-$n.txt 2>/dev/null && grep -q x.aStarTarget_found out/port-count-$n.txt || WCNT=1 ./gm-instr $f 2 > out/port-count-$n.txt
[ -s out/port-proto-$n.txt ] || PROTO=1 ./gm-instr $f 2 > out/port-proto-$n.txt
done
