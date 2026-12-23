STATUS: PASS
DOMAIN: INFRA
TEMAT: R-CLAUDE-R3D-CI-SCENY-HIGH-20261222
GOAL: odczyt przebiegów rust-renderer.yml, lista scen web_compare wyliczana automatycznie, krok high (MSAA), naprawa czerwonego CI
ZMIANY/COMMIT: d7116a5c7b95204e9b95a3bbd11dbb99bdbd622b (gałąź claude-wip/r3d-cihigh) — .github/workflows/rust-renderer.yml, rust-port/renderer/tools/web_compare/run.sh, rust-port/renderer/tools/web_compare/README.md

ODCZYT GITHUB (gh api, bez rerun):
- gałąź rust-port-wip/civ3-claude-20261220: ostatnie przebiegi 51200823157 (d1ac198b7), 51199297971, 51198247865, 51198235214, 51189224838 — wszystkie conclusion=failure, created_at == updated_at, jobs total_count=0, name = ścieżka pliku. Joba web_compare NIGDY nie było: brak czasu i artefaktów.
- przyczyna: GitHub odrzucał cały plik — `${{ runner.temp }}` w env na poziomie joba (kontekst runner niedozwolony). Od 2c84eb604 (WEB-COMPARE-CI) każdy push = failure bez jobów (także joby linux/msrv nie biegły). Ostatnie przebiegi z jobami to gałęzie bez joba web-compare.
- PRZED: actionlint rc=1 (2 błędy, linie 101-102).

ZMIANY:
- yml: ścieżki WEB_COMPARE_WORK/PLAYWRIGHT_BROWSERS_PATH ustawiane krokiem przez GITHUB_ENV; krok medium WEB_COMPARE_SCENES=all; nowy krok „quality high (MSAA, cities + units)” (if success()||failure(), wymaga `msaa samples=4` w logu, te same progi compare.mjs MAE≤8, BAD%≤12, SSIM≥0.90 i --require-roi); artefakt obejmuje web_compare/<medium|high>/<scena>/ i oba logi.
- run.sh: lista scen czytana z asercji w tests/gpu_web_compare.rs (`--list-scenes`; nowa scena, np. borders, dodana do testu wchodzi do CI bez edycji yml/run.sh), `--list-roi-scenes`, --require-roi dla ROI_SCENES oraz gdy scene.json zawiera roi, WEB_COMPARE_OUT (podkatalog wyników).
- Scena borders: nie ma jej w tej bazie (GRANICE-STREF nie zintegrowane) — wejdzie automatycznie po integracji.

TESTY (PO):
- actionlint .github/workflows/rust-renderer.yml rc=0; git diff --check rc=0; bash -n run.sh OK.
- run.sh tryb CI medium (WEB_COMPARE_SCENES=all, WEB_COMPARE_OUT=medium): rc=0, 6 scen PASS (terrain SSIM 0.9907, rivers 0.9814, fog 0.9932, cities 0.9805 + 3 ROI PASS, units 0.9842 + 4 ROI PASS, large 0.9832). Log: scratchpad/ch/cih-po-medium.log
- run.sh tryb CI high (cities units, QUALITY=high): rc=0, msaa samples=4; cities MAE 1.00 SSIM 0.9714, 3 ROI PASS; units MAE 0.92 SSIM 0.9731, 4 ROI PASS. Log: scratchpad/ch/cih-po-high.log
- Przebieg w GitHub po poprawce: NIE_ZMIERZONO (bez pushu).
BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Evaluator; po integracji i pushu — odczyt pierwszego realnego przebiegu joba (czas, artefakty).
DEPLOY/PUSH: NIE WYKONANO
