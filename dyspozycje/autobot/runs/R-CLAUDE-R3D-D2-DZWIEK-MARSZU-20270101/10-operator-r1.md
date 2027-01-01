STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-DZWIEK-MARSZU-20270101
GOAL: Marsz w oknie 3D brzmi i zachowuje się jak w web (pin 07d2fbd72).

## ZMIANY/COMMIT

Commit kodu: `bc46d6293c8124d42edf68ebeda9f1a6ce9d8ae7` (gałąź `claude-wip/d2-marsz`, baza `88f2424bc3`). Ten raport
jest w osobnym commicie nad nim.

- `src-tauri/src/gpu3d/march_audio.rs` (nowy): zdarzenie `map3d://march-audio` (`start{voices}` / `stop` /
  `accent{voices}`) i różnica pozycji jednostek przed i po turze (`UnitsSeen::marched_to`).
- `runtime.rs`: `reload` zgłasza start marszu i akcenty widocznych ruchów, `tick_frame` i koniec pętli
  (`LastEvents::drop`) zgłaszają stop. `state_event.rs`, `scene.rs` (`units_seen`), `map_click.rs`
  (`hex_visible` jako `pub(super)`), `mod.rs`.
- `frontend-v2/src/controller/marchSfx.ts` (synteza 1:1 z web), `marchAudio.ts` (reguły, przełącznik, głośność,
  wyciszenie w bitwie), `sfxPrefs.ts` (klucz `civ-sfx-prefs-v1`), podpięcie w `main.ts`.
- `runs/<ID>/tabela.md`: wywołanie web → port przed i po → status; różnice R1-R5.

Bez nowej biblioteki. `lib.rs`, `Cargo.toml`, `gra/`, `rust-port/engine/src` bez zmian. Nie ma nowych plików
w `testdata`, więc rejestr generatorów (D5-82) bez wpisu. Pin `07d2fbd72` był już w `web-pins.tsv` dla frontend-v2.

Zmiana w istniejących testach: kolektor `test_to_main` (`runtime.rs`) i domknięcie w
`a_loop_that_ends_on_the_way_tells_main` (`map_click.rs`) pomijają nowe zdarzenia marszu, tak jak już pomijały
widok minimapy. Bez tego trzy testy (w tym jeden w `siege_tests.rs`, poza allowlistą) widziały dodatkowe
zdarzenia. Żadna wcześniejsza asercja nie została usunięta ani złagodzona. Marsz sprawdzają nowe testy, które
czytają prawdziwe `send_to_main`.

## TESTY

PRZED (świeży worktree na `88f2424bc3`):
- `cargo test --features gpu3d --lib`: 476 passed, 0 failed, 14 ignored.
- `node --test` (src i tools): 1061 testów, 1054 pass, 0 fail, 7 skipped.

PO (commit `bc46d6293c`, Rust 1.100.1):
- `cargo test --locked --features gpu3d --lib`: 482 passed, 0 failed, 14 ignored (+6).
- `node --test`: 1074 testy, 1067 pass, 0 fail, 7 skipped (+13).
- `cargo clippy --locked --all-targets -- -D warnings`: z `--features gpu3d`, domyślny i `--no-default-features`: 0.
- `cargo fmt --all -- --check`: 0. `git diff --check`: 0.
- `tsc`, `npm run check`, `harness:i18n`, `typecheck:harness`: 0.
- `node tools/bramki-przed-push.mjs`: kod 0. Zielone: git-diff-check, i18n-kod-en, ignorowane-testy,
  frontend-v2-szybkie (w tym mutacje i18n), frontend-v2-newgame-rust-path, frontend-v2-testy-node,
  frontend-ci-sciezki-testy. Długie i tylko-CI: NIE URUCHOMIONO przez skrypt (gpu3d i clippy uruchomione ręcznie
  jak wyżej; `bridge-contract-cjs` niesprawdzone).
- `check-new-code-en.mjs --base 88f2424bc3 --head HEAD`: 0 trafień, 1 ostrzeżenie (`'bitwa'`, wartość z web,
  z dopiskiem `i18n-allow`).

Mutacje (każda czerwieni, potem przywrócona z kopii):

| Mutacja | Czerwone |
|---|---|
| bez `Start` | 3 testy okna |
| bez `Stop` na końcu animacji | test startu i stopu |
| bez `Stop` na końcu pętli | test końca pętli |
| akcent bez filtra mgły | test widoczności |
| bez akcentu | test widoczności |
| `main` ignoruje wyłączone odgłosy | 1 test kontrolera |
| `main.ts` bez podpięcia | test strony |
| rytm 0,45 s zamiast 0,46 | 4 testy syntezy |
| krzywa głośności 1,5 zamiast 1,6 | 8 testów |
| wyłączenie nie zatrzymuje pętli | 1 test |
| bez wyciszenia w bitwie | test kontrolera i strony |

Nieobjęte testem: samo wywołanie `marchAudio.newGame()` w dwóch miejscach `main.ts` (działanie metody jest
testowane; przełącznika nie ma dziś w UI).

Synteza: `marchSfx.test.mjs` wykonuje kod web z pinu obok portu. Węzły, parametry, czasy startów i próbki
buforów są identyczne.

## Próbne scalenia (`git merge-tree`, bez zapisu)

- D2-13 `claude-wip/d2-ppm` @ `9f284c89be`: czyste (wspólne: `main.ts`, `map_click.rs`, `runtime.rs`).
- D2-11 `claude-wip/d2-kursor` @ `56e51a30cd`: jeden konflikt, linia `use super::map_click::{...}` w
  `runtime.rs`. Rozwiązanie to suma importów:
  `{hex_visible, map_cursor_at, run_click, ClickEffect, ClickTracker, MapCursor, MapMouse}`.
- `origin/rust-port-wip/civ3-claude-20261220` @ `042b459c79`: czyste.

Scalone drzewa nie były kompilowane.

## Uwagi i różnice

- Akcenty ruchu AI są wyprowadzane z różnicy pozycji, bo silnik nie podaje listy ruchów AI. Skutki: zwykle jeden
  akcent na koniec tury (throttle), widoczność czytana po turze, przypadki brzegowe w `tabela.md` (R2).
- BRAK po stronie silnika: rajdy Ludów Morza, osobna faza barbarzyńców, auto-eksploracja zwiadowców.
- Przełącznik i głośność odgłosów jednostek mają API, ale port nie montuje menu pauzy ani menu głównego
  z suwakami. Gracz nie ma kontrolki; to osobny temat.
- NIE_ZMIERZONO: odsłuch w natywnym oknie, Windows, autoodtwarzanie `AudioContext` w `main`, gdy gracz klika
  tylko w oknie 3D.

BLOKADY: brak
RUNDY: 1/10
NASTĘPNY KROK: Evaluator
DEPLOY/PUSH: NIE WYKONANO
