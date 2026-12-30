# 10-operator-r1 — R-CLAUDE-D5-BRAMKI-GPU3D-LOKALNIE-20261230

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-BRAMKI-GPU3D-LOKALNIE-20261230
GOAL: Kto zmienia gpu3d, przed pushem jednym poleceniem uruchamia testy gpu3d dotyczące zmienionych modułów na lavapipe; bez narzędzi dostaje NIE SPRAWDZONO z poleceniem, nigdy zielone.

## ZMIANY/COMMIT

Gałąź `claude-wip/d5-gpu3d-lokalnie`, worktree `/tmp/claude-0/s/978716030049/scratchpad/wt-gpu3d-lokalnie`, baza `16de03b37dcaca03f83ebff04b1b4b1968194cd5`.

- Commit `97f86ca2aa` (poprawiony po przeglądzie i18n): `tools/gpu3d-filtr.mjs` (nowy skrypt bramki), `tools/gpu3d-filtr.test.mjs` (nowe testy, 20), `tools/bramki-przed-push.map.json` (bramki `gpu3d-lokalnie` i `gpu3d-filtr-testy`, reguły, wpis crate `src-tauri`, tekst `tylkoCI` dla `tauri-gpu3d.yml`).
- Nie zmieniono: `src-tauri/**` (testy i pliki modułów wróciły do stanu z HEAD), `.github/workflows/**`, `gra/**`, `tools/bramki-przed-push.mjs`.
- Lokalna zmiana poza commitem: wpis `.target/` w `.git/info/exclude` wspólnego katalogu `.git` repozytorium (ignorowanie katalogu cargo, nie trafia do commita).
- Raport (ten plik) commitowany osobnym commitem w tej samej gałęzi.

### Jak działa bramka

`node tools/gpu3d-filtr.mjs --baza <sha> [--plan] [--cel-cargo <dir>]`, w mapie: `node tools/gpu3d-filtr.mjs --baza {BAZA}`, tylko z `--pelne` (`szybka: false`), `kodNieSprawdzono: 3`.

- Zmienione pliki liczone przez `changedFiles` z `bramki-przed-push.mjs` (zmiany śledzone, staged i nowe).
- Reguła wyboru (funkcja `wybierzTesty`, jawna w nagłówku skryptu):
  1. plik w `src-tauri/` poza `gpu3d` (Cargo, lib.rs, frontend-v2 czytany przez testy) → cały zestaw;
  2. `testdata/` w gpu3d → cały zestaw;
  3. moduły wspólne (`mod`, `scene`, `runtime`, `pacing`, `surface`, `present`, `recovery`, `camera`) → cały zestaw;
  4. moduł używany przez inny moduł gpu3d albo przez inny plik `src-tauri/src` (dopasowanie słowa, deklaracje `mod X;` pominięte) → cały zestaw;
  5. moduł, którego nikt nie nazywa → filtr `gpu3d::X::` (tylko on);
  6. inne pliki → nic nie uruchamia cargo.
- Cargo: `cargo test --locked --features gpu3d <filtr> -- --test-threads=1` z `REQUIRE_GPU=1`, `WGPU_BACKEND=vulkan`, `CARGO_INCREMENTAL=0`, `CARGO_PROFILE_{DEV,TEST}_DEBUG=0`, `CARGO_PROFILE_TEST_OPT_LEVEL=1`, `CARGO_BUILD_JOBS=2` (jak w `tauri-gpu3d.yml`). Cargo przyjmuje jeden filtr, więc każdy wybrany moduł to osobny przebieg na tym samym pliku wykonywalnym; wynik zbiorczy: czerwony > NIE SPRAWDZONO > zielony.
- Klasyfikacja: brak adaptera (linia `GPU adapter required` albo `no GPU adapter`), dowolna linia `SKIPPED`, 0 uruchomionych testów, brak linii `test result`, brak linii `e2e: name=` w przebiegu z testem e2e (albo w całym zestawie) → NIE SPRAWDZONO, kod 3. Błąd testu albo kompilacji → czerwony, kod 1. Zielony tylko z uruchomionymi testami i bez SKIPPED.
- Katalog cargo: `--cel-cargo`, bez opcji tymczasowy katalog usuwany po biegu (jak w `bramki-przed-push.mjs`).

