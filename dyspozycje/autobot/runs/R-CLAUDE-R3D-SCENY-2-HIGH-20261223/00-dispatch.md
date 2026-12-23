# DISPATCH R-CLAUDE-R3D-SCENY-2-HIGH-20261223 (3D: OPUS low wszystkie etapy)
KONTEKST: web_compare ma 13 scen (SCENY-2 + borders z GRANICE r4); krok high (MSAA 4x, CI-SCENY-HIGH d7116a5c7) obejmuje tylko cities i units. Nowe sceny (improvements, resources, villages, coast, clouds, selection, borders) mierzono tylko w medium.
GOAL: zmierz wszystkie 13 scen w jakości high (MSAA) z progami z AA-PRESETY. Sceny przechodzące → dopisz do kroku high w CI (lista wyliczana jak w medium albo jawna). Sceny niezgodne w high → raport z liczbami (MAE/SSIM frame i ROI) i przyczyną (rasteryzer referencji vs wada portu, jak PASKI-HIGH); NIE zmieniaj progów, NIE naprawiaj renderera w tym temacie (tylko kandydaci na tematy).
DOWÓD: tabela 13 scen × (medium, high) w runs/<ID>/; run.sh w trybie CI high dla dopisanych scen rc=0; actionlint rc=0.
ALLOWLISTA: .github/workflows/rust-renderer.yml, rust-port/renderer/tools/web_compare/**, runs/<ID>/. NIE dotykać src-tauri ani rust-port/renderer/src (trwają TRASA-MAE i HIDE-DECOR).
BRAMKI: run.sh medium all + high rc=0, actionlint, diff --check.
