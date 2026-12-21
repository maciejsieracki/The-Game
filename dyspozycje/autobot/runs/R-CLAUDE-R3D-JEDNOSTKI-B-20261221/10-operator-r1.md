# R-CLAUDE-R3D-JEDNOSTKI-B-20261221 — Operator, runda 1

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-JEDNOSTKI-B-20261221
GOAL: domknąć wygląd obiektów jak web (pin 07d2fbd72): materiały Standard/Phong/Physical jak three r169, tekstury map, polygonOffset, linie/nakładki z eksportu sceny CPU.

## Odczyt webu (pin 07d2fbd72, git grep)
- Jednostki: wyłącznie `MeshStandardMaterial` (np. `braz-miecznik-opus5.ts:133-134` `mat(color, metalness = 0.1, roughness = 0.7, …)`; to samo `braz-konnica-opus5.ts:157-158`, `braz-lucznik-nubijski-opus5.ts:113-114`, `braz-procarz-opus5.ts:121-122`).
- `MeshPhongMaterial` występuje w `gra/src/render` tylko na liście `fogDim.ts:13`; Physical/Toon — brak w budowniczych jednostek/miast.
- `map:` w `gra/src/render` tylko na `SpriteMaterial` (`cities.ts:822` bunt, `cityMapStatChip.ts:1112`, `cityOkolicaOverlay.ts:214`) — żadna siatka jednostki/miasta/terenu nie ma tekstury.
- `polygonOffset`: w CPU porcie `rivers/mod.rs:111` (2,2) i `models/misc/range.rs:536` (−2,−2).
- Linie: `cityMapOutline.ts:19-64` — dwie `LineLoop` (LineBasic, transparent, depthWrite false, renderOrder 12).

## ZMIANY/COMMIT
Allowlista: `rust-port/renderer/src/gpu/**`, `rust-port/renderer/tests/gpu_*.rs`, ten katalog runs. Bez zmian w modułach CPU (akcesory nie były potrzebne).
- `src/gpu/draw.rs`: `Shading` {Unlit, Lambert, Phong{specular, shininess}, Standard{metalness, roughness}} zamiast `unlit: bool`; `BatchMaterial.polygon_offset` → `DepthBiasState` (slope_scale = factor, constant = units, tylko trójkąty); `BatchTopology` {Triangles, Lines} (LineList, bez cullingu); `BatchTexture` (RGBA8, sRGB/NoColorSpace, flipY, łańcuch mip 2×2 box, sampler three: Linear/LinearMipmapLinear/ClampToEdge), grupa bindów 1 (tekstura białego texela 1×1 gdy brak mapy); UV w wierzchołku (lokacja 14); instancja +2×vec4 (specular/shininess, metalness/roughness/model); uniform + macierz widoku (normalne w przestrzeni widoku dla geometryRoughness).
- `src/gpu/terrain.wgsl`: three r169 `BRDF_GGX` (V_GGX_SmithCorrelated, D_GGX, F_Schlick), `BRDF_BlinnPhong`, Standard: diffuse·(1−metal), F0 = mix(0.04, color, metal), roughness = min(max(r, 0.0525) + geometryRoughness, 1); światło pośrednie tylko dyfuzyjne (brak envMap → iblIrradiance = 0); OPAQUE → alfa 1; mapa mnoży kolor dyfuzyjny.
- `src/gpu/objects.rs`: mapowanie materiałów (Standard/Physical → Standard z metalness/roughness, Phong → domyślne three 0x111111/30, Toon → Lambert, LineBasic → Unlit), `polygon_offset`, UV, `LineLoop` → odcinki (`line_loop_segments`), nowe `city_outline_batches`; `city_batches` bez zmian zakresu.
- `src/gpu/terrain.rs`, `src/gpu.rs`: nowe pola / reeksporty.
- Testy: nowe `tests/gpu_reference.rs` (referencja CPU wzorów three r169 + stałe świateł z `scene.ts`), `tests/gpu_materials.rs` (cieniowanie, mapa, polygonOffset, determinizm, PNG), rozszerzony `tests/gpu_units.rs` (referencja Standard/Phong z kierunkiem widoku z promienia piksela, obwódki miast jako linie, brak sprite'ów w eksporcie).
- PNG: `materials-b.png` (MD5 4900d60c7c105f9f719dc495d3ec37d3), `units-fixture-b.png` (MD5 93524ca51d7a879f81e49a110daf6f9f).

## TESTY (CARGO_TARGET_DIR prywatny r3d-unitsb-target, llvmpipe/Vulkan)
- PRZED (`cargo test --features gpu`, baza 6de6d29c8): 87 zestawów, 776 passed / 0 failed / 1 ignored. Bez `gpu` PRZED: NIE_ZMIERZONO.
- PO `cargo test --features gpu`: 89 zestawów, 784 passed / 0 failed / 1 ignored (to samo ignorowane co przed).
- PO `cargo test` (bez gpu): 89 zestawów, 758 passed / 0 failed / 0 ignored.
- `cargo clippy --all-targets -D warnings` z `--features gpu` i bez: czysto. `cargo fmt --check`: OK. `git diff --check`: OK.
- Pomiary: Lambert/Phong/Standard(0.1/0.7, 0.05/0.85) 2120 pikseli ±0 vs referencja CPU; Standard 0.55/0.32 i 0.9/0.2 ±1. Mapa NoColorSpace: 1681 pikseli, najgorzej ±3 sRGB / ±1,73 bajta liniowo (tolerancja: ±2 sRGB lub ±1,5 liniowo); sRGB: ±1. polygonOffset: bez offsetu 17121/19876 (z-fighting), (−2,−2) 0/36997, (+2,+2) 36997/0. Jednostki: 568/568 pikseli właściciela wyjaśnione (3 przez referencję Standard). Obwódki: 356/356.

## BLOKADY / UWAGI
- Sprite'y: eksport drzew jednostek i miast nie zawiera sprite'ów (asercja w teście); sprite buntu i chipy statystyk są poza modelem i wymagają rastra glifów (etykiety — poza zakresem).
- Tekstury: ścieżka mapy działa i jest testowana, ale żadna siatka jednostki/miasta/terenu z webu jej nie używa (`MeshBatch.texture = None` z `scene_batches`).
- polygonOffset: jednostka `units` w Depth32Float to 2^(e−23) zamiast stałego 2^−24 dla D24 w WebGL — dla głębokości w [0,5;1) to ta sama wartość; poza tym zakresem NIE_ZMIERZONO wobec Chromium.
- Toon → Lambert (brak gradientu toon; web jednostek/miast go nie używa). Phong ma tylko domyślne specular/shininess (Material CPU nie ma tych pól; żaden budowniczy nie tworzy Phonga).
- Brak porównania z zrzutem Chromium (R3D-OFFSCREEN-B).

RUNDY: 1/5
NASTĘPNY KROK: Evaluator (SONNET)
DEPLOY/PUSH: NIE WYKONANO
