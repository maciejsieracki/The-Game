STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-JEDNOSTKI-A-20261221
GOAL: offscreen GPU rysuje na terenie modele jednostek i miast jak web (styl roblox): geometria/kolory/skala/pozycja na heksie i kolor gracza 1:1 z web.
ZMIANY/COMMIT: e7b19bcdb698fa84b1b666336e431798565cdd99 na claude-wip/r3d-units-a (baza 7ab97c52d), worktree /tmp/claude-0/s/652261097068/op-units-wt.
  Allowlista (7 plików):
  - rust-port/renderer/src/gpu/draw.rs (NOWY): wspólny potok siatek MeshBatch/BatchMaterial; Lambert flat (normalna z pochodnych) i smooth (normalne wierzchołków + macierz normalnych = odwrotna transpozycja, odwrócenie dla tylnych ścian), Basic bez oświetlenia, emissive; przezroczystość = three NormalBlending (SRC_ALPHA/ONE_MINUS_SRC_ALPHA, alfa ONE/ONE_MINUS_SRC_ALPHA); depthWrite/depthTest (LessEqual/Always); side -> culling; wyznacznik < 0 -> odwrócona ściana przednia; kolejność jak three r169: nieprzezroczyste stabilnie wg renderOrder, potem przezroczyste wg renderOrder i od tyłu do przodu; potoki buforowane per klucz stanu.
  - rust-port/renderer/src/gpu/objects.rs (NOWY): scene_batches(Scene) przez istniejący Scene::export_gpu (rozbicie grup tablicy materiałów), unit_batches(MapUnitRenderer), city_batches(CityRenderer), render_world(teren + obiekty). Bez duplikowania modeli: geometria/pozycja/skala/kolor z istniejących modułów CPU.
  - rust-port/renderer/src/gpu/terrain.rs: TerrainBatch = alias MeshBatch, render_terrain_lit -> draw::render_batches (usunięty zdublowany potok).
  - rust-port/renderer/src/gpu/terrain.wgsl: atrybuty normalnych/flag/macierzy normalnych, ścieżki unlit/smooth, kodowanie sRGB w shaderze (three sRGBTransferOETF), cel Rgba8Unorm (wcześniej Rgba8UnormSrgb) — żeby mieszanie przezroczystych szło na wartościach zakodowanych jak w WebGL na canvasie.
  - rust-port/renderer/src/gpu.rs: moduły draw/objects + re-eksporty.
  - rust-port/renderer/tests/gpu_units.rs (NOWY).
  - dyspozycje/autobot/runs/R-CLAUDE-R3D-JEDNOSTKI-A-20261221/units_fixture.png (MD5 98408c3b13a537a31b25cce65243d411, 640x480).
  Brak zmian w CPU modułach renderera (akcesory niepotrzebne), src-tauri, engine, front, gra/, spike.
WEB (pin 07d2fbd72, git show) — parametry i ich źródło w porcie:
  - units.ts:229-233 unitTerrainRelief (wzgórza 0.22R, góry 0.34R); :239-248 OWNER_COLORS; :250 ownerColor; :259 TOKEN_LIFT 0.01R; :262 CITY_UNIT_EXTRA_LIFT 0.28R; :263 CITY_UNIT_OFFSET 0.38R; :265 CITY_UNIT_OFFSET_ANGLE PI/2; :266 CITY_UNIT_SCALE 1.22; :440-447 pierścień właściciela (OUTER 0.90R, WIDTH 0.045R, OPACITY 0.42, LIFT 0.006R, WAR 0xff4444/0.38/x1.1); :5982-6000 _tokenPlacement + skala na mieście; :6008-6043 _attachOwnerRing (MeshBasic, transparent, depthWrite false, DoubleSide); :6107/:6148 sync. W porcie: map_units/consts.rs, map_units/mod.rs (token_placement), map_units/token.rs (attach_owner_ring, ring_material), models/unit_core/routing.rs (build_model z kolorem właściciela).
  - cities.ts:85 terrainTopY; :95-104 OWNER_COLORS; :141 CITY_LIFT 0.008R; :143 CITY_MODEL_SCALE 1.38; :232 buildSettlementModelForStyle; :513-514 yBase = topY + CITY_LIFT; :540/:574 scale.setScalar(1.38). W porcie: models/cities/renderer.rs (doc-linie tam wg pinu edb8fb56/86d510c66 — przesunięte o ~3 linie względem 07d2fbd72, wartości identyczne).
  - scene.ts:1643-1644 ACES tylko styl civ (roblox = NoToneMapping) — bez zmian względem TEREN-B.
