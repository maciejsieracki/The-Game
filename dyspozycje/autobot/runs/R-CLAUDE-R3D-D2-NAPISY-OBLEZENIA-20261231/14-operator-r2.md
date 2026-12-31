STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-NAPISY-OBLEZENIA-20261231
GOAL: Okno map3d pokazuje nad obleganym miastem to samo co web (pin 07d2fbd72).

ZMIANY/COMMIT: scalenie `fa0b5b2c259d8213ccad11fc94736f830e1ef860` (rodzice `beebbe7f49` i `e42bc9cf781b87836a7b83613d75d25bf7d20cee`), `git merge --no-ff`, bez rebase; ten raport w kolejnym commicie. Gałąź `claude-wip/d2-napisy-oblezenia`. Baza zakresu od tej rundy: `e42bc9cf78`.

Zakres rundy: tylko scalenie (DOPISEK, RUNDA 2/10). Konflikty były trzy, wszystkie rozwiązane z zachowaniem obu stron:
- `locales/pl/common.ftl`, `locales/en/common.ftl`: najpierw klucze `window-title-map3d` i `window-title-battle-panels` z wip, po nich blok `siege-label-title`.
- `src-tauri/src/gpu3d/mod.rs` (`guarded_commands`): wybrany język trafia kolejno do `siege_labels::set_language`, `panel_window::set_language` i `set_map_window_language`.
- `runtime.rs` i `scene.rs` scaliły się same. Poza konfliktami nie zmieniałem kodu.

Względem nowej bazy diff tematu to 9 plików katalogu runu (plus ten raport) i 9 plików kodu i locales: te same co w rundzie 1.

TESTY (drzewo scalone `fa0b5b2c25`, Rust 1.100.1):
- src-tauri `cargo test --locked --features gpu3d --lib`: 432 passed, 0 failed, 14 ignored.
- `--lib siege_label -- --nocapture --test-threads=1`: 6 passed, bez `SKIPPED` (adapter GPU był).
- src-tauri `cargo clippy --all-targets -- -D warnings` z cechą `gpu3d` i bez: kod 0.
- `cargo fmt --check` (src-tauri, renderer): kod 0. `git diff --cached --check` przed commitem scalenia: kod 0.
- renderer: `--test labels_layout --test labels_anchors --test labels_scenes` (8, 7, 4 passed), `--lib labels` (3 passed), clippy z `gpu`: kod 0. `rust-port/i18n` `cargo test`: 6 passed.
- frontend-v2: `typecheck`, `check`, `harness:i18n`, `typecheck:harness`, `harness:i18n:mutate`: kod 0.
- frontend-v2 `node --test` (99 plików, jawna lista): 953 testy, 945 pass, 7 skip, **1 fail**, kod 1. Czerwień bazy, patrz uwaga 1.
- `check-new-code-en.mjs --base e42bc9cf78 --head HEAD`: 0 trafień.
- `bramki-przed-push.mjs --base e42bc9cf78`: kod 0, szybkie bramki zielone (6 z 6). Długich i „tylko CI” narzędzie NIE URUCHOMIŁO (część z nich wyżej osobno). `bridge-contract-cjs`, `client-testy`, `client-clippy`: NIE URUCHOMIONO. `bridge_contract` niepotrzebny (temat nie zmienia `lib.rs`).

UWAGI:
1. Czerwień bazy, nie od tego tematu: `tools/i18n/locale-format.test.mjs:112` („locale-only files carry the narrow mark, not the overlay mark...”) pada na `src/ui/perfReport.ts` (`true !== false`). Odtworzone na czystym worktree `e42bc9cf78` (7 pass, 1 fail). Temat nie zmienia `src-tauri/frontend-v2`. Ostatnia zmiana `perfReport.ts` w bazie to `a2bcdf3757` (D5 raport-czasow, scalenie wip). `frontend-v2.yml` uruchamia wszystkie `*.test.mjs`, więc CI też powinno to pokazać. Do D5 przez orkiestratora. To inna czerwień niż `rust-testy-po-lint` z dopisku.
2. Strażnika `test_gpu` w tej bazie nie ma (`git grep` bez trafień), więc testy tematu zostają przy dotychczasowym `GpuError::NoAdapter` i `SKIPPED`. Po wejściu D2-42 dwa miejsca w `siege_label_tests.rs` (ok. linii 350 i 427) będą do przełączenia na `test_gpu::no_adapter`.
3. Lokalny `origin/rust-port-wip/civ3-claude-20261220` (`8f56964a3a`, bez fetch) jest o 38 commitów przed `e42bc9cf78`; próbne `git merge-tree` z nim bez konfliktu.
4. Licznik poddania z podpowiedzią i odświeżaniem: nadal BRAK. `SiegeViewDto` w nowej bazie nie ma pola prognozy (czeka na D3-64).
5. Zrzutów web i port nie odtwarzałem (runda tylko scaleniowa); test obrazu napisu przeszedł na drzewie scalonym. Natywne okno i Windows: NIE_ZMIERZONO.

BLOKADY: brak. Czerwień bazy z uwagi 1 nie wynika z tematu; część licznika czeka na D3-64.
RUNDY: 2/10
NASTĘPNY KROK: Evaluator (scalenie), potem Final Control na tym samym ID i gałęzi.
DEPLOY/PUSH: NIE WYKONANO
