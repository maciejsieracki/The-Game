# DISPATCH R-CLAUDE-R3D-WODA-ANIMACJA-20261223 (3D: OPUS low)
NAJPIERW: stan PRZED na bazie (renderer gpu/bez); nie kompiluje → BLOCK. Przeczytaj web (pin 07d2fbd72): animacja wody/oceanu/wybrzeży w scene.ts/terrain* (uniform czasu, fale, piana) — co dokładnie animuje się w czasie.
GOAL: ta sama animacja w rendererze 1:1 (czas jako parametr klatki, deterministyczny dla testów; t=0 = obraz identyczny jak dziś, by web_compare pozostał zielony). Czego web nie animuje — nie dodawaj.
DOWÓD: test jednostkowy: dwie klatki t0≠t1 różnią się tylko w pikselach wody; run.sh all medium rc=0 bez zmian metryk przy t=0; opis z odnośnikami linii weba.
ALLOWLISTA: rust-port/renderer/src/** (woda/teren/shadery wody, parametr czasu), rust-port/renderer/tests/** (bez listy SCENES), src-tauri/src/gpu3d/** (tylko przekazanie czasu klatki), runs/<ID>/. NIE: territory.rs, tools/web_compare, .github.
BRAMKI: renderer gpu/bez, src-tauri gpu3d --lib, clippy, fmt, diff --check.
