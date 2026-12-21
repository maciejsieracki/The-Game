STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-TEREN-B-20261221
GOAL: klatka terenu jak w webie poza kolorami bazowymi: oświetlenie, tone mapping/outputColorSpace jak web, bryły gór/wzgórz; testy pikseli wg referencji CPU.
ZMIANY/COMMIT: 5170bd3ef0dd25b352229c9abcab85ee31f5adfe (gałąź claude-wip/r3d-teren-b, baza 107661e67)
  - rust-port/renderer/src/gpu/lighting.rs (NOWY): SceneLights::web_roblox(), irradiance/lambert (CPU), uniform_floats
  - rust-port/renderer/src/gpu/terrain.wgsl: Lambert r169 flat (normalna z dpdx/dpdy, orientowana do kamery), hemi+słońce+fill+ambient, kolor wierzchołka
  - rust-port/renderer/src/gpu/terrain.rs: vertex = pozycja+kolor (24 B), batche solid:gora{v}/solid:wzgorze{v} (relief_geometria + kolory wierzchołków, TEREN_MATERIAL biały), uniform 208 B (VERTEX_FRAGMENT), render_terrain_lit
  - rust-port/renderer/src/gpu.rs: mod lighting + reeksporty
  - rust-port/renderer/tests/gpu_terrain.rs: reference_lambert, 3 nowe testy
  Akcesory w terrain/decor: brak (użyte istniejące pub: relief_geometria, ReliefKind, Geometry.mesh/colors, PickCamera::position).

PARAMETRY WEB 1:1 (pin 07d2fbd72, gra/src/render/scene.ts; mapa = styl roblox, D-RR-8=A):
  - :1642-1645 ACESFilmicToneMapping + exposure 1.05 TYLKO dla renderStyle==='civ' → roblox: NoToneMapping (brak w porcie, zgodnie z webem); outputColorSpace domyślny SRGB → cel Rgba8UnormSrgb.
  - :1670-1675 HemisphereLight(0xffffff, 0x88cc88, 1.05) (roblox), kierunek (0,1,0)
  - :1677-1678 DirectionalLight(0xfffef0, 1.25) pozycja (60,100,40), target (0,0,0)
  - :1695-1697 DirectionalLight(0xbcd4ff, 0.35) pozycja (-50,60,-30)
  - :3076 AmbientLight(0xffffff, 0.3) (tylko roblox)
  - :1783-1786 prizmy MeshLambertMaterial flatShading (flat_shading=true w CPU build); :1856+ gora/wzgorze instanced, TEREN_MATERIAL = Lambert vertexColors flat
  - Wzór (three r169 lights_lambert, r155+ bez skali π): out = albedo/π·(amb + mix(ground,sky,0.5·n·up+0.5) + Σ saturate(n·l)·kolor·intensywność)
  - Cienie: web włącza wg preset.shadowsEnabled/zoomLodFlags (:1646-1656, :1679-1691, :3224-3245; PCFSoft, ortho ±sc) — NIE zrobione, do osobnego tematu (proponuję R-CLAUDE-R3D-CIENIE). Mgła sceny (scene.fog, :3073-3074 roblox Fog) — też poza zakresem.

TESTY:
  PRZED (baza 107661e67): cargo test --features gpu --test gpu_terrain: 4 passed / 0 failed (llvmpipe Vulkan).
  PO: gpu_terrain 7 passed / 0 failed: 29 środków heksów lądu w ±2 od reference_lambert(n=+Y); 11 brył na 11 heksach widocznych (3256 pikseli różnicy vs render bez brył); 345 odcieni; 0 pikseli tła; determinizm bajt w bajt; library_lights_match_reference (|Δ|<1e-12).
  Pełny renderer: --features gpu 771 passed/0 failed (86 binarek); bez gpu 758 passed/0 failed.
  clippy --all-targets -D warnings: z gpu i bez — czysto. cargo fmt --check OK. git diff --check OK.
  PNG: scratchpad/r3d-teren-b/terrain_fixture.png (z bryłami, oświetlone), terrain_fixture_flat.png.
  CARGO_TARGET_DIR r3d-terenb-target usunięty po bramce; df: 24 GB wolne.
BLOKADY: brak. Uwagi: (1) cienie i mgła sceny poza zakresem — osobny temat; (2) normalna flat orientowana do kamery zamiast znaku z dFdx three (równoważne przy cull back); (3) brak porównania z Chromium (osobny temat R3D-OFFSCREEN-B).
RUNDY: 1/5
NASTĘPNY KROK: Evaluator (SONNET)
DEPLOY/PUSH: NIE WYKONANO
