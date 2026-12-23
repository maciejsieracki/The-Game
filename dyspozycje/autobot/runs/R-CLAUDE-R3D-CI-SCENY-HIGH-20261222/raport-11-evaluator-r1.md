STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-R3D-CI-SCENY-HIGH-20261222
GOAL: odczyt przebiegów rust-renderer.yml, automatyczna lista scen web_compare (+ --require-roi), krok high (MSAA) cities/units, naprawa czerwonego CI
ZMIANY/COMMIT: oceniany d7116a5c7 (baza d1ac198b7, rodzic bezpośredni). Diff: .github/workflows/rust-renderer.yml, tools/web_compare/run.sh, tools/web_compare/README.md — w allowliście; src-tauri i gra/ nietknięte.
TESTY (własny worktree eval-D-...-r1, usunięty):
- gh api: 51200823157 (d1ac198b7), 51199297971, 51198247865 — conclusion=failure, name=ścieżka pliku (plik odrzucony) — zgodne z raportem.
- actionlint na bazie: błąd `runner.temp` w env joba (l.101-102) — przyczyna potwierdzona; na d7116a5c7 rc=0.
- git diff --check rc=0; run.sh --list-scenes = "terrain rivers fog cities units large", --list-roi-scenes = "cities units".
- tryb CI medium (WEB_COMPARE_SCENES=all, OUT=medium): rc=0, 6/6 PASS, SSIM 0.9907/0.9814/0.9932/0.9805/0.9842/0.9832 — identyczne z raportem Operatora.
- tryb CI high (cities units, QUALITY=high, OUT=high): rc=0, "msaa samples=4", cities SSIM 0.9714 + 3 ROI PASS, units 0.9731 + 4 ROI PASS — identyczne.
UWAGI (nie blokują): list_scenes zależy od formatu jednej linii asercji w tests/gpu_web_compare.rs (`["", "rivers", ...]` w jednej linii); przy przeformatowaniu kończy się czytelnym błędem rc=2 (nie cichym pominięciem). Komentarz yml podaje "MAE ~1.3" dla high, zmierzono ~1.0 — kosmetyka. Scena borders nie istnieje w bazie — automatyka niezweryfikowana na niej (oczekiwane). Przebieg GitHub po poprawce NIE_ZMIERZONO (bez pushu).
BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Final Control
DEPLOY/PUSH: NIE WYKONANO
