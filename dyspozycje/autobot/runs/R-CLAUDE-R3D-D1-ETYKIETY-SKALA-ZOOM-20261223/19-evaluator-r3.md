# EVALUATOR, runda 3

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-ETYKIETY-SKALA-ZOOM-20261223
GOAL: Etykiety i plakietki na mapie 3D przy minimalnym i maksymalnym zoomie wyglądają w porcie jak w webie: rozmiar, położenie, widoczność i przezroczystość.
ZMIANY/COMMIT: oceniono 936476fc258d89d396cfd25a2d31033766a4fb19 względem bazy 3232ad10904d68fff6d51da48120613318f92cf8 (19 plików, +2765/-30). Evaluator nie zmieniał kodu i nie commitował.

Kod, sceny i testy spełniają kryteria. Do poprawy jest jedna rzecz: nieaktualna liczba scen w komentarzu workflow, której zgodność wprost wymaga dopisek rundy 3, część 2.

## Ustalenia do naprawy

1. `.github/workflows/rust-renderer.yml:217-218`: komentarz mówi „today 30 of the 33 scenes of `run.sh --list-scenes`". Po scaleniu cities-size jest 34 scen, a lista high ma 31. Nazwa kroku w linii 229 i README:381 podają poprawnie 31. Oczekiwana poprawka: „today 31 of the 34 scenes"; trzy wymienione wyjątki (fog_edge, clouds_low, clouds_medium) są poprawne.

## Kryteria końca (pomiar własny, świeży worktree na 936476fc)

| Kryterium | Pomiar | Wynik |
|---|---|---|
| K1. Reguły weba i odpowiedniki | Porównałem z pinem 07d2fbd72: granice zoomu (`main.ts:2193-2199`), drabinę i progi `zoomLod.ts`, `smallPartLod.ts`, stałe i kanwy znacznika stosu, czaszki i monety (`units.ts:277-314`, `:6289-6303`, `:6340-6500`), kolejność pętli klatki (`main.ts:44286-44304`), wysokość plakietki miasta 0,52. Pełna tabela reguł jest w raporcie 17 | spełnione |
| K2. Test liczbowy i mutacje | `label_zoom_web`: 8/8. 6 mutacji, każda rc=101: próg 5,5 na 5,6; próg 11 na 10,9; próg drabiny 0,80 na 0,81; znacznik stosu 0,38 na 0,40; próg części 3 px na 4 px; wysokość plakietki 0,52 na 0,50 | spełnione |
| K3. Sceny przy min i max | Medium: 34 z 34, rc=0. High: 32 z 34. Wszystkie 31 scen listy high przechodzi, w tym 6 `labels_*` i cities-size | spełnione |
| K4. Negatywy | Tabela niżej; każdy przebieg rc=1, bez błędu renderowania weba w logu | spełnione |
| K5. Brak regresji | `rust.png` 28 scen z bazy 3232ad10 i z 936476fc, `cmp`: 28/28 identycznych bajtowo w medium i 28/28 w high | spełnione |
| Reguła przeciw samooszukiwaniu | Odległość kamery w obu silnikach: 2,6667 i 320. Największa różnica ramki etykiety 0,0006 px (tolerancja 0,02). Obejrzałem `labels_min_city`, `labels_min_icons` i wycinek `labels_max` w high: etykiety są w kadrze, w tych samych miejscach i tej samej wielkości | spełnione |
| Zakres = allowlista | Przeczytałem cały diff kodu, narzędzi i workflow. Nic poza allowlistą, nic w `src/view/`; `compare.mjs`, `render-web.mjs` i progi bez zmian | spełnione |
| Zgodność liczby scen | `--list-scenes` 34, `--list-roi-scenes` 30, lista high 31, nazwa kroku 31, README 31, komentarz workflow „30 of the 33" | **niespełnione**, ustalenie 1 |

`clouds_low` i `clouds_medium` w high odrzuca kontrola referencji (web 0 próbek zamiast 4). Według dispatchu to znany stan bazy (D1-36), nie wada tego tematu. `fog_edge` w high przechodzi (SSIM 0,9886) i zgodnie z dispatchem nie ma go na liście.