### Ważny wynik pomiaru reguły

Graf zależności modułów gpu3d jest gęsty. Dopasowanie nazw (bez deklaracji `mod`) daje: 3 moduły testowe (`e2e_tests`, `resize_leak_tests`, `siege_tests`) nie są używane przez żaden inny moduł i dostają własny filtr; pozostałe 26 modułów → cały zestaw (zmiana rozchodzi się na wszystkie 29 modułów przez domknięcie przechodnie, a moduły wspólne są wśród nich). Węższa reguła bez domknięcia nie byłaby bezpieczna. Decyzja, czy akceptować cały zestaw (ok. 11–14 min) dla prawie każdej zmiany modułu, należy do Evaluatora/właściciela.

## TESTY

### N1: pomiar PRZED i PO (4 rdzenie, wspólne z innymi tematami)

Przed: kod z HEAD bazy, polecenia cargo bezpośrednio (`CARGO_TARGET_DIR=.../wt-gpu3d-lokalnie/.target`, profil jak wyżej). Obciążenie systemu ok. 4–5 (`uptime`).

| Pomiar | real | user | Wynik |
|---|---|---|---|
| Kompilacja zimna `cargo test --no-run` | 10 min 47,9 s | 19 min 30,4 s | exit 0 |
| Cały zestaw `cargo test --locked --features gpu3d -- --test-threads=1` | 12 min 30,0 s | 13 min 38,7 s | 381 passed, 11 ignored; binarka testów 631 s |
| Filtr `gpu3d::e2e_tests::` | 28,7 s | 28,5 s | 1 passed |
| Filtr `gpu3d::resize_leak_tests::` | 43,1 s | 43,2 s | 3 passed, 1 ignored |
| Filtr `gpu3d::siege_tests::` | 90,3 s | 90,6 s | 45 passed, 3 ignored |

Po (przez bramkę, te same argumenty cargo; obciążenie 6–10, więc czasy nie są porównywalne 1:1 z PRZED):

| Pomiar | real | user | Wynik |
|---|---|---|---|
| Bramka, filtr `resize_leak_tests` (przed zmianą kodu bramki na tokeny angielskie) | 43,9 s | 43,2 s | zielona, 3 uruchomione |
| Bramka, dwa filtry `e2e_tests` + `resize_leak_tests` (z przebudową dwóch plików) | 2 min 14,6 s | 2 min 55,4 s | zielona, 1 + 3 uruchomione |
| Bramka, cały zestaw (z przebudową binarki testów) | 13 min 33,2 s | 13 min 31,5 s | zielona, 381 passed, 11 ignored; binarka testów 694 s |
| Bramka `--plan` (bez cargo) | 0,24 s | | narzut skryptu |

Narzut bramki przy tym samym przebiegu cargo: około 0,5–0,8 s. Różnice w czasach binarki testów (631 s PRZED, 694 s PO) wynikają z większego obciążenia maszyny w czasie PO, nie z bramki.

Uwaga: CI używa Rust 1.100.1, lokalnie zainstalowany jest rustc 1.97.0; czasy lokalne nie są równoważne czasom CI (CI: 26,5 min w całości wg komentarza w workflow).

### N3: brak adaptera → NIE SPRAWDZONO (kod 3)

`VK_ICD_FILENAMES=/nonexistent/icd.json node tools/gpu3d-filtr.mjs --baza 16de03b37...` (dwa filtry): testy kończą się `GPU adapter required: No suitable graphics adapter found; ... vulkan drivers/libraries could not be loaded` → gate: `NIE SPRAWDZONO: brak adaptera GPU (Mesa lavapipe): test nie mogl sie wykonac`, kod 3.

