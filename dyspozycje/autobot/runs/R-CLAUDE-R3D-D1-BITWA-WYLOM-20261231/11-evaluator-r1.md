STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-BITWA-WYLOM-20261231
GOAL: Stan po wyłomie muru i po rozbiciu bramy (mur, palisada) wygląda w porcie jak w webie i pilnuje tego stała kontrola.

ZMIANY/COMMIT: oceniany 55a995b494629f53f33738531c4661b7429cf22f, baza ea830e90812dad0d618f6cfe6c821a3c3ff6fa00. Evaluator niczego nie poprawiał ani nie commitował.

## Zakres diffu
Przeczytałem cały diff. 9 plików, wszystkie z allowlisty: `rust-renderer.yml`, `tests/gpu_web_compare.rs`, `tests/gpu_web_compare/battle.rs`, `tools/web_compare/{README.md,battle_entry.ts,reference.mjs,render-web.mjs,run.sh}` i dispatch w katalogu runu. `src/**`, `gra/`, progi i `compare.mjs` bez zmian. Nowe pozycje list scen dopisane na końcu.

## Kryteria końca (zmierzone samodzielnie, świeży worktree)
1. Sceny i ROI: spełnione. `run.sh` dla 3 nowych scen: medium rc=0, high rc=0. Frame MAE/SSIM: medium wall 0.36/0.9849, gate 0.34/0.9854, palisade 0.41/0.9843; high 0.17/0.9901, 0.16/0.9907, 0.22/0.9894. Zgodne z raportem Operatora.
2. Test danych: spełnione. Porównanie obiektów na stronie (11603 / 11585 obiektów dla wall / gate) przechodzi. Istniejące `battle3d_dynamics.rs` i `repin3d_a3.rs` czerwienią się przy mutacjach `dynamics.rs`: inne ziarno gruzu, segment nieukryty, grupa bramy nieukryta, mesh-e bramy nieukryte, brak gruzu (5/5 rc=101); po przywróceniu pliku 5 + 3 zielone. Wektory `a3.json` pochodzą z `86d510c66`; funkcje `_breachWallTile`, `_breachGate`, `_destroyTowerAtRow` na pinie 07d2fbd72 są identyczne bajtowo (ten sam md5).
3. Negatywy czerwone: spełnione. `no-rubble`, `rubble-seed`, `wall-kept`, `tower-kept` (wall, palisade), `gate-kept` (gate, palisade), medium i high: wszystkie rc=1, frame=PASS, roi=FAIL. Negatywy danych (`WEB_COMPARE_BATTLE_DATA=1`: rubble-seed, wall-kept, tower-kept, gate-kept, no-rubble), medium i high: rc=1 z `web_compare objects: N difference(s)`.
4. Różnice w rendererze: brak do naprawy, `src` bez zmian.
5. Dotychczasowe sceny: klatki rust z binarki bazy i z HEAD identyczne bajtowo, medium 87/87 i high 87/87. Dodatkowo 8 dotychczasowych scen bitwy w pełnym web_compare (bo zmienił się `battle_entry.ts`): medium i high rc=0.

## Reguła przeciw samooszukiwaniu
Obejrzałem montaże web_before / web / rust_before / rust dla wszystkich trzech scen (high). Po obu stronach widać wyrwy, gruz w wyrwach, brak wieżyczek i brak bramy; obrazy po obu stronach wyglądają tak samo. Próba kontrolna: web bez wywołania `_breachGate` (i bez asercji kafli) daje `breach does not show: gate-gone 0`; plik przywrócony.

## Tabela NAJPIERW
Sprawdziłem w pinie `_breachWallTile`, `_breachGate`, `_destroyTowerAtRow`, `_spawnWallLabel` i `attachRowBreachPanels` (`rowBreachPanels` to pusta mapa, więc "ukryte panele" to segmenty z `rowWallMeshes`). Sprawdziłem w porcie `dynamics.rs`, `siege_towers.rs`, `playback.rs`, emisję `TowerDestroyed` / `WallBreach` / `GateBreach` w silniku i wejście okna `siege_lead.rs`. Nie znalazłem brakującej zmiany sceny. Segment lustrzany to zachowanie weba, port je odwzorowuje; przyjęte zgodnie z regułą "web rozstrzyga".

## TESTY
- Renderer `cargo test --locked -- --test-threads=1`: 866 passed, 0 failed, 2 ignored; z `--features gpu`: 1015 passed, 0 failed, 3 ignored; 0 linii SKIPPED.
- `cargo +1.100.1 fmt --check`, `clippy -D warnings` (oba warianty), `cargo +1.88 check --features gpu`: rc=0.
- `check-web-compare-high.mjs` rc=0; `git diff --check` rc=0; `actionlint` na `rust-renderer.yml` rc=0.
- `bramki-przed-push.mjs` (szybkie, po `npm ci` w frontend-v2): 15 zielonych (w tym i18n-kod-en), 0 czerwonych. `actionlint` niesprawdzony przez skrypt (brak `shellcheck`), więc WYNIK: NIEPEŁNY.
- Nie uruchamiałem: pełnego `run.sh all` z 90 scenami (zamiast tego 3 nowe i 8 bitewnych web/Rust oraz tożsamość 87 klatek Rust); bramek `src-tauri` i `rust-port/client` (`src` bez zmian); czasu joba CI `web-compare` (limit 45 min) nie mierzyłem.

## Uwagi (nie wymagają naprawy w tej rundzie)
1. `tests/gpu_web_compare/battle.rs:581-615` (`breach_rois`) wyprowadza listę ROI z tego, co port faktycznie ukrył, a pustą część pomija (`:611`). Przy regresji ROI `gap@` / `tower@` / `gate-gone` znika zamiast paść. Scena i tak czerwienieje: próby z mutacją `src` (segmenty nieukryte, wieżyczka nieukryta) padły na `rubble@74 = 0.000`, a porównanie obiektów wykrywa każdą różnicę ukrycia. Ewentualne utwardzenie: asercja oczekiwanego zestawu etykiet na planszę.
2. Równoległe tematy dopisują do tych samych miejsc (`BOARDS: [Board; 11]`, `SCENES`, `ROI_SCENES`, lista i licznik "90 scenes" w `rust-renderer.yml`). Przy integracji możliwe konflikty; po scaleniu uruchomić `check-web-compare-high.mjs`.
3. Do wiadomości właściciela (za Operatorem): web otwiera dziurę w rzędzie lustrzanym względem gruzu (`battleScene.ts:4095`).

BLOKADY: brak.
RUNDY: 1/10.
NASTĘPNY KROK: Final Control; Obrona niepotrzebna.
DEPLOY/PUSH: NIE WYKONANO
