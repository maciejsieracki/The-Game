STATUS: PASS
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-CIENIE-CACHE-20261223
GOAL: mapa cieni przeliczana tylko w warunkach webowych (needsUpdate), także w ścieżce presetów i przy przełączaniu low/medium/high; licznik przeliczeń jako diagnostyka.
ZMIANY/COMMIT: 88832dfb1d22e824834420ff31ec5c2384ba20c0; baza 7f49d28bc jest przodkiem (merge-base OK). Diff: renderer/src/gpu/draw.rs, renderer/src/gpu/effects.rs, renderer/tests/gpu_shadow_cache_presets.rs (nowy) = allowlista; src-tauri/.github/gra nietknięte. Logika take_update(key, Option<size>)/take_map przeczytana: przy wyłączonych cieniach brak przebiegu, needs_update zachowane, kolejna klatka High = 1 przebieg.
TESTY (świeży worktree FC, prywatny CARGO_TARGET_DIR, usunięty):
- gpu_shadow_cache_presets: 2/2 ok, "passes total 4 (expected 4)".
- cargo test --release --features gpu: 907/0; bez gpu: 802/0 (zgodne z raportami).
- clippy --all-targets --features gpu -D warnings: ok; fmt --check: ok; git diff --check: ok.
- web_compare run.sh <workdir>, WEB_COMPARE_SCENES=all: rc=0, 12 scen PASS (progi bez zmian).
- Czas klatki: NIE_ZMIERZONO ponownie przez FC (wartości Operatora/Evaluatora, llvmpipe z szumem).
Tezy Operatora i Evaluatora potwierdzone.
BLOKADY: brak.
UWAGI: clippy bez gpu nie powtórzony przez FC (potwierdzony przez Op/Eval). Koszt shadow_scene_key ~2 ms/klatkę — poza zakresem.
RUNDY: 1/5
NASTĘPNY KROK: integracja orkiestratora.
DEPLOY/PUSH: NIE WYKONANO
