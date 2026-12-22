STATUS: PASS
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-TABLICZKI-JEDNOSTEK-20261222
GOAL (wg dopisku RUNDA 2, wariant C): przybliżyć kamerę w scenach units/cities po obu stronach (web i Rust, ta sama kamera), żeby paski tabliczek miały > 1 px; ROI units i cities w progu, 6 scen rc=0, progi bez zmian, bez emulacji 1/16 px.
(Poprzedni raport rundy 1 zachowany jako 10-operator-r1-runda1-poprz.md.)

## ZMIANY/COMMIT
- SHA 89bbe6169062bc3985187748f769a7b80f7e9fc3 (rodzic 243c318d1), gałąź claude-wip/r3d-tabl.
- rust-port/renderer/tests/gpu_web_compare.rs: `OBJECT_ZOOM = 0.3`; `WebInitialCamera.target`; `object_camera()` (camDist × 0,3, cel = środek heksów obiektów), `object_hexes()`; scene.json cities/units dostaje `camera: {target:[x,z], dist}`.
- rust-port/renderer/tools/web_compare/entry.ts: ustawia tę samą pozę kamery (position = (tx, d·0,9, tz + d·0,7), lookAt(tx,0,tz)) przed sync miast/jednostek.
- tools/web_compare/README.md: opis kamery zbliżenia.
- runs/<ID>/r2-po/{cities,units}: web/rust/diff png + metrics.json; run-6-scen.txt; roi-lokalnie-35411fd5e.txt.
- Kod gry bez zmian (geometria tabliczek zgodna z webem — ustalone w r1).

## TESTY
- PRZED (stan r1, 243c318d1): ROI units unit@10,8 0,8990 FAIL, unit@15,7 0,7810 FAIL (2 PASS); cities 3/3 PASS.
- PO, run.sh 6 scen rc=0 (SSIM pełnej klatki): terrain 0,9903 | rivers 0,9813 | fog 0,9930 | cities 0,9799 | units 0,9841 | large 0,9800 — wszystkie PASS. Kamera web cities/units potwierdzona logiem `web camera` (y 10,692 = camDist·0,3·0,9).
- ROI lokalnie (tymczasowy worktree 35411fd5e + łatka r1 + łatka r2, usunięty, nic nie commitowane): units 4/4 PASS (0,9872 / 0,9951 / 0,9713 / 0,9673), cities 3/3 PASS (0,9882 / 0,9849 / 0,9849). Wizualnie paski ruchu/HP widoczne we wszystkich 4 tabliczkach po obu stronach.
- cargo test bez gpu: 795 passed, 0 failed; --features gpu: 884 passed, 0 failed.
- clippy --all-targets -D warnings (z gpu i bez): OK; cargo fmt --check: OK; git diff --check: OK.
- CARGO_TARGET_DIR prywatne usunięte; katalogi robocze web usunięte. Dysk: 38 GB wolne.

## BLOKADY
brak. Uwaga: przy scalaniu z claude-r3d-roi-r1 (35411fd5e) w gpu_web_compare.rs trzeba: `object_rois`/`instance_boxes` przyjmować `&WebInitialCamera` (project_to_pixel jest generyczne po DrawCamera), warunek `if objects` i `json["camera"]` po `json["roi"]` — rozwiązanie sprawdzone lokalnie. Równoległy R-CLAUDE-R3D-ANTYALIASING zmienia ten sam plik — możliwy konflikt tekstowy.

RUNDY: 1/5 (wykonano dopisek RUNDA 2 dispatchu)
NASTĘPNY KROK: Evaluator.
DEPLOY/PUSH: NIE WYKONANO
