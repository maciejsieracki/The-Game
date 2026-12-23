STATUS: PASS
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-ULEPSZENIA-SESJA-OKNO-20261223
GOAL: Ulepszenia, złoża i wioski z DTO sesji są rysowane w oknie map3d jak w webie, a covering_improvement działa z danych sesji.

ZMIANY/COMMIT: 94131b7cbb40df2c058da8aa24f0e4b0fa49d080 (rodzic 76f8686349d93616c7a9b5ffca2581b8460cbcc7, gałąź lokalna claude-wip/d1-ulepszenia-sesja-okno). Jeden plik z allowlisty: src-tauri/src/gpu3d/scene.rs, +32 wiersze, wyłącznie nowy test. Kod produkcyjny bez zmian.

## Odpowiedzi na zarzuty
1. PRZYJMUJĘ — wywołanie `self.sync_map_object_rules()?` w `SessionScene::refresh` (scene.rs:658) nie miało testu. Dodany test `window_refresh_reads_the_map_object_rules_again` (scene.rs:2783): po `load` ustawia w `MapScene` reguły z pustym `deposit_overlay_suppressed`, sprawdza, że `object_batches` zawiera złoże na `at.mine`, wywołuje `scene.refresh()`, po czym sprawdza powrót reguł silnika i brak tego złoża. Sprawdza też, że zwykłe złoże na `at.deposit` nadal jest rysowane.
   - Z linią 658: przechodzi, pełny zestaw okna 105 passed, 0 failed, 1 ignored.
   - Po usunięciu linii 658: pełny zestaw okna 104 passed, 1 failed. Czerwony jest tylko ten test, na asercji "rules of the engine" (scene.rs:2804), z `deposit_overlay_suppressed: {}` po lewej stronie. Linia przywrócona z kopii pliku, zgodność sprawdzona przez cmp.

## TESTY
- Okno, src-tauri `cargo test --features gpu3d --lib` bez filtra: 105 passed, 0 failed, 1 ignored (przed: 104 passed, 0 failed, 1 ignored według raportu Evaluatora).
- Okno, clippy `--features gpu3d --all-targets`: rc=0, jedno ostrzeżenie MSRV w rust-port/engine/src/bridge.rs:34, znane z rundy Operatora, plik bez zmian.
- src-tauri fmt --check: czysto. git diff --check: czysto.
- Bramki renderera, web_compare i rust-port/client: nie uruchamiane ponownie, bo w rust-port/ nic się nie zmieniło względem 76f86863. Obowiązują wyniki Evaluatora dla tego commita.

## Uwagi
- Przy regresji pierwsza zawodzi asercja na regułach, więc asercja na partiach po `refresh` nie została osobno sprawdzona mutacją.
- Uwagi 1-7 z raportu Operatora pozostają bez zmian.

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: ponowna ocena zarzutu 1, potem Final Control
DEPLOY/PUSH: NIE WYKONANO
