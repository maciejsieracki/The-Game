STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-OKNO-DEKOR-CUDA-20261223
GOAL: Okno map3d rysuje lasy, dżungle, wydmy, oazy i cuda z DTO sesji jak web. Runda 2: dekor znika na tym samym zbiorze heksów co bryły.

ZMIANY/COMMIT: oceniany 936803d9b0a3fa140b6573c4cfac91e38b14811d, baza rundy 3daf28e75a894625d241a3a4b388f299f0248b0d. Kodu nie zmieniałem. Diff rundy przeczytany w całości: 4 pliki kodu i testów oraz dispatch, wszystkie z allowlisty. `decor_hide.rs`, gra/, engine i web_compare bez zmian.

## Werdykt
Działanie i testy spełniają kryteria. Jest jedna drobna wada: nieaktualny komentarz w katalogu `decor/`. Poprawka nie dotyka działania programu.

## Ustalenia do naprawy
1. `rust-port/renderer/src/decor/placement/mod.rs:43-51`: komentarz modułu przeczy stanowi po scaleniu. Mówi, że ukryte heksy to „the cities and the placed wonders of the snapshot (the same set as `solid_hidden_hexes`)", a ulepszenia (`main.ts:16884`, `:16891`, `:16944`) i wycinkę (`:16801`, `:17014`, `:42967`) wymienia jako nieobsłużone.
   Ulepszenia są dziś w `solid_hidden_hexes`, a wycinkę obsługuje `placement::sync`.
   Oczekiwana poprawka: napisać, że zbiór to miasta, cuda i ulepszenia z `solid_hidden_hexes`; usunąć `:16884`, `:16891`, `:16944` z listy „Not covered"; przy wycince wskazać `sync.rs`. Zostaje uwaga o budowie cudu (`:5264`).
   R2-2 wymienia z nazwy tylko `frame.rs` i `sync.rs`, więc nie jest to złamane kryterium. Komentarz opisuje jednak dokładnie ten zbiór, który runda ujednolica.

## Kryteria rundy 2
- R2-1 SPEŁNIONE. Test idzie przez `MapScene::apply` i sprawdza las, dżunglę, wydmy i oazy pod farmą, bydłem, tarasami, drogą na wzgórzu i cudem oraz heksy, na których dekor zostaje. Oczekiwane heksy są wypisane w teście ręcznie, a nie wzięte z badanej funkcji. Porównałem je z `syncImprovementDecorForHex` w pinie (`main.ts:16877-16946`): zgodne. Powrót do zbioru miast i cudów czerwieni 3 testy.
- R2-2 SPEŁNIONE. `frame.rs` woła `solid_hidden_hexes` raz, a bryły i dekor czytają to samo pole `decor_hidden`. W `decor/` nie ma drugiego wyliczenia. Komentarze w `frame.rs` i `sync.rs` są zgodne z kodem.
- R2-3 SPEŁNIONE. W pinie `decorHiddenHexKeys` ma tylko `add`, nigdzie nie jest czyszczony. Opis różnicy (las zostaje ukryty, bryła wzgórza w oknie wraca) jest prawdziwy i przypięty dwoma testami, także przez prawdziwe polecenie `LoadGame`.
- R2-4 SPEŁNIONE. Komplet bramek zmierzyłem sam, tabela niżej. Liczby zgadzają się z raportem Operatora.

## Kryteria rundy 1 na nowym stanie
- 1, 2, 3 SPEŁNIONE: testy okna zielone, a odpięcia je czerwienią (tabela mutacji).
- 4 SPEŁNIONE: test braku przebudowy zielony; koszt niżej, bez istotnej zmiany wobec rundy 1. Operator go nie powtarzał.
- 5 SPEŁNIONE: 72 z 72 klatek Rust (38 medium i 34 high) identyczne bajtowo między wip 2bd7c407 bez tematu a 936803d9. Operator tego porównania nie powtarzał.
- 6 SPEŁNIONE: lista z raportu rundy 1. Uwaga 2 z tamtej rundy (kępa pod farmą, bydłem i tarasami) jest zamknięta.

## Mutacje: 10 z 10 wykrytych, żadna przez błąd kompilacji

| Mutacja | Czerwone w `view_frame_decor` | Czerwone w oknie |
|---|---|---|
| zbiór miast i cudów zamiast `decor_hidden` | 2 | 1 |
| pusty zbiór | 2 | 4 |
| bez `sync_decor` | 2 | 8 |
| pustynia nie jest ukrywana | 2 | 1 |
| las nie jest ukrywany | 3 | 4 |
| ukrycie znika razem z ulepszeniem | 2 | 2 |
| okno bez partii lasu | 0 | 8 |
| okno bez partii pustyni | 0 | 4 |
| okno bez partii cudów | 0 | 5 |
| okno bez filtra zoomu | 0 | 2 |

## Koszt, mapa 168x120
Build release, mediana, jeden przebieg na maszynie współdzielonej, 1330 kęp, 1131 partii.

| Krok | Mediana |
|---|---|
| Dekor: pierwsza synchronizacja | 18,3 ms |
| Dekor: klatka bez zmian | 0,07 ms |
| Dekor: zmiana jednego heksa | 0,51 ms |
| Lista: pierwsze złożenie | 18,4 ms |
| Lista: bez zmian | 17,4 ms |
| Lista: bez zmian, bez lasu i pustyni | 16,4 ms |
| Lista: po zmianie jednego heksa | 17,6 ms |
| `MapScene::apply` bez zmian | 7,1 ms |

TESTY:

| Bramka | Wynik |
|---|---|
| Okno, cargo test --features gpu3d --lib bez filtra | 170 passed, 0 failed, 2 ignored |
| Okno, clippy z gpu3d | rc=0, 0 ostrzeżeń |
| fmt --check, okno i renderer | rc=0 |
| Renderer cargo test bez cech | 839 passed, 0 failed, 2 ignored |
| Renderer cargo test z gpu, --test-threads=1 | 959 passed, 0 failed, 4 ignored; brak SKIPPED |
| Renderer clippy -D warnings, bez cech i z gpu | rc=0 |
| run.sh all medium | rc=0, 38 scen |
| run.sh high, lista z rust-renderer.yml | rc=0, 34 sceny |
| git diff --check | czysto |

Nie uruchamiałem testów rust-port/client (poza bramkami dispatchu).

## Notatki bez poprawki w tym temacie
- Po usunięciu ulepszenia na zalesionym wzgórzu okno pokazuje wzgórze bez lasu aż do wczytania gry. Dispatch przekazuje to do HIDE-DECOR-ZRODLO.
- Wydmy i oazy są nadal sprawdzone tylko na DTO zbudowanym w teście, bo silnik nie podaje pustyni.

BLOKADY: brak
RUNDY: 2/5
NASTĘPNY KROK: Obrona (tylko komentarz z ustalenia 1), potem Final Control
DEPLOY/PUSH: NIE WYKONANO

Sprzątanie: oba worktree Evaluatora, `.target` i pliki robocze usunięte.
