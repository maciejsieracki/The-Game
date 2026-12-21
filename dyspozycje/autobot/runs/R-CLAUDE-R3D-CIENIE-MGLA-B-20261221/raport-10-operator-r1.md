STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-CIENIE-MGLA-B-20261221
GOAL: flagi castShadow/receiveShadow per typ obiektu jak web (pin 07d2fbd72) + cache mapy cieni (shadowMap.autoUpdate=false + needsUpdate)
ZMIANY/COMMIT: b8166721f751a9bd35e5ccd65fa5ef2d284658ee (gałąź claude-wip/r3d-cienie-b, baza 9986b9dc3)
- rust-port/renderer/src/gpu/effects.rs: ShadowFlags, WEB_SHADOW_FLAGS (prefiks etykiety -> flagi + linia pinu), web_shadow_flags(), casts_shadow/receives_shadow = "oświetlony nieprzezroczysty trójkąt" AND flaga web (etykiety spoza tabeli: stara reguła), shadow_scene_key(), ShadowMapCache {mark_needs_update, passes}.
- rust-port/renderer/src/gpu/draw.rs: render_batches_cached / render_batches_cached_target (mapa cieni trzymana w cache, pass tylko gdy zmienił się klucz casterów/światła, rozmiar mapy albo needsUpdate); render_batches_with_target deleguje ze świeżym cache (zachowanie bez zmian).
- rust-port/renderer/tests/gpu_shadow_flags.rs: 3 testy (tabela = pin; non-caster nie zmienia mapy cieni; licznik passów).
Tabela (gra/src @07d2fbd72): prism scene.ts:1790-1791 (T,T); solid:gora :1840-1841 (T,T); solid:wzgorze :1849-1850 (T,T); coast scene.ts:2767-2768 (F,T); backdrop:ocean :3039 (F,F); backdrop:frame :3056-3057 (T,T); las/djungla :1806-1807 (T,T); improvement/deposit/village mergeDecor.ts:143-144 (T,T; collapseToMergedMesh main.ts:3382/3410/17091); wonder wonderModels.ts:38-39 (T,T); city robloxCity/bronzeCity.ts:61 (T,T); unit (F,F – brak ustawienia w units.ts, domyślne three); outline (F,F).
TESTY:
PRZED (baza, --features gpu): 101 binarek, 839 passed, 0 failed.
PO --features gpu: 102 binarki, 842 passed, 0 failed (adapter llvmpipe/Vulkan, testy GPU realnie wykonane, nie SKIPPED).
PO bez gpu: 102 binarki, 777 passed, 0 failed.
gpu_shadow_flags: non-caster: różnica unit 2520 px, poza obrysem płyty 0; wonder 3705 px, poza obrysem 1296 (cień). Cache: 7 klatek -> 3 passy (1 start, ruch castera, needsUpdate); klatka z cache == klatka bez cache bajt w bajt; dodanie non-castera nie przelicza.
gpu_shadows (A) 4/4 PASS bez zmian (obraz High bez regresji dla etykiet spoza tabeli).
clippy -D warnings (z gpu i bez, --all-targets): OK; cargo fmt --check OK; git diff --check OK.
BLOKADY: brak. Uwagi: (1) w Rust batch miasta/dekoru to węzeł sceny bez rozróżnienia korpus/dach, więc city/improvement mają (T,T) zbiorczo (web: dachy tylko cast) – przybliżenie; (2) mapa cieni web jest odświeżana też przy zmianie LOD/mgły (scene.ts:3249, :3659) – tu klucz casterów wykrywa to automatycznie, mark_needs_update dostępne dla wywołującego; (3) session_map/pętla okna nie zostały jeszcze przełączone na render_batches_cached (poza allowlistą src-tauri) – do wpięcia w kolejnym temacie; (4) nowe API nie jest re-eksportowane w src/gpu.rs (poza allowlistą) – dostępne przez gpu::effects / gpu::draw.
RUNDY: 1/5
NASTĘPNY KROK: Evaluator
DEPLOY/PUSH: NIE WYKONANO
