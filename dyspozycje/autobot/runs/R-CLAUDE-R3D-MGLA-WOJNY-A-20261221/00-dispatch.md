# 00-dispatch — R-CLAUDE-R3D-MGLA-WOJNY-A-20261221 (część A tematu R3D-RZEKI-MGLA, bez rzek — rzeki po MAPGEN-D2)

DOMAIN: GAME · 3D: KAŻDY etap OPUS 5.5 effort LOW · BAZA: wip HEAD (po MAPA-SESJI-A)

## GOAL
Mgła wojny i woda/wybrzeże w 3D jak web (pin 07d2fbd72: przeczytaj render/fog*, water*, coast*, scene.ts — jak web pokazuje heksy nieodkryte/odkryte-niewidoczne/widoczne, materiał wody, pas wybrzeża, animacja wody jeśli jest).
Źródło stanu mgły: session_map (dekoder RLE mgły z MAPA-SESJI-A, dziś dekodowany, ale nie nakładany).

## ZROBIONE (nie powtarzać)
MAPA-SESJI-A (session_map, chunki C3, 168×120), gpu/effects (cienie, mgła SCENY — to inna mgła), terrain, decor, wonders, objects. KAMERA-B trwa w src-tauri.

## Kryteria końca
Testy offscreen llvmpipe: 3 stany mgły dają oczekiwane różnice pikseli wg parametrów webu (kolor/alfa z pinu); obiekty na heksach nieodkrytych ukryte jak w webie; woda/wybrzeże z parametrami pinu; determinizm; pełny cargo test renderera z gpu i bez 0 failed; clippy -D warnings, fmt, diff --check. Zrzuty PNG do runs/<ID>/.

## Allowlista
rust-port/renderer/src/gpu/fog_of_war.rs, gpu/water.rs (nowe) lub podkatalogi, rust-port/renderer/src/session_map/** i gpu/session_map.rs (tylko podpięcie), gpu.rs/lib.rs (deklaracje), shadery nowe w src/gpu/shaders/**, rust-port/renderer/tests/gpu_fog_of_war*.rs, runs/<ID>/**.
Zakazy: gra/, engine, src-tauri; push/merge/PR; git add -A. CARGO_TARGET_DIR prywatny, CARGO_INCREMENTAL=0, usunąć po bramce (dysk ciasny!).