TESTY:
  PRZED (baza 7ab97c52d, llvmpipe Vulkan): cargo test --features gpu --test gpu_terrain 7 passed/0 failed. Pełny renderer wg raportu TEREN-B (ta sama baza kodu): --features gpu 771/0, bez gpu 758/0 (nie powtarzałem pomiaru pełnego PRZED).
  PO (e7b19bcdb, CARGO_TARGET_DIR=civ3-target, CARGO_INCREMENTAL=0):
  - tests/gpu_units.rs 3/3: units_and_cities_drawn_in_owner_colours (6 obiektów widocznych w swoich prostokątach ekranowych: 108-238 pikseli różnych od terenu na obiekt; 568 pikseli zależnych od koloru gracza, 568/568 wyjaśnione referencją CPU: Lambert sRGB(albedo/π·irr(n)) w ±3 dla pewnej normalnej przy świetle web albo pierścień NormalBlending nad klatką bez pierścieni (także pierścień na pierścieniu sąsiada) w ±3; właściciel 0: 326, właściciel 1: 242; 18 materiałów zależnych od koloru); depth_orders_objects (kolejność jednostki/miasta bez wpływu na bajty; jednostka na heksie miasta przed miastem w środku; 82 piksele tylko-miasta zachowane; każdy piksel pary = jeden z obiektów); objects_render_deterministically (bajt w bajt). SKIPPED bez adaptera jak gpu_offscreen.
  - gpu::draw::tests 2/2 (kolejność rysowania, macierz normalnych/wyznacznik).
  - gpu_terrain 7/7 i gpu_offscreen 3/3 po przejściu terenu na wspólny potok i kodowanie sRGB w shaderze.
  - Pełny renderer --features gpu: 87 binarek, 776 passed / 0 failed (771 + 5 nowych). Bez gpu: 87 binarek, 758 passed / 0 failed.
  - cargo clippy --all-targets --features gpu -D warnings: czysto; bez gpu: czysto. cargo fmt --check: OK. git diff --cached --check: OK.
  - PNG obejrzany: 4 wojowników (2 żółte, 2 czerwone) z pierścieniami heksów (żółty / czerwony + czerwony pierścień wojny dla wrogiego), 2 osady epoki kamienia na heksach (3,3) i (6,4); jednostka na mieście przesunięta i podniesiona.
BLOKADY: brak.
UWAGI (PASS-WITH-NOTES):
  1. MeshStandard/Physical/Phong/Toon cieniowane modelem Lambert (bez speculara/PBR) — odstępstwo do zmierzenia vs web (NIE_ZMIERZONO); test koloru gracza jest samospójny dla tego modelu.
  2. Nie rysowane w tym przebiegu: tekstury `map`, polygonOffset, sprite'y, linie (obrysy miast), nakładki (plakietki, HP, etykiety), cienie, mgła sceny — zakres B/kolejnych tematów.
  3. Zmiana celu terenu z Rgba8UnormSrgb na Rgba8Unorm + kodowanie w shaderze (uzasadnienie: mieszanie jak WebGL); testy terenu w tolerancji ±2 nadal PASS.
  4. Brak porównania z Chromium (R3D-OFFSCREEN-B).
  5. Użyto CARGO_TARGET_DIR=civ3-target zgodnie z poleceniem zadania (dispatch wskazywał prywatny r3d-units-target); prywatnego katalogu nie tworzono.
RUNDY: 1/5
NASTĘPNY KROK: Evaluator (SONNET) — przegląd diffu e7b19bcdb vs 7ab97c52d, bramki gpu_units/gpu_terrain, pełny renderer z gpu i bez, clippy, fmt, obejrzenie PNG.
DEPLOY/PUSH: NIE WYKONANO
