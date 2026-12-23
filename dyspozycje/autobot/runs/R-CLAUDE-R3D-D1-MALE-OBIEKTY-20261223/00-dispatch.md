# DISPATCH R-CLAUDE-R3D-D1-MALE-OBIEKTY-20261223 (dział D1 RENDERER; 3D: OPUS low)
KONTEKST: SCENY-3 (525615d5c): scena animals poza high CI — ROI bydła animal@10,8 (20x19 px, model ~3 px) SSIM 0.8597 < 0.90 w high (MSAA), frame PASS. Negatyw metals ma mały margines (SSIM 0.88 vs próg 0.90).
NAJPIERW: stan PRZED (renderer gpu/bez, run.sh all medium+high).
GOAL: (a) przyczyna różnicy animals/high jak PASKI-HIGH (rasteryzer referencji vs wada portu: geometria, kolory, rozdzielczość MSAA resolve) — jeśli wada portu, napraw 1:1 z webem; jeśli artefakt referencji, raport z liczbami. (b) negatyw metals z wyraźnym marginesem (wybór usuwanego obiektu/ROI zgodny z intencją), progi bez zmian. Po (a) PASS → animals do listy high.
ALLOWLISTA: rust-port/renderer/** , .github/workflows/rust-renderer.yml (lista high), runs/<ID>/. NIE: src-tauri, engine.
BRAMKI: renderer gpu/bez, run.sh all medium+high (+negatywy), clippy -D warnings, fmt, actionlint, diff --check.
