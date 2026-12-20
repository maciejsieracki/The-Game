STATUS: PASS
DOMAIN: GAME
TEMAT: R-CLAUDE-CIV4-P513-ROZPOZNANIE-20261220
GOAL: ustalić czym jest P5.13, czy jest w parity-v2 c1038bf29 i jak go zintegrować
ZMIANY/COMMIT: brak zmian (worktree rz-p513-wt i rz-p513b-wt usunięte; nic nie commitowano)
TESTY: sha256 patchy = MANIFEST; apply 01→tree be150b56…, 02→a9edab31… (pełne SHA zgodne z MANIFEST); apply --check/--reverse/--3way na c1038bf29. Cargo nie uruchamiano.
BLOKADY: brak (commity a19e3e4/a740f393 nieobecne na zdalnym — patrz 1)
RUNDY: 1/5
NASTĘPNY KROK: decyzja orkiestratora wg rekomendacji (b) — mały temat A/B, bez gameplay
DEPLOY/PUSH: NIE WYKONANO

1. Weryfikacja patchy
- sha256: 01-a19e3e4.patch = 5cd59616…6e9b, 02-a740f393.patch = 2d40b0e5…7645 — oba zgodne z MANIFEST.
- Worktree --detach na c8fd76cf77c2ce19911d2d3c6e634190f4c03d70: `git apply --index` 01 → write-tree be150b5633580454b74f037d74e1c35d4095683c; po 02 → a9edab31e85f6e93fa6d664c74841c849e766685. Oba = MANIFEST/HANDOFF. Czyste nałożenie.
- c8fd76cf7 jest przodkiem c1038bf29 (merge-base --is-ancestor: tak).
- Commity a19e3e4f… i a740f393…: `git cat-file` — brak lokalnie; `git fetch origin <sha>` → "not our ref" dla obu; `git log --all --grep` — nic. Na zdalnym ich nie ma; istnieją tylko jako patche (autor w nagłówku: z 4 XII 2026, mail-patch). Parity-v2 = c1038bf29 (fetch potwierdza), wip civ3 = 2f55fabe5.

2. Co zmieniają
P5.13 = okablowanie desktopowego buildu Tauri do frontend-v2 (infrastruktura buildu/DX, NIE gameplay, NIE renderer, bez Rust-kodu i bez testów w patchach). Pliki (src-tauri/…):
- tauri.conf.json: build.beforeDevCommand, devUrl http://127.0.0.1:1420, beforeBuildCommand, frontendDist → frontend-v2/dist; po 02 hooki jako obiekty {script:"npm run dev|build", cwd:"frontend-v2"} (bez prefiksu --prefix).
- frontend-v2/vite.config.ts: server {host 127.0.0.1, port 1420, strictPort}; komentarz.
- frontend-v2/package.json: skrypty dev, tauri:dev, tauri:build.
- frontend-v2/README.md (nowy, 64 linie): ścieżka uruchomienia; po 02 przypina tauri-cli 2.13.0 i Rust ≥1.92.
Uwaga: README po 02 przypina tauri-cli 2.13.0, a src-tauri/Cargo.toml ma `tauri = "=2.11.5"`, `tauri-build = "=2.6.3"` (rust-version 1.77.2) — CLI vs crate to osobne wersje, ale nieweryfikowane tu (NIE_ZMIERZONO: czy CLI 2.13.0 współpracuje z crate 2.11.5; cargo nie uruchamiano). Obiektowa forma hooków {script,cwd} jest funkcją nowszego Tauri CLI — do sprawdzenia na pinie.
Klasyfikacja modelu: nie rust-port/renderer → SONNET.

3. Relacja do c1038bf29
- `git log c8fd76cf7..c1038bf29 -- tauri.conf.json vite.config.ts package.json README.md`: jedyny commit 4b94464c6 (CIV3 MAPA R4-A: frontendDist "frontend" → "frontend-v2/dist"). To jedyna zmiana wspólna z P5.13 (1 linia z 4+ w tauri.conf).
- Częściowo obecne: frontendDist = frontend-v2/dist ✔. Nieobecne: hooki before*, devUrl, vite server 1420, skrypty dev/tauri:*, README.md (nie istnieje na c1038bf29).
- `git apply --check` 01 na c1038bf29: FAIL tylko w tauri.conf.json (hunk @@4: kontekst frontendDist zmieniony). Pozostałe pliki (vite.config.ts, package.json, README) nakładają się czysto. 02: FAIL (brak README i kontekst conf). `--reverse --check`: FAIL → nie jest zintegrowane.
- `git apply --3way --index 01` na c1038bf29: package.json, vite.config.ts OK; tauri.conf.json = KONFLIKT (jedna linia: frontendDist). Konfliktu nie rozwiązywano (zakaz). Treść: wynik końcowy P5.13 = po prostu dodanie 3 pól build + obiektowe hooki obok już istniejącego frontendDist (semantycznie trywialne).
- Zakres pliku conf na c1038bf29: tylko ten jeden wpis build.frontendDist, nic innego nie koliduje.

4. Web (pin 07d2fbd72)
Nie dotyczy gameplay — web (gra/) buduje się Vite bez Tauri; brak odpowiednika. Zakaz zmian w gra/ nienaruszony.

5. Rekomendacja: (b) z elementem (c) — częściowo zintegrowane (frontendDist), reszta do nałożenia.
Nie nakładać patchy 01/02 mechanicznie (konflikt w tauri.conf.json, a 01 jest nadpisywane przez 02). Mały temat implementacyjny (jedna część wystarczy; zasada A/B opcjonalnie — brak kodu gry, dokumentacyjno-konfiguracyjny), SONNET, baza c1038bf29:
- Allowlista: src-tauri/tauri.conf.json, src-tauri/frontend-v2/{vite.config.ts,package.json,README.md}, dyspozycje/** (raport). Zakaz: gra/, rust-port/**.
- Cel: stan końcowy = wynik po 02 (hooki {script,cwd}, devUrl 127.0.0.1:1420, frontendDist frontend-v2/dist zostaje, server 1420 strictPort, skrypty dev/tauri:dev/tauri:build, README po 02) — Operator odtwarza ją z diffów (patche są dostępne i czytelne; nie z pamięci), nie z cherry-picku.
- Bramki: `git diff --check`; JSON poprawny (`python3 -m json.tool`); `npm --prefix src-tauri/frontend-v2 run build` + `run check` + `run typecheck`; `cargo check` w src-tauri (CARGO_TARGET_DIR poza repo) — sprawdza, że tauri-build akceptuje config; `cargo tauri build/dev` tylko jeśli CLI dostępne i bez natywnego uruchamiania okna (natywny test = osobna zgoda właściciela, zużyta). Decyzja do Operatora/Evaluatora: czy README ma przypinać tauri-cli 2.13.0 (zgodność z crate =2.11.5 do zmierzenia) lub schema obiektowych hooków.
- (c) ABC do właściciela potrzebne tylko jeśli chce się zachować dokładne SHA a19e3e4/a740f393 (niemożliwe: commity nie istnieją na zdalnym, tree c8fd76cf-bazowe się nie odtworzy na c1038bf29 bez rozwiązania konfliktu) — rekomendacja: NIE, odtworzyć treść, historię nie.
