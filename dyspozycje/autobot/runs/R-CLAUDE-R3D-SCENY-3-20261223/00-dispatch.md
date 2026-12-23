# DISPATCH R-CLAUDE-R3D-SCENY-3-20261223 (3D: OPUS low)
NAJPIERW: stan PRZED na bazie — renderer build/test z gpu i bez, run.sh all medium+high (13 scen); jeśli baza się nie kompiluje → STATUS BLOCK z błędem.
GOAL: nowe sceny web_compare jak web (pin 07d2fbd72): złoża metali zależne od ery, złoża zwierząt, obóz barbarzyńców, ulepszenia na wzgórzach. Każda scena: frame + ROI obiektów, negatyw DROP_OBJECT rc=1, medium i high. Progi bez zmian; sceny niezgodne → raport z liczbami i przyczyną, NIE naprawiaj renderera.
ALLOWLISTA: rust-port/renderer/tools/web_compare/**, rust-port/renderer/tests/gpu_web_compare.rs (lista SCENES), .github/workflows/rust-renderer.yml (lista high), runs/<ID>/. NIE: renderer/src, src-tauri.
BRAMKI: run.sh all medium+high rc=0, negatywy, test gpu_web_compare, actionlint, diff --check.
