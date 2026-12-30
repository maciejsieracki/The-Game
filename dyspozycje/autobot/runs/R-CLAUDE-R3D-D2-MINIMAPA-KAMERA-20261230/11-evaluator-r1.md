STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-MINIMAPA-KAMERA-20261230 (D2-14, Evaluator, runda 1/10)
GOAL: w trybie okna 3D klik w minimapę przesuwa kamerę 3D w to samo miejsce co w web, a ramka widoku na minimapie pokazuje rzeczywisty widok kamery 3D po przesunięciu, przybliżeniu i zmianie rozmiaru okna.

## Werdykt

Wad w zakresie tematu wymagających Obrony nie znalazłem. Uwagi są niżej.
Mierzone na `49c1deec9c` we własnym świeżym worktree (usunięty po pracy).

## Zakres i allowlista

- Diff `7fe290dc01..49c1deec9c` (16 plików, w tym dispatch i raporty) przeczytałem w częściach kodowych i testowych. JSON testowy sprawdza test Rust przy każdym biegu.
- Wszystko mieści się w allowliście. `gra/`, `rust-port/`, `lib.rs`, `capabilities`, `scene.rs` i `.github/`: bez zmian.
- Zmiany w istniejących testach: `test_to_main` i jedno domknięcie w `map_click.rs` pomijają tylko nowy wariant `MainEvent::Minimap`. Pozostałe zdarzenia są porównywane jak dotąd. Żadnego testu nie usunięto.

## Web (pin 07d2fbd72, git show)

- `computeViewport` (`map/minimap.ts:121`) i `minimap_view.rs::compute_viewport` mają ten sam wzór i to samo obcięcie. `worldToAxial` zaokrągla przez `js_round`, fov = 50.
- `onMinimapClick`: `focusAt` z bieżącym `dist`. Port wysyła `focusHex` bez `dist`.
- W `ui/minimapHud.ts` jest tylko `click`, przeciągania po minimapie nie ma.
- Klik w czasie bitwy: `world_input_allowed` przepuszcza `FocusHex`, więc wpis w tabeli jest zgodny z kodem.

## Kryteria końca

1. Tabela `tabela-minimapa.md`: PRAWDA.
2. Klik: cel = `axialToWorld`, `dist` bez zmian (asercje Rust i JS): PRAWDA.
3. Ramka a projekcja kamery: cztery oddalenia, oba rogi, poza mapą, zmiana rozmiaru: PRAWDA.
4. Klawiatura, mysz i kółko: PRAWDA. Mój pomiar: strzałka 60 klatek daje 33 widoki, przeciąganie 30 ruchów daje 19, kamera stojąca 120 klatek daje 0. Krawędzi w tej bazie nie ma (uwaga 1).
5. Test przez pętlę okna i prawdziwy `main.ts`, czerwienieje po cofnięciu: PRAWDA.

## TESTY (mój pomiar, Rust 1.100.1)

- `cargo test --locked --features gpu3d --lib`: 394 passed, 0 failed, 13 ignored (real 7m25, user 22m15).
- `cargo clippy --locked --all-targets -- -D warnings` z cechą `gpu3d` i bez: kod 0. `cargo fmt --all -- --check`: kod 0.
- `node --test`, wszystkie `*.test.mjs` w `src/` i `tools/`: 836 testów, 830 pass, 0 fail, 6 skipped. Nowy plik: 5/5.
- `tsc --noEmit`, `npm run check`: kod 0.
- `node tools/bramki-przed-push.mjs --base 7fe290dc01`: kod 0, szybkie bramki zielone (w tym harnessy i18n z mutacjami, testdata-gen, newgame-rust-path). Długie i tylko-CI skrypt oznacza jako nieuruchomione.
- `node tests/bridge_contract.cjs`: PASS.
- `check-new-code-en --base 7fe290dc01`: 0 trafień. `git diff --check`: kod 0. `cargo-locked-check`: 0 naruszeń.
- `actionlint`: NIE_ZMIERZONO (brak programu; temat nie zmienia workflow).
- Natywne okno i Windows: NIE_ZMIERZONO.

Mutacje własne (kopia pliku), wszystkie czerwone:

| Mutacja | Wynik |
|---|---|
| `tick_frame` nie wysyła widoku | Rust: start, 0 zamiast 1 |
| brak obcięcia `q` na krawędzi | Rust: `w` 9 zamiast 5 |
| widok co klatkę | Rust: „the same view twice” |
| brak `listenMinimapView` w `main.ts` | JS: 5 z 5 |
| `getMinimapData` bez `viewport` | JS: test 3 |
| brak filtra numeru sesji | JS: test 4 |
| brak warunku `has3d` | JS: test 5 |
| brak przerysowania w `redrawToolbar` | JS: test 5 |
| brak przerysowania po zdarzeniu | JS: testy 1 i 4 |

## Próbne scalenia (aktualne czubki, są nowsze niż w raporcie Operatora)

- Bez konfliktów tekstowych: wip `aa0c21526c`, `claude-d2-esc-nakladki-fc` `2bc8bf483e`, `claude-d2-pixelratio-fc` `d41fbb2289`, `claude-wip/d2-blokada-okien` `5f2288c7f4`, `claude-wip/d2-podpowiedzi` `51c593cea3`.
- Scalenie z aktualnym wip (który zmienia m.in. `window_keys.rs`, `battle_camera.rs`, `siege_tests.rs`): `cargo test --features gpu3d --lib` 396 passed, 0 failed, 13 ignored.
- Scalenia z pozostałymi gałęziami: tylko tekstowo.

## Porównanie z raportem Operatora

Liczby testów PO, clippy, fmt, liczby zdarzeń i bramek zgadzają się z moimi. Stanu PRZED (393 testy, 59/59) nie powtarzałem.

## Uwagi (nie wymagają poprawki w tym temacie)

1. Przesuwania krawędzią okno 3D w tej bazie nie ma (`MapGate` nie włącza `edge_pan_active`), więc tej części kryterium 4 nie da się tu sprawdzić. Dodaje je D2-78 (`claude-wip/d2-blokada-okien`). Po integracji obu tematów warto sprawdzić ramkę przy krawędzi ekranu.
2. Własne odstępstwo: pierwszy bieg `bridge_contract.cjs` puściłem bez `flock` i przerwał go limit 600 s. Powtórzyłem pod blokadą (PASS). Po przerwanym biegu usunąłem jego katalog tymczasowy.

BLOKADY: brak
ZMIANY/COMMIT: brak zmian w kodzie i brak commita; tylko ten raport (niezacommitowany).
RUNDY: 1/10
NASTĘPNY KROK: Final Control
DEPLOY/PUSH: NIE WYKONANO
