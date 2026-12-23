STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-SCENY-2-HIGH-20261223
GOAL: zmierzyć 13 scen web_compare w high (MSAA), przechodzące dopisać do kroku high CI, niezgodne opisać liczbami i przyczyną bez zmiany progów/renderera.
ZMIANY/COMMIT: fb5ec998c0806961320e34e75194dbfa56d9b1d6 (worktree op-sh-wt, gałąź claude-wip/r3d-s2high). .github/workflows/rust-renderer.yml: krok high = jawna lista 12 scen (bez borders) + komentarz z przyczyną; runs/<ID>/tabela-medium-high.md; runs/<ID>/web_compare/{medium,high}/<scena>/{metrics,scene}.json (png usunięte, 8.7 MB). Renderer i src-tauri nietknięte.
TESTY:
- PRZED: run.sh medium all rc=0 (13/13 PASS); run.sh high all rc=1 (12/13 PASS, FAIL borders), log msaa samples=4.
- borders/high: frame PASS (MAE 1.13, SSIM 0.9640), 1/36 ROI FAIL: border1@12,6>11,7 16x17 MAE=2.45 BAD%=0 SSIM=NaN windows=0 (medium: SSIM 0.9942, windows 4). Przyczyna: maska chmur compare.mjs łapie 8 jasnych, wygładzonych AA pikseli krawędzi webu — po jednym w każdym oknie 8x8 — więc SSIM nie ma okien i bramka odrzuca. Artefakt pomiaru, nie wada portu. Kandydat na temat: R3D-ROI-SSIM-OKNA.
- PO: run.sh w trybie CI high (12 scen) rc=0, 12× msaa samples=4; actionlint rc=0; git diff --cached --check rc=0. Medium all: rc=0 w pomiarze PRZED (zmiana dotyczy tylko kroku high, bez ponownego przebiegu).
- Tabela 13×(medium, high): runs/<ID>/tabela-medium-high.md (high MAE 0.74–2.53, SSIM 0.9640–0.9856).
BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Evaluator
DEPLOY/PUSH: NIE WYKONANO
