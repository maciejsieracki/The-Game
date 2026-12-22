# DISPATCH R-CLAUDE-R3D-RZEKI-GPU-20261222 (3D: OPUS low wszystkie etapy)
GOAL: rzeki i delty rysowane przez GPU renderer jak web (pin 07d2fbd72, scene.ts ok. :2016/:2028 — fog:false, materiał, szerokość, animacja jeśli jest; przeczytaj ścieżkę rysowania rzek dokładnie). Najpierw ustal: czy DTO render_session niesie rzeki (po M18-B generator je tworzy; MAPGEN-D2 = rzeki w stanie sesji może nie być zrobione). Jeśli DTO ich nie niesie: zrób rysowanie w rendererze na danych wejściowych (struktura rzek jak web) + test offscreen na fixture z rzekami i web_compare na mapie z rzekami (FULL/MASKED przed/po), a brak w DTO wypisz jako zależność od MAPGEN-D2. Uwaga: RZEKI-MGLA-A/B wcześniej robiło mgłę wojny/wybrzeża — sprawdź, co już istnieje w renderer/src (nie dubluj).
ALLOWLISTA: rust-port/renderer/src/**, rust-port/renderer/tests/**, rust-port/renderer/tools/**, runs/<ID>/.
ZROBIONE: MGLA-SCENY (ce9a5ee62), CHMURY, OFFSCREEN-B, cienie, dachy, bitwa A–E.
CARGO_TARGET_DIR prywatny, usuwany po bramce; katalog pinu poza repo usuwać. Nowy kod po angielsku.
BRAMKI: renderer z gpu i bez, clippy, fmt, diff --check, web_compare (liczby).
