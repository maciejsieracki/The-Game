# 10-operator-r1

STATUS: BLOCK
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-BITWA-ESC-NAKLADKI-20261230
GOAL: W bitwie Escape wciśnięty w oknie 3D robi to co w web: zamyka wierzchnią otwartą nakładkę, a gdy żadnej nie ma, zachowuje się jak dotąd.
RUNDY: 1/5

## Powód BLOCK
Praca w allowliście jest skończona i GOAL jest spełniony, ale jeden test poza allowlistą jest czerwony:
`gpu3d::battle_camera::tests::panel_and_battle_share_the_keys_like_the_web` (`src-tauri/src/gpu3d/battle_camera.rs:750`).
Czyta `testdata/battle-city-keys.json` i oczekuje, że Escape z okna 3D w bitwie bez panelu miasta nie dociera do `main`.
Web pokazuje inaczej (`gra/src/ui/escapeOverlayStack.ts:59-66`: nasłuch dostaje każdy Escape).

Potrzebna poprawka to 7 linii w bloku testów `battle_camera.rs` (ten sam helper `keys_for_main` co w `window_keys.rs`).
Gotowa: `battle_camera.patch` w tym katalogu (`git apply` z katalogu głównego). Z nią nałożoną na czas pomiaru
pełne `cargo test` daje 368 passed, 0 failed, 11 ignored. Nie jest zacommitowana jako kod.

Nie ma wariantu w allowliście: żeby Rust nie wysyłał Escape w tym scenariuszu, musiałby wiedzieć, czy `main` ma
otwartą nakładkę, a kanał `main` -> Rust wymaga zmian w `camera.rs`/`mod.rs`.

Decyzja dla orkiestratora: dopisać do allowlisty `src-tauri/src/gpu3d/battle_camera.rs` (tylko testy) i nałożyć patch.
Pytanie do właściciela nie jest potrzebne, web rozstrzyga.

## Przyczyna i poprawka
`MapKey::route` zatrzymywał w bitwie każdy klawisz okna 3D poza klawiszami otwartego panelu miasta.
Listy w `main` (armii, dyplomacji, miast) da się otworzyć w trakcie bitwy, więc Escape z okna 3D ich nie zamykał.

- `window_keys.rs`: Escape w bitwie idzie do `main`; bez panelu miasta ze znacznikiem `overlayOnly` (ustawia go tylko
  Rust, wartość ze strony jest nadpisywana). Droga z panelem miasta (D2-65) bez zmian, bez znacznika.
- `mapWindowKeys.ts`: `overlayOnly` przy pustym stosie = nic (bez blur, bez `clearSelection`); przy niepustym zwykłe
  odtworzenie klawisza, stos zamyka wierzch i robi `stopPropagation`.
- Bitwa (wątek renderu) tego naciśnięcia nie dostaje, jak przed zmianą (`Gpu3dHandle::take`). `runtime.rs` bez zmian.
- Przytrzymanie: każde powtórzenie zamyka następny wierzch, jak web (stos nie sprawdza `repeat`).
- Panel miasta, przecinek, kropka, strzałki, spacja bez zmian.

Tabela nakładek: `tabela-escape.md`.

## ZMIANY/COMMIT
Commit kodu `d592cd6004` (baza `b664385610`, dispatch `a294753baa`), potem commit z tym raportem.
- `src-tauri/src/gpu3d/window_keys.rs`
- `src-tauri/src/gpu3d/siege_tests.rs`
- `src-tauri/src/gpu3d/testdata/map-keys.json` (pole `battle` w dwóch wierszach Escape)
- `src-tauri/frontend-v2/src/controller/mapWindowKeys.ts`
- `src-tauri/frontend-v2/src/controller/mapWindowKeys.test.mjs`
- katalog runu: `tabela-escape.md`, `battle_camera.patch`, ten raport

### Zmienione oczekiwania istniejących testów (wszystkie z `escapeOverlayStack.ts:59-66`)
- `window_keys.rs`: `a_battle_stops_every_key_and_a_glide_only_space` -> `a_battle_stops_every_key_but_escape_and_a_glide_only_space`;
  `escape_and_the_copies_pass_for_the_open_panel_only` -> `escape_passes_and_the_copies_for_the_open_panel_only`;
  `panel_keys_over_a_storm_like_the_web` oczekuje dodatkowo Escape ze znacznikiem (reszta asercji bez zmian).
