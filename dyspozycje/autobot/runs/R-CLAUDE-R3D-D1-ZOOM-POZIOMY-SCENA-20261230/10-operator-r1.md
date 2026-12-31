STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-ZOOM-POZIOMY-SCENA-20261230
GOAL: Poziomy oddalenia przełączają się w porcie w tych samych miejscach co w webie, z tym samym obrazem, i pilnuje tego stała kontrola.
RUNDY: 1/10

## Wynik w skrócie

- Osiem scen `zoom_*` (obie strony czterech progów): medium i high PASS, progi porównania bez zmian.
- Ścieżka offscreen renderera przełącza się w tych samych odległościach co web (bit w bit) i z tymi samymi liczbami obiektów. `rust-port/renderer/src` bez zmian.
- **Uwaga:** okno natywne (`src-tauri`, poza allowlistą) rysuje bryły gór i wzgórz także na poziomach 2-4. Szczegóły w "Różnice portu". Nowe sceny tej ścieżki nie obejmują, więc GOAL dla okna nie jest jeszcze spełniony.

## (a) Pięć poziomów: progi i co przełączają

`t = (dist - minDist) / (maxDist - minDist)`, `zoomLod.ts:36-48`. minDist = 8/3, maxDist = 320 dla map do 144 heksów szerokości. Web stosuje flagi w `scene.ts:3516-3525` (`setZoomLod`), `:3241-3250` (rozdzielczość, cienie), `:3252-3513` (dekor). Pin 07d2fbd72.

| próg (od dist) | przełącza w webie (plik:linia) | renderer (offscreen) | okno src-tauri |
|---|---|---|---|
| 0 -> 1 (66,133) | cienie off (`zoomLod.ts` case 1, `scene.ts:3245-3246`); mnożnik rozdzielczości 1,0 -> 0,85 (`scene.ts:3243`) | to samo | to samo (kod: `set_zoom_flags`) |
| 1 -> 2 (129,6) | `styledDecor` off: góry i wzgórza (`:3375`), las (`:3382`), dżungla (`:3386`), brzeg (`:3391`), wydmy i oazy (`:3509`); mnożnik 0,65 | to samo (`gpu/session_map.rs:209-216, 237-240`) | las, dżungla, wydmy, oazy: to samo; **bryły i brzeg zostają** |
| 2 -> 3 (193,067) | mnożnik 0,5 | to samo | to samo |
| 3 -> 4 (256,533) | rzeki off (`:3462-3506`); mnożnik 0,35 (efektywnie 0,75) | to samo | to samo (kod) |

`forestInst`, `forestTrunkInst`, `terrainDetailInst`, `coastDecorInst` w stylu gry (`roblox`) niczego nie przełączają: ich siatki mają 0 instancji (`scene.ts:1804-1857, 1940-1985`), a dekor łąk nie jest budowany (`DEKOR_ENABLED = false`, `:1909`). Ulepszenia, złoża, wioski, cuda, miasta, jednostki, chmury i ocean nie zależą od poziomu. LOD części figurek i LOD plakietki miasta to osobne mechanizmy, poza tym tematem.

## Co dodano

- `tests/gpu_web_compare/zoom.rs`: sceny `zoom_one|two|three|four_near|far`. Odległości kamery w parze to sąsiednie `f64`, więc klatki różnią się tylko przełączeniem. Mapa 40x24 z blokami: góry, wzgórza, las i dżungla, pustynia, łąka z zatoką, dwie rzeki. Okno 960x600 CSS przy DPR 2, żeby każdy próg zmieniał rozmiar celu.
- `tools/web_compare/entry.ts` (`runZoomStep`): web sam wyznacza cztery progi bisekcją na `getZoomLodLevel` i porównuje po obu stronach odległość (bit w bit), poziom, cienie, pixel ratio, bufor, liczby instancji i rzucających cień. Klatka `_near` powstaje po powrocie z dalszej strony, klatka `_far` po przejściu z poziomu 0.
- `render-web.mjs`: `dpr` ze `scene.json` (brak = 1).
- `tests/zoom_lod_switch.rs`: stała kontrola w zwykłym `cargo test --features gpu`, bez adaptera i przeglądarki (odległości z weba i listy rysowania po obu stronach).
- `run.sh`, `rust-renderer.yml`, README: sceny dopisane na końcu list. W nazwie kroku high zmieniono liczbę 66 na 74 (możliwy drobny konflikt przy scalaniu z innymi tematami).

