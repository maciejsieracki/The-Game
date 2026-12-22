# Plan próby natywnej #4 gpu3d (przygotowany w R-CLAUDE-R3D-HARNESS-PROBA4-20261222)

Próba #4 wymaga OSOBNEJ zgody właściciela (ABC). Ten plik jej nie uruchamia.

## Baza i warunki wstępne

- Baza kodu musi zawierać: TEREN-NATYWNY `51f437acb` (ląd w oknie map3d), RZEKI-OKNO-LOD `9ed28d5f3`
  (zoomFlags.rivers + riverRevealKeys w ścieżce okna), WEJSCIE-DIAG `c8d6d3907` (licznik `civMap3dInput.stats()`,
  ślad `accept_input` za `CIV_GPU3D_TRACE`) oraz ten temat (harness). Sprawdzić `git merge-base --is-ancestor`.
- Build: frontend-v2 `npm run build`; `cargo build --release --locked --features gpu3d,tauri/custom-protocol`
  (`CARGO_TARGET_DIR=<wt>/.target`, usunąć po próbie).
- Narzędzia: Xvfb, tauri-driver, WebKitWebDriver, python3-xlib, PIL, ImageMagick `import`,
  menedżer okien `openbox` (`apt-get install -y openbox`; harness wybiera pierwszy z: openbox,
  matchbox-window-manager, fluxbox, icewm, twm; `CIV_HARNESS_WM=<nazwa>|none` wymusza).
- Suche uruchomienie przed próbą: `tools/native-harness/run-gpu3d-proba.sh --dry-run` → linia `WM: openbox`.
- Jeden przebieg: `NATIVE_APP=<binarka> tools/native-harness/run-gpu3d-proba.sh <out>`; bez powtórek.

## Punkty i oczekiwane wartości (z próby #3, `runs/R-CLAUDE-R3D-NATYWNA-PROBA-3-20261222`)

| Punkt | Próba #3 | Co mierzy harness #4 | Oczekiwane (PASS) |
|---|---|---|---|
| P1 okno map3d: przełącznik 2D/3D, WM_DELETE → 2D, fokus | PASS z uwagą; focus NIE_ZMIERZONO (Xvfb bez WM) | `wynik.json` `points.p1.{base,focus,wm}`; `wm.log` | `wm="openbox"`; klik→2D `mapped=false`, przycisk `2d`; klik→3D `mapped=true`, `focused=true`, przycisk `3d`; po WM_DELETE `mapped=false`, przycisk `2d`, `map-view://changed` zawiera `"2d"`, `get_map_view.view="2d"`. Bez WM: `focus="NIE_ZMIERZONO"` jawnie, P1 nie FAIL z tego powodu |
| P2 wejście: XTest drag + kółko → input.js → `gpu3d_input` → pętla | FAIL niejednoznaczny: opakowany `core.invoke` = 0 (core zamrożony w tauri 2.11.5), obraz się zmienił | `points.p2.js.delta` z `civMap3dInput.stats()` (sent/ok/err); `points.p2.rust.delta.inputs_accepted` ze śladu `gpu3d: trace: input #n from "map3d" accepted` (LoopStats, próbkowany: dolna granica); `dDrag`, `dWheel` | `js.delta.sent > 0`, `js.delta.err = 0`, `rust.delta.inputs_accepted > 0`, `dDrag > 0`, `dWheel > 0`, `reasons=[]`. Gdy `sent=0` a obraz się zmienia → XTest nie dochodzi do DOM (osobny temat) |
| P3 powierzchnia | PASS: Ready, llvmpipe/Vulkan, Bgra8UnormSrgb, Fifo, path=Readback | `app-stderr.log` | `gpu3d: trace: surface of map3d created (Ready)`, `path=Readback` (llvmpipe), 0 linii `Failed`/`disabled` |
| P4 nadawca i capability | PASS | `points.p4` + `points.p4.rust` | z map3d keyDown/keyUp `{ok:null}`; `plugin:event\|listen` z map3d = błąd ACL; z main = `gpu3d: input from window "main" rejected`; `rust.inputs_rejected ≥ 1` |

## Obraz okna 3D (zrzuty `02/03/04-map3d.png`)

- Teren (po TEREN-NATYWNY `51f437acb`): kafle lądu mają własną powierzchnię, kolor różny od morza
  (próba #3: ląd w kolorze morza). Ocena: średnia RGB wycinka lądu ≠ morza; porównać z
  `runs/R-CLAUDE-R3D-TEREN-NATYWNY-20261222/02-po-okno.png` (offscreen tej samej ścieżki).
- Rzeki (po RZEKI-OKNO-LOD `9ed28d5f3`): przy domyślnym zoomie startowym rzeki widoczne tylko tam, gdzie
  odkryte (riverRevealKeys z mgły sesji) i zgodnie z `zoomFlags.rivers`; po kółku -5 (przybliżenie) obraz
  zmienia się (`dWheel > 0`). Odniesienie: `runs/R-CLAUDE-R3D-RZEKI-OKNO-LOD-20261222/okno-rzeki-lod0.png`
  i `okno-rzeki-lod4.png`. Ocena wizualna w raporcie; brak rzek w odkrytym obszarze = uwaga do tematu rzek.

## Werdykt i raport

STATUS PASS tylko gdy P1 (z fokusem zmierzonym pod WM), P2, P3, P4 = pass, a teren lądu widoczny.
Każdy brak pomiaru wpisać jako NIE_ZMIERZONO z powodem. Dowody: `log.txt`, `wynik.json`, `app-stderr.log`,
`wm.log`, `xvfb.log`, PNG z MD5 w raporcie.
