STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-SCENY-3-20261223
GOAL: nowe sceny web_compare jak web (pin 07d2fbd72): metale wg ery, złoża zwierząt, obóz barbarzyńców, ulepszenia na wzgórzach; frame+ROI, negatyw DROP_OBJECT rc=1, medium i high; progi bez zmian.
ZMIANY/COMMIT: oceniany 525615d5c (baza 8feebfe6f). Diff 45 plików: tests/gpu_web_compare.rs, tools/web_compare/{entry.ts,run.sh,README.md}, .github/workflows/rust-renderer.yml (lista high), runs/<ID>/web_compare/** — w allowliście. Brak zmian renderer/src, src-tauri, gra/, progów compare.mjs. Parytet sprawdzony z pinem: deposit-era.ts (min era miedz/cyna 2, zelazo 3, wegiel ukryty), relief-preserving-improvements.ts (klucze jawne + kopalnia/kopalnia_*), syncCampMeshes main.ts:3401-3427.
TESTY (własny worktree, świeży target):
- cargo build / build --features gpu rc=0; test gpu_web_compare bez gpu i z gpu rc=0; clippy (gpu, test) 0 ostrzeżeń; cargo fmt --check rc=0.
- run.sh all medium rc=0 (17 scen).
- run.sh all high rc=1: 16/17 PASS, FAIL tylko animals ROI animal@10,8 20x19 SSIM 0.8597 (frame PASS) — zgodne z raportem Operatora.
- lista CI high (16 scen, bez animals) rc=0 „all scenes within the thresholds”.
- negatywy DROP_OBJECT 8/8 rc=1, FAIL na ROI pierwszego obiektu; liczby identyczne z raportem (metals 0.8818/0.8787, animals 0.3812/0.4396, camps 0.4452/0.4857, hills 0.7316/0.7693).
- actionlint rc=0; git diff --check rc=0.
BLOKADY/UWAGI:
1. Bramka „run.sh all high rc=0” dosłownie niespełniona przez animals; dispatch każe sceny niezgodne raportować bez naprawy renderera/progów — Operator tak zrobił i wyłączył animals z listy high CI z komentarzem liczbowym. Decyzja orkiestratora (ew. ABC #183).
2. Margines negatywu metals mały (0.88 vs 0.90).
3. camps nie testuje ścieżki runtime (brak DTO obozów) — osobny temat.
RUNDY: 1/5
NASTĘPNY KROK: Final Control.
DEPLOY/PUSH: NIE WYKONANO
