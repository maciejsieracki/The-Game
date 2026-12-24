STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-OKNO-DEKOR-CUDA-20261223
GOAL: Okno map3d rysuje lasy, dżungle, wydmy, oazy i cuda z DTO sesji jak web. Runda 2: dekor znika na tym samym zbiorze heksów co bryły (`decor_hidden` z D3-1).

ZMIANY/COMMIT: 936803d9b0a3fa140b6573c4cfac91e38b14811d (gałąź lokalna claude-wip/d1-okno-dekor-r2, rodzic 426dd8ef; scalenie 3daf28e7)

Kod po scaleniu spełniał kryteria. Zachowanie programu się nie zmieniło; doszły testy i poprawki komentarzy.

- rust-port/renderer/src/view/frame.rs: `sync_decor` bierze zbiór wprost z `f.decor_hidden`, bez osobnego parametru. Poprawiony komentarz, który mówił o samych miastach i cudach.
- rust-port/renderer/src/decor/placement/sync.rs: komentarze opisują wspólny zbiór i trwałość ukrycia; parametr `decor_hexes` nazywa się teraz `decor_hidden`.
- rust-port/renderer/tests/view_frame_decor.rs: 2 nowe testy przez `MapScene::apply`.
- src-tauri/src/gpu3d/scene.rs: 1 nowy test okna.
- Bez zmian: decor_hide.rs, gra/, engine, web_compare.

## Kryteria rundy 2

**R2-1. SPEŁNIONE.** `map_scene_hides_the_decor_on_the_whole_hidden_set` porównuje dekor narysowany przed zmianą i po niej. Zniknąć mają dokładnie heksy z `decor_hidden`.
- Dekor znika: farma i bydło na lesie i w dżungli, tarasy na zalesionych wzgórzach w obu strefach, droga na zalesionym wzgórzu, tarasy na wydmie i na oazie, cud.
- Dekor zostaje: tartak na lesie i w dżungli, droga na płaskim lesie, obóz łowiecki na zalesionym wzgórzu, farma na wydmie i na oazie.
- Sprawdzane w działającej scenie i w nowo zbudowanej. Miasto pokrywa istniejący test okna.
- Test okna `window_hides_the_forest_under_a_farm_until_the_session_is_loaded` potwierdza las, farmę i tartak ze stanu silnika na liście partii okna.

**R2-2. SPEŁNIONE.** Warunek ukrycia liczy tylko `solid_hidden_hexes`; `frame.rs` woła go raz, a bryły i dekor dostają to samo pole. `DecorSync` niczego nie wylicza: zapamiętuje heksy już ukryte oraz heksy po wycince, bo wycinka to zdarzenie, którego nie ma w zbiorze.

**R2-3. SPEŁNIONE.** Przypięte testem `removed_improvement_keeps_the_decor_hidden_until_the_scene_is_rebuilt` i testem okna.

| Sytuacja | Web | Okno: las, wydmy, oazy | Okno: bryły wzgórz i gór |
|---|---|---|---|
| Ulepszenie usunięte w trakcie sesji | ukryte do przebudowy sceny | ukryte, jak w webie | wracają od razu, inaczej niż w webie |
| Po wczytaniu gry | widoczne | widoczne | widoczne |

Wczytanie gry nadaje nowy numer sesji, więc okno buduje nową scenę; test okna przechodzi przez prawdziwe polecenie `LoadGame`. Zachowanie weba odczytałem z kodu pinu (`scene.ts:3145`, `:3174`), nie z uruchomionej gry. Różnica dla brył należy do HIDE-DECOR-ZRODLO.

**R2-4. SPEŁNIONE.** Wyniki w sekcji TESTY.

## Mutacje: 3 z 3 wykryte

| Mutacja | Czerwone testy |
|---|---|
| M1: powrót do zbioru miast i cudów | oba nowe w view_frame_decor, nowy test okna |
| M2: ukrycie znika razem z ulepszeniem | `removed_improvement…`, `frames_become_web_events`, dwa testy okna (nowy i ten z dżunglą i oazami) |
| M3: pustynia nie jest ukrywana | oba nowe w view_frame_decor, test okna z wydmami i oazami |

Pliki przywrócone z kopii, sumy SHA-256 zgodne.

TESTY (na commicie 936803d9):

| Bramka | Wynik |
|---|---|
| Renderer cargo test bez cech | 839 passed, 0 failed, 2 ignored |
| Renderer cargo test z gpu, --test-threads=1 | 959 passed, 0 failed, 4 ignored; brak komunikatów SKIPPED w logu |
| Renderer clippy -D warnings, bez cech i z gpu | rc=0 |
| fmt --check, renderer i src-tauri | rc=0 |
| Okno, cargo test --features gpu3d --lib bez filtra | 170 passed, 0 failed, 2 ignored |
| Okno, clippy z gpu3d (bez -D warnings) | rc=0, 0 ostrzeżeń |
| run.sh all medium | rc=0, 38 z 38 scen |
| run.sh high, lista z rust-renderer.yml | rc=0, 34 z 34 scen |
| rust-port/client cargo test (dodatkowo) | 119 passed, 0 failed |
| git diff --check | czysto |

Nie powtarzałem pomiaru kosztu z rundy 1 ani porównania klatek PRZED i PO bajt w bajt. W tej rundzie zmieniły się w kodzie produkcyjnym tylko komentarze, nazwa i sposób przekazania parametru.

## Uwagi
1. Po usunięciu ulepszenia na zalesionym wzgórzu okno pokaże wzgórze bez lasu aż do wczytania gry. W webie do tego czasu nie widać ani wzgórza, ani lasu. Do rozstrzygnięcia w HIDE-DECOR-ZRODLO.
2. Wydmy i oazy sprawdzone są na DTO zbudowanym w teście, bo silnik nadal nie podaje pustyni (uwaga 1 z rundy 1).
3. Uwaga 2 z rundy 1 (kępa pod farmą, bydłem i tarasami) jest zamknięta.

BLOKADY: brak
RUNDY: 2/5
NASTĘPNY KROK: Evaluator
DEPLOY/PUSH: NIE WYKONANO

Sprzątanie: `.target` i katalog roboczy web_compare usunięte. Logi bramek i mutacji: /tmp/claude-0/s/218333677448/scratchpad/tmp-dekor-r2.
