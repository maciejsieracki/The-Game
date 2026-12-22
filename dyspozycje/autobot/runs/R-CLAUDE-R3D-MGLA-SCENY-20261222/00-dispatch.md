# DISPATCH R-CLAUDE-R3D-MGLA-SCENY-20261222 (3D: OPUS low wszystkie etapy)
GOAL: uwaga z R3D-CHMURY (1761f5cdd): SceneFog::web_roblox ma wartości ze scene.ts:1666, a mapa sesji w webie (pin 07d2fbd72) używa mgły ze scene.ts:3074 — ustal na pinie, która ścieżka jest aktywna dla mapy gry (styl roblox), popraw wartości/typ mgły 1:1, dołącz mgłę do testu web_compare (gpu_web_compare) i podaj FULL/MASKED przed/po (nie gorsze niż MAE 0.98 / SSIM 0.9517). Bitwa ma własną mgłę (BITWA-D) — nie ruszać.
ALLOWLISTA: rust-port/renderer/src/**, rust-port/renderer/tests/**, rust-port/renderer/tools/**, runs/<ID>/.
ZROBIONE: OFFSCREEN-A/B, CHMURY (1761f5cdd), cienie, dachy, bitwa A–E.
CARGO_TARGET_DIR prywatny, usuwany po bramce; katalog pinu poza repo usuwać. Nowy kod po angielsku.
BRAMKI: renderer z gpu i bez, clippy, fmt, diff --check, run.sh web_compare (liczby).
