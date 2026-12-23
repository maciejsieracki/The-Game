# DISPATCH R-CLAUDE-R3D-MGLA-ODKRYCIE-ANIM-20261223 (3D: OPUS low)
NAJPIERW: (1) stan PRZED na bazie (renderer gpu/bez, src-tauri gpu3d --lib); nie kompiluje → BLOCK. (2) Web pin 07d2fbd72: czy odkrywanie mgły wojny po ruchu jednostki jest animowane (fade/tween/opacity w czasie) — git grep w gra/src/render i main.ts. Jeśli web NIE animuje → raport „nie dotyczy” z odnośnikami linii, bez zmian kodu (jak WODA-ANIMACJA).
GOAL (jeśli web animuje): ta sama animacja 1:1 w rendererze i pętli klatek okna (czas jako parametr klatki, deterministyczny; stan końcowy = dzisiejszy obraz, web_compare bez zmian).
DOWÓD: test klatek t0/t_mid/t_end; run.sh all medium rc=0 bez zmian metryk.
ALLOWLISTA: rust-port/renderer/src/** (mgła), rust-port/renderer/tests/** (bez listy SCENES), src-tauri/src/gpu3d/** (czas klatki/stan mgły), runs/<ID>/. NIE: territory.rs, tools/web_compare, .github.
BRAMKI: renderer gpu/bez, src-tauri gpu3d --lib, clippy -D warnings, fmt, diff --check.