## Pomiary obrazu

Format: MAE / BAD% / SSIM. Progi: 8 / 12 / 0,90. Każda komórka podaje całą klatkę, a po średniku ROI o najniższym SSIM.

| Scena | medium | high |
|---|---|---|
| labels_min_city | 1,14 / 0,00 / 0,9954; badge:7 to cała klatka | 1,22 / 0,00 / 0,9946; badge:7 to cała klatka |
| labels_min_unit | 0,31 / 0,02 / 0,9945; plate:101 0,9978 | 0,40 / 0,00 / 0,9962; plate:101 0,9976 |
| labels_max | 0,01 / 0,01 / 0,9997; plate:101 0,9643 | 0,02 / 0,00 / 0,9997; plate:101 0,9401 |
| labels_min_icons | 1,32 / 1,40 / 0,9793; stack:101 0,9349 | 1,39 / 1,38 / 0,9796; stack:101 0,9327 |
| labels_min_fields | 0,52 / 0,21 / 0,9881; worker:10,8 0,9856 | 0,60 / 0,22 / 0,9910; worker:10,8 0,9821 |
| labels_max_icons | 0,01 / 0,00 / 0,9998; worker:9,5 0,9599 | 0,01 / 0,00 / 0,9998; yield:16,11 0,9761 |
| cities-size | 0,22 / 0,11 / 0,9934; city@12,5 0,9758 | 0,71 / 0,02 / 0,9882; city@15,7 0,9577 |

Liczby `labels_*` zgadzają się z raportem Operatora i README. W high scenę zalicza kontrola referencji: renderer llvmpipe i 4 próbki, także w oknach 4K (bufor 2880×1620) i 8K (5760×3240).

| Negatyw | medium | high |
|---|---|---|
| `WEB_COMPARE_DROP_OBJECT=1` | 6 z 6 scen FAIL | 6 z 6 FAIL |
| `WEB_COMPARE_LABEL_SCALE=0.8` | 6 z 6 FAIL | 6 z 6 FAIL |
| `WEB_COMPARE_LABEL_SCALE=1.25` | 6 z 6 FAIL | 6 z 6 FAIL |
| `WEB_COMPARE_DROP_LABEL=plate:` | 2 z 2 FAIL | 2 z 2 FAIL |

TESTY:
- `cargo fmt --all -- --check`: rc=0
- clippy `-D warnings` bez cech i z `gpu`: rc=0, rc=0
- `cargo test --locked --all-targets`: rc=0, 824 zaliczone, 0 błędów, 2 pominięte
- to samo z `--features gpu`, seryjnie: rc=0, 944 zaliczone, 0 błędów, 4 pominięte; brak `SKIPPED` z braku adaptera
- `run.sh all` medium: rc=0; high: rc=1 (tylko `clouds_low`, `clouds_medium`)
- `check-reference.sh`: rc=0; actionlint: rc=0; `git diff --check`: czyste
- Negatywów `stack:`, `starving:`, `gold:`, `worker:`, `yield:` osobno nie powtarzałem. MSRV 1.87 nie uruchamiałem (nie ma go w bramkach dispatchu).

## Uwagi bez poprawki w tym temacie

- Czaszka głodu jest w porcie wyraźnie cieńsza niż w webie (widać przy minimalnym zoomie). To różnica czcionki zastępczej, nie skali ani położenia; README ją opisuje, a ROI przechodzi.
- Przy maksymalnym zoomie obraz nie wykrywa pewnie braku czaszki ani złej skali plakietki jednostki. README podaje to jawnie; pilnują tego ramki w `entry.ts` i `tests/label_zoom_web.rs`.
- README nie opisuje sceny cities-size. Brak pochodzi z bazy (temat MIASTA-ROZMIAR), nie z tego diffu.
- Kroku high z 31 scenami nie uruchomiono jeszcze na GitHubie.

BLOKADY: brak
RUNDY: 3/5
NASTĘPNY KROK: Obrona (ustalenie 1), potem Final Control
DEPLOY/PUSH: NIE WYKONANO

Worktree kontrolne, katalog `.target` i pliki robocze usunięte.
