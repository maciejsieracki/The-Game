#!/bin/bash
# Sekwencja pasow P1: baza, potem kandydat (ziarno 4242). Wymaga BASE_GRA_DIR i CAND_GRA_DIR
# (gra/ kazdego commita) oraz GRA/PW/CHROME_PATH wg lane-r4.sh; bundle: BASE_DIST/CAND_DIST.
H="$(cd "$(dirname "$0")" && pwd)"
GRA_DIR="${BASE_GRA_DIR:?ustaw BASE_GRA_DIR}" bash "$H/lane-r4.sh" base "${BASE_DIST:-/home/user/vb-base}" 4242
GRA_DIR="${CAND_GRA_DIR:?ustaw CAND_GRA_DIR}" bash "$H/lane-r4.sh" cand "${CAND_DIST:-/home/user/vb-cand}" 4242
