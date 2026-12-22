# DISPATCH R-CLAUDE-R3D-WEB-COMPARE-ROI-20261222 (3D: OPUS low wszystkie etapy)
KONTEKST: WEB-COMPARE-SCENY (8f8be6819) — w scenach cities/units obiekty < 0,3% kadru, więc metryki całej klatki prawie nie wykrywają regresji obiektów (uwaga Evaluatora i FC). Operator liczył ROI ręcznie (cities MAE 1.00/SSIM 0.969, units MAE 1.09/SSIM 0.948).
GOAL: (1) bramka ROI w web_compare: scena deklaruje prostokąty wokół obiektów (z rzutu pozycji z fikstury, nie ręcznie), run.sh/compare liczy MAE/BAD%/SSIM także dla ROI z tymi samymi progami, CI pada przy przekroczeniu ROI. (2) run.sh: przy SKIP sceny nie kopiuje rust.png z poprzedniej sceny (czyści katalog / jawny błąd). (3) Test negatywny: celowo usunięte miasto/jednostka po stronie Rust → ROI FAIL, a pełna klatka PASS (dowód, że ROI coś daje).
ALLOWLISTA: rust-port/renderer/tools/web_compare/**, rust-port/renderer/tests/gpu_web_compare.rs, .github/workflows/rust-renderer.yml, runs/<ID>/.
BRAMKI: run.sh wszystkich scen rc=0, negatyw rc=1, fmt/clippy testu, diff --check, YAML. Progi bez luzowania. CARGO_TARGET_DIR prywatny, usuwany. Natywnie nie uruchamiać.

## DECYZJA ORKIESTRATORA po r1 (DECISION_REQUIRED, techniczna)
Wybrano A: najpierw osobny temat R-CLAUDE-R3D-TABLICZKI-JEDNOSTEK-20261222 (naprawa pasków w src/gpu/plates.rs, parytet z webem), potem runda 2 tego ID na bazie po integracji tabliczek. Kod r1: 35411fd5e (ref rust-port-wip/claude-r3d-roi-r1). Progów nie luzujemy, sceny nie wyłączamy.

## RUNDA 2 (orkiestrator, 2026-12-22)
BAZA: gałąź claude-wip/r3d-roi nie istnieje lokalnie — utwórz ją z ref origin/rust-port-wip/claude-r3d-roi-r1 (35411fd5e), następnie `git merge --no-ff 856dc27e9b7ae9127858370cd70de6204241d038` (wip z R-CLAUDE-R3D-TABLICZKI-JEDNOSTEK 89bbe6169: WebInitialCamera, OBJECT_ZOOM w scenach cities/units). Rozwiąż konflikty: object_rois/instance_boxes mają przyjmować &WebInitialCamera (uwaga Operatora TABLICZKI).
GOAL r2: kod ROI z r1 + kamera z TABLICZKI; run.sh 6 scen rc=0 z bramką ROI (oczekiwane units 4/4, cities 3/3), negatyw (DROP_OBJECT) rc=1, SKIP = jawny błąd. Progi bez zmian. Bramki jak r1.
UWAGA: R-CLAUDE-R3D-ANTYALIASING r2 równolegle zmienia te same pliki — zmiany minimalne.
