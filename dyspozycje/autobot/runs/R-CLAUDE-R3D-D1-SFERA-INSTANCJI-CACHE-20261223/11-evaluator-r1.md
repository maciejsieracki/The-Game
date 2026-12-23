STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-SFERA-INSTANCJI-CACHE-20261223
GOAL: Sfera InstancedMesh jest liczona raz jak w three (computeBoundingSphere), a nie co klatkę, przy niezmienionym obrazie.
ZMIANY/COMMIT: oceniany a6b0f904a183e93d5321d9137cc2a7d372b89836 względem a3816216 (dispatch d91b1645). Evaluator nie zmieniał kodu. Diff = allowlista: src/gpu/draw.rs, src/gpu/effects.rs, tests/gpu_frame_cache.rs, 00-dispatch.md.

TESTY (własny świeży worktree):
- fmt --check, clippy -D warnings (oba warianty), git diff --check: rc=0
- cargo test: bez cech 811 passed / 0 failed / 1 ignored; gpu 925 / 0 / 2; SKIPPED 0
- web_compare PO i PRZED: medium rc=0; high rc=1, wyłącznie znany animals (animal@10,8 SSIM 0,8597); SKIPPED 0

KRYTERIA:
1. Spełnione. Własny licznik w kopii kodu, 2 paczki, 60 kolejnych klatek persistent: PRZED 120 obliczeń, PO 0. Mutacja usuwająca cache czerwieni test jednostkowy i GPU; mutacja omijająca cache tylko w ścieżce sesji czerwieni test GPU.
2. Spełnione. Własny skrypt node na three 0.169.0 odtworzył wszystkie 5 środków z testu (1 obliczenie na 5 klatek, po setMatrixAt sfera stara). Mutacje "macierze nieporównywane" i "pozycje nieporównywane" czerwienią oba testy. W pinie jedyne przezroczyste InstancedMesh to rangeOverlay.ts:68 i battleScene.ts:4955, bez edycji po budowie.
3. Spełnione. rust.png PRZED = PO: 34/34 (17 scen medium + 17 high), cmp.
4. Spełnione. Własny pomiar, release, lavapipe, 5 naprzemiennych uruchomień, mediana czasu draw_order na klatkę (persistent, 2 x N instancji):
   | N | PRZED | PO |
   |---|---|---|
   | 100 | 9,1 µs | 3,0 µs |
   | 1 000 | 74,6 µs | 26,5 µs |
   | 10 000 | 861,8 µs | 262,7 µs |
   Kierunek i proporcja zgodne z Operatorem (wartości wyższe; inna geometria i pełne draw_order). Czas całego wywołania z odczytem klatki w moim teście (96x64) nie pokazuje zysku: dominuje rasteryzacja, zakresy się nakładają. Zysku całego wywołania dla persistent przy N = 10 000 podanego przez Operatora (cel 16x16) nie potwierdziłem ani nie obaliłem.

UWAGI (bez naprawy):
1. Sceny web_compare nie ćwiczą cache (wg Operatora licznik 0 w nich; tego licznika nie powtarzałem). Dziś zysk w nich wynosi zero; cache ćwiczy gpu_frame_cache.rs.
2. Edycja macierzy w miejscu daje w porcie sferę świeżą, w three starą. Różnica opisana w komentarzu i raporcie, w pinie nie występuje dla przezroczystych meshy.
3. Raport Operatora nie wspomina picker.ts:146 refreshInstancedPickBounds, czyli jawnego przeliczenia sfery w webie. Dla niezmienionych macierzy daje ten sam wynik, więc wniosku to nie zmienia.
4. Ścieżki bez stanu nadal liczą sferę raz na wywołanie (dodatkowo kopiują dane); nie mają stanu między klatkami.
5. Stopka commita: rozbieżność zgłoszona przez Operatora, do decyzji orkiestratora.

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Final Control
DEPLOY/PUSH: NIE WYKONANO
