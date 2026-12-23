STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-SFERA-INSTANCJI-CACHE-20261223
GOAL: Sfera InstancedMesh jest liczona raz jak w three (computeBoundingSphere), a nie co klatkę, przy niezmienionym obrazie.
ZMIANY/COMMIT: a6b0f904a183e93d5321d9137cc2a7d372b89836 (baza d91b1645, na a3816216)
- rust-port/renderer/src/gpu/draw.rs: InstanceSphereCache, użyty w obu ścieżkach ze stanem między klatkami; licznik FrameCacheStats::instance_spheres
- rust-port/renderer/src/gpu/effects.rs: pole i licznik instance_spheres() w ShadowMapCache
- rust-port/renderer/tests/gpu_frame_cache.rs oraz testy jednostkowe w draw.rs

## Stan PRZED (pomiar, nie komentarz)
instanced_sort_point liczone w draw_order raz na klatkę dla każdej paczki, która jest przezroczysta, ma >1 macierz i sort_center. Licznik wstawiony do kopii bazy, scena syntetyczna z 2 takimi paczkami: persistent 198 sfer w 99 kolejnych klatkach, ścieżka sesji (render_batches_cached) 18 w 9, ścieżka bez stanu 18 w 9.

## three r169 i web (pin 07d2fbd72)
- WebGLRenderer.projectObject (1376-1379) i Frustum.intersectsObject (81-85) liczą sferę tylko przy boundingSphere === null. setMatrixAt, instanceMatrix.needsUpdate, zmiana count i zmiana geometrii jej NIE unieważniają. Sprawdzone w node na three 0.169: 5 klatek = 1 obliczenie; podmiana macierzy w żywym meshu zostawia starą sferę.
- W pinie przezroczyste InstancedMesh są dwa: tint zasięgu (rangeOverlay.ts:68, przy zmianie budowany nowy mesh) i woda bitwy (battleScene.ts:4955, macierze ustawiane tylko przy budowie). Meshe edytowane w miejscu (mgła, hideDecorAtHex: pryzmy, góry, las, brzeg) są nieprzezroczyste, a port nie sortuje ich po głębi.

## Rozwiązanie
MeshBatch nie ma tożsamości między klatkami, więc sfera obowiązuje, dopóki pozycje geometrii i macierze są bitowo te same (porównanie z kopią). Inna treść = nowy mesh = nowa sfera, jak w webie. Kolor i krycie sfery nie unieważniają. Wpis nieużyty w klatce jest zwalniany. Odrzucony wariant: klucz haszowy; w ścieżce sesji sam hash kosztował tyle co sfera (20 000 instancji: 795 µs wobec 741 µs).
Jedyna różnica wobec three: edycja macierzy w miejscu daje w porcie sferę świeżą, w three starą. W pinie taki przypadek dla przezroczystych meshy nie występuje.

## Kryteria
1. Spełnione: kolejne klatki 0 obliczeń. Mutacja M1 (bez cache) czerwieni test jednostkowy i test GPU.
2. Spełnione: ruch instancji, geometria, macierz zerowa, mniejszy count porównane z wartościami wypisanymi przez three r169 (tolerancja 1e-9). Mutacje M2 (macierze), M3 (pozycje) czerwienią oba testy, M4 (brak zwalniania) czerwieni test jednostkowy.
3. Spełnione: 17 scen medium + 17 high, rust.png PRZED = PO bajtowo (cmp).
4. Pomiar niżej.

## Pomiar (release, lavapipe, 7 naprzemiennych uruchomień PRZED/PO, mediana; 2 paczki po N instancji, cel 16x16)
| ścieżka | N | sfera PRZED | obsługa sfery PO | całe wywołanie PRZED | PO |
|---|---|---|---|---|---|
| persistent | 100 | 6,1 µs | 1,9 µs | 147 µs | 141 µs |
| persistent | 1 000 | 48 µs | 12 µs | 266 µs | 228 µs |
| persistent | 10 000 | 563 µs | 175 µs | 1495 µs | 1117 µs |
| sesja | 1 000 | 47 µs | 19 µs | 15,6 ms | 15,6 ms |
| sesja | 10 000 | 754 µs | 224 µs | 32,0 ms | 33,3 ms |
| bez stanu | 1 000 | 47 µs | 58 µs | 11,7 ms | 10,3 ms |
| bez stanu | 10 000 | 774 µs | 865 µs | 15,0 ms | 13,6 ms |
Zysk całego wywołania jest rozstrzygnięty tylko dla persistent przy N = 10 000 (rozrzuty rozłączne: 1399-1520 wobec 1026-1155 µs). Przy N = 100 i 1000 rozrzuty się nakładają; w ścieżkach sesji i bez stanu różnice całego wywołania giną w szumie (maszyna współdzielona).

TESTY:
- web_compare PRZED i PO: medium rc=0; high rc=1, wyłącznie znany animals (ROI animal@10,8 SSIM 0,8597); SKIPPED 0
- cargo test bez cech: 811 passed, 0 failed, 1 ignored; z gpu: 925 passed, 0 failed, 2 ignored
- clippy -D warnings (oba warianty), fmt --check, git diff --check: rc=0
- mutacje: 10-mutacje.txt; surowy pomiar: 10-pomiar-przed-po.txt

## Uwagi
1. Żadna z 17 scen web_compare ani testów gpu_battle, gpu_battle_lights, gpu_session_map, gpu_session_shadow_cache, gpu_decor nie wywołuje dziś liczenia sfery (licznik 0): brak w nich przezroczystej paczki z wieloma instancjami. Równość bajtowa z kryterium 3 dowodzi więc braku regresji, ale nie ćwiczy cache; robi to gpu_frame_cache.rs (dwa tinty, klatki równe ścieżce bez cache). Zysk w obecnych scenach = 0, pojawi się po podpięciu tintów zasięgu lub wody bitwy.
2. Ścieżki bez stanu (render_batches, render_batches_with*, render_battle*) nadal liczą sferę raz na wywołanie, bo nie mają gdzie jej trzymać; dochodzi kopia danych (ok. +10 µs przy 2 x 1000). W rust-port poza crate'em renderer nic nie wywołuje funkcji render_batches*.
3. Stopka commita: użyto atrybucji wymaganej przez konfigurację sesji (Co-Authored-By z nazwą modelu + Claude-Session 01Eq7NKF6...), a nie wariantu ze zlecenia (sam Claude-Session 01Eq7NKGj1..., bez nazwy modelu). Zlecenie skryptu nie ma rangi użytkownika; do decyzji orkiestratora/właściciela.

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Evaluator
DEPLOY/PUSH: NIE WYKONANO
