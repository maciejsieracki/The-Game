STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-BITWA-B-20261221
GOAL: B1 — model sceny bitwy + statyczny render pola i rozstawienia na GPU z testem wektorowym
ZMIANY/COMMIT: ffb638c6f62b14ca0385aa6bacc46fb3ae7b7c84 (baza 2718d1771), gałąź claude-wip/r3d-bitwa-b
 - rust-port/renderer/src/gpu/battle.rs (nowy): battle_instanced_batches (InstancedMesh -> MeshBatch, count instancji, kolor material x instanceColor, pomija odłączone/ukryte), battle_batches, battle_overview_camera, battle_clear_color, render_battle_field
 - rust-port/renderer/src/gpu.rs: mod + re-eksport
 - rust-port/renderer/tests/gpu_battle.rs (nowy, --features gpu)
 - rust-port/renderer/src/battle/mod.rs: tabela modułów zaktualizowana (units/dynamics/picking istnieją; wiersz gpu::battle) — ustalenie 3
KOREKTA RAPORTU OPERATORA (ustalenie 2): twierdzenie, że rysowanie GPU jest „poza allowlistą”, było błędne — allowlista rust-port/renderer/src/** obejmuje src/gpu; poza nią jest tylko wpięcie w src-tauri. Render GPU dostarczony w tej rundzie.
TESTY:
 - cargo test --features gpu --test gpu_battle: 2 passed (llvmpipe/Vulkan); pole pokrywa 76800/76800 px; jednostki (28,77)->px(117,117) 12 px zmian, (38,77)->px(203,117) 13 px zmian; dwa rendery bajt w bajt
 - cargo test --features gpu --lib battle: 27 passed; --test battle3d_field: 5 passed
 - cargo clippy --features gpu --all-targets -D warnings: czysto; cargo fmt: czysto; git diff --check: czysto
BLOKADY/UWAGI:
 - Kamera: pipeline draw.rs przyjmuje PickCamera (kamera mapy), więc render używa battle_overview_camera (cel = środek pola gry). Odwzorowanie BattleCamera (pozycja+kwaternion) wymaga wejścia view-proj w draw.rs — do części wpięcia okna.
 - Test jest wektorowy, nie porównanie z zrzutem web (NIE_ZMIERZONO parytetu pikselowego).
 - Brak cieni/mgły FogExp2 w tym renderze (render_batches bez FrameEffects).
RUNDY: 2/5
NASTĘPNY KROK: Evaluator rundy 2
DEPLOY/PUSH: NIE WYKONANO
