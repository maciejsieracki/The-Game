#!/bin/bash
# Pomiar proby D2-52A. Uzycie: pomiar.sh KATALOG_BIN (z zbuduj.sh) KATALOG_WYNIKU
# Wlasny Xvfb na wolnym numerze; konczy tylko wlasne procesy. Okno map3d: (100,80) 900x600, bez menedzera okien.
B=$(cd "$1" && pwd); mkdir -p "$2"; OUT=$(cd "$2" && pwd); N=${NUMER:-79}; export DISPLAY=:$N
export WEBKIT_DISABLE_DMABUF_RENDERER=1 NO_AT_BRIDGE=1 GDK_BACKEND=x11 XDG_RUNTIME_DIR=${XDG_RUNTIME_DIR:-$OUT}; unset WAYLAND_DISPLAY
Xvfb :$N -screen 0 1300x760x24 -nolisten tcp >"$OUT/xvfb.log" 2>&1 & XV=$!
trap 'kill $AP $CP $XV 2>/dev/null' EXIT; sleep 1.5
P="Civ The Game - battle panels"; XT=$B/xt
HUD='{"cityName":"Twierdza","turn":30,"wallIntegrityPct":73,"wallDeltaPerTurn":0,"wallState":"segmentDamaged","catapults":2,"rams":1,"infantry":6,"garrison":5,"gateOpen":false}'
do_(){ echo "$1" >&9; sleep "${2:-.7}"; }
start(){ LOG="$OUT/$1.log"; shift; rm -f "$OUT/in"; mkfifo "$OUT/in"; env "$@" "$B/proba-warstwa" <"$OUT/in" >"$LOG" 2>&1 & AP=$!; exec 9>"$OUT/in"
  for i in $(seq 60); do sleep .25; grep -q WGPU "$LOG" && break; done; sleep 1.5; }
stop(){ echo quit >&9; exec 9>&-; for i in $(seq 12); do kill -0 $AP 2>/dev/null || break; sleep .25; done; kill $AP 2>/dev/null; wait $AP 2>/dev/null; }
zrzut(){ "$XT" grab "$OUT/t.ppm"; convert "$OUT/t.ppm" -strip "$OUT/$1.png"; rm "$OUT/t.ppm"; }
hits(){ sleep .4; grep HIT "$LOG" | tail -n +$((H+1)) | sed 's/^[0-9.]* /    /'; H=$(grep -c HIT "$LOG"); }
okna(){ do_ okna .3; grep "OKNO" "$LOG" | tail -3 | sed -E 's/^[0-9.]* /    /; s/Physical[A-Za-z]* //g; s/Some\(([^()]*)\)/\1/g' | sort; }
piksele(){ echo "  $1: panel lewy (240,300)=$("$XT" px 240 300) prawy (890,290)=$("$XT" px 890 290) obraz 3D (500,500)=$("$XT" px 500 500)"; }
geom(){ "$XT" geom PROBA-map3d; "$XT" geom "$P"; }
widok(){ # nazwa zrzutu
  do_ "color 204 0 0"; piksele "3D czerwone"; do_ "color 0 0 204"; piksele "3D niebieskie"; geom; zrzut "$1"
  H=$(grep -c HIT "$LOG"); echo "  klik w lewy panel (240,300):"; "$XT" click 240 300; hits; echo "  klik obok (500,500):"; "$XT" click 500 500; hits
  echo "  kolko nad panelem:"; "$XT" wheel 240 300; hits; echo "  przeciagniecie z mapy przez panel:"; "$XT" pull 500 500 240 300; hits | sed -n '1p;$p'
  "$XT" focus PROBA-map3d; sleep .3; "$XT" click 240 300; hits >/dev/null; "$XT" getfocus; echo "  klawisz v po kliku w panel:"; "$XT" key v; hits; }

