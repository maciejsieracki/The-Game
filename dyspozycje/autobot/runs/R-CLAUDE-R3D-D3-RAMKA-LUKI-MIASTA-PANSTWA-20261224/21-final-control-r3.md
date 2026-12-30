# FINAL CONTROL, runda 3/5

STATUS: PASS
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D3-RAMKA-LUKI-MIASTA-PANSTWA-20261224
GOAL: Wspólna gałąź D3 na świeżym wip ma zielony komplet bramek, także KOD-EN, i nadaje się do scalenia.

## ZMIANY/COMMIT

- Stan oceniany: 91c88ed787ea7ebb8852cff6432c769e492af04a, świeży worktree odłączony, drzewo czyste także po bramkach.
- merge-base z wip e5fad4d3f = e5fad4d3f. Runda od dispatchu cce2ed4ae1: 2 commity (23969a0492 kod, 91c88ed787 raport), 10 plików, w tym raport Operatora.
- Allowlista: zachowana. Siedem plików kodu było już zmienionych przez te gałęzie względem wip; pozostałe to `view_unit_owners.rs`, `kod-en-dopuszczenia.tsv` i `runs/` tego ID, wymienione wprost. Diff gałęzi względem wip w `gra/`, `.github/`, `WERSJE.md`: pusty.
- Final Control nie zmieniał kodu i nie commitował.

## ZARZUTY

Brak zarzutów i odpowiedzi, więc nie ma orzeczeń NAPRAW / ODDAL / DO DECYZJI CZŁOWIEKA.

## TESTY: KRYTERIA KOŃCA (K1)

Wszystkie pomiary własne, na 91c88ed787.

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| 1. renderer: testy zielone, gpu kompiluje się | `cargo test --locked --all-targets --no-fail-fast`: rc 0, 853 zaliczone, 0 czerwonych, 2 pominięte (ignored); `cargo test --locked --all-targets --features gpu --no-run`: rc 0 | spełnione |
| 2. bramki-przed-push kod 0, i18n-kod-en 0 trafień blokujących | `node tools/bramki-przed-push.mjs`: rc 0, 9 szybkich bramek zielonych, czerwone: brak, nie sprawdzono: brak. Skrypt KOD-EN osobno: 0 hit(s), 31 ostrzeżeń nieblokujących. Kontrola na cce2ed4ae1: 29 hit(s), rc 1, więc bramka widzi te linie | spełnione |
| 3. src-tauri | `cargo test --lib --features gpu3d -- --test-threads=1`: 369 zaliczonych, 0 czerwonych, 24 ignored; `cargo test --lib`: 90 zaliczonych, 0 czerwonych, 13 ignored; `cargo test --lib payload_limit -- --ignored`: 13/13. Diff rundy w `src-tauri/src`: pusty, więc limit bez zmian | spełnione |
| 4a. silnik, pełny | `cargo test --locked --all-targets --no-fail-fast`: rc zbiorczego nie ma, przebieg przerwał limit czasu narzędzia podczas suite_g12; do tego miejsca 48 celów, 5294 zaliczone, 0 czerwonych. Przerwanego celu nie liczę jako zielonego: powtórzony osobno suite_g12 522/0 (1 ignored). Cele nieosiągnięte uruchomione osobno: suite_guard 7/0, terrain_movement_fix 9/0, view_overlays_siege_wonder_save 6/0, benches rc 0; `--doc` 3/0. Lista celów porównana z Cargo.toml | spełnione |
| 4b. view-model i client | `cargo test --locked --all-targets --no-fail-fast`: view-model rc 0, 0 czerwonych; client rc 0, 329 zaliczonych, 0 czerwonych | spełnione |
| 4c. node --test wszystkich *.test.mjs | `git ls-files '*.test.mjs'` bez `gra/`, `node --test --test-concurrency=2`: 1347 testów, 1346 zaliczonych, 0 czerwonych, 0 przerwanych, 1 pominięty (pomiar na żądanie). Kompilacji cargo z tego przebiegu nie było w tym czasie | spełnione |
| 5. bridge_contract.cjs: tylko brak sześciu save_slots | `node tests/bridge_contract.cjs`: rc 1; różnica to dokładnie allocate_save_slot, delete_save, list_saves, read_save, set_last_played, write_save (`save_slots::*`), nic więcej | spełnione (dopuszczona czerwień) |
| 6. zachowanie bez zmian | Przeczytany cały diff cce2ed4ae1..HEAD: komentarze, dwa komunikaty harnessu mapa-duza (warunki te same), `zloze_ukryte: None` w jednym teście, jeden wiersz dopuszczeń („Łatwy”, wartość danych gry). Harness `run-mapa-duza.mjs` w Chromium: rc 0 | spełnione |
| Bramki: fmt i clippy | `cargo +1.100.1 fmt --check` i `cargo +1.100.1 clippy --locked --all-targets -- -D warnings` w engine, view-model, client, renderer, src-tauri: rc 0; clippy także renderer `--features gpu` i src-tauri `--features gpu3d`: rc 0 | spełnione |
| Bramki: MSRV | `cargo +1.88.0 check --locked` w engine i view-model: rc 0 | spełnione |
| Bramki: front | `npx tsc --noEmit` rc 0; `npm run check` rc 0 | spełnione |
| Zadanie 1: inne literały HexDynDto | Wszystkie cele wszystkich pięciu crate'ów skompilowane, także gpu i gpu3d | spełnione |

Kryteria niemierzalne: brak. Części tylko-CI (Windows, natywna aplikacja, pełny web_compare) nie były uruchamiane i nie należą do kryteriów rundy.

## PRÓBNE SCALENIE Z NOWSZYM WIP (poza kryteriami)

wip poszedł dalej, do 16de03b37d. Merge ma jeden konflikt tekstowy: `rust-port/engine/tests/suites/README.md`, plik z generatora. Po `python3 rust-port/engine/tests/suites/generate.py` konflikt znika. Na tak scalonym drzewie:

- `node tests/bridge_contract.cjs`: PASS (czerwień z kryterium 5 znika, lista komend przyszła z wip),
- `cargo check --locked --all-targets`: engine, renderer, view-model, client oraz src-tauri `--features gpu3d` bez błędów.

Testów na scalonym drzewie nie uruchamiano. To informacja dla integracji, nie wada gałęzi.

BLOKADY: brak
RUNDY: 3/5
NASTĘPNY KROK: integracja przez orkiestratora: scalenie z bieżącym wip, README zestawów z generatora, bramki na scalonym drzewie.
DEPLOY/PUSH: NIE WYKONANO
