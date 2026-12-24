#!/bin/bash
# Pomiar proby b) (D2-58). Uzycie: pomiar.sh PROGRAM XTOOLS KATALOG_WYNIKU
# Uruchamia wlasny Xvfb na wolnym numerze i konczy tylko wlasne procesy.
APP=$1; XT=$2; OUT=$3; mkdir -p "$OUT"; N=${NUMER:-77}; export DISPLAY=:$N
export WEBKIT_DISABLE_DMABUF_RENDERER=1 NO_AT_BRIDGE=1 GDK_BACKEND=x11 XDG_RUNTIME_DIR=${XDG_RUNTIME_DIR:-$OUT}
unset WAYLAND_DISPLAY
Xvfb :$N -screen 0 1300x760x24 -nolisten tcp >"$OUT/xvfb.log" 2>&1 & XV=$!
trap 'kill $AP $CP $XV 2>/dev/null' EXIT; sleep 1.5
start(){ # nazwa, zmienne...
  LOG="$OUT/$1.log"; shift; rm -f "$OUT/in"; mkfifo "$OUT/in"; env "$@" "$APP" <"$OUT/in" >"$LOG" 2>&1 & AP=$!; exec 9>"$OUT/in"
  for i in $(seq 60); do sleep .25; [ "$(grep -c 'ready' "$LOG")" -ge 2 ] && grep -q WGPU "$LOG" && break; done; sleep 1.5; }
stop(){ echo quit >&9; exec 9>&-; for i in 1 2 3 4 5 6 7 8; do kill -0 $AP 2>/dev/null || break; sleep .25; done; kill $AP 2>/dev/null; wait $AP 2>/dev/null; }
kolory(){ # tlo pod przezroczysta czescia (600,300 okna), sam panel, polprzezroczysty prostokat
  for c in "204 0 0" "0 153 0" "0 0 204"; do echo "color $c" >&9; sleep .5
   echo "  3D=$c | przez przezroczysta czesc=$("$XT/xt" px 650 200) | panel=$("$XT/xt" px 200 330) | bialy 50% nad 3D=$("$XT/xt" px 450 130) | znacznik panelu=$("$XT/xt" px 119 260)"; done; }
zrzut(){ "$XT/xt" grab "$OUT/t.ppm"; convert "$OUT/t.ppm" -strip "$OUT/$1.png"; rm "$OUT/t.ppm"; }
hits(){ sleep .4; grep HIT "$LOG" | grep -v ready | tail -n +$((H+1)); H=$(grep HIT "$LOG" | grep -vc ready); }
klik(){ H=$(grep HIT "$LOG" | grep -vc ready); echo "  klik w przycisk panelu (150,338):"; "$XT/xt" click 150 338; hits; echo "  klik poza panelem (650,200):"; "$XT/xt" click 650 200; hits; echo "  kolko nad panelem i nad mapa:"; "$XT/xt" wheel 200 260; "$XT/xt" wheel 650 200; hits; echo "  przeciagniecie z mapy na panel:"; "$XT/xt" pull 650 200 200 300; hits; "$XT/xt" getfocus; }
widok(){ echo "== $1"; kolory; klik; zrzut "$1"; }

echo "##### BEZ KOMPOZYTORA, BEZ MENEDZERA OKIEN"
start a-bez-alfa PROBE_SHAPE=none; grep WGPU "$LOG"; "$XT/xt" geom PROBA-map3d; "$XT/xt" geom PROBA-panels; widok b1-bez-kompozytora-alfa; stop
start a-ksztalt PROBE_SHAPE=bounding; widok b2-bez-kompozytora-ksztalt
echo "== klawisz: fokus X na map3d, potem na panels"; H=$(grep HIT "$LOG" | grep -vc ready)
"$XT/xt" focus PROBA-map3d; sleep .3; "$XT/xt" key p; hits; "$XT/xt" click 150 338; sleep .3; "$XT/xt" getfocus; "$XT/xt" key v; hits
echo "== synchronizacja (bez kompozytora, ksztalt)"; echo "color 0 0 204" >&9
"$XT/xt" jumps 40; "$XT/xt" drag 90 4; "$XT/xt" drag 60 12; "$XT/xt" rjumps 30; "$XT/xt" rdrag 60 6
"$XT/xt" move PROBA-map3d 100 80; "$XT/xt" resize PROBA-map3d 900 600; sleep .6
echo "== kolejnosc okien"; echo "color 204 0 0" >&9; sleep .3
"$XT/xt" cover 90 180 300 300 5 & CV=$!; sleep .7; echo "  obce okno na wierzchu: panel=$("$XT/xt" px 200 330) (00aa00 = zasloniety)"
"$XT/xt" raise PROBA-map3d; sleep .5; echo "  map3d podniesione: panel=$("$XT/xt" px 200 330) (cc0000 = panel pod obrazem 3D)"
"$XT/xt" raise PROBA-panels; sleep .5; echo "  panels podniesione: panel=$("$XT/xt" px 200 330)"; wait $CV 2>/dev/null
echo "== minimalizacja i ukrycie"; echo state >&9; echo minimize >&9; sleep .6; echo state >&9; "$XT/xt" geom PROBA-panels
echo hide >&9; sleep .6; echo state >&9; sleep .2; echo "  map3d ukryte (hide): panel=$("$XT/xt" px 200 330) (000000 = brak)"; "$XT/xt" geom PROBA-map3d; "$XT/xt" geom PROBA-panels; sleep .3; grep STATE "$LOG"; stop
start a-wejscie PROBE_SHAPE=input; echo "== obszar wejscia (tylko XShape input)"; klik; stop
start a-ignoruj PROBE_IGNORE=1 PROBE_SHAPE=none; echo "== set_ignore_cursor_events(true)"; grep IGNORE "$LOG"; klik; stop
start a-dpi GDK_SCALE=2 PROBE_SHAPE=bounding; echo "== GDK_SCALE=2 (okno 900x600 logicznie = 1800x1200, ekran 1300x760)"; grep ready "$LOG"; "$XT/xt" geom PROBA-map3d; "$XT/xt" geom PROBA-panels; zrzut b5-dpi2; stop

echo "##### Z KOMPOZYTOREM (wlasny kompozytor.c, bez menedzera okien)"
"$XT/kompozytor" & CP=$!; sleep .7
start k-alfa PROBE_SHAPE=none; widok b3-kompozytor-alfa; stop
start k-wejscie PROBE_SHAPE=input; widok b4-kompozytor-alfa-wejscie
echo "== synchronizacja (kompozytor, alfa)"; echo "color 0 0 204" >&9
"$XT/xt" jumps 40; "$XT/xt" drag 90 4; "$XT/xt" drag 60 12; "$XT/xt" rjumps 30; "$XT/xt" rdrag 60 6; echo frames >&9; sleep .3; grep FRAMES "$LOG"; stop
rm -f "$OUT/in"
