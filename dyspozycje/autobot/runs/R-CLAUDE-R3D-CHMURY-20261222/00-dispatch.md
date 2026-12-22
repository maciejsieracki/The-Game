# DISPATCH R-CLAUDE-R3D-CHMURY-20261222 (3D: OPUS low wszystkie etapy)
GOAL: chmury nieba i cienie chmur na mapie jak web (pin 07d2fbd72: addRobloxSkyDecor i powiązane — przeczytaj dokładnie, łącznie z animacją/ruchem jeśli jest i ustawieniami jakości). Główna różnica z OFFSCREEN-B (318eaaeee). Kryterium: narzędzie rust-port/renderer/tools/web_compare — metryki BEZ maski chmur (FULL) muszą wyraźnie się poprawić vs MAE 32.32 / SSIM 0.7153; podaj liczby przed/po; MASKED nie gorsze. Przy okazji: run.sh kopiuje wyniki do runs/<ID>/ (uwaga FC).
ALLOWLISTA: rust-port/renderer/src/**, rust-port/renderer/tests/**, rust-port/renderer/tools/**, runs/<ID>/.
ZROBIONE: OFFSCREEN-A/B, teren, mapa sesji, rzeki/mgła, cienie, dachy, bitwa A–E.
CARGO_TARGET_DIR prywatny, usuwany po bramce; katalog pinu poza repo usuwać. Nowy kod po angielsku.
BRAMKI: renderer z gpu i bez, clippy, fmt, diff --check, run.sh web_compare (liczby).
