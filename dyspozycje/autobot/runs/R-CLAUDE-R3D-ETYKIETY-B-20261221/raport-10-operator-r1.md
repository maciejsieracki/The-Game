STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-ETYKIETY-B-20261221
GOAL: paski HP/ruchu jednostek na mapie jak web; pick(screen_xy, camera) na obrazie GPU (jednostka > miasto > heks > tło) spójny z rendererem GPU i odwrotną projekcją CPU; center sprite'ów z eksportu.
ZMIANY/COMMIT: 5af29d56c6cb555d64e6d0e56acb362083a3ac08 (gałąź claude-wip/r3d-labels-b, baza bd45a6b24)
  - rust-port/renderer/src/gpu/plates.rs (nowy): overlay_world_matrices, overlay_batches, plate_texture, cached_plate_textures, unit_plate_batches
  - rust-port/renderer/src/gpu/pick.rs (nowy): pick, project_to_pixel, GpuPick, PickTargets
  - rust-port/renderer/src/gpu.rs: moduły + re-eksporty
  - rust-port/renderer/src/gpu/sprites.rs: tylko dokumentacja (center, zakres)
  - rust-port/renderer/tests/gpu_sprites.rs: +3 testy (mod plates)
  - rust-port/renderer/tests/gpu_pick.rs (nowy): 2 testy
  Moduły CPU renderera: bez zmian (wystarczyły istniejące publiczne API).

WEB (pin 07d2fbd72):
  - Paski: gra/src/render/unitStatPlate.ts. To NIE są sprite'y, tylko siatki w jednej grupie odchylonej o -52° (PLATE_TILT_RAD :299, buildPlateGroup :770-812), y = PLATE_BG_Y. Wypełnienia są zakotwiczone przy lewej krawędzi, scale.x = PLATE_BAR_W·frac (:748-754). makeFlatMaterial :379-393 (emissive, depthTest false, DoubleSide, toneMapped false). Progi hpBandFor :456-460: ≤0,30 czerwień 0xd44b3c, ≤0,60 bursztyn 0xd9a133, inaczej zieleń 0x50b070 (unitVitalsPalette.ts). renderOrder: 11 tło, 12 wypełnienia, 13 kreska.
  - Miasta: na mapie webu nie ma paska HP miasta (cities.ts / cityMapStatChip.ts — brak). Nic nie dodano.
  - Pick: main.ts:2175-2192. pickMapTarget najpierw robi raycast jednostek (pickUnitIdAt), potem pickHexAt → pixelToHex (input/picker.ts). Miasto nie ma osobnego raycastu: wybiera się je przez heks. Sprite'y nie są pickowalne. Tolerancja: brak, bo test promień/trójkąt jest dokładny.
  - center: web nie ustawia sprite.center dla sprite'ów z eksportu sceny (glif rewolty cities.ts:791-831, glif oblężenia siegeMarker.ts:35-49; grep „center” daje tylko textAlign). from_export zostaje więc z domyślnym (0.5, 0.5). Punkt (3) nie wymaga zmian w kodzie.

DECYZJE TECHNICZNE:
  - Pick w porcie dodaje klasyfikację: City, gdy heks wskazany przez łańcuch webu ma miasto; Background, gdy promień nie istnieje (pusty prostokąt) albo fallback płaszczyzny (PlaneCoarse) trafia w heks spoza mapy (topYAt = 0). Web zwraca wtedy heks spoza mapy. Pole hex() pozostaje zgodne z webem dla wszystkich klas oprócz tła.
  - Piksel ↔ klient: prostokąt (0, 0, W, H), środek piksela to x + 0,5. Jest to ta sama kamera, którą dostaje potok GPU.
  - Węzły tabliczki z teksturą, której nie da się rozwiązać (medalion właściciela wymaga assetów portretu/sygnetu), są pomijane, a nie rysowane jako białe kwadraty. Tło, ramkę Mocy i cyfry maluje port CPU.

TESTY:
  PRZED (baza bd45a6b24): cargo test --features gpu --test gpu_sprites → 4 passed; gpu_units → ok (adapter llvmpipe/Vulkan).
  PO:
  - cargo test --features gpu --test gpu_sprites → 7 passed. Paski HP dla HP 10/5/2: pasma Full/Mid/Low, narysowane x 121..199 / 121..160 / 121..137 przy oczekiwanych 120,93..199,07 / 120,93..160,00 / 120,93..136,56 (±2 px). Brak kolorów innych pasm, determinizm OK.
  - cargo test --features gpu --test gpu_pick → 2 passed. Sprawdzone:
    - każda z 3 jednostek trafiona przy swoim tokenie;
    - miasto bez jednostki daje City, miasto z jednostką daje Unit;
    - ≥20 środków heksów daje Hex;
    - 30 punktów siatki zgodnych z CPU pick_map_target i pixel_to_hex;
    - project_to_pixel = camera_view_proj_wgpu (<1e-3 px);
    - tło spoza mapy i pusty prostokąt dają Background;
    - piksele jednostek różnią się od klatki bez jednostek;
    - pod heksami nie ma koloru czyszczenia;
    - unit_plate_batches = 4 partie na token i zmienia klatkę.
  - Pełne cargo test --features gpu: 793 passed, 0 failed, 1 ignored (wcześniejszy), EXIT 0, 0 SKIPPED.
  - Pełne cargo test (bez gpu): 758 passed, 0 failed, EXIT 0.
  - cargo clippy --all-targets -D warnings: z gpu 0, bez gpu 0. cargo fmt --check 0. git diff --check 0.
  - Klatki: <target>/gpu_sprites/plate_half_hp.png, hp_bar_low.png (obejrzane: ciemna tabliczka, niebieski ruch, złota kreska, bursztynowy HP do połowy). Target prywatny /tmp/claude-0/s/652261097068/r3d-pick-target usunięty po bramce.
BLOKADY: brak. Uwagi:
  (1) Medalion właściciela i pole Mocy z kolorem właściciela nie są rysowane, dopóki nie ma resolvera assetów medalionu. Pole Mocy rysuje się, gdy field_power_m > 0.
  (2) Klasy City i Background to rozszerzenie portu ponad zwrot webu (web zwraca tylko heks). Opisane w gpu/pick.rs.
  (3) gpu_pick.rs jest pod #![cfg(feature = "gpu")], tak jak inne testy gpu_*. Kontrole picku działają bez adaptera, a SKIPPED dotyczy tylko testu renderującego.
RUNDY: 1/5
NASTĘPNY KROK: Evaluator (SONNET)
DEPLOY/PUSH: NIE WYKONANO
