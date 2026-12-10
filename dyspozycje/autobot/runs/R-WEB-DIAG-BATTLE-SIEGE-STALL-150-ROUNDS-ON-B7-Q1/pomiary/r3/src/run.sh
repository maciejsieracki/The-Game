#!/bin/bash
# usage: [ROOT=/home/user/vb-siege-r3] run.sh <label> <mut> <extra-query> <seeds...>  (siege=1 skip max)
L=$1; MUT=$2; EXTRA=$3; shift 3
ROOT=${ROOT:-/home/user/vb-siege-r3}
cd /home/user/vb-siege-r3
node drive-r3.cjs $ROOT/gra "$L" r3-siege-entry.html "mode=skip&siege=1&atkhp=1&defhp=0.04&trfrom=99999&mut=$MUT&$EXTRA" /home/user/vb-siege-r3/out "$@" 2>&1 | node /home/user/vb-siege-r3/fmt.js
