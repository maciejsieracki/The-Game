STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-ETYKIETY-HUD-20261222
GOAL: etykiety nad mapą 3D jak web (pin 07d2fbd72) w oknie map3d.
ZMIANY/COMMIT: oceniany c013e1b27 vs baza 4775b3566: 7 plików, wszystkie w allowliście (renderer gpu.rs, gpu/sprites.rs; src-tauri/src/gpu3d/scene.rs, runtime.rs; runs/<ID>/okno-przed.png, okno-po.png, 10-operator-r1.md). Diff przeczytany w całości: city_badge_sprites pomija niewidoczny sprite i ukrytą grupę miasta (mgła), cache tekstur per klucz z czyszczeniem martwych; LOD plakietek wołany przed wczesnym returnem zoomu; plakietki doklejane per klatka i zdejmowane truncate także przy błędzie renderu.
TESTY (własny świeży worktree, prywatny CARGO_TARGET_DIR, usunięty): src-tauri --features gpu3d --lib 70/70 ok (w tym nowy test etykiet); clippy src-tauri --lib --tests -D warnings -A incompatible_msrv czysto; renderer --lib 114/114; --features gpu --test gpu_sprites 2/2, gpu_pick 7/7; clippy renderer --all-targets z gpu i bez czysto; fmt obu crate'ów OK; git diff --check OK. Wyniki zgodne z raportem Operatora. Front niezmieniony.
BLOKADY: brak. Uwagi (poza zakresem, zgłoszone przez Operatora): ikona buntu/oblężenia, tekstury medalionu z obrazów (assets=None), hover/pick plakietek — kandydaci na osobne tematy.
RUNDY: 1/5
NASTĘPNY KROK: Final Control
DEPLOY/PUSH: NIE WYKONANO
