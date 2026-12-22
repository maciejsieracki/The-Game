STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-NATYWNA-PROBA-3-20261222
GOAL: natywna próba #3 (4 punkty + zrzut 3D) po naprawie SURFACE-UKRYTE-OKNO-B
ZMIANY/COMMIT: 47ef73dcf (baza 01ca70a52 — przodek OK; 7222a8cfa przodek OK). Diff 15 plików = allowlista: gpu3d/mod.rs tylko eprintln za CIV_GPU3D_TRACE (`visible` zdefiniowane w zasięgu, l.~279), run-gpu3d-proba.sh (+CIV_GPU3D_TRACE=1), runs/<ID>/. Brak gra/. git diff --check czysty.
TESTY (FC, świeży worktree): md5 app-stderr.txt=fdd6833e…cf8, 04-map3d.png=44d56806…12 zgodne; stderr: Ready, llvmpipe/Vulkan, path=Readback (p3 PASS potwierdzony); wynik.json: p1 kroki mapped true/false zgodne z raportem, pass=false tylko przez focused=false (brak WM) — teza uczciwa; p2 gi ok=0 err=[], dDrag=47380, dWheel=66578 — zgodne, FAIL/niejednoznaczny; p4 ACL deny + odrzucenie z main — PASS. Bez uruchomienia natywnego (limit zużyty) i bez cargo build (zmiana trywialna) — NIE_ZMIERZONO.
BLOKADY: brak w zakresie. Uwagi: focus, Failed->2D NIE_ZMIERZONO; p2 nierozstrzygnięty; brak powierzchni lądu na 04-map3d.png — tematy R3D-WEJSCIE-DIAG, R3D-TEREN-NATYWNY, WM w harnessie zasadne.
RUNDY: 1/5
NASTĘPNY KROK: integracja orkiestratora
DEPLOY/PUSH: NIE WYKONANO
