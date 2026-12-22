STATUS: PASS
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-MEDALION-OBRAZY-20261222
GOAL: obrazki medalionu cywilizacji (sygnet + portret władcy) na plakietkach miast w 3D, jak web pin 07d2fbd72.
ZMIANY/COMMIT: (SHA w odpowiedzi Operatora; gałąź claude-wip/r3d-medal)
- Web (rozpoznanie, git show 07d2fbd72): main.ts:10361-10362 wstrzykuje civIconSvg(id,40) (ui/icons/brand/civilizations/*.svg przez civ-icon-map.json, normalizeSvg) i leaderPortraitUrl(civId,era) (gra/src/assets/portrety/*.jpg, epoka round(era)-1 z cofaniem do wcześniejszej). makeCityMapBadgeSprite (cityMapStatChip.ts:1060-1124): pierwsze malowanie bez obrazu, każdy Image.onload → repaint + needsUpdate; tło medalionu = ownerColor; prod icon tylko przy prodActive.
- rust-port/renderer/assets/badge/: kopie bajt w bajt 16 SVG cywilizacji, 45 portretów, civ-icon-map.json + SOURCES.txt + MANIFEST.sha256 (620 KB).
- src/cities/overlay/badge_assets.rs (nowy): BundledBadgeAssets (CityMapBadgeAssets) — civ_icon_svg/normalize_svg/civSvgRel/leader_portrait_jpeg 1:1, offline (include_bytes), 4 testy (w tym „plakietka ma piksele medalionu”: version 3, >200 px zmienionych; miasto-państwo version 2).
- gpu/sprites.rs: city_badge_sprites(…, assets, dpr, textures) — tekstura po wszystkich repaintach, cache per klucz (statTexCache).
- src-tauri/src/gpu3d/scene.rs: Some(&BundledBadgeAssets) w oknie (minimalnie, 1 wywołanie + import).
- tests/gpu_web_compare.rs + tools/web_compare/entry.ts: te same obrazy po obu stronach (entry: setCityMapBadgeCivSigil/LeaderPortrait na plikach pinu, czekanie 1,5 s na onload); README: tabela przed/po.
TESTY:
- PRZED (cities): FULL MAE 0.42 SSIM 0.9799; ROI city@10,8 MAE 0.88 SSIM 0.9882; city@12,5 0.95/0.9849; city@13,10 1.43/0.9849 — PASS.
- PO (cities): FULL MAE 0.39 SSIM 0.9804; ROI 0.67/0.9916, 0.66/0.9910, 0.80/0.9937 — 3/3 PASS, wszystkie lepsze; progi bez zmian.
- run.sh 6 scen (terrain rivers fog cities units large) rc=0.
- renderer: cargo test i cargo test --features gpu — 0 failed; clippy --all-targets -D warnings (z gpu i bez) czyste; fmt --check OK.
- src-tauri: cargo test --features gpu3d --lib 76 passed 0 failed 1 ignored; clippy --features gpu3d --lib -D warnings -A clippy::incompatible_msrv czysty; fmt OK. git diff --check OK.
- Zrzuty: web_compare/<scena>/, web_compare_przed/cities/, medalion-roma-{przed,po}-{web,rust}.png.
BLOKADY: brak. Uwaga: ikony produkcji (prodIconSvgFn) nie są dołączone (prod_icon_svg = None) — poza zakresem dispatchu; scena porównawcza używa tylko 'grecy'.
RUNDY: 1/5
NASTĘPNY KROK: Evaluator.
DEPLOY/PUSH: NIE WYKONANO
