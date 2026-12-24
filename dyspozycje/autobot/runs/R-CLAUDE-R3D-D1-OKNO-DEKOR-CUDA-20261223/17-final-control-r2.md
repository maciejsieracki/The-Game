# FINAL CONTROL, runda 2

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-OKNO-DEKOR-CUDA-20261223
GOAL: okno map3d rysuje lasy, dżungle, wydmy, oazy i cuda z DTO sesji jak web.
ZMIANY/COMMIT: oceniany stan e1a3dd34d2f41ace56536301bb5095c40bc4dbc3. FC nie zmieniał kodu i nie commitował.

## Orzeczenie per zarzut

1. NAPRAW, wykonane w e1a3dd34; nic nie zostaje do poprawki. Zarzut był słuszny: w 936803d9 komentarz wymieniał ulepszenia i wycinkę jako nieobsłużone. Sprawdzone w kodzie:
   - `decor/placement/mod.rs:41-48` opisuje zbiór jako `solid_hidden_hexes` (miasta, cuda, ulepszenia). Tak samo liczy `view/decor_hide.rs` (`improvement_hides_decor` obsługuje :16884, :16891, :16944).
   - Wycinkę przypisuje do `sync`. `DecorSync::sync` ukrywa heks, który stracił `Nakladka.Las`; mutacja M8 to potwierdza.
   - Linie pinu :5264, :16801, :17014 i :42967 to faktycznie wywołania `hideDecorAtHex`: ukończenie cudu i trzy wycinki.
   - Uwaga o budowie cudu została. Diff 936803d9..e1a3dd34 poza liniami `//!` jest pusty (0 linii).

## Zakres

- `git merge-base HEAD 3daf28e7` = 3daf28e75 (baza rundy 2); `git merge-base HEAD 251fc2548 3daf28e7` też 3daf28e75.
- Zmiany rundy 2: 00-dispatch.md, decor/placement/mod.rs, decor/placement/sync.rs, view/frame.rs, tests/view_frame_decor.rs, src-tauri/src/gpu3d/scene.rs. Wszystko w allowliście.
- Cały temat względem wip 2bd7c4077: dodatkowo gpu.rs, gpu/object_cache.rs i raporty rundy 1. Też w allowliście. Bez zmian w gra/, engine, .github, web_compare i render_payload.rs.

## Kryteria końca

Polecenia Cargo na świeżym worktree e1a3dd34. Mutacje: 10 zmian po jednej (M1-M10), każda z `cargo test --test view_frame_decor` i `cargo test --features gpu3d --lib window_`; bez mutacji 5/5 i 41/41 zielone.

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| 1. Partie lasu, dżungli, wydm/oazy i cudu w object_batches_with_units; test czerwony po usunięciu każdego podpięcia | Testy `window_draws_forest_and_wonders_of_the_session` i `window_draws_jungle_dunes_and_oases_of_the_frame` zielone. Bez lasów (M1) 8 czerwonych, bez pustyni (M2) 4, bez cudów (M3) 5, bez `sync_decor` w `apply` (M4) 8 + 2 | spełnione |
| 2. Mgła, LOD, kolejność, ukrywanie pod miastami i cudami, zakres jednostek | Pin: `styledDecor` true na poziomach 0-1, false na 2-4 (`zoomLod.ts`); test sprawdza 5 poziomów, cuda na każdym. Mgła, kolejność listy i rysowania oraz `units` pokryte testami okna. Bez bramki LOD (M5) 2 czerwone; bez ukrywania pustyni (M9) 1 + 2; bez chowania pod jednostką (M10) 1 + 1 | spełnione |
| 3. Wycinka i zbudowanie cudu widoczne po odświeżeniu | `window_refresh_shows_a_cleared_forest_and_a_built_wonder` zielony; wycinka bez ukrycia (M8): 1 + 1 czerwony | spełnione |
| 4a. Bez przebudowy przy braku zmian | `window_decor_is_not_rebuilt_without_a_change` zielony | spełnione |
| 4b. Koszt na 168x120 | `cargo test --features gpu3d --lib window_decor_cost_168x120 -- --ignored --nocapture`, profil dev, maszyna obciążona, mediana z 7: pierwsza synchronizacja 69,1 ms; klatka bez zmian 0,65 ms; jeden heks 2,34 ms; złożenie listy 115,5 ms pierwsze, 109,9 ms bez zmian (91,2 ms bez lasu i pustyni) | spełnione |
| 5a. Klatki Rust web_compare PRZED i PO identyczne | `cmp` rust.png z 2bd7c4077 (wip bez tematu) i e1a3dd34: medium 38/38, high 34/34 identyczne | spełnione |
| 5b. Testy D2 i D1-22 w gpu3d bez regresji | `cargo test --locked --features gpu3d --lib`: 170 passed, 0 failed, 2 ignored; w tym `new_game_move_end_turn_frames` | spełnione |
| R2-1. Dekor znika na każdym heksie decor_hidden, test przez MapScene::apply | `map_scene_hides_the_decor_on_the_whole_hidden_set`: farma i bydło na lesie i dżungli, tarasy, wydma, oaza, cud. Powrót do zbioru miast i cudów (M6): 2 + 1 czerwony | spełnione |
| R2-2. Jedno źródło zbioru, komentarze zgodne | `grep solid_hidden_hexes`: w frame.rs jedno wyliczenie (:477), w decor/ żadnego; `sync_decor` bierze `f.decor_hidden`. Drugi użytkownik, view/terrain.rs:173, woła tę samą funkcję. Komentarze frame.rs, sync.rs i mod.rs zgodne | spełnione |
| R2-3. Usunięcie ulepszenia i wczytanie opisane i przypięte | Opis w sync.rs i teście; `removed_improvement_keeps_the_decor_hidden_until_the_scene_is_rebuilt` oraz test okna z farmą zielone; ukrycie nietrwałe (M7): 2 + 2 czerwone. decor_hide.rs bez zmian | spełnione |
| R2-4. Komplet bramek po scaleniu | Sekcja TESTY, wszystko rc=0 | spełnione |

