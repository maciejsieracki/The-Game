# 14-operator-r2

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-BITWA-ESC-NAKLADKI-20261230
GOAL: W bitwie Escape wciśnięty w oknie 3D robi dokładnie to co w web: zamyka wierzchnią otwartą nakładkę, a gdy żadnej nie ma, zachowuje się jak dotąd.
RUNDY: 2/10

## Zakres rundy (DOPISEK, RUNDA 2/10)
1. Nałożony `battle_camera.patch` (`git apply` z katalogu głównego). Zmienia tylko blok testów
   `src-tauri/src/gpu3d/battle_camera.rs`: test `panel_and_battle_share_the_keys_like_the_web` oczekuje w bitwie bez panelu
   miasta Escape ze znacznikiem `overlayOnly` (helper `keys_for_main`), bo web daje każdy Escape stosowi nakładek
   (`gra/src/ui/escapeOverlayStack.ts:59-66`, pin `07d2fbd72`). Asercja nadal porównuje całą listę na równość.
   Żaden test nie został usunięty ani osłabiony.
2. `git merge --no-ff origin/rust-port-wip/civ3-claude-20261220` (lokalna gałąź, `e8115e5f29`), bez konfliktów.
3. Wszystkie bramki na scalonym drzewie. Kodu produkcyjnego w tej rundzie nie zmieniałem.

## ZMIANY/COMMIT
- `24bab67290`: poprawka testu w `battle_camera.rs`.
- `8f388bdcee`: scalenie wip `e8115e5f29`. Na nim uruchomione bramki.
- Potem commit z tym raportem (tylko ten plik).
- Zakres tematu względem wip (`git diff e8115e5f29 HEAD`): `window_keys.rs`, `siege_tests.rs`, `battle_camera.rs` (testy),
  `testdata/map-keys.json`, `mapWindowKeys.ts`, `mapWindowKeys.test.mjs` i katalog runu. Wszystko w allowliście.
  Commity istniejące nie były przepisywane.

## TESTY (drzewo `8f388bdcee`)
Cargo: `RUSTUP_TOOLCHAIN=1.100.1`, `--locked`, pod wspólną blokadą.
- `cargo test --features gpu3d --lib`: **383 passed, 0 failed**, 11 ignored.
- `cargo clippy --all-targets -- -D warnings` z cechą `gpu3d` i bez: kod 0.
- `cargo fmt --check`: kod 0. `git diff --check` (drzewo robocze, `e8115e5f29..HEAD`, `b664385610..HEAD`): kod 0.
- frontend-v2: `tsc --noEmit` kod 0; `npm run check` kod 0.
- `node --test` (87 plików, jawna lista, w tym `testdata-gen.test.mjs`): 821 testów, **816 pass, 0 fail**, 5 skipped.
- `npm run harness:i18n`, `npm run typecheck:harness`, `npm run harness:i18n:mutate`: kod 0.
- `check-new-code-en.mjs --head HEAD`, `--base b664385610` i `--base e8115e5f29`: kod 0, 0 trafień, 3 ostrzeżenia
  (słowo z ID tematu w komentarzach).
- `node tools/bramki-przed-push.mjs` (baza `e8115e5f29`): kod 0; zielone: git-diff-check, i18n-kod-en, frontend-v2-szybkie,
  frontend-v2-newgame-rust-path, frontend-ci-sciezki-testy, testdata-gen-testy.
- NIE URUCHOMIONO: `bridge-contract-cjs` (ok. 20 min, probe powłoki Tauri; `lib.rs` bez zmian, dispatch go nie wymaga),
  bramki tylko CI (harnessy w Chromium, `tauri-gpu3d`, budowa i check Windows, MSRV).

Czerwienienie po cofnięciu poprawki (na scalonym drzewie, mutacje cofnięte z kopii pliku):
- `window_keys.rs` z `overlay_only = false` (stare kierowanie klawiszy), filtr
  `window_keys siege_tests battle_camera`: 74 passed, **7 failed** (1 w `battle_camera`, 3 w `siege_tests`, 3 w `window_keys`).
- `mapWindowKeys.ts` bez warunku `overlayOnly`, `mapWindowKeys.test.mjs`: 27 pass, **2 fail**.

Po mutacjach drzewo robocze czyste; `.target` (2,3 GB) usunięty.

## Próbne scalenie (`git merge-tree`, ze scalonym HEAD)
- `claude-wip/d2-pixelratio` (`e85cabe357`): bez konfliktów.
- warstwa-c: brak lokalnej gałęzi `claude-wip/d2-warstwa-c`; `origin/rust-port-wip/claude-d2-warstwa-c-fc`
  (`a9618b9a04`, stan lokalny, bez `fetch`): bez konfliktów.
- Kompilacji po tych próbnych scaleniach nie uruchamiano.

## Uwagi
- Natywne okno: NIE_ZMIERZONO.
- `tabela-escape.md` z rundy 1 obowiązuje bez zmian. Uwagi poza zakresem z `10-operator-r1.md` też.
- `battle_camera.patch` zostaje w katalogu runu jako ślad; jest już w kodzie.

BLOKADY: brak
NASTĘPNY KROK: Evaluator.
DEPLOY/PUSH: NIE WYKONANO
