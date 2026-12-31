STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-PODPOWIEDZI-NAD-MAP3D-20261230 (D2-70), runda 3/10, rola: Evaluator
GOAL: po odrzuconym kliknięciu w oknie 3D gracz widzi nad mapą ten sam komunikat, w tym samym miejscu, wyglądzie i czasie co w web (pin 07d2fbd72).

## ZMIANY/COMMIT

Oceniany commit: `82d76bc92cec9f52c64e3cdc4968b7b92203a284` (gałąź `claude-wip/d2-podpowiedzi-r3`). Kodu nie poprawiałem i nie commitowałem. Worktree kontrolny `eval-IEDZI-NAD-MAP3D-20261230-r3` usunięty; `d2-70/.target` usunięty.

- Scalenie wip `cff160a02de` (bez rebase): `0292cbe6b9`, parenty `d6812b847d` + `cff160a02d`. Brak markerów konfliktu w `src-tauri/src`, `src-tauri/frontend-v2/src`, `locales`, `tools`.
- Zakres tematu (`git diff --name-only cff160a02de..HEAD`), 31 plików: wszystkie w allowliście dispatchu (gpu3d: map_click, battle_panels, panel_window, runtime, mod, hint*, testdata/**; frontend-v2/**; locales/{pl,en}/**; testdata-gen.registry.json; runs/R-CLAUDE-R3D-D2-PODPOWIEDZI-NAD-MAP3D-20261230/**). Poza allowlistą: 0. `lib.rs` i `scene.rs`, `gra/`, `rust-port/engine/src`, `.github/` nie są zmieniane przez temat. `git diff --check`: OK.
- Scalenie z `cff160a02de` wniosło do plików tematu zmiany wip (`runtime.rs`, `mod.rs`, `map_click.rs`, `lib.rs`, `state_event.rs`); wszystko to jest wip, nie temat. Usunięte linie względem wip w `mod.rs` (`to_main` przeniesione do `ways_to_windows`) i w `runtime.rs` (`run_click` z parametrem `&mut self.hint`) są celowe i zachowują zachowanie: `BattlePanels` idzie do okna nad mapą (`over`), reszta do `main` (`emit`). Brak zgubionych funkcji wip: w `mod.rs` obie gałęzie deklaracji (`hint`, `map_block_tests`) są, a `create_and_spawn` wywołuje obie drogi.

## Orzeczenie o raporcie Operatora (18-operator-r3.md)

Zgodne z pomiarem: zakres, gałąź, scalenie, liczby testów (421/0/14), clippy, fmt, bridge_contract (66/0), KOD-EN (0 trafień), testy frontu hint (36/0), generator `map-hint.json` (bajtowo identyczny), testdata-gen (11/0/5 skipped).

Błąd w raporcie: Operator pisze, że ostrzeżenia KOD-EN w `map_click.rs:2853-2854` są „z wip, nie z tematu”. `git blame` i `git merge-base --is-ancestor d401bf7c291 cff160a02de` pokazują, że to linie tematu (commit `d401bf7c29`, nie w wip). Wpis w raporcie jest nieprawdziwy.

## TESTY

Mierzone przeze mnie w świeżym worktree na `82d76bc92c` (CARGO_TARGET_DIR w `d2-70/.target`, pod flock, toolchain 1.100.1):

- `cargo test --features gpu3d --lib`: 421 passed, 0 failed, 14 ignored. Potwierdzone z nazw: `map_click::tests::a_refused_click_reaches_the_window_over_the_map`, `a_refused_first_city_says_why`, `a_refused_march_says_why`, `a_refused_attack_says_why`, `tests::a_message_and_the_panels_reach_the_window_over_the_map`, `tests::the_render_thread_gets_the_ways_to_both_windows`, `hint::tests::*` (w tym `a_message_replaces_the_last_one_and_a_battle_covers_it`), 7 testów `map_block_tests::*` (blokada mapy pod oknami, bitwa, wybór miasto/jednostka, panel miasta).
- `cargo fmt --all -- --check`: exit 0.
- `cargo clippy --locked --all-targets --features gpu3d -- -D warnings`: exit 0.
- `cargo test --locked --test bridge_contract` (rust-port/engine): 66 passed, 0 failed (po zmianie lib.rs przez wip).
- `node --test` `src/battlePanels/page.hint.test.mjs page.layer.test.mjs page.minimap.test.mjs page.test.mjs`: 36 pass, 0 fail.
- `node src/gpu3d/testdata/gen-map-hint.cjs | cmp - map-hint.json`: identyczne.
- `node tools/i18n/check-new-code-en.mjs --base cff160a02de --head HEAD`: exit 0, 0 trafień, 10 ostrzeżeń (patrz pkt 2).
- `node --test tools/testdata-gen.test.mjs` (frontend-v2): 11 pass, 0 fail, 5 skipped.

Nie mierzone przeze mnie (zostaje na Operatora/CI): pełny zestaw frontend-v2 node --test, harnessy Chromium, `npm run harness:i18n:mutate`, `bramki-przed-push --pelne`, gpu3d z `REQUIRE_GPU=1`, MSRV, Windows. Natywnej aplikacji nie uruchamiano (zgodnie z dispatchem); widoczność nad oknem natywnym: NIE_ZMIERZONO.

## BLOKADY

Brak blokad tematu. Brak sygnałów wymagających decyzji właściciela (web rozstrzyga przypadki z tabeli).

## Ustalenia

1. Raport `18-operator-r3.md`, sekcja „ZMIANY/COMMIT” (linia o ostrzeżeniach KOD-EN, `map_click.rs:2853-2854`): usunąć twierdzenie „linie z wip, nie z tematu”. Oczekiwana poprawka: wpisać, że linie pochodzą z tematu (commit `d401bf7c29`), są nieblokującym ostrzeżeniem checkera i zostają albo zostają zmienione w punkcie 2. Ustalenie dotyczy wyłącznie raportu, nie kodu. Ważność: niska, ale raport ma być prawdziwy przed FC.
2. Nit, nie blokuje: `src-tauri/src/gpu3d/map_click.rs:2853-2854` (linie w module testów tematu) używają polskich identyfikatorów `texts.brak_ruchu` i `texts.obce_miasto` (również `civ_engine::domain::pathfinding::ruch_jednostek` w linii 2855, poza checkerem). Reguła KOD-EN z dispatchu mówi o komentarzach i nazwach testów; te identyfikatory nie są nazwami testów, a checker daje tylko ostrzeżenie. Oczekiwana poprawka (opcjonalna): nazwać pola angielsko (np. `texts.no_movement`, `texts.foreign_city`) albo dopisać `i18n-allow: <powód>` w tej samej linii.

## RUNDY

3/10

## NASTĘPNY KROK

Operator poprawia wpis w raporcie (pkt 1; pkt 2 opcjonalnie) i zapisuje go w worktree tematu. Potem Final Control r3 na `0292cbe6b9`/`82d76bc92c` (baza zakresu `cff160a02de`). Push i integracja wykonuje orkiestrator po Final Control. Evaluator nie integruje ani nie pushuje.

## DEPLOY/PUSH: NIE WYKONANO
