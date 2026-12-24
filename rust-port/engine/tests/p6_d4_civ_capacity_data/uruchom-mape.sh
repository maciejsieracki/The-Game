#!/usr/bin/env bash
# Pomiar jednej mapy (jeden seed, jeden udzial lądu, jeden marker) w osobnym procesie.
# Uzycie: uruchom-mape.sh <rozmiar_klucz> <typ> <land> <seed> <marker> <limit_s>
# Wymaga: BIN (plik wykonywalny testu p6_d4_civ_capacity, --release), LOG (plik dziennika).
# Wynik: <RUN>/mapy/<rozmiar>-<typ>-L<land>-s<seed>-g<marker>.csv oraz dopisanie wierszy do
# <RUN>/<rozmiar>-<typ>.csv (pod flock). Pominiecie, gdy plik mapy juz istnieje (wznawianie).
# Przerwanie: timeout -s KILL po wlasnym PID procesu (limit_s + 120 s to zapas bezpieczenstwa).
set -u
size="$1"; typ="$2"; land="$3"; seed="$4"; marker="$5"; limit="$6"
DATA_DIR="$(cd "$(dirname "$0")" && pwd)"
RUN="${D4_RUN_DIR:-$DATA_DIR}"
mkdir -p "$RUN/mapy"
map_file="$RUN/mapy/${size}-${typ}-L${land}-s${seed}-g${marker}.csv"
tmp_file="${map_file}.tmp"
raw_file="$RUN/${size}-${typ}.csv"
[ -s "$map_file" ] && exit 0
rm -f "$tmp_file"
timeout -s KILL $((limit + 120)) env D4_SIZE="$size" D4_TYP="$typ" D4_LANDS="$land" \
  D4_SEED_FROM="$seed" D4_SEEDS=1 D4_MARKER="$marker" D4_LIMIT_S="$limit" D4_OUT="$tmp_file" \
  "$BIN" --exact d4_capacity_measure --ignored --nocapture --test-threads=1 >>"$LOG" 2>&1
rc=$?
if [ -s "$tmp_file" ]; then
  mv "$tmp_file" "$map_file"
  (
    flock 9
    if [ ! -s "$raw_file" ]; then head -1 "$map_file" > "$raw_file"; fi
    # Wiersze LIMIT_CZASU tez trafiaja do pliku surowego (agregat je wyklucza i liczy osobno).
    tail -n +2 "$map_file" >> "$raw_file"
  ) 9>"$RUN/.lock"
  echo "OK rc=$rc ${size} ${typ} L${land} s${seed} g${marker}"
else
  rm -f "$tmp_file"
  echo "BEZ_WYNIKU rc=$rc ${size} ${typ} L${land} s${seed} g${marker}" | tee -a "$LOG"
fi
