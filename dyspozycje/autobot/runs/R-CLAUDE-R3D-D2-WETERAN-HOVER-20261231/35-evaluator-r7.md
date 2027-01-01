STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-WETERAN-HOVER-20261231 (D2-71), Evaluator rundy 7
GOAL: Najazd na gwiazdki weterana w oknie 3D pokazuje tę samą podpowiedź co web, dla własnych i obcych jednostek.
ZMIANY/COMMIT: oceniony 2da8e7ddb24794a3847d0f04225297d5f014a386 (kod w merge 74b03f8aa1, rodzice b4f8a832 i wip 30a789e6ef), gałąź claude-wip/d2-weteran. Evaluator nie zmieniał kodu tematu i nie commitował.

## Zakres i scalenie
- `git diff 30a789e6ef...HEAD`: 22 pliki (locales pl i en, `battlePanels/{page.ts,veteranTip.ts,page.veteran.test.mjs}`, `gpu3d/{hint,mod,plate_pick,runtime,state_event}.rs`, runs tematu). Wszystko w allowliście; scene.rs, siege_tests.rs, gra/, rust-port/ i .github/ bez zmian tematu.
- `git show --remerge-diff 74b03f8aa1`: ręczna zmiana tylko w `runtime.rs` (4 miejsca: importy, pola `World`, dwie inicjalizacje), zachowane obie strony. Żaden test nie został usunięty ani osłabiony (w `runtime.rs` usunięte tylko 3 linie `use`, zastąpione rozszerzonymi).

## Kryteria końca (zmierzone w świeżym worktree)
1. `tabela.md`: jest (element, web plik:linia, port przed i po, status); natywne okno oznaczone NIE_ZMIERZONO.
2. Test przez pętlę okna: jest. Mutacja (`MouseMove` nie woła `hover_veteran`) czerwieni oba testy pętli: `cargo test --features gpu3d --lib veteran` daje 4 passed, 2 failed. Mgła: test `hidden_and_covered_...` zielony w pełnym przebiegu.
3. Testy i bramki (Rust 1.100.1):
   - `cargo test --features gpu3d --lib`: 510 passed, 0 failed, 14 ignored.
   - clippy `--lib --tests -D warnings` z gpu3d i bez: 0; `cargo fmt --check`: 0.
   - `tsc`, `npm run check`, `harness:i18n`, `typecheck:harness`, `harness:i18n:mutate`: 0.
   - `node --test src/battlePanels/*.test.mjs tools/testdata-gen.test.mjs`: 68 pass, 0 fail, 5 skipped (generatory wymagające Chromium albo wejścia z cargo; Operator liczby pominiętych nie podał).
   - `git diff --check 30a789e6ef...HEAD`: 0; `check-new-code-en` (bazy 95b4b156 i 30a789e6ef): 0 trafień.
   - `node tools/bramki-przed-push.mjs`: rc=0, szybkie zielone; długie i tylko-CI NIE URUCHOMIONO.

## Porównanie z raportem Operatora
Liczby i zakres zgodne. Brakuje informacji, że wip ruszył po pobraniu (ustalenie 1).

## Ustalenia
1. Gałąź nadal nie scala się z bieżącym wip. `git merge-tree 2da8e7ddb2 origin/rust-port-wip/civ3-claude-20261220` daje konflikt w `src-tauri/src/gpu3d/runtime.rs` (importy, ok. linii 30) i `src-tauri/src/gpu3d/state_event.rs` (importy, ok. linii 38). Przyczyna: do wip weszło D2-96 (dźwięk marszu) po pobraniu, na którym oparto scalenie (30a789e6ef). Tip w chwili oceny to 6cce108f0f, a po d56fbe106f doszły tylko commity ZADANIA-DZIALOW. Skoro po to była runda 7, temat nie jest gotowy do integracji. Poprawka: ponownie `merge --no-ff` bieżącego wip; w `runtime.rs` zostawić `use super::hint::{Hint, VeteranTip};` oraz `map_click::{hex_visible, map_cursor_at, run_click, ClickEffect, ClickTracker, MapCursor, MapMouse};`, w `state_event.rs` oba importy (`hint::VeteranTip` i `march_audio::{MarchAudioEvent, MARCH_AUDIO_EVENT}`), potem pełne bramki. Próba tej poprawki na d56fbe106f (bez commita): testy `veteran` 6 passed, clippy z gpu3d `--lib --tests -D warnings` 0. Pełnego zestawu na takim drzewie nie uruchamiałem.

Poza tym nie znalazłem wad w zakresie tematu. NIE_ZMIERZONO: natywne okno, Windows, X11, prawdziwy webview, gpu3d na lavapipe i kroki tylko-CI.

Świeży worktree `eval-2-WETERAN-HOVER-20261231-r7` i jego `.target` usunięte.

BLOKADY: brak.
RUNDY: 7/10
NASTĘPNY KROK: Obrona (ustalenie 1), potem Final Control, push na rust-port-wip/claude-d2-weteran-fc i integracja orkiestratora.
DEPLOY/PUSH: NIE WYKONANO
