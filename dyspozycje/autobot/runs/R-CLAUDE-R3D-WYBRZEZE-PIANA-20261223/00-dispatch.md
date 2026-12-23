# 00-dispatch — R-CLAUDE-R3D-WYBRZEZE-PIANA-20261223

TEMAT: R-CLAUDE-R3D-WYBRZEZE-PIANA-20261223 (lokalny orkiestratora; przejęta pozycja D1-13)
DOMAIN: GAME (3D, renderer). MODEL: OPUS/low na wszystkich etapach.

GOAL: kształt i kolor wybrzeży i płycizn (przejście ląd–płycizna–ocean, ewentualny pas piany/fali) na mapie 3D jak w webie (pin 07d2fbd72), w jakości medium i high.

Kroki:
1. NAJPIERW web: `git grep -n -i "coast\|shallow\|shore\|beach" 07d2fbd72 -- gra/src/render` (teren, woda, palette, scene.ts) — jak three.js rysuje płycizny i linię brzegu (kolor, alfa, geometria krawędzi, wysokość, animacja). Podaj plik:linia.
2. Porównaj z rendererem Rust (`rust-port/renderer/src/**`: teren, woda, wybrzeża).
3. Usuń różnice 1:1 z webem.
4. web_compare: istniejąca scena wybrzeży + ROI na pasie brzegu w medium i high; negatyw (zły kolor płycizny albo brak krawędzi = FAIL). Nowe sceny dopisuj NA KOŃCU list SCENES/ROI_SCENES (równolegle CHMURY-PRESET i MIASTA-ROZMIAR edytują te pliki).

Kryteria końca:
- K1: test jednostkowy parametrów płycizn/brzegu z wartościami z webu (plik:linia w komentarzu).
- K2: ROI wybrzeża medium i high PASS; negatyw czerwony.
- K3: pozostałe sceny bez regresji (medium wszystkie PASS, high wszystkie poza znanym animals).
- K4: cargo test renderera z/bez `--features gpu`, fmt, clippy, `git diff --check` czyste.

Allowlista: `rust-port/renderer/**`, `dyspozycje/autobot/runs/R-CLAUDE-R3D-WYBRZEZE-PIANA-20261223/**`.
Zakazy: `gra/`, `src-tauri/`, engine, push/merge, `git add -A`.
Środowisko: `CARGO_TARGET_DIR` w worktree, `CARGO_INCREMENTAL=0`, usuń target po bramce.

## RUNDA 2 (2026-12-23, orkiestrator) — START PO INTEGRACJI MIASTA-ROZMIAR

BAZA: FC r1 `224ad659a7f18cdf0ad9a3d1c3d2fcd40b3ccc4e` (-fc rust-port-wip/claude-r3d-wybrzeze-fc). Merge do wip konfliktuje w gpu_web_compare.rs i run.sh (listy scen). Obrona scala aktualny wip (SHA w defenseBrief), zachowuje wszystkie sceny, bramki i web_compare scen wybrzeża medium/high.
