# Receptura jednego przebiegu natywnego: okno 3D (R-CLAUDE-R3D-OKNO-A-20261221)

NIE uruchomiona w tym temacie (wymaga zgody ABC). Jeden przebieg pod Xvfb, bez człowieka.

## Budowa

```bash
cd src-tauri
# frontend-v2/dist musi istnieć (npm run build w frontend-v2) albo cecha custom-protocol z dist
export CARGO_TARGET_DIR=/tmp/okno-target CARGO_INCREMENTAL=0
cargo build --release --locked --features gpu3d,tauri/custom-protocol
```

## Przebieg (autopilot)

```bash
Xvfb :79 -screen 0 1400x900x24 &
export DISPLAY=:79
CIV_GPU3D_AUTOPILOT=1 CIV_GPU3D_FRAMES=120 CIV_GPU3D_OUT=/tmp/okno-out \
  timeout 120 /tmp/okno-target/release/civ-desktop 2>/tmp/okno-out.stderr
echo EXIT=$?
```

Autopilot: tworzy sesję silnika (domyślne parametry), ładuje scenę przez RenderClient, renderuje
120 klatek na powierzchnię okna `map3d`, zapisuje `gpu3d-frame.png` i `gpu3d-report.json`
(`stats`: adapter, powierzchnia, frames_presented/skipped, renders, last_render_ms, generation,
map_size, object_batches, last_error) i kończy aplikację (`exit(0)`). Oczekiwane EXIT=0.

Opcjonalnie wariant A (powierzchnia pod webview okna `main`): `CIV_GPU3D_TARGET=main`
(zrzut Xvfb `import -window root` po ok. 10 s pokaże, czy HTML jest widoczny nad wgpu).

## Co mierzyć / kryteria

1. `stats.adapter` niepusty, `stats.surface` niepusty (powierzchnia utworzona na oknie).
2. `stats.frames_presented >= 120`, `frames_skipped` mały, `last_error` = null.
3. `stats.generation` = generacja sesji, `map_size` = wymiary mapy sesji.
4. `gpu3d-frame.png`: teren widoczny (nie jednolity), obejrzeć wzrokiem.
5. Zamknięcie: EXIT=0, w stderr "render loop ended, GPU resources released".
6. Zmiana rozmiaru (poza autopilotem): `xdotool`/WM nieobecny pod Xvfb - przetestować ręcznie na Windows.

## Ryzyka (nie rozstrzygnięte bez przebiegu)

- Okno `map3d` ma ukryty webview (`about:blank`, `transparent(true)`); wg spike R2 na X11 wgpu wygrywa
  nad webview, na Windows/WebView2 nie sprawdzono. Zrzut pokaże, czy okno jest granatowe (teren) czy białe.
- `transparent(true)` na macOS wymaga `macos-private-api` (nie włączone) - macOS poza zakresem.
- Prezentacja = render offscreen + odczyt + blit (koszt kopii przy zmianie sceny); render prosto do
  widoku powierzchni to temat OKNO-B (renderer).
- Wejście (mysz/klawiatura/kamera) okna 3D nie jest podpięte (R3D-KAMERA).
