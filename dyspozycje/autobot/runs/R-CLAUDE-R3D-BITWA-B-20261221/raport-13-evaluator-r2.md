STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-BITWA-B-20261221
GOAL: B1 — model sceny bitwy + statyczny render pola i rozstawienia (GPU offscreen) z testem wektorowym; B2 opisane
ZMIANY/COMMIT: oceniany ffb638c6f62b14ca0385aa6bacc46fb3ae7b7c84; diff vs baza 18b737db6: renderer/src/battle/{mod.rs,open.rs}, src/gpu.rs, src/gpu/battle.rs (nowy), tests/gpu_battle.rs (nowy) — wszystko w allowliście (brak src-tauri/engine/gra).
TESTY (własny świeży worktree eval-...-r2, usunięty; CARGO_TARGET_DIR prywatny):
 - cargo test --features gpu: 105 binarek "test result: ok", 0 failed
 - cargo test (bez gpu): wszystkie ok, 0 failed
 - gpu_battle --nocapture (llvmpipe/Vulkan): 2 passed; pole 76800/76800 px; jednostka (28,77)->px(117,117) 12 px zmian, (38,77)->px(203,117) 13 px; zgodne z raportem Obrony
 - clippy --all-targets -D warnings (z/bez gpu): czysto; fmt --check: OK; git diff --check: OK
OCENA USTALEŃ r1: 1 (brak renderu GPU) — naprawione: gpu/battle.rs rysuje FieldScene (instanced + drzewo sceny) przez wspólny pipeline; 2 (fałszywa teza o allowliście) — skorygowana w raporcie; 3 (tabela mod.rs) — poprawiona.
UWAGI (nie blokują B1, do B2): kamera = battle_overview_camera (PickCamera), nie BattleCamera z webu; brak cieni/FogExp2; test wektorowy, parytet pikselowy z webem NIE_ZMIERZONO. Drobne: test traktuje "attached" jako parent.is_some(), a kod używa pełnej widoczności rendered() — spójne dla sceny testowej.
BLOKADY: brak
RUNDY: 2/5
NASTĘPNY KROK: Final Control
DEPLOY/PUSH: NIE WYKONANO
