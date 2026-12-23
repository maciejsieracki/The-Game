STATUS: PASS
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-CIENIE-CACHE-20261223
GOAL: mapa cieni przeliczana tylko w warunkach webowych (needsUpdate), także w ścieżce presetów i przy przełączaniu low/medium/high; licznik przeliczeń jako diagnostyka.
ZMIANY/COMMIT: oceniany 88832dfb1d22e824834420ff31ec5c2384ba20c0 vs baza 7f49d28bc: draw.rs, effects.rs (rust-port/renderer/src/gpu), tests/gpu_shadow_cache_presets.rs (nowy). Zakres = allowlista; src-tauri/.github/gra nietknięte. Diff przeczytany w całości: take_update(key, Option<size>) — None = brak przebiegu, klucz zapamiętany, needs_update zachowane; take_map wiąże istniejącą mapę przy wyłączonych cieniach; FrameCacheStats::shadow_redrawn, GpuFrameCache::shadow_passes. Logika poprawna dla High->Medium->High (1 przebieg zamiast 2).
WEB: git grep pin 07d2fbd72 potwierdza wszystkie cytowane miejsca needsUpdate (scene.ts:1655/3249/3659, main.ts:3398/3426/17100/17225/44329).
TESTY (własny worktree eval-...-r1, CARGO_TARGET_DIR prywatny, usunięty):
- gpu_shadow_cache_presets: 2/2 ok (llvmpipe): High x5 + Medium x5 => 1 przebieg; sesja High/Low/Medium/High => 2; łącznie 4 (zmiana casterów +1, needsUpdate przy wyłączonych cieniach +1 przy klatce z cieniami); assert_eq RGBA cache == bez cache (piksel w piksel).
- Czas klatki 168x120: PRZED [396,309,285,270,263] ms, PO [290,156,156,159,155] ms (llvmpipe, szum).
- cargo test --release --features gpu: 907 passed / 0 failed; bez gpu: 802 / 0.
- clippy --all-targets -D warnings (gpu i bez): ok; cargo fmt --check: ok; git diff --check: ok.
- web_compare run.sh, WEB_COMPARE_SCENES=all: rc=0, wszystkie 12 scen w progach (progi bez zmian).
Wyniki zgodne z raportem Operatora.
BLOKADY: brak.
UWAGI (poza zakresem): koszt shadow_scene_key ~2 ms/klatkę na 168x120 — zgłoszone przez Operatora.
RUNDY: 1/5
NASTĘPNY KROK: Final Control.
DEPLOY/PUSH: NIE WYKONANO
