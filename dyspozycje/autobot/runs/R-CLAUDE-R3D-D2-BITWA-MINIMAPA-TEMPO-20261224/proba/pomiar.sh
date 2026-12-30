#!/bin/bash
# Pomiar proby D2-52B. Uzycie: pomiar.sh KATALOG_BIN (z zbuduj.sh) KATALOG_WYNIKU
# Wlasny Xvfb na wolnym numerze; konczy tylko wlasne procesy. Okno map3d: (100,80) 900x600, bez menedzera okien.
# Panel minimapy na ekranie: (748,502) 236x162; canvas (753,547) 226x112; przyciski: pauza (818,525), - (850,525), + (882,525).
B=$(cd "$1" && pwd); mkdir -p "$2"; OUT=$(cd "$2" && pwd); N=${NUMER:-83}; export DISPLAY=:$N; TU=$(cd "$(dirname "$0")" && pwd)
export WEBKIT_DISABLE_DMABUF_RENDERER=1 NO_AT_BRIDGE=1 GDK_BACKEND=x11 XDG_RUNTIME_DIR=${XDG_RUNTIME_DIR:-$OUT}; unset WAYLAND_DISPLAY
Xvfb :$N -screen 0 1300x760x24 -nolisten tcp >"$OUT/xvfb.log" 2>&1 & XV=$!
trap 'kill $AP $CP $XV 2>/dev/null' EXIT; sleep 1.5
XT=$B/xt; DANE=$TU/../../../../../src-tauri/src/gpu3d/testdata
# Stan prawdziwego szturmu: panele i minimapa z danych testow.
PAN=$(node -e '
const d = process.argv[1]; const m = require(d + "/battle-minimap.json").storms[0]; const h = require(d + "/battle-panels.json").scenes[0];
const s = m.moments[20].web;
console.log(JSON.stringify({ siege: h.web[1], battle: 1, tempo: { paused: false, speedIdx: 0, speedMax: 9, speedMul: 1 },
  field: { cols: 68, rows: 156, terrain: m.terrain }, units: s.units, viewport: s.viewport }));' "$DANE")
do_(){ echo "$1" >&9; sleep "${2:-.7}"; }
start(){ LOG="$OUT/$1.log"; shift; rm -f "$OUT/in"; mkfifo "$OUT/in"; env "$@" "$B/proba-warstwa" <"$OUT/in" >"$LOG" 2>&1 & AP=$!; exec 9>"$OUT/in"
  for i in $(seq 60); do sleep .25; grep -q WGPU "$LOG" && break; done; sleep 1.5; }
stop(){ echo quit >&9; exec 9>&-; for i in $(seq 12); do kill -0 $AP 2>/dev/null || break; sleep .25; done; kill $AP 2>/dev/null; wait $AP 2>/dev/null; }
zrzut(){ "$XT" grab "$OUT/t.ppm"; convert "$OUT/t.ppm" -strip -colors 128 "$OUT/$1.png"; rm "$OUT/t.ppm"; }
C='HIT|WEJSCIE|FOCUS'; H=0
hits(){ sleep .4; grep -E "$C" "$LOG" | tail -n +$((H+1)) | sed 's/^[0-9.]* /    /' | awk -v n="${1:-99}" '{l[NR]=$0} END{ if (NR<=n) for(i=1;i<=NR;i++) print l[i]; else { for(i=1;i<=n/2;i++) print l[i]; print "    ... (" NR-n " wierszy)"; for(i=NR-n/2+1;i<=NR;i++) print l[i] } if (!NR) print "    (nic)" }'; H=$(grep -cE "$C" "$LOG"); }
czas(){ for p in $AP $(pgrep -P $AP) ; do awk '{print $14+$15}' /proc/$p/stat; done | paste -sd+ | bc; }
proba(){
  do_ "panele $PAN" 3; zrzut "$1"; "$XT" focus PROBA-map3d; H=$(grep -cE "$C" "$LOG")
  echo "  klik na minimapie, srodek (866,603):"; "$XT" click 866 603; hits
  "$XT" getfocus; echo "  klawisz v po kliku na minimapie:"; "$XT" key v; hits
  echo "  przeciagniecie na minimapie (866,603)-(900,590):"; "$XT" pull 866 603 900 590; hits 6
  echo "  przeciagniecie z minimapy poza panel, na pole (866,603)-(400,300):"; "$XT" pull 866 603 400 300; hits 6
  echo "  ruch i klik na polu po tym przeciagnieciu (500,500):"; "$XT" click 500 500; hits
  echo "  przeciagniecie z pola przez minimape (500,500)-(866,603):"; "$XT" pull 500 500 866 603; hits 6
  echo "  pauza (818,525):"; "$XT" click 818 525; hits; echo "  minus (850,525):"; "$XT" click 850 525; hits; echo "  plus (882,525):"; "$XT" click 882 525; hits
  echo "  AUTO (959,525):"; "$XT" click 959 525; hits
  echo "  kolko nad minimapa:"; "$XT" wheel 866 603; hits; echo "  kolko tuz obok panelu (740,603):"; "$XT" wheel 740 603; hits
  echo "  klik tuz obok panelu (746,600):"; "$XT" click 746 600; hits; echo "  klik w bierny panel sil (780,250):"; "$XT" click 780 250; hits
  echo "  klawisz p na koniec:"; "$XT" key p; hits; }

echo "##### BEZ KOMPOZYTORA"; start bez-kompozytora; proba bez-kompozytora
echo "== nowe polecenia: strona paneli probuje wydac zakazane"; do_ wlamanie 1.5; hits; zrzut proba-wlamania
echo "== koniec bitwy: klik w miejsce minimapy"; do_ koniec; "$XT" click 866 603; hits; stop
echo "##### Z KOMPOZYTOREM"; "$B/kompozytor" >/dev/null & CP=$!; sleep .7; start kompozytor; proba kompozytor
echo "== koszt: 600 klatek ze zmiana, potem 10 s bez zmian (jednostka: 1/100 s procesora aplikacji i procesow strony)"
a=$(czas); do_ "klatki 600" 12; b=$(czas); echo "  ze zmiana: $((b-a)) na ok. 12 s"; a=$(czas); sleep 12; b=$(czas); echo "  bez zmian: $((b-a)) na 12 s"; grep -o "KLATKI.*" "$LOG" | sed 's/^/  /'
echo "== minimapa zyje po 600 klatkach"; H=$(grep -cE "$C" "$LOG"); "$XT" click 818 525; hits; stop; kill $CP; wait $CP 2>/dev/null
echo "##### DPI 2"; start dpi GDK_SCALE=2; "$XT" resize PROBA-map3d 1200 680; "$XT" move PROBA-map3d 40 40; do_ "panele $PAN" 3; zrzut dpi2; H=$(grep -cE "$C" "$LOG")
echo "  klik w srodek minimapy (panel w CSS: (348,162) 236x162; srodek canvasa (466,263) = ekran (972,566)):"; "$XT" click 972 566; hits; echo "  klik obok:"; "$XT" click 700 300; hits; stop
rm -f "$OUT/in"
