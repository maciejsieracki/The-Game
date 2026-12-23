STATUS: PASS
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-CIENIE-CACHE-20261223
GOAL: mapa cieni przeliczana tylko w warunkach webowych (needsUpdate), także w ścieżce presetów jakości i przy przełączaniu low/medium/high; licznik przeliczeń jako diagnostyka.

WEB (pin 07d2fbd72, git show):
- scene.ts:1646-1655 shadowMap.enabled = preset.shadowsEnabled; autoUpdate=false, needsUpdate=true przy pierwszym renderze.
- scene.ts:3245-3249 zoom LOD: enabled = zoomFlags.shadows; needsUpdate tylko przy powrocie do cieni.
- scene.ts:3659 setFog: needsUpdate gdy touchedMeshes>0.
- main.ts:3398/3426 wioski/obozy changed; :17100 nowy caster ulepszenia; :17225 bulk ulepszeń; :44329 co klatkę tylko isAnimating||galleryOn.
- Kamera (pan/zoom bez zmiany LOD) NIE ustawia needsUpdate. shadowMap.enabled=false => three nie rysuje shadow pass. Zmiana presetu = przebudowa sceny (1 pass). Rozmiar mapy: sun.shadow.mapSize (scene.ts:1681) z presetu.

ROZPOZNANIE RUST (przed): cache (ShadowMapCache, klucz shadow_scene_key) już był w obu ścieżkach (render_batches_cached_target i render_batches_persistent_target / GpuFrameCache). Błąd w ścieżce presetów: klatka z effects.shadow=None (Low/Medium) zmieniała klucz i rozmiar mapy na 1x1 => liczona i kodowana jako przebieg cieni (czyszczenie), a mapa High była wyrzucana; High->Medium->High = 2 przebiegi zamiast 1 (web: 0 + 1).

ZMIANY/COMMIT: 88832dfb1d22e824834420ff31ec5c2384ba20c0 (gałąź claude-wip/r3d-cienie)
- rust-port/renderer/src/gpu/effects.rs: ShadowMapCache::take_update(key, Option<size>) — None = brak przebiegu i licznika, klucz zapamiętany (następna klatka z cieniami przelicza dokładnie raz), needs_update zachowane jak w three; take_map (przy braku cieni wiązana dowolna istniejąca mapa); redrawn_last_frame(); dokumentacja warunków webowych.
- rust-port/renderer/src/gpu/draw.rs: obie ścieżki używają nowego API; FrameCacheStats::shadow_redrawn; GpuFrameCache::shadow_passes().
- rust-port/renderer/tests/gpu_shadow_cache_presets.rs (nowy): mapa 168x120, efekty z QualityEffects.
Allowlista zachowana (tylko rust-port/renderer/src, tests); src-tauri, .github, gra/ nietknięte.

TESTY:
- PRZED (baza 7f49d28bc, nowy test): FAIL — "passes after High x5 + Medium x5: 2" (oczekiwane 1); sesja High/Low/Medium/High x5: passes 3 (oczekiwane 2).
- PO: gpu_shadow_cache_presets 2/2 ok: 5 klatek bez zmian => 1 przebieg (shadow_redrawn tylko w klatce 0); Medium x5 => 0 przebiegów; Medium->High => +1; zmiana casterów => +1; needsUpdate przy wyłączonych cieniach czeka na klatkę z cieniami => +1 (razem 4); sesja High/Low/Medium/High => 2. Obraz z cache == bez cache bajt w bajt (assert_eq na RGBA, MAE=0), także High po przełączeniu.
- Czas klatki 168x120 640x400 (llvmpipe, offscreen, ładunek równoległy — szum): przebieg 1 PRZED (bez cache) [231,169,162,159,161] ms, PO (GpuFrameCache) [161,83,81,85,90] ms; przebieg 2 PRZED [325,343,447,410,316], PO [305,151,163,150,114] ms. shadow_scene_key całej mapy 1,3–2,1 ms.
- cargo test --release (bez gpu): 802 passed, 0 failed. cargo test --release --features gpu: 907 passed, 0 failed (adapter llvmpipe, bez SKIP w testach cieni).
- tools/web_compare/run.sh, WEB_COMPARE_SCENES=all: rc=0, 12 scen w progach (progi bez zmian).
- cargo clippy --all-targets -D warnings (z gpu i bez): ok. cargo fmt --check: ok. git diff --check: ok.
- CARGO_TARGET_DIR (worktree/.target) usunięty po bramkach.

BLOKADY: brak.
UWAGI: koszt hashowania klucza (~2 ms/klatkę na 168x120) pozostaje — to wykrywanie zmian casterów zamiast ręcznego needsUpdate; poza zakresem.
RUNDY: 1/5
NASTĘPNY KROK: Evaluator.
DEPLOY/PUSH: NIE WYKONANO
