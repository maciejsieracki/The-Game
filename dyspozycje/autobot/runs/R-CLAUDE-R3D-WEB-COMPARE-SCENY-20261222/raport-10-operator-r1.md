STATUS: PASS
DOMAIN: GAME (narzędzie porównawcze renderera 3D)
TEMAT: R-CLAUDE-R3D-WEB-COMPARE-SCENY-20261222
GOAL: rozszerzyć web_compare o sceny: miasta (z plakietkami), jednostki (z paskami), mgła wojny (odkryte/ukryte), duża mapa 168x120 (kadr startowy); ta sama fikstura po obu stronach; MAE/BAD%/SSIM, zrzuty i diff w runs/<ID>/; progi bez zmian; krok CI obejmuje sceny w progu.
ZMIANY/COMMIT: 8f8be68190b8dbe98a3f2f7a82994ffa826183d6 (gałąź claude-wip/r3d-wcs, worktree /tmp/claude-0/s/652261097068/op-ws-wt), baza a308e2081.
  - rust-port/renderer/tests/gpu_web_compare.rs: WEB_COMPARE_SCENE = "" | rivers | fog | cities | units | large; scena fog = session_fog_sets(fog on) + apply_fog_of_war + fog_of_war_batches + RiverFog::from_sets, tło FOG_HIDDEN, bez mgły sceny (backdrop_scene_fog); cities = SessionObjects (modele + obrysy) + CityStatChips/city_badge_sprites (plakietki); units = SessionObjects + unit_batches + unit_plate_batches (paski); large = fikstura 168x120. Zapis scene.json (zbiory mgły / miasta / jednostki).
  - tools/web_compare/entry.ts: setFog, CityRenderer.sync (playerOwnerId 0, getMapOutlineKind 0->player, 1->war), UnitRenderer.sync z __SCENE.
  - tools/web_compare/render-web.mjs: WEB_COMPARE_SCENE_JSON -> window.__SCENE; timeout 600 s (duża mapa).
  - tools/web_compare/run.sh: pętla po WEB_COMPARE_SCENES (domyślnie terrain), wyniki w web_compare/<scena>/, RUN_DIR/<scena>/, exit 1 gdy któraś scena poza progiem.
  - tools/web_compare/README.md: tabela scen, pomiar, ustalenia.
  - .github/workflows/rust-renderer.yml: WEB_COMPARE_SCENES "terrain rivers fog cities units large", artefakt */*.png, */metrics.json, */scene.json, timeout 30 -> 45 min (ostrożnościowo, czas na runnerze NIE_ZMIERZONO).
  - dyspozycje/autobot/runs/R-CLAUDE-R3D-WEB-COMPARE-SCENY-20261222/web_compare/<scena>/ (web/rust/diff png, metrics.json, scene.json; dla cities/units także roi-*), web_compare-przed/ (pomiar PRZED).
TESTY:
  PRZED (baza a308e2081, run.sh, tylko scena terenu): MASKED MAE 0.85, BAD% 0.72, SSIM 0.9573 -> PASS (FULL MAE 0.96, SSIM 0.9518).
  PO (run.sh, WEB_COMPARE_SCENES="terrain rivers fog cities units large", rc=0, 28 s przy zbudowanym cache):
    terrain MAE 0.85 BAD% 0.72 SSIM 0.9573 PASS
    rivers  MAE 0.87 BAD% 0.85 SSIM 0.9477 PASS
    fog     MAE 0.85 BAD% 0.52 SSIM 0.9698 PASS
    cities  MAE 0.87 BAD% 0.73 SSIM 0.9571 PASS
    units   MAE 0.86 BAD% 0.73 SSIM 0.9563 PASS
    large   MAE 1.94 BAD% 2.50 SSIM 0.9640 PASS
  Wycinek wokół obiektów (obiekty < 0,3% kadru): cities 110x86 MAE 1.00 BAD% 1.15 SSIM 0.9691; units 107x87 MAE 1.09 BAD% 1.28 SSIM 0.9476 (PASS).
  cargo fmt --check (plik testu) OK; cargo clippy --features gpu --test gpu_web_compare -D warnings: brak uwag; git diff --check OK; YAML parsuje się (python yaml.safe_load).
  Adapter: llvmpipe (Mesa 25.2.8) vs Chromium SwiftShader. Natywnej aplikacji nie uruchamiano.
BLOKADY: brak.
USTALENIA (w progu, bez naprawy renderera wg dispatchu):
  1. Paski jednostek: wypełnienia PLATE_BAR_H = 0.056·HEX_R (gra/src/render/unitStatPlate.ts:94 @07d2fbd72) mają < 1 px wysokości w kadrze startowym; web rysuje z MSAA (render/scene.ts:1625 antialias: preset.antialias), Rust offscreen bez MSAA (rust-port/renderer/src/gpu/draw.rs:552 sample_count: 1) -> w 3 z 4 żetonów pasek ruchu/HP nie trafia w środki pikseli (widoczne tylko ciemne tło tabliczki). Do domknięcia tematem R3D-ANTYALIASING.
  2. Plakietka miasta: web pokazuje obrazek ikony cywilizacji, Rust pierwsze malowanie bez obrazków (rust-port/renderer/src/gpu/sprites.rs:360-367).
  3. Tekst plakietek/tabliczek: różnice rasteryzacji fontów Chromium vs port canvas (pojedyncze piksele).
RUNDY: 1/5
NASTĘPNY KROK: Evaluator (weryfikacja scen, zgodności wejścia po obu stronach, CI).
DEPLOY/PUSH: NIE WYKONANO
