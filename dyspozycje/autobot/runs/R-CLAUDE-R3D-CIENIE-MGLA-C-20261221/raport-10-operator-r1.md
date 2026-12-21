STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-CIENIE-MGLA-C-20261221
GOAL: wpiąć ShadowMapCache w render mapy sesji (bez passu cieni co klatkę dla 168x120); zmierzyć koszt shadow_scene_key.
ZMIANY/COMMIT: 1bf5d3e7c7559090b22f10e58ba21b97a3c598c0 (baza be8cba5d1), gałąź claude-wip/r3d-cienie-c
- rust-port/renderer/src/gpu/session_map.rs: nowe session_world_batches (wspólna lista batchy mgła+obiekty), render_session_world_cached (FrameEffects + &mut ShadowMapCache -> render_batches_cached); render_session_world_fogged korzysta z session_world_batches (zachowanie bez zmian).
- rust-port/renderer/src/gpu.rs: re-eksport render_batches_cached, ShadowMapCache, shadow_scene_key, render_session_world_cached, session_world_batches.
- rust-port/renderer/tests/gpu_session_shadow_cache.rs: nowy test.
- Opcjonalne rozdzielenie flag city:/improvement: (dachy tylko cast, bronzeCity.ts:61-63, improvements.ts:54-56) NIE wykonane: batche city:/improvement: nie rozdzielają ciała i dachu (jeden label na model), więc wymagałoby zmiany budowy batchy — poza zakresem C; propozycja osobnego tematu.
TESTY (llvmpipe, 640x400, mapa 168x120: 20160 heksów, 570 batchy, 28460 instancji, High):
- shadow_scene_key: 14,1 ms na klatkę (2 pomiary 14,14/14,11 ms, debug build).
- PRZED (pass cieni co klatkę): 463/418/444 ms, hash klatki 48be4122f76798de.
- PO (ShadowMapCache): 453/329/340 ms (1. klatka z passem), hash 48be4122f76798de — bajtowo identyczna.
- Asercje: 3 kolejne klatki = 1 pass; mgła on->off = nowy pass, potem cache; zmiana samych obiektów = nowy pass; mark_needs_update = nowy pass; łącznie 4 passy / 9 klatek.
- cargo test --features gpu: 103 zestawy ok, rc=0; cargo test (bez gpu): 103 ok, rc=0.
- clippy --all-targets -D warnings (z gpu i bez): czysto; cargo fmt --check: OK; git diff --check: OK.
BLOKADY: brak. Uwaga: klucz kosztuje ~14 ms (debug) przy oszczędności ~90-110 ms/klatkę na llvmpipe; na realnym GPU NIE_ZMIERZONO. Możliwa dalsza optymalizacja (klucz liczony przy zmianie, nie co klatkę) — kandydat na kolejny temat.
RUNDY: 1/5
NASTĘPNY KROK: Evaluator
DEPLOY/PUSH: NIE WYKONANO
