STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-FONTY-PARYTET-20261222
GOAL: font plakietek miast/tabliczek jednostek jak web; MAE ROI tekstu po <= przed
ZMIANY/COMMIT: 3a2c480d9 (claude-wip/r3d-fonty); merge-base: baza a6f06217e jest przodkiem (OK). Diff: web_compare/README.md +48 i 7 wycinkow PNG w runs/<ID>/wycinki — w allowliscie; zero zmian w renderer/src, assets, tests, src-tauri, .github.
TESTY: git diff --check OK. Web (git show 07d2fbd72): cityMapStatChip.ts:577 (Segoe UI Symbol), :802 (700 22px Georgia), :803 (700 16px Arial), unitStatPlate.ts:609 (900 Segoe UI) — zgodne z raportem; brak @font-face w gra/src. Bramki cargo/run.sh nie powtorzone: kod renderera bit w bit = baza a6f06217e (zielona po poprzednim FC), po = przed trywialnie.
BLOKADY: brak. Uwagi: (1) Segoe UI -> Inter nie wdrozone (D-TXT-1=A, przenagranie fixture) — ewentualne pytanie ABC do wlasciciela; (2) wycinki tylko jeden stan (przed=po).
RUNDY: 1/5
NASTEPNY KROK: integracja orkiestratora
DEPLOY/PUSH: NIE WYKONANO
