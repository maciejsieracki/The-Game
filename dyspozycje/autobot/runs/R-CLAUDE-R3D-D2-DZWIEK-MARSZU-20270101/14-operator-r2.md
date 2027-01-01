# OPERATOR r2 — R-CLAUDE-R3D-D2-DZWIEK-MARSZU-20270101

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-DZWIEK-MARSZU-20270101
GOAL: Marsz w oknie 3D brzmi i zachowuje się jak w web (pin 07d2fbd72).

## ZMIANY/COMMIT

- Commit scalenia `c4f4e17b0066319c6e705c679e631718b14c67e4` (`merge --no-ff`, bez rebase): rodzice
  `e309780f53` (temat) i `319f33ba49` (`origin/rust-port-wip/civ3-claude-20261220`, pobrany w tej rundzie;
  zawiera partię 20 `1648002572`). Gałąź `claude-wip/d2-marsz-r2`.
- Jedyny konflikt: linia `use super::map_click::{...}` w `src-tauri/src/gpu3d/runtime.rs`. Rozwiązanie to suma
  importów: `hex_visible, map_cursor_at, run_click, ClickEffect, ClickTracker, MapCursor, MapMouse`.
  Pozostałe wspólne pliki (`main.ts`, `map_click.rs`, `mod.rs`, `scene.rs`) scaliły się same.
- Nad scaleniem osobny commit: ten raport i dopisek w R5 w `tabela.md`. Bez nowych funkcji i bez zmian kodu
  poza rozwiązaniem konfliktu.
- Zakres względem wip (`git diff origin/...civ3-claude-20261220...HEAD`): te same pliki tematu co w rundzie 1
  plus raporty i dispatch, wszystko w allowliście. `lib.rs`, `Cargo.toml`, `gra/`, `rust-port/engine` bez zmian.

## TESTY (drzewo scalone, Rust 1.100.1)

"Przed" to głowa tematu z rundy 1 (pomiary Operatora, Evaluatora i FC). Samego wip `319f33ba49` osobno nie
mierzyłem.

| Bramka | Przed (r1) | Po scaleniu |
|---|---|---|
| `cargo test --locked --features gpu3d --lib` | 482 passed, 0 failed, 14 ignored | 504 passed, 0 failed, 14 ignored |
| `node --test` (115 plików, jawna lista) | 1074, 1067 pass, 0 fail, 7 skipped | 1108, 1101 pass, 0 fail, 7 skipped |

- `cargo clippy --locked --all-targets -- -D warnings`: `--features gpu3d` (cecha domyślna) kod 0;
  `--no-default-features` kod 0.
- `cargo fmt --all -- --check`: 0.
- `git diff --check origin/rust-port-wip/civ3-claude-20261220...HEAD`: 0.
- `npm run typecheck`, `check`, `typecheck:harness`, `harness:i18n`: 0.
- `node tools/i18n/check-new-code-en.mjs --base origin/rust-port-wip/civ3-claude-20261220 --head HEAD`: kod 0,
  0 trafień, 1 ostrzeżenie (`'bitwa'` w `marchSfx.test.mjs:137`, wartość z web, z `i18n-allow`).
- `node tools/bramki-przed-push.mjs` (baza `319f33ba4`): kod 0. Zielone: git-diff-check, i18n-kod-en,
  ignorowane-testy, frontend-v2-szybkie (w tym `harness:i18n:mutate`), frontend-v2-newgame-rust-path,
  frontend-v2-repin-render3, frontend-v2-testy-node, frontend-ci-sciezki-testy. NIE URUCHOMIONO przez skrypt:
  gpu3d-lokalnie i src-tauri-clippy (wykonane ręcznie jak wyżej), bridge-contract-cjs i części tylko dla CI.
- `bridge_contract`: nie dotyczy, `src-tauri/src/lib.rs` bez zmian względem wip.
- Mutacji z rundy 1 nie powtarzałem: kod tematu się nie zmienił.
- `.target` usunięty po bramkach cargo.

## UWAGA po scaleniu (nie wymaga poprawki w tym temacie)

Wip dodał odznaczenie prawym przyciskiem w oknie 3D (`MapMouse::Dismiss`). Zmierzyłem tymczasowym testem (usunięty,
plik przywrócony z kopii): puszczenie prawego przycisku w trakcie marszu usuwa zaznaczenie, ucina animację i
`main` dostaje dokładnie jedno `Stop`. Dźwięk zachowuje się więc zgodnie z obrazem. Web różni się w tym miejscu:
prawy klik tylko czyści zaznaczenie (`gra/src/main.ts:32354-32356` → `:7138` → `:7090`), a animacja i marsz
trwają. Różnica wynika z tego, że w oknie 3D przeładowanie ucina animację (R5 w `tabela.md`), nie z dźwięku.
Naprawa dotyczyłaby animacji okna, poza celem tego tematu i poza zakazem nowych funkcji w tej rundzie.
Proponuję osobny temat w D2.

## NIE_ZMIERZONO

Odsłuch w natywnym oknie, Windows (WebView2), autoodtwarzanie `AudioContext` w `main`.

BLOKADY: brak
RUNDY: 2/10
NASTĘPNY KROK: Evaluator
DEPLOY/PUSH: NIE WYKONANO
