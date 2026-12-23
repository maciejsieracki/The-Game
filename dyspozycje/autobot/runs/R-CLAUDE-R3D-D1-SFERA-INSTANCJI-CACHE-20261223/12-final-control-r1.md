STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-SFERA-INSTANCJI-CACHE-20261223
GOAL: Sfera InstancedMesh jest liczona raz jak w three (computeBoundingSphere), a nie co klatkę, przy niezmienionym obrazie.
ZMIANY/COMMIT: weryfikowany a6b0f904a183e93d5321d9137cc2a7d372b89836; merge-base z bazą = a3816216dcb20b1028281d31bd872db1c68b474e. Zakres = allowlista: 00-dispatch.md, src/gpu/draw.rs, src/gpu/effects.rs, tests/gpu_frame_cache.rs. Final Control nie zmieniał kodu.

TESTY (świeży worktree, własne uruchomienia):
- fmt --check, clippy -D warnings (oba warianty), git diff --check: rc=0
- cargo test: bez cech 811 passed / 0 failed / 1 ignored; gpu 925 / 0 / 2; SKIPPED 0
- web_compare PO: medium rc=0 (17 scen); high rc=1, nie przechodzi wyłącznie animals (animal@10,8 SSIM 0,8597), 16 pozostałych PASS, MSAA 4x

KRYTERIA:
1. Spełnione. Własny licznik w kopii bazy i stanu końcowego, 2 paczki, po pierwszej klatce: persistent 60 klatek, PRZED 120 obliczeń, PO 0; ścieżka sesji 9 klatek, PRZED 18, PO 0. Mutacja bez cache czerwieni test jednostkowy i GPU (kontrola bez mutacji zielona).
2. Spełnione. Własny skrypt node na three r169 odtworzył 5 środków z testu, 1 obliczenie na 5 klatek i starą sferę po setMatrixAt. Mutacje "macierze" i "pozycje" czerwienią oba testy, "bez zwalniania" test jednostkowy. W pinie przezroczyste InstancedMesh to rangeOverlay.ts:68 i battleScene.ts:4955, bez edycji po budowie; materiał brzegu (scene.ts:2765) jest nieprzezroczysty.
3. Spełnione. rust.png PRZED = PO (cmp): 34/34, 17 scen medium i 17 high.
4. Spełnione. Release, lavapipe, 7 naprzemiennych uruchomień, mediana czasu draw_order na klatkę (persistent, 2 x N instancji):
   | N | PRZED | PO |
   |---|---|---|
   | 100 | 8,4 µs | 1,2 µs |
   | 1 000 | 40,2 µs | 11,4 µs |
   | 10 000 | 566 µs | 156 µs |
   Całe wywołanie z odczytem klatki przy N = 10 000: 20,0 ms PRZED, 18,2 ms PO, zakresy się nakładają (17,6-22,1 wobec 16,6-19,4), więc zysku klatki mój pomiar nie rozstrzyga. Zysk całego wywołania podany przez Operatora (1495 na 1117 µs) dotyczy innego układu; pozostaje jego pomiarem, przeze mnie niepowtórzonym. Różnica 378 µs zgadza się z różnicą kosztu samej sfery.

UWAGI (bez naprawy):
1. Potwierdzona uwaga Operatora, której Evaluator nie powtarzał: żadna z 17 scen (medium i high) ani testy gpu_battle, gpu_battle_lights, gpu_session_map, gpu_session_shadow_cache, gpu_decor nie liczą dziś sfery (licznik na bazie 0). Zysk w obecnych scenach = 0, a równość klatek z kryterium 3 nie ćwiczy cache; robi to gpu_frame_cache.rs.
2. Edycja macierzy w miejscu: port liczy sferę świeżą, three zostawia starą. Opisane w kodzie; w pinie nie dotyczy przezroczystych meshy.
3. Ścieżki bez stanu nadal liczą sferę raz na wywołanie; nic w rust-port poza crate'em renderer ich nie wywołuje.
4. Stopka commita (rozbieżność zgłoszona przez Operatora): do decyzji orkiestratora.

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: integracja przez orkiestratora
DEPLOY/PUSH: NIE WYKONANO