echo "##### BEZ KOMPOZYTORA"; start bez-kompozytora
echo "== przed bitwa"; okna
echo "== pierwsza bitwa"; t=$(date +%s%N); do_ "panele $HUD" 0; for i in $(seq 200); do [ "$("$XT" px 240 300)" = cc0000 ] || break; sleep .02; done
echo "  okno utworzone i widoczne po $(( ($(date +%s%N)-t)/1000000 )) ms"; sleep 1; okna; widok bez-kompozytora
echo "== map3d przesuniete i zmniejszone"; "$XT" move PROBA-map3d 160 40; "$XT" resize PROBA-map3d 760 560; sleep 1; geom; zrzut po-przesunieciu; "$XT" move PROBA-map3d 100 80; "$XT" resize PROBA-map3d 900 600; sleep 1
echo "== jezyk en"; do_ "jezyk en"; zrzut jezyk-en; do_ "jezyk pl"
echo "== map3d ukryte"; do_ hide 1; okna; piksele ukryte
echo "== nowy stan przy ukrytym map3d"; do_ "panele $HUD"; okna; piksele ukryte
echo "== map3d pokazane"; do_ show 1.5; okna; piksele pokazane
echo "== map3d zminimalizowane (stan okna ustawiony zamiast menedzera okien) i przywrocone"; "$B/stan" 1; sleep .7; okna; piksele zminimalizowane; "$B/stan" 0; sleep 1; okna; piksele przywrocone
echo "== koniec bitwy"; do_ koniec; okna; piksele koniec
echo "== druga bitwa"; do_ "panele $HUD" 1; okna; piksele druga
echo "== strona paneli probuje wydac polecenia aplikacji i zdarzenia; panel z pointer-events:auto"; H=$(grep -c HIT "$LOG"); do_ wlamanie 1; hits; do_ tytul 1; zrzut proba-wlamania
echo "  klik w panel, ktory bierze mysz (500,120):"; "$XT" click 500 120; hits; echo "  klik obok niego (500,170):"; "$XT" click 500 170; hits
echo "== zamkniecie okna main przy panelach na ekranie"; do_ zamknij-main 2; grep -o "EXIT.*" "$LOG"; kill -0 $AP 2>/dev/null && echo "  PROCES ZYJE" || echo "  proces zakonczony"
exec 9>&-; wait $AP 2>/dev/null; echo "  ostrzezenia:"; grep -v HIT "$LOG" | grep -iE "gpu3d|panic|assert|warn" | sort | uniq -c

echo "##### Z KOMPOZYTOREM"; "$B/kompozytor" >/dev/null & CP=$!; sleep .7; start kompozytor
do_ "panele $HUD" 3; okna; widok kompozytor
echo "== map3d ukryte"; do_ hide 1; okna; piksele ukryte; do_ show 1.5; piksele pokazane
echo "== kompozytor znika w trakcie bitwy"; kill $CP; wait $CP 2>/dev/null; sleep 1.5; piksele "bez kompozytora"
for i in $(seq 20); do do_ "panele ${HUD/73/$((50+i))}" .1; done; echo "  koszt wyslania zmiany (watek renderera):"; grep UPDATE "$LOG" | sort -t' ' -k3 -n | sed 's/^[0-9.]* /  /'; stop

echo "##### DPI 2"; start dpi GDK_SCALE=2; "$XT" resize PROBA-map3d 1200 680; "$XT" move PROBA-map3d 40 40; do_ "panele $HUD" 3; geom; zrzut dpi2; stop

echo "##### OKNA NIE DA SIE UTWORZYC"; start zajete ZAJETE=1; do_ "panele $HUD" 1; do_ "panele $HUD"; do_ koniec; do_ "panele $HUD"
grep "gpu3d:" "$LOG" | sort | uniq -c; H=$(grep -c HIT "$LOG"); echo "  klik w map3d dziala dalej:"; "$XT" click 240 300; hits; stop
rm -f "$OUT/in"
