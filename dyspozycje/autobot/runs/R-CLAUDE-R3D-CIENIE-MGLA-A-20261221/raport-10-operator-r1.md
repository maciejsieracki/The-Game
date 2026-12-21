STATUS: PASS
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-CIENIE-MGLA-A-20261221
GOAL: cienie słońca i mgła sceny jak web (pin 07d2fbd72) w gpu/**, jakość jako wejście API renderera.
ZMIANY/COMMIT: 44a4dc5c84e64cb21e0485ff6f1a4b0f2af209aa (gałąź claude-wip/r3d-shadow-a, worktree op-shadow-wt)
  - rust-port/renderer/src/gpu/effects.rs (nowy): QualityTier/RenderPreset, ShadowSettings, SceneFog, FrameEffects, casts_shadow/receives_shadow, pcf_soft (ref. CPU)
  - rust-port/renderer/src/gpu/shadow.wgsl (nowy): przebieg głębi z kamery światła
  - rust-port/renderer/src/gpu/draw.rs: render_batches_with(..., &FrameEffects); render_batches = NONE (obraz bez zmian); grupa 2 = mapa cieni; FLAG_RECEIVE_SHADOW
  - rust-port/renderer/src/gpu/terrain.wgsl: getShadow PCF soft (tylko słońce, diffuse+specular), fog_fragment po sRGB
  - rust-port/renderer/src/gpu.rs: moduł + reeksporty
  - rust-port/renderer/tests/gpu_shadows.rs (nowy, 4 testy)
  - dyspozycje/autobot/runs/R-CLAUDE-R3D-CIENIE-MGLA-A-20261221/{shadow_high,shadow_fog_high,fog_linear,fog_exp2}.png
  lib.rs, src-tauri, engine, front, gra/ — nietknięte.
WEB (pin 07d2fbd72):
  - scene.ts:1646-1647 shadowMap.enabled = preset.shadowsEnabled, type = PCFSoftShadowMap; :1653-1656 autoUpdate=false/needsUpdate (cache — poza zakresem A)
  - scene.ts:1661-1667 fog: FogExp2 gdy palette.fogExp, inaczej Fog(fogColor, fogNear??40, (fogFar??200)*fogFarMul)
  - mapRenderStyle.ts:560-566 roblox: fogColor 0xc8d6e0, near 60, far 680 (civ: FogExp2 0x9fcfe6, 0.0075 — też zaimplementowane)
  - scene.ts:1677-1691 sun (60,100,40) castShadow=shadowsEnabled, mapSize=shadowMapSize, camera near 0.5, far 500, ±sc, sc = max(70, max(Q,R)*R*0.55) (roblox); fill :1695-1697 nie rzuca
  - bias/normalBias: brak w gra/src (git grep) → domyślne 0/0
  - mapRenderStyle.ts:129-161: low = bez cieni, 512, fogFarMul 0.72; medium (domyślny) = bez cieni, 1024, 0.9; high = cienie, 1024, 1.0
  - cast/receive per mesh w webie (terrain/forest/peaks cast+receive, dekor :1925 tylko receive, rzeki :1399 nic); w porcie reguła „lit, opaque, trójkąty” cast+receive (batch nie niesie flag) — uwaga do kolejnego etapu.
  - three r169: shadowSide (FrontSide→rysuje tylne ściany), mgła po colorspace_fragment, kolor mgły w przestrzeni wyjścia (sRGB).
TESTY:
  PRZED: cargo test --features gpu --test 'gpu_*': 9 binarek, 37 passed, 0 failed (llvmpipe Vulkan).
  PO:
  - gpu_shadows: 4/4 PASS — cień: 73514 pikseli ziemi zgodnych z ref. CPU PCF soft (umbra 561, półcień 473, oświetlone 72480), 254 piksele remisowe pominięte, maks. błąd kanału 0 (tol. ±2); jakość Low/Medium: brak cienia, klatka bajt w bajt = klatka bez efektów, 531 pikseli umbry oświetlonych; mgła liniowa 76800 px (współczynnik 0.000..0.996) i exp2 76800 px (0.416..0.915) ±2; determinizm OK.
  - cargo test (bez gpu): 758 passed, 0 failed; cargo test --features gpu: 808 passed, 0 failed (wcześniejsze testy gpu bez zmian → NONE nie zmienia obrazu).
  - clippy --all-targets -D warnings: bez gpu 0, z gpu 0; cargo fmt --check 0; git diff --check 0.
  - Po drodze: jsmath_wiring wykrył .exp() → zamienione na js_exp (zasada parytetu Math.*).
  - CARGO_TARGET_DIR prywatny r3d-shadow-target — usunięty po bramce.
BLOKADY: brak.
UWAGI: przy bias 0 (jak web) płytka ma „shadow acne” na samej sobie (widoczne w shadow_fog_high.png) — to parytet z webem, nie błąd. Brak cache mapy cieni (autoUpdate=false w webie) — optymalizacja dla R3D-OKNO. Flagi castShadow/receiveShadow per obiekt — do przeniesienia w eksporcie batchy w kolejnym etapie (B).
RUNDY: 1/5
NASTĘPNY KROK: Evaluator (SONNET).
DEPLOY/PUSH: NIE WYKONANO
