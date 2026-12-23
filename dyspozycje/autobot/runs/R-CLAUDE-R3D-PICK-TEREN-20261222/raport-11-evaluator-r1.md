STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-PICK-TEREN-20261222
GOAL: pick heksa po siatkach terenu (jak web terrainPickMeshes) z akceleracja 168x120 + cache markerow oblezenia.
ZMIANY/COMMIT: oceniany 7cffc08bc (baza 5291b9c5e); 11 plikow, wszystkie w allowliscie (renderer/src pick/*, view/frame.rs, gpu.rs, gpu/siege_cache.rs; renderer/tests/pick_terrain_accel.rs; src-tauri/src/gpu3d/scene.rs; runs/<ID>/). runtime.rs nietkniety.
TESTY (wlasny swiezy worktree, CARGO_TARGET_DIR prywatny, usuniety):
- git diff --check: OK; fmt renderer i src-tauri: OK.
- renderer test pick_terrain_accel: 3 passed, 1 ignored (rownowaznosc grid==brute-force 168x120 z/bez mgly, ukryta bryla, tabela zboczy 120 przypadkow).
- release pick_timing_168x120 (--ignored): 25565 instancji, budowa 3,13 ms, pick sr. 0,0022 ms, p99 0,0060 ms, max 0,051 ms; brute-force 0,708 ms -> zgodne z raportem Operatora.
- renderer clippy --all-targets -D warnings bez gpu i z gpu: czysto; cargo test --features gpu --lib: 133 passed.
- src-tauri clippy --features gpu3d --lib --tests -D warnings -A incompatible_msrv: czysto; cargo test --features gpu3d --lib: 78 passed, 0 failed, 1 ignored (w tym window_pick_hex_uses_terrain_meshes i test cache oblezenia: 0 przebudow przy 3 klatkach/2 kamerach).
- NIE_ZMIERZONO: pelny `cargo test` renderera (wszystkie binarki) - uruchomione tylko lib z gpu + nowy test integracyjny.
UWAGI (bez potrzeby Obrony):
1. pick_hex nie jest wpiety w petle okna (runtime.rs) - swiadomie, wg dispatchu ZAZNACZENIE-B zmienia runtime.rs; zamiana hex_at->pick_hex do wykonania po integracji ZAZNACZENIE-B (orkiestrator musi to zaplanowac, inaczej efekt w grze = 0).
2. DDA: przy przejsciu dokladnie przez naroznik komorki moze pominac komorke diagonalna - bezpieczne (sfera z tamtej komorki dotknieta tylko w punkcie), testy rownowaznosci 0 roznic.
3. hideDecorAtHex (bryly na heksach miast) nieodwzorowane - spojne z renderem okna, poza zakresem.
BLOKADY: brak
RUNDY: 1/5
NASTEPNY KROK: Final Control
DEPLOY/PUSH: NIE WYKONANO