Znalezisko podczas N3: bez przypięcia backendu wgpu przełącza się na GL (lokalnie jest sterownik llvmpipe GL, w CI go nie ma), a testy padają na błędzie shadera `WGSL textureLoad from depth textures is not supported in GLSL`. Bez poprawki bramka zgłosiłaby to jako czerwone. Poprawka: `WGPU_BACKEND=vulkan` w środowisku bramki (jak CI); test jednostkowy to pilnuje.

### N4: prawdziwy zielony przebieg i czerwona mutacja

- Zielony (dwa moduły, kod bramki z tokenami angielskimi): `e2e_tests.rs` i `resize_leak_tests.rs` z komentarzem (tylko komentarz, cofnięty po biegu) → dwa przebiegi, `1 passed` i `3 passed` → `gpu3d-filtr: zielona`, kod 0.
- Mutacja: `src-tauri/src/gpu3d/resize_leak_tests.rs:612`, `assert_eq!(copies > 0, path == PresentPath::GpuCopy, ...)` → `path != PresentPath::GpuCopy` (w obu plikach nadal komentarz). Wynik: `panicked at src/gpu3d/resize_leak_tests.rs:612:9`, `test result: FAILED. 2 passed; 1 failed`, e2e zielony → bramka `czerwona: cargo test zakonczyl sie kodem 101`, kod 1.
- Mutację cofnięto przez kopię pliku (`cp` z kopii sprzed zmiany); `git diff -- src-tauri` puste.
- Cały zestaw zielony (komentarz w `scene.rs`, cofnięty `git checkout`): 381 passed, 11 ignored, kod 0.

### N5: strażniki i kontrole

- `node --test tools/bramki-przed-push.test.mjs`: 66/66 (w tym K2 dla mapy). Przed poprawką: jeden błąd K5 (renderer → `gpu3d-lokalnie`), naprawiony przez wpis crate `src-tauri` zamiast reguły `rust-port/**`.
- `node --test tools/gpu3d-filtr.test.mjs`: 20/20.
- `node --test tools/*.test.mjs tools/i18n/*.test.mjs`: 504/504 (po ostatniej zmianie).
- `node --test tools/web-compare-lokalnie.test.mjs`: 28/28; `cargo-locked-check` i `msrv-spojnosc`: 42/42 (informacyjnie).
- `actionlint -no-color`: exit 0 (żaden workflow nie zmieniony).
- `git diff --check 16de03b37`: czysto.
- `node tools/i18n/check-new-code-en.mjs --mode error --base 0000… --fallback-base origin/main --base-candidate 'refs/remotes/origin/rust-port-wip/civ3-*' --push --check-merged-side`: 0 trafień blokujących (exit 0), 28 ostrzeżeń o polskich nazwach identyfikatorów (`wczytajTeksty`, `wybierzTesty`, ...), które nie blokują.
- Plan bramki (`bramki-przed-push.mjs --plan`) wybiera `gpu3d-lokalnie` dla zmian w `src-tauri/**`, `locales/**`, `rust-port/engine|renderer|client|i18n|view-model` (graf crate) i nie wybiera jej dla `rust-port/renderer/tools/web_compare/engine_inputs` (osobny workspace, zgodnie z K5).

## BLOKADY

- Brak blokad dla bramki.
- CI nie jest uruchamiany (zgodnie z granicami). Zestaw CI (`tauri-gpu3d.yml`) nie zmieniony, bo nie jest na liście allowlisty.
- Wersja Rust lokalna 1.97.0 zamiast 1.100.1 z CI (czasy nieporównywalne 1:1).
- Decyzja do Evaluatora (nie blokada): dla większości modułów gpu3d bramka uruchamia cały zestaw (ok. 11–14 min), bo graf jest gęsty. Tylko trzy moduły testowe dostają własny filtr.

## RUNDY

1/5

## NASTĘPNY KROK

Evaluator R1 (ten sam TEMAT): przegląd reguły wyboru i klasyfikacji, decyzja o progu czasu dla pełnego zestawu, oraz weryfikacja, że przed pushem nic nie wypycha ani nie merguje.

DEPLOY/PUSH: NIE WYKONANO
