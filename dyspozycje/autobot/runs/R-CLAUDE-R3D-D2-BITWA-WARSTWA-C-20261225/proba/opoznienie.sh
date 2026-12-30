#!/bin/bash
# Opoznienie warstwy paneli za obrazem 3D: prawdziwy gpu3d/panel_window.rs i zbudowana strona, proba z wezla A (D2-52A).
# Uzycie: opoznienie.sh KATALOG_ROBOCZY KATALOG_DIST BLOKADA_CARGO. Pisze tylko w KATALOG_ROBOCZY; wlasny Xvfb.
# Klatka proby jak w grze: najpierw stan paneli, potem rysowanie i pokazanie. Kamera liczb rusza sie w kazdej klatce,
# 10 liczb zyje, co 20 klatek zmienia sie naraz kolor 3D i pauza.
set -e
TU=$(cd "$(dirname "$0")" && pwd); REPO=$(cd "$TU/../../../../.." && pwd); A="$TU/../../R-CLAUDE-R3D-D2-BITWA-WARSTWA-A-20261224/proba"
K=$(mkdir -p "$1" && cd "$1" && pwd); DIST=$(cd "$2" && pwd); LOCK=$3; S=$K/src/okno
export CARGO_INCREMENTAL=0 CARGO_PROFILE_DEV_DEBUG=0 CARGO_TARGET_DIR=$K/target
if [ ! -x "$K/bin/proba-warstwa" ]; then
rm -rf "$K/src"; mkdir -p "$S/icons" "$S/capabilities" "$K/bin"; cp -r "$A"/{src,build.rs,tauri.conf.json} "$S/"
cp "$A/proba-Cargo.toml" "$S/Cargo.toml"; cp "$REPO/src-tauri/Cargo.lock" "$S/"; cp "$REPO/src-tauri/capabilities/"{battle-panels,map3d}.json "$S/capabilities/"
cp -r "$DIST" "$S/ui"; echo '<!doctype html><title>pusta</title>' > "$S/ui/pusta.html"; convert -size 64x64 xc:'#224466' PNG32:"$S/icons/icon.png"
python3 -I - "$S/src/main.rs" "$REPO" <<'P'
import sys
f, repo = sys.argv[1:]; s = open(f).read().replace('@REPO@', repo)
def put(a, b):
    global s; assert s.count(a) == 1, a; s = s.replace(a, b)
put('struct Shared {', '''static APP: OnceLock<tauri::AppHandle> = OnceLock::new();
static LAG: AtomicBool = AtomicBool::new(false);

fn lag_frame(n: u64, sh: &Shared) {
    let paused = n / 20 % 2 == 1;
    *sh.color.lock().unwrap() = if paused { [0.0, 0.0, 0.8] } else { [0.0, 0.8, 0.0] };
    let (life, now) = (n / 100, n as f64 * 16.0);
    let list: Vec<_> = (0..10).map(|k| serde_json::json!({ "id": life * 10 + k, "kind": "enemy", "loss": format!("-{k}"),
        "at": [-0.5 + k as f64 * 0.1, -0.5, 0.0], "start": life as f64 * 1600.0 })).collect();
    let now = if n % 100 == 0 { now } else { life as f64 * 1600.0 };
    let shift = (n % 50) as f64 * 0.004;
    panel_window::update(APP.get().unwrap(), Some(serde_json::json!({ "siege": null, "battle": 1, "turn": 1,
        "tempo": { "paused": paused, "speedIdx": 0, "speedMax": 9, "speedMul": 1 }, "labels": { "now": now, "list": list },
        "camera": [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, shift, 0, 0, 1], "card": null, "cursor": null })), Some("pl".into()));
}

struct Shared {''')
put('    while !sh.quit.load(Relaxed) {\n', '    let mut n = 0;\n    while !sh.quit.load(Relaxed) {\n        if LAG.load(Relaxed) {\n            lag_frame(n, &sh);\n            n += 1;\n        }\n')
put('panel_window::PanelWindow::default()', 'panel_window::PanelWindow::new(|_, _| Ok(()))')
put('            let app = app.handle().clone();\n', '            let app = app.handle().clone();\n            let _ = APP.set(app.clone());\n')
put('                        "hide" =>', '                        "opoznienie" => LAG.store(true, Relaxed),\n                        "hide" =>')
open(f, 'w').write(s)
P
(cd "$S" && flock "$LOCK" timeout -k 10 1500 cargo build --offline)
gcc -O2 "$A/../../R-CLAUDE-R3D-D2-BITWA-PANELE-PROBA-20261224/proba/xtools/kompozytor.c" -o "$K/bin/kompozytor" -lX11 -lXcomposite -lXdamage -lXfixes -lXrender -lXext
gcc -O2 "$TU/opoznienie.c" -o "$K/bin/opoznienie" -lX11 -lm; cp "$K/target/debug/proba-warstwa" "$K/bin/"; rm -rf "$K/target"
fi
export DISPLAY=:${NUMER:-83} WEBKIT_DISABLE_DMABUF_RENDERER=1 NO_AT_BRIDGE=1 GDK_BACKEND=x11 XDG_RUNTIME_DIR=${XDG_RUNTIME_DIR:-$K}; unset WAYLAND_DISPLAY
Xvfb "$DISPLAY" -screen 0 1300x760x24 -nolisten tcp >"$K/xvfb.log" 2>&1 & XV=$!
trap 'kill $AP $CP $XV 2>/dev/null' EXIT; sleep 1.5
for how in "bez kompozytora" "z kompozytorem"; do
  if [ "$how" = "z kompozytorem" ]; then "$K/bin/kompozytor" >/dev/null & CP=$!; sleep .7; fi
  rm -f "$K/in"; mkfifo "$K/in"; "$K/bin/proba-warstwa" <"$K/in" >"$K/okno.log" 2>&1 & AP=$!; exec 9>"$K/in"
  for i in $(seq 80); do sleep .25; grep -q WGPU "$K/okno.log" && break; done; sleep 1.5; echo opoznienie >&9; sleep 4
  echo "== $how"; "$K/bin/opoznienie" 500 640 490 205 40
  echo quit >&9; exec 9>&-; wait $AP || true
done
echo "maszyna: $(grep -m1 'model name' /proc/cpuinfo | cut -d: -f2), $(nproc) rdzenie, obciazenie $(cut -d' ' -f1 /proc/loadavg); $(grep -o 'WGPU.*' "$K/okno.log")"
