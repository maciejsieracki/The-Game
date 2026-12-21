STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-MGLA-WOJNY-B-20261221
GOAL: obiekty mapy sesji 3D (jednostki, miasta z obrysami, dekor, cuda) pod mgłą wojny jak web (pin 07d2fbd72), LOD styledDecor jak web.
ZMIANY/COMMIT: oceniany 295528de9 (baza 7e09b8e32 = merge-base z origin/rust-port-wip/civ3-claude-20261220). Diff 11 plików, wszystkie w allowliście (src/session_map/**, gpu/session_map.rs, gpu.rs, tests/gpu_session_*.rs, tests/fixtures/session_map/**, runs/<ID>/*.png). Brak zmian gra/, engine, src-tauri, frontend-v2. Evaluator nic nie commitował.
WERYFIKACJA PINU (git show 07d2fbd72): visibility.ts:327-336 unitsVisibleOnMap — zgodne (garnizon obcy nigdy, także przy fog off); cities.ts:740-763 applyFogVisibility — obce miasta tylko na visible, obrys za miastem — zgodne; wonderRenderer.ts:114-123 — każdy cud tylko na visible — zgodne. Ustalenie „wróg w explored ukryty, nie przyciemniony” potwierdzone.
TESTY (własny świeży worktree, mierzone samodzielnie):
- cargo test --features gpu --no-fail-fast: 839 passed, 0 failed, 1 ignored (EXIT 0).
- cargo test (bez gpu): 777 passed, 0 failed.
- clippy --features gpu --all-targets -D warnings: 0; fmt --check OK; git diff --check OK.
- gpu_session_objects 2x: batches PRZED=21, PO=570, LOD=555, instances 28460 — identyczne z raportem; test asercji determinizmu bajt w bajt, ukryte obiekty = 0 zmienionych px.
BLOKADY: brak.
UWAGI (nie blokują): syncForestForUnits i nakładki zaznaczenia poza zakresem (brak wejścia w payloadzie) — dług dla tematu okna; outline_kinds obcych zależne od wywołującego; 549 batchy obiektów bez instancingu (jak web); realne GPU NIE_ZMIERZONO. Dysk: civ3-target ~24 GB, wolne 14 GB po bramkach.
RUNDY: 1/5
NASTĘPNY KROK: Final Control.
DEPLOY/PUSH: NIE WYKONANO