## (b) Pomiar po obu stronach progów

Liczby tuż przed / tuż za progiem, web = Rust (`zoomDiffs = 0`):

| próg | cienie (high), rzucające | rozmiar celu | obiekty |
|---|---|---|---|
| 1 | 1380 -> 0 (medium: 0 -> 0) | 1920x1200 -> 1632x1020 | bez zmian |
| 2 | 0 -> 0 | 1632x1020 -> 1248x780 | bryły 280 -> 0, brzeg 648 -> 0, las 140 -> 0, wydmy i oazy 75 -> 0 |
| 3 | 0 -> 0 | 1248x780 -> 960x600 | bez zmian |
| 4 | 0 -> 0 | 960x600 -> 720x450 | rzeki 8 -> 0 |

Różnica obrazu przed/za (high, przeskalowane do mniejszego bufora, piksele z różnicą > 16), web / Rust: próg 1: 4,93% / 5,00%; 2: 5,29% / 5,32%; 3: 1,06% / 1,07%; 4: 0,73% / 0,76%.

Web kontra Rust (pełna klatka MAE / BAD% / SSIM; najgorszy ROI):

| scena | medium | najgorszy ROI | high | najgorszy ROI |
|---|---|---|---|---|
| one_near | 0,12/0,07/0,9966 | river 0,9888 | 0,52/0,00/0,9917 | hills 0,9654 |
| one_far | 0,13/0,08/0,9964 | forest 0,9842 | 0,60/0,01/0,9905 | hills 0,9608 |
| two_near | 0,07/0,04/0,9984 | desert 0,9829 | 0,33/0,01/0,9953 | hills 0,9485 |
| two_far | 0,06/0,02/0,9985 | mountains 0,9906 | 0,18/0,00/0,9966 | mountains 0,9855 |
| three_near | 0,03/0,01/0,9991 | bay 0,9785 | 0,10/0,00/0,9984 | bay 0,9769 |
| three_far | 0,03/0,01/0,9989 | bay 0,9836 | 0,13/0,00/0,9982 | bay 0,9709 |
| four_near | 0,02/0,01/0,9996 | mountains 0,9755 | 0,09/0,00/0,9988 | bay 0,9668 |
| four_far | 0,02/0,01/0,9994 | river 0,9435 | 0,11/0,00/0,9985 | bay 0,9648 |

Klatki obejrzane (zestawienia web/Rust przed i za każdym progiem): na poziomie 2 znikają bryły, las, wydmy, oazy i pasy piasku; na poziomach 1 i 3 zmienia się głównie ostrość; rzeka jest cienką linią, na poziomie 4 nie ma jej po obu stronach. Cienie (ROI `shadow:*`, one_near high): piksele w cieniu web 1199 / Rust 1216 (góry), 970 / 971 (wzgórza); one_far 0 / 0.

## Negatywy

`WEB_COMPARE_ZOOM` (wszystkie uruchomione na zacommitowanym kodzie, wszystkie czerwone):

| tryb | co robi | wynik |
|---|---|---|
| `late` | progi Rust o 1 jednostkę dalej | 4 sceny `_far` FAIL (kontrola danych) |
| `early` | progi o 1 bliżej | 4 sceny `_near` FAIL (dane) |
| `off` | przełączanie wyłączone | 4 sceny `_far` FAIL (dane) |
| `keep-decor` | dekor zostaje, kontrola danych wyłączona | two/three/four_far FAIL na ROI (SSIM bloków 0,05-0,88) |
| `keep-shadows` | cienie zostają, dane wyłączone | one_far high FAIL na `shadow:*` (SSIM 0,53 i 0,57) |
| `keep-rivers` | rzeki zostają | four_far FAIL na kontroli danych (`rivers: web 0 rust 8`, medium, na zacommitowanym kodzie) |

Uwaga o `keep-rivers`: wstęga na poziomie 4 jest poniżej piksela i żaden ROI jej nie widzi (przebieg z wyłączoną kontrolą danych dał PASS w medium i high, także z gęstszymi rzekami). Dlatego ten tryb zostawia kontrolę danych włączoną, a rzek na poziomie 4 pilnują liczby, nie obraz.

Mutacje źródeł (cofnięte z kopii, `git diff -- src` pusty): próg 0,40 -> 0,41; `styled_decor` włączony na L2; cienie włączone na L1; rzeki włączone na L4; `retain_terrain_at_zoom` wyłączony. Wszystkie pięć: `zoom_lod_switch` FAIL i scena web_compare FAIL.

