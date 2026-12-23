# DISPATCH R-CLAUDE-R3D-DEKOR-PARYTET-20261223 (3D: OPUS low)
NAJPIERW: stan PRZED (renderer gpu/bez, run.sh all medium); nie kompiluje → BLOCK.
GOAL: inwentarz dekoracji mapy w webie (pin 07d2fbd72: render/* decor, las/dżungla/bagno/skały/krzaki/trawy/kwiaty/wydmy/kry, mikrodekor, flagi włączenia w pinie) vs renderer Rust — tabela: element | web (plik:linia, włączony?) | Rust (jest/brak/różni się) | dowód (scena/ROI lub test). Brakujące elementy WŁĄCZONE w pinie → port 1:1 w rendererze (deterministyczne rozmieszczenie jak web: ten sam RNG/seed/hash). Wyłączone w pinie — nie portuj.
DOWÓD: tabela w runs/<ID>/; dla każdego portowanego elementu test CPU rozmieszczenia (liczba instancji/pozycje = web dla stałego seeda) i run.sh all medium+high: żadna scena nie gorsza (MAE frame/ROI ≤ przed), progi bez zmian.
ALLOWLISTA: rust-port/renderer/src/** (dekor/teren), rust-port/renderer/tests/** (bez listy SCENES), runs/<ID>/. NIE: src-tauri (trwa ANIMACJA-RUCHU-OKNO), territory.rs (GRANICE-CACHE), tools/web_compare, .github.
BRAMKI: renderer gpu/bez, run.sh all medium+high, clippy -D warnings, fmt, diff --check.
