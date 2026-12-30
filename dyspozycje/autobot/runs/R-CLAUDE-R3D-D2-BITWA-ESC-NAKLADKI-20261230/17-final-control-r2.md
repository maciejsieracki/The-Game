# FINAL CONTROL r2 — R-CLAUDE-R3D-D2-BITWA-ESC-NAKLADKI-20261230

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-BITWA-ESC-NAKLADKI-20261230
GOAL: W bitwie Escape wciśnięty w oknie 3D robi to, co w web: zamyka wierzchnią otwartą nakładkę, a gdy żadnej nie ma, zachowuje się jak dotąd. Spełniony (natywne okno: NIE_ZMIERZONO).

## Zarzuty
Brak zarzutów i brak odpowiedzi, więc nie ma czego orzekać (NAPRAW / ODDAL / DO DECYZJI CZŁOWIEKA: nic).

## ZMIANY/COMMIT
Stan: `3a33b66015c05f70b0e185f67e582e381008f3e0` (claude-wip/d2-esc-nakladki). Merge-base z bazą `b66438561057f96556e68e9efec4505d5d49bea8` to sama baza. Nic nie poprawiałem ani nie commitowałem.

Wkład tematu (diff względem scalonego wip `e8115e5f29`): `window_keys.rs`, `siege_tests.rs`, `battle_camera.rs` (tylko blok testów, identyczny z battle_camera.patch), `testdata/map-keys.json`, `mapWindowKeys.ts`, `mapWindowKeys.test.mjs` i katalog runu. Wszystko mieści się w allowliście z dopiskiem rundy 2.
Scalenie `8f388bdcee`: rodzice `24bab67290` i `e8115e5f29`, drzewo równe wynikowi `git merge-tree` (brak ręcznych zmian). Wcześniejsze commity tematu są w historii bez przepisania.

## Kryteria końca
Skróty: MWK = `mapWindowKeys.test.mjs`.

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| K1: tabela-escape.md (nakładka × stany, web plik:linia, port przed/po, werdykt) | Porównanie z `git grep pushOverlay 07d2fbd72 -- gra/src`: wszystkie miejsca wywołań są w tabeli, numery linii się zgadzają. Metafile esbuild z `src/main.ts`: moduły "brak w paczce" są poza paczką, "w paczce" i "montowane" są w paczce. | spełnione (uwaga 1) |
| K2: jedno naciśnięcie zamyka najwyżej jedną rzecz | MWK "one press closes the top overlay only" ok (lista zamknięta, wybór szturmu zostaje; 29/29) | spełnione |
| K2: zamknięcie Escapem nie działa dodatkowo w bitwie ani na mapie | MWK: log silnika `[]`, 0 Escape odesłanych do okna 3D, zaznaczenie 12 zostaje; Rust `escape_over_a_storm_is_only_for_the_overlays_of_main` ok (ta sama minimapa i kamera, zaznaczenie, pauza, tempo). `Gpu3dHandle::take`: klawisz gry idzie tylko do `main`. | spełnione |
| K2: repeat jak web | `git show 07d2fbd72:gra/src/ui/escapeOverlayStack.ts` (59-66): brak sprawdzenia `repeat`; MWK: powtórzenie zamyka następną nakładkę | spełnione |
| K3: panel miasta, przecinek, kropka, strzałki, spacja bez zmian | `route`: dla klawiszy innych niż Escape i dla Escape z panelem warunek zatrzymania jak przed; `overlayOnly=false` nie jest serializowane. `cargo test` (window_keys, siege_tests, battle_camera) zielone. | spełnione |
| K4: test przez prawdziwy input.js i main.ts | MWK wykonuje `public/map3d/input.js` i pakuje `src/main.ts`; usunięcie Escape z `isGameKey` w input.js: 7 testów czerwonych | spełnione |
| K4: test Rust na prawdziwej bitwie | `escape_over_a_storm_is_only_for_the_overlays_of_main` (scena `catapult()`, prawdziwy silnik) ok | spełnione |
| K4: testy czerwienieją po cofnięciu poprawki | `mapWindowKeys.ts` z bazy: 2 czerwone (MWK 22, 23); `if (... overlayOnly) return`: 2 czerwone (21, 23); `overlay_only = false` w `route`: `cargo test` 376 passed, 7 failed | spełnione |
| K4: testy nie usunięte ani nie osłabione | Liczba `#[test]` przed/po: window_keys 9/10, siege_tests 48/49, battle_camera 24/24; dwie zmiany nazw. Zmienione oczekiwania: Escape w bitwie idzie do `main` z `overlayOnly` (web `escapeOverlayStack.ts:59-66`), porównania nadal dokładne. MWK: tylko dopisane testy. | spełnione |
| K5: cargo test --features gpu3d --lib | 383 passed, 0 failed, 11 ignored (llvmpipe, bez SKIPPED) | spełnione |
| K5: clippy z cechą i bez (`--all-targets -D warnings`) | oba kod 0 | spełnione |
| K5: cargo fmt --check, git diff --check | kod 0 i 0 | spełnione |
| K5: tsc, node --test, npm run check | tsc 0; 87 plików: 821 testów, 816 pass, 0 fail, 5 skipped; check 0 | spełnione |
| K5: harness:i18n, typecheck:harness, harness:i18n:mutate | kody 0 (mutate w ramach frontend-v2-szybkie) | spełnione |
| K5: node tools/bramki-przed-push.mjs | kod 0; czerwone: brak, niesprawdzone: brak; długie i tylko-CI nieuruchomione | spełnione |
| Reguła KOD-EN | `check-new-code-en.mjs --base b664385610 --head HEAD`: 0 trafień, 3 ostrzeżenia (słowo "BITW" z identyfikatora tematu) | spełnione |
| Runda 2: łatka, `merge --no-ff`, bramki na scalonym drzewie | jak wyżej; `git log --first-parent` i rodzice scalenia | spełnione |