## Różnice portu

W rendererze (offscreen): brak, więc brak zmian w `src`.

Poza allowlistą (okno `src-tauri`):

1. `src-tauri/src/gpu3d/scene.rs:1359-1370` (`world_batches`): teren z `self.lists()?.terrain.batches(scene)` (linia 1364) nie dostaje flag zoomu, a `set_zoom_flags` (`:1149`) zapisuje tylko cienie i pixel ratio. Zmierzone tymczasowym testem (cofnięty): `solid:` rysowane = 44 przy t = 0,3, 0,5 i 0,9, a web na poziomach 2-4 rysuje 0. Brzeg (`coast:`) idzie tą samą drogą, ale w sesji testowej miał 0 instancji, więc to wniosek z kodu.
   Proponowana poprawka: `set_zoom_flags` zapamiętuje `styled_decor`, a `world_batches` odrzuca partie `solid:` i `coast:` regułą z `retain_terrain_at_zoom` (to samo w testowym `exported_batches`).
2. `src-tauri/src/gpu3d/scene.rs:924-925`: `terrain_pick_scene(true)`. Web przy `styledDecor = false` pomija niewidoczne bryły we wskazywaniu (`gra/src/input/picker.ts`, `if (h.object.visible === false) continue;`). Poprawka: przekazać `styled_decor` i dodać go do klucza cache wskazywania. To wniosek z kodu, bez pomiaru.

Zachowanie jest określone w webie, więc nie ma pytania o decyzję. Potrzebny jest temat z `src-tauri` na allowliście.

## ZMIANY/COMMIT

`f89634311f6d17d195530663edceb3316a9e5841` (gałąź `claude-wip/d1-zoom-poziomy`): `.github/workflows/rust-renderer.yml`, `rust-port/renderer/tests/gpu_web_compare.rs`, `tests/gpu_web_compare/zoom.rs`, `tests/zoom_lod_switch.rs`, `tools/web_compare/{README.md,entry.ts,render-web.mjs,run.sh}`. Raport nie jest commitowany.

## TESTY

- PRZED: klatki Rust 66 scen medium i high z niezmienionego kodu oraz klatki web z niezmienionych narzędzi.
- PO, identyczność: 132/132 `rust.png` i `scene.json` identyczne bajtowo (także `rust_lit/dark`, gdzie run.sh je kopiuje; `battle_field` sprawdzony osobno, identyczny), 132/132 `web.png` identyczne.
- `run.sh` wszystkie 74 sceny: medium rc 0 (602 s), high rc 0 (848 s), 4 rdzenie dzielone.
- `cargo test` bez cech: 854 passed, 0 failed, 2 ignored. Z `gpu`, `--test-threads=1`: 1001 passed, 0 failed, 3 ignored, 0 linii SKIPPED.
- `cargo +1.100.1 clippy -D warnings` (oba warianty) i `fmt --check`: czysto. `cargo +1.88 check` (oba): czysto.
- `actionlint` z shellcheck: rc 0. `check-web-compare-high`: 74 / 74 / 0. `i18n-kod-en`: 0 trafień (843 linie, 7 plików).
- `bramki-przed-push.mjs` (szybkie): jedna czerwona, `git-diff-check`, wyłącznie `00-dispatch.md:51: new blank line at EOF` z commita dispatchu `ed0674c24`; `git diff --check` bez tego pliku rc 0. Pozostałe uruchomione zielone; `actionlint` w narzędziu "nie sprawdzono" (brak shellcheck), sprawdzony osobno jak wyżej.
- `src-tauri` (clippy, test --lib) i `rust-port/client`: nie uruchamiane jako bramki, bo `src` renderera bez zmian.
- Czas CI: nie zmierzony (bez pushu). Lokalnie same sceny zoom: medium 75 s, high 102-184 s (zależnie od obciążenia), więc w jobie `web-compare` (limit 45 min) oczekiwane dodatkowe około 3-4 min. `zoom_lod_switch`: poniżej 0,1 s.

## BLOKADY

Brak blokad tematu. Do rozstrzygnięcia przez orkiestratora:

- temat na poprawkę okna (punkty 1 i 2 w "Różnice portu");
- pusta linia na końcu `00-dispatch.md` blokuje `git-diff-check` przed pushem (nie edytowałem dispatchu).

## NASTĘPNY KROK

Evaluator.

DEPLOY/PUSH: NIE WYKONANO
