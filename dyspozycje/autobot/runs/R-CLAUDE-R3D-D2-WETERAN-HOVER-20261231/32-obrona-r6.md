STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-WETERAN-HOVER-20261231 (D2-71), Obrona rundy 6
GOAL: Najazd na gwiazdki weterana w oknie 3D pokazuje tę samą podpowiedź co web, dla własnych i obcych jednostek.

## Odpowiedzi na zarzuty

1. PRZYJMUJĘ — web nie wyklucza gwiazdek ukrytych przez LOD. Dowód: `gra/src/render/smallPartLod.ts:11` @07d2fbd72 ("raycast (picking) ignoruje `visible`"); `units.ts:5952-5980` filtruje tylko widoczne korzenie tokenów i bierze pierwsze trafienie w znaczek; three 0.169.0 `Raycaster.js`, funkcja `intersect`, sprawdza `layers`, nie `visible`. Poprawka: `runtime.rs:883-890` bierze znaczki z `World::hover_signs` (`SignList` z cutoff `None`), więc tylko tokeny widoczne (mgła nadal wyklucza) i bez odcięcia LOD. Bez zmian w `scene.rs`. Rysowana lista nadal odcina gwiazdki. Test `hidden_and_covered_stars_give_no_tooltip_but_lod_cut_ones_do` (`runtime.rs:5066`, dawniej `hidden_cut_and_covered_stars_give_no_tooltip`) wymaga teraz podpowiedzi dla gwiazdek odciętych przez LOD; powrót do `scene.sign_batches()` czerwieni go ("cut stars: []"). Zaktualizowane: wiersz w `tabela.md`, komentarze w `runtime.rs` i `plate_pick.rs`.
   Uwaga dla orkiestratora: dopisek rundy 3 ("nic przy gwiazdkach odciętych przez LOD") był sprzeczny z webem. Zastosowałem web wg stałej dyspozycji właściciela z dispatchu (2026-12-24). Asercja starego testu o LOD została odwrócona, bo opisywała zachowanie niezgodne z webem.
2. PRZYJMUJĘ — brakowało testu bitwy i panelu miasta w pętli okna. Dodany `a_battle_and_the_city_panel_block_the_veteran_tooltip` (`runtime.rs:5104`): ruch przy otwartej bitwie zdejmuje podpowiedź (`[None]`), następny nic nie pokazuje, po zamknięciu bitwy ten sam punkt pokazuje ją znowu; bitwa bez ruchu myszy plus `tick_frame`, potem ten sam punkt pokazuje ją znowu; otwarty panel miasta (payloady `testdata/city-panel.json`) zdejmuje i blokuje, także po ponownym ustawieniu kamery na jednostkę (gwiazdki są rysowane, a żaden ich punkt nie daje podpowiedzi). Dowody czerwieni (mutacje cofnięte przez kopię pliku, `cmp` zgodny):
   - `covered` tylko z `city_pick`: FAILED "under the battle";
   - `covered` bez `city_panel_open`: FAILED "taken by the panel";
   - usunięte `world.veteran_tip = None`: FAILED "shown again".

## ZMIANY/COMMIT
Kod, test i tabela: `b88c8cd3c1cf81dc5a9e92c3626f73f39f571097` (na bazie `e2dde70226`). Pliki: `src-tauri/src/gpu3d/runtime.rs`, `src-tauri/src/gpu3d/plate_pick.rs` (tylko komentarz), `tabela.md`. Raport w osobnym commicie. Plik `31-evaluator-r6.md` leży niezatwierdzony w worktree; nie dodawałem go.

## TESTY (na b88c8cd3c1, Rust 1.100.1)
- przed (e2dde70226): testów bitwy i panelu dla podpowiedzi w pętli okna nie było; po: `cargo test --features gpu3d --lib` 491 passed, 0 failed, 14 ignored.
- `cargo clippy --features gpu3d --all-targets -- -D warnings`: kod 0; bez cechy: kod 0.
- `cargo fmt --check`: kod 0; `git diff --check`: czysto (przed commitem i w zakresie od bazy tematu poza `dyspozycje/`).
- `check-new-code-en.mjs --base 95b4b156...` : 0 trafień, kod 0.
- `node tools/bramki-przed-push.mjs`: kod 0; zielone m.in. frontend-v2-szybkie (typecheck, typecheck:harness, check, harness:i18n, mutacje) i testy node. Bramki długie i tylko-CI: NIE URUCHOMIONO.
- Pierwszy przebieg bramek cargo w tle przerwał limit czasu tła (10 min, czekanie na wspólną blokadę); powtórzony w całości z dłuższym limitem.
- `bridge_contract`: nie dotyczy tej rundy (`lib.rs` bez zmian).
- Natywne okno, X11/Windows, prawdziwy webview: NIE_ZMIERZONO.

## BLOKADY
Brak.

## RUNDY
6/10.

## NASTĘPNY KROK
Final Control.

DEPLOY/PUSH: NIE WYKONANO
