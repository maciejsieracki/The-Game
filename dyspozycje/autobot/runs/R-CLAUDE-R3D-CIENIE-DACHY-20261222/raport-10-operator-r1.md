STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-CIENIE-DACHY-20261222
GOAL: flagi castShadow/receiveShadow modeli miast i ulepszeń per część jak web (pin 07d2fbd72), uzupełniona tabela WEB_SHADOW_FLAGS, test flag + regresja pikselowa mapy.
ZMIANY/COMMIT: 821202815a6323b2d31e949c772582d9644f855c (gałąź claude-wip/r3d-dachy)
- src/gpu/objects.rs: city_batches dopisuje do etykiety tag węzła źródłowego `~cr|~c-|~-r|~--` (tag_node_shadow, jak shadow_tag w gpu::battle); prefiks `city:c<i>#` zachowany.
- src/gpu/effects.rs: ShadowFlagRow.per_node, NODE_SHADOW_TAG_SEP='~', node_row; wiersz `city:` czyta tag, fallback cast-only.
- tests/gpu_shadow_flags.rs: tabela + parsowanie tagów; tests/gpu_units.rs: nowy city_shadow_flags_per_mesh_as_web.
USTALENIE WEB (różni się od założenia dispatchu): w pinie GAME_MAP_RENDER_STYLE='roblox' (mapRenderStyle.ts:40), cities.ts:241-250 → buildMiastoKamien/buildMiastoBraz. Wszystkie części B/CYL/CONE (ciało i dach) mają TYLKO castShadow (miasto-kamien.ts:106,120,133; miasto-braz.ts:116,130,143), `plac` (CircleGeometry) bez flag. bronzeCity.ts/robloxCity.ts (ciało cast+receive, dach cast) to styl legacy, nieużywany na mapie. Poprzedni wiersz `city:` cast+receive był więc błędny. Ulepszenia: collapseToMergedMesh (main.ts:17091) → jeden mesh cast+receive (mergeDecor.ts:143-144) — bez podziału ciało/dach w webie, wiersz `improvement:` bez zmian.
TESTY:
- PRZED (5 plików gpu_*: shadow_flags, units, session_objects, session_map, session_shadow_cache): 12/12 ok.
- PO: te same 13/13 ok (nowy test: tagi {"c-":76,"--":2}, zmienione 222 px, footprint miast 1054 px, poza footprintem 0 px).
- cargo test --features gpu: 865 passed, 0 failed; bez gpu: 787 passed, 0 failed (llvmpipe/Vulkan).
- clippy --features gpu --all-targets -D warnings: czysto; fmt --check: 0; git diff --check: 0.
- CARGO_TARGET_DIR usunięty po bramce.
BLOKADY: brak. Uwaga: realne GPU NIE_ZMIERZONO (tylko llvmpipe).
RUNDY: 1/5
NASTĘPNY KROK: Evaluator
DEPLOY/PUSH: NIE WYKONANO