- `siege_tests.rs`: test okna "miasto czy jednostka?" (klawisze 1, 2, Escape w bitwie) i
  `escape_of_the_city_panel_over_a_storm_does_not_change_the_minimap` (kroki 25 i 55).
Żaden test nie został usunięty ani osłabiony.

Fixture `battle-city-keys.json` i generator są poza allowlistą i nie były ruszane. Opis pola `event` w generatorze
jest przez to niepełny dla Escape w bitwie bez panelu (dopełnia go `keys_for_main`).

### Nowe testy
- `mapWindowKeys.test.mjs` (prawdziwe `input.js` i `main.ts`), 3 testy: trzy listy w bitwie; pusty stos także z
  przytrzymaniem i powrót na mapę; dwie nakładki, jedno naciśnięcie = jedna.
- `siege_tests.rs::escape_over_a_storm_is_only_for_the_overlays_of_main` (prawdziwa bitwa): minimapa, kamera,
  tempo i zaznaczenie jak bez Escape; po bitwie Escape bez znacznika.
- `window_keys.rs::the_page_cannot_mark_a_key_for_the_overlays`.

## TESTY
Stan PRZED (świeży worktree bazy):
- `cargo test --features gpu3d --lib`: 366 passed, 0 failed, 11 ignored.
- node, 7 plików testów klawiszy i nakładek: 112 pass, 0 fail.

Stan PO (commit `d592cd6004`):
- `cargo test --features gpu3d --lib`: **367 passed, 1 failed** (opisany wyżej), 11 ignored.
- to samo z `battle_camera.patch`: 368 passed, 0 failed, 11 ignored.
- `node --test` (87 plików): 821 testów, 816 pass, 0 fail, 5 skipped (generatory wymagające zewnętrznego wejścia).
- `tsc --noEmit`, `npm run check`: kod 0.
- `cargo clippy --locked --all-targets -D warnings` bez cechy i z `gpu3d`, `cargo fmt --check`, `git diff --check`: kod 0.
- `check-new-code-en.mjs --base b664385610`: 0 trafień, 3 ostrzeżenia (słowo z ID tematu w komentarzach).
- `bramki-przed-push.mjs --base b664385610`: kod 0; zielone: git-diff-check, i18n-kod-en, frontend-v2-szybkie
  (typecheck, typecheck:harness, check, harness:i18n, harness:i18n:mutate), newgame-rust-path, ci-paths, testdata-gen.
- NIE URUCHOMIONO: bridge-contract-cjs (ok. 20 min, `lib.rs` bez zmian), bramki tylko CI.

Czerwienienie po cofnięciu:
- `route` bez nowej reguły: 6 testów Rust czerwonych (2 w `siege_tests`, 3 w `window_keys`, 1 w `battle_camera`).
- `mapWindowKeys.ts` bez warunku `overlayOnly`: 2 testy node czerwone.
- `map-keys.json` bez pól `battle` (czyli Rust nic nie przekazuje): 2 testy node czerwone.

Natywne okno: NIE_ZMIERZONO.

## Próbne scalenie (`git merge-tree`)
- `claude-wip/d2-pixelratio` (`e85cabe357`): bez konfliktów.
- warstwa-c: brak lokalnej gałęzi `claude-wip/d2-warstwa-c`, użyta `origin/rust-port-wip/claude-d2-warstwa-c-fc`
  (`a9618b9a04`): bez konfliktów; `battle_camera.patch` nakłada się na wynik scalenia.
- Kompilacji i testów po scaleniu nie uruchamiano.

## Uwagi poza zakresem (nie zmieniane)
- Escape wciśnięty w oknie `main` w bitwie przy pustym stosie: `focusPanels.dismissSelection`
  (`cameraFocusPanels.ts`) odsyła Escape, bitwa go ignoruje, a pętla czeka na zdjęcie zaznaczenia 40 x 10 ms
  i na ten czas zajmuje kolejkę paneli. Stan sprzed tematu.
- W web bitwa zakrywa stronę, w porcie okno `main` z paskiem list zostaje klikalne. Stąd listy w trakcie bitwy.

BLOKADY: `src-tauri/src/gpu3d/battle_camera.rs` poza allowlistą (test czerwony bez `battle_camera.patch`).
NASTĘPNY KROK: orkiestrator rozszerza allowlistę, runda 2 nakłada patch, potem Evaluator.
DEPLOY/PUSH: NIE WYKONANO
