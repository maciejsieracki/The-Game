STATUS: PASS
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-BITWA-E-20261222
GOAL: oswietlenie sceny bitwy jak web (battleScene.ts:3439-3466 pin 07d2fbd72) zamiast swiatel mapy swiata web_roblox + tone mapping ACES (exp. 1.05, :3419-3420); mapa swiata bez zmian.
ZMIANY/COMMIT: ea097faef5e4a601ada1daffa9fbe8b966371812 (worktree op-bitwae-wt, galaz claude-wip/r3d-bitwa-e), baza 673497f97.
  - rust-port/renderer/src/gpu/battle.rs: battle_lights(&FieldScene) -> SceneLights z field.lights (ambient sumowane, hemi kierunek = pozycja, directional = pozycja - target); render_battle_field[_texture] uzywa battle_lights; battle_effects ustawia aces_exposure gdy renderer.tone_mapping == ACES (4); stala ACES_FILMIC_TONE_MAPPING.
  - rust-port/renderer/src/gpu/effects.rs: FrameEffects.aces_exposure: Option<f64> (None w NONE i web_roblox = NoToneMapping), +vec4 w uniformie.
  - rust-port/renderer/src/gpu/terrain.wgsl: Scene.tone, RRTAndODTFit + ACESFilmicToneMapping three r169, kolejnosc tonemapping -> sRGB -> fog.
  - rust-port/renderer/src/gpu.rs: eksport battle_lights, ACES_FILMIC_TONE_MAPPING.
  - rust-port/renderer/tests/gpu_shadows.rs: literal FrameEffects + aces_exposure: None.
  - rust-port/renderer/tests/gpu_battle_lights.rs (nowy, feature gpu): wartosci swiatel vs web, aces 1.05 w bitwie / None na mapie swiata, roznica klatki vs stary wyglad, quad Lambert pod swiatlami bitwy vs CPU (Lambert -> ACES 1.05 -> sRGB) +-2.
  - src-tauri/src/gpu3d/battle.rs: bez zmian (wybor swiatel w rendererze, wywolania render_battle_field* juz istnialy).
TESTY:
  PRZED (sonda, centrum pola rowniny 320x240, dist 30, llvmpipe Vulkan): [142,161,70] (swiatla mapy swiata, brak tone mappingu).
  PO: centrum [136,155,61]; ten sam kadr ze starymi swiatlami/bez tone: [142,161,70] (identyczny z PRZED). Quad Lambert: GPU [158,144,120] vs CPU [158.5,144.0,120.4] (bez ACES bylby [140.8,127.6,107.4]).
  renderer bez gpu: 107 binarek, 787 passed, 0 failed. renderer --features gpu: 107 binarek, 864 passed, 0 failed (mapa swiata: gpu_shadows/terrain/session itd. zielone = brak regresji).
  src-tauri --features gpu3d --lib: 65 passed, 0 failed.
  clippy renderer --all-targets (z gpu i bez) -D warnings: 0. cargo fmt --check: OK. git diff --check: OK.
  clippy src-tauri --features gpu3d --lib: 1 blad PRE-EXISTING (MSRV 1.77.2 vs try_update w rust-port/engine/src/bridge.rs:34), identyczny na bazie bez zmian (sprawdzone git stash) — poza allowlista.
BLOKADY: brak. Uwaga: clippy src-tauri czerwony z powodu pre-existing MSRV w engine (osobny temat).
RUNDY: 1/5
NASTEPNY KROK: Evaluator.
DEPLOY/PUSH: NIE WYKONANO
