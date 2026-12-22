STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-R3D-CI-SCENY-HIGH-20261222
GOAL: odczyt przebiegów rust-renderer.yml, automatyczna lista scen web_compare (+--require-roi), krok high (MSAA) cities/units, naprawa czerwonego CI
ZMIANY/COMMIT: d7116a5c7 (rodzic = baza d1ac198b7, merge-base potwierdzony). Diff: .github/workflows/rust-renderer.yml, tools/web_compare/run.sh, tools/web_compare/README.md — w allowliście; src-tauri, gra/ nietknięte.
TESTY (świeży worktree fc-...-r1, usunięty; .target usunięty):
- actionlint rc=0; git diff --check rc=0.
- run.sh --list-scenes = "terrain rivers fog cities units large"; --list-roi-scenes = "cities units".
- Automatyka scen: regex list_scenes na tests/gpu_web_compare.rs z aaa021ab8 (GRANICE-STREF) trafia linię z "borders" → borders wejdzie po integracji bez edycji yml.
- gh api: najnowsze przebiegi na gałęzi (51202005128 e3826e39a, 51201924031 00da6cc8b) conclusion=failure, name=ścieżka pliku — plik nadal odrzucany na bazie, zgodnie z diagnozą (runner.temp w env joba).
- tryb CI high (cities units, QUALITY=high, OUT=high): rc=0, msaa samples=4; cities MASKED MAE 1.00 SSIM 0.9714, 3 ROI PASS; units MAE 0.92 SSIM 0.9731, 4 ROI PASS — identyczne z raportami. Log: scratchpad/ch/fc-high.log
- tryb medium 6 scen: nie powtarzany (zgodne pomiary Operatora i Evaluatora, identyczne liczby).
UWAGI: list_scenes zależy od jednoliniowego formatu asercji (przy zmianie — głośny błąd rc=2); komentarz yml "MAE ~1.3" vs zmierzone ~1.0 (kosmetyka); realny przebieg GitHub po poprawce NIE_ZMIERZONO (bez pushu).
BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: integracja orkiestratora; po pushu odczyt pierwszego przebiegu joba web_compare.
DEPLOY/PUSH: NIE WYKONANO