## TESTY dodatkowe: próbne scalenie z aktualnym wip
`origin/rust-port-wip/civ3-claude-20261220` = `e7d9bbd981` (z D2-52C i D1-26): scalenie bez konfliktów (`--no-commit`, potem `--abort`), `cargo test --features gpu3d --lib` 395 passed, 0 failed, 13 ignored; `node --test` 834 testy, 828 pass, 0 fail, 6 skipped. `git merge-tree` z claude-wip/d2-pixelratio: bez konfliktów (testów na tym drzewie nie uruchamiałem). Gałąź claude-wip/d2-warstwa-c nie istnieje lokalnie; jej treść jest już w wip.

## Niezmierzone
- Natywne okno Tauri (Escape z prawdziwej klawiatury): NIE_ZMIERZONO, zakaz uruchamiania.
- CI: tauri-gpu3d (seryjnie, REQUIRE_GPU=1), Windows, MSRV, harnessy w Chromium: NIE URUCHOMIONO.

## Uwagi (nie wymagają poprawki przed integracją)
1. `tabela-escape.md`, wiersz B+Z, i komentarz w `mapWindowKeys.ts:62-63` mówią, że przy pustym stosie web w bitwie nic nie robi. W web po `dismissPlayerUnitSelectionIfAny() === false` nasłuch woła jeszcze `hideCityPanelFull()` (`gra/src/main.ts`, gałąź Escape od linii 43910). GOAL każe dla pustego stosu zachować dotychczasowe działanie, a port nie woła odpowiednika także na mapie, więc kod tematu jest zgodny z GOAL.
2. W worktree tematu raporty etapu 15 i 17 są niezatwierdzone.

BLOKADY: brak
RUNDY: 2/10
NASTĘPNY KROK: push na rust-port-wip/claude-d2-esc-nakladki-fc, potem integracja orkiestratora.
DEPLOY/PUSH: NIE WYKONANO

Worktree kontrolne i katalog `.target` usunięte.
