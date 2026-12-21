STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-CIENIE-MGLA-B-20261221
GOAL: flagi castShadow/receiveShadow per typ obiektu jak web (pin 07d2fbd72) + cache mapy cieni (autoUpdate=false + needsUpdate)
ZMIANY/COMMIT: oceniany b8166721f (rodzic = baza dispatchu 9986b9dc3, is-ancestor OK). Diff: gpu/draw.rs, gpu/effects.rs, tests/gpu_shadow_flags.rs — wszystko w allowliście; brak gra/, engine, src-tauri, frontend-v2.
TESTY (własny worktree eval-D-...-r1, usunięty):
- cargo test --features gpu: 842 passed, 0 failed (llvmpipe/Vulkan, testy GPU wykonane realnie).
- cargo test (bez gpu): 777 passed, 0 failed.
- gpu_shadow_flags: 3/3 ok (tabela=pin, non-caster, licznik passów).
- clippy -D warnings --all-targets z gpu i bez: OK; cargo fmt --check OK; git diff --check OK.
- Tabela flag sprawdzona przez git show pinu: scene.ts:1790-1791, 1840-1841, 1849-1850, 2767-2768 (cast=false), 3039 (receive=false), 3056-3057, 1806-1807; mergeDecor.ts:143-144; wonderModels.ts:38-39; bronzeCity.ts:61 — zgodne. units.ts: brak ustawień (default false) — zgodne. Prefiksy tabeli odpowiadają etykietom batchy w terrain.rs/decor.rs/objects.rs/wonders.rs.
UWAGI (nie blokują):
1. city:/improvement: zbiorczo (T,T); web: dachy/stożki tylko cast (bronzeCity.ts:63 itd., improvements.ts:54-56) — przybliżenie udokumentowane przez Operatora.
2. Cache nie jest jeszcze używany przez session_map (gpu/session_map.rs był w allowliście, Operator podał inaczej) — wpięcie do kolejnego tematu/części.
3. Klucz cache haszuje wszystkie pozycje casterów co klatkę (koszt CPU na dużej mapie NIE_ZMIERZONO).
BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Final Control
DEPLOY/PUSH: NIE WYKONANO