Kryterium 6 (raport wymienia elementy, które web rysuje, a okno nie) nie zostało zmierzone: dotyczy treści raportu Operatora, a zadanie FC zabrania czytania katalogu raportów. Lista ustalona niezależnie z kodu:

- obozy barbarzyńców: DTO nie ma pola (`view/frame.rs`, opis modułu);
- szlaki handlowe, zasięg kultury i religii, okolica miasta, pola robotników: MapScene dostaje te nakładki, ale gpu3d nie eksportuje ich do listy okna;
- etykiety jednostek, ikony robotników i plony (`label_sprites`): gpu3d ich nie wywołuje.

Mikrodekor łąk i równin nie należy do tej listy: pin ma `DEKOR_ENABLED = false`.

## TESTY

- Renderer: `cargo test --locked --all-targets` 839 passed / 0 failed / 2 ignored; z `--features gpu --no-fail-fast -- --test-threads=1` 959 / 0 / 4, bez wpisów SKIPPED.
- Renderer: clippy `-D warnings` bez cech i z gpu rc=0; `cargo fmt --all -- --check` rc=0.
- Okno: `cargo test --locked --features gpu3d --lib` 170 / 0 / 2; clippy z gpu3d rc=0 bez ostrzeżeń; fmt rc=0.
- `run.sh` all medium: 38 scen rc=0. High, lista z rust-renderer.yml: 34 sceny rc=0, wszystkie z MSAA 4x.
- `git diff --check` względem 3daf28e7 i 2bd7c4077: czysto.
- Natywnej aplikacji nie uruchamiano (zakaz w zadaniu).

## Uwagi, bez poprawki przed integracją

1. Kryterium 6 wymaga potwierdzenia przez orkiestratora, że raport Operatora zawiera listę braków.
2. Złożenie listy bez zmian (ok. 110 ms w profilu dev na 168x120) to w większości koszt sprzed tematu: bez lasu i pustyni 91 ms. Należy do D1-26, poza zakresem.
3. Po usunięciu ulepszenia w trakcie sesji bryła wzgórza wraca, a las nie. Dispatch przekazuje to do HIDE-DECOR-ZRODLO.

BLOKADY: brak
RUNDY: 2/5
NASTĘPNY KROK: integracja orkiestratora
DEPLOY/PUSH: NIE WYKONANO

Sprzątanie: worktree FC, worktree porównawczy, .target i pliki robocze FC usunięte.
