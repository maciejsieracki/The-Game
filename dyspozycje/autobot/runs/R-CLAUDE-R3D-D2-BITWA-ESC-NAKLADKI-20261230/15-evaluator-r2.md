# 15-evaluator-r2

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-BITWA-ESC-NAKLADKI-20261230
GOAL: W bitwie Escape wciśnięty w oknie 3D robi dokładnie to, co w web: zamyka wierzchnią otwartą nakładkę, a gdy żadnej nie ma, zachowuje się jak dotąd.
RUNDY: 2/10

Oceniany commit: `3a33b66015c05f70b0e185f67e582e381008f3e0`. Pomiary we własnym świeżym worktree (usunięty po ocenie).
Wad w zakresie tematu do naprawy nie znalazłem.

## ZMIANY/COMMIT (zakres, cały diff przeczytany)
- `git diff e8115e5f29 HEAD`: `window_keys.rs`, `siege_tests.rs`, `battle_camera.rs`, `testdata/map-keys.json`,
  `mapWindowKeys.ts`, `mapWindowKeys.test.mjs` i katalog runu. Wszystko w allowliście (z dopiskiem rundy 2).
- `battle_camera.rs`: zmiana tylko w bloku testów, porównanie całej listy na równość zostaje.
- Istniejące testy: żaden nie usunięty. Zmienione oczekiwania dotyczą wyłącznie Escape w bitwie
  (`gra/src/ui/escapeOverlayStack.ts:59-66`, pin `07d2fbd72`); dwa testy zmieniły nazwę. Osłabienia nie ma.
- Nic pod `gra/`. Kodu nie poprawiałem i nie commitowałem.

## Kryteria końca
1. Tabela `tabela-escape.md`: PRAWDA. Wywołania `pushOverlay` z pinu są w tabeli. Podział „w paczce / brak w paczce”
   sprawdziłem metafile esbuild dla `src/main.ts`: zgodny. Sekcja 3 nie rozpisuje czterech stanów osobno,
   podaje je zbiorczo („stan przed i po taki sam”).
2. Jedno naciśnięcie = najwyżej jedna rzecz: PRAWDA. Stos robi `stopPropagation`; `Gpu3dHandle::take`
   (`mod.rs:221-231`) klawisza gry nie daje wątkowi renderu; `main` nie odsyła Escape. Powtórzenie zamyka następny
   wierzch, jak web (stos nie sprawdza `repeat`).
3. Panel miasta, przecinek, kropka, strzałki, spacja: PRAWDA (bez zmiany zachowania, testy zielone).
4. Test przez `input.js` i `main.ts` oraz test Rust na prawdziwej bitwie: PRAWDA. Łańcuch wiąże wspólny
   `map-keys.json` (pole `battle` sprawdzają oba strony). Czerwienieją po cofnięciu (niżej).
5. Bramki: zielone (szybkie; długie i tylko-CI nieuruchomione).

Zgodność z web przy pustym stosie: `main.ts:43910-43927` w bitwie nie zdejmuje zaznaczenia
(`dismissPlayerUnitSelectionIfAny` zwraca false), bitwa reaguje tylko w trybie atak-marszem
(`battleScene.ts:17408`, nieprzeniesiony). Port: `main` wraca przed `blur` i przed odtworzeniem klawisza.

## TESTY (drzewo `3a33b66015`, Rust 1.100.1, pod wspólną blokadą)
- `cargo test --locked --features gpu3d --lib`: 383 passed, 0 failed, 11 ignored.
- `cargo clippy --locked --all-targets -- -D warnings`, z `gpu3d` i bez: kod 0.
- `cargo fmt --check`: kod 0. `git diff --check` (względem bazy i względem `e8115e5f29`): kod 0.
- `node --test` (wszystkie `*.test.mjs` z `src` i `tools`): 821 testów, 816 pass, 0 fail, 5 skipped.
- `tsc --noEmit`, `npm run check`: kod 0.
- `check-new-code-en.mjs --base b664385610 --head HEAD`: 0 trafień, 3 ostrzeżenia (słowo z ID tematu), kod 0.
- `node tools/bramki-przed-push.mjs --base e8115e5f29`: kod 0 (w tym `frontend-v2-szybkie` z harness:i18n,
  typecheck:harness i harness:i18n:mutate).

Mutacje (cofnięte z kopii pliku):
| Mutacja | Wynik |
|---|---|
| `window_keys.rs`: `overlay_only = false` (stare kierowanie) | 74 pass, 7 fail |
| `window_keys.rs`: znacznik także przy otwartym panelu miasta | 78 pass, 3 fail |
| `mapWindowKeys.ts`: bez warunku `overlayOnly` | 27 pass, 2 fail |
| `mapWindowKeys.ts`: `overlayOnly` zawsze porzucany | 27 pass, 2 fail |

Liczby zgadzają się z raportem operatora r2 (383; 821/816/5; 74/7; 27/2).

## Próbne scalenia
- `claude-wip/d2-pixelratio` (`e85cabe357`): `merge-tree` bez konfliktów.
- wip `cb30b3124` (z D2-52C, którego operator nie miał w scalonym drzewie): scalenie bez konfliktów,
  `cargo test --features gpu3d --lib` 390 passed, 0 failed, 12 ignored; `mapWindowKeys.test.mjs` 29 pass, 0 fail.
- Lokalny wip przesunął się w trakcie oceny na `e7d9bbd981` (m.in. `runtime.rs`, `scene.rs`): `merge-tree` bez
  konfliktów, kompilacji i testów na tym stanie nie uruchamiałem. Bez `git fetch`.

## Uwagi (bez działań dla Obrony)
- Natywne okno: NIE_ZMIERZONO.
- W `escape_over_a_storm_is_only_for_the_overlays_of_main` porównanie minimapy i kamery jest prawdziwe z budowy
  uprzęży (`key_on_map` nie podaje Escape wątkowi renderu). Że prawdziwa droga też go nie podaje, dowodzą testy
  `window_keys` przez `Gpu3dHandle::take` (puste wejścia renderu).
- Poza zakresem, opisane przez operatora w r1, przeze mnie niemierzone: Escape w oknie `main` w bitwie przy pustym
  stosie odsyła klawisz do 3D i czeka na zdjęcie zaznaczenia.
- NIE URUCHOMIONO: `bridge-contract-cjs` (`lib.rs` bez zmian), bramki tylko CI (Chromium, `tauri-gpu3d`, Windows, MSRV).

BLOKADY: brak
NASTĘPNY KROK: Final Control.
DEPLOY/PUSH: NIE WYKONANO
