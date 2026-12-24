STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-SCENY-MODELE-20261224
GOAL: Miasto i cud na wzgórzu i górze, galera na wodzie, trzoda świń, oaza z wydmami oraz sieć dróg z rozgałęzieniami mają w web_compare dowód zgodności z webem na poziomie ROI w medium i high.

## Najważniejsze

Wszystkie 4 zarzuty przyjęte i naprawione.

**Sprostowanie raportu Operatora:** zdanie „Nie znalazłem wady portu w żadnym z tych modeli” było nieprawdziwe. Nowe sceny pokazywały wadę: w high port rysował cień na drogach i oazach, a web nie. Różnica mieściła się w progach, więc bramka jej nie zgłosiła. Ta sama wada dotyczyła pozostałych ulepszeń, złóż, wiosek i obozów.

## Odpowiedzi na zarzuty

1. PRZYJMUJĘ — `src/gpu/effects.rs:520-522` i `:533`: `improvement:`, `deposit:`, `village:` i `oasis#` mają `receive = false`, rzucanie cienia bez zmian. Przyczyna jest w komentarzu nad `MERGED_DECOR` (`:496`), ta sama zmiana w tabeli testu (`tests/gpu_shadow_flags.rs:183-193`). Nowy test pikselowy: `merged_decor_casts_but_shows_no_shadow` (`:375`).
2. PRZYJMUJĘ — obóz ma własny wiersz `camp:` z `receive = false` (`effects.rs:523`). Wyjątek dla `camp:` w `tests/gpu_web_compare.rs` usunięty, komentarz poprawiony.
3. PRZYJMUJĘ — high zmierzone od nowa dla 51 scen, liczby w README i yml zaktualizowane. Przyczyna opisana w nowej sekcji README „Shadows on merged decor” (`:1219`). Sprostowanie jest wyżej.
4. PRZYJMUJĘ — `tests/gpu_web_compare/models.rs:138`: asercja `PlytkieMorze` dla `GALLEY_HEXES[2]`.

## Pomiar poprawki

High, MAE. „Web z `normal`” to strona z pinu, której scalonej siatce dodałem ten atrybut:

| ROI | port przed, pin | port przed, web z `normal` | port po, pin |
|---|---|---|---|
| roads, cała klatka | 0,79 | 0,49 | 0,50 |
| link@18,13>19,13 | 4,45 | 0,73 | 0,79 |
| link@19,10>20,10 | 3,33 | nie mierzono | 0,28 |
| herd_oasis, cała klatka | 0,56 | 0,44 | 0,44 |
| oasis@6,5 | 0,80 | 0,25 | 0,25 |

- W medium strona z `normal` daje dla `roads` i `herd_oasis` klatki identyczne z pinem. Różnicę w high powoduje więc sam brak atrybutu.
- To, że po drodze powstaje NaN, wynika z kodu shadera; samej wartości nie zmierzyłem.

**Medium:** 51 z 51 klatek Rust i 51 z 51 klatek web identycznych bajtowo przed i po.

**High:** zmieniło się 41 z 51 klatek Rust, klatki web są identyczne. W każdej z 41 MAE całej klatki spada, a SSIM rośnie (porównanie na pełnej precyzji). Wartości całej klatki bez maski chmur, MAE / SSIM:

| scena | przed | po |
|---|---|---|
| animals | 0,567 / 0,9883 | 0,565 / 0,9883 |
| borders | 0,590 / 0,9880 | 0,584 / 0,9881 |
| borders_multi | 0,775 / 0,9864 | 0,770 / 0,9864 |
| camps | 0,591 / 0,9881 | 0,570 / 0,9882 |
| cities | 0,646 / 0,9880 | 0,644 / 0,9880 |
| cities-size | 0,710 / 0,9882 | 0,708 / 0,9882 |
| city_okolica | 0,756 / 0,9846 | 0,748 / 0,9847 |
| clouds | 0,782 / 0,9862 | 0,781 / 0,9863 |
| coast | 0,645 / 0,9884 | 0,640 / 0,9885 |
| culture_religion_range | 0,645 / 0,9861 | 0,638 / 0,9862 |
| fog | 0,639 / 0,9898 | 0,639 / 0,9898 |
| fog_edge | 0,544 / 0,9886 | 0,540 / 0,9886 |
| fog_objects | 0,334 / 0,9919 | 0,320 / 0,9921 |
| galley | 0,453 / 0,9925 | 0,447 / 0,9926 |
| general_ring | 0,738 / 0,9864 | 0,731 / 0,9865 |
| general_ring_far | 0,722 / 0,9870 | 0,719 / 0,9871 |
| herd_oasis | 0,779 / 0,9780 | 0,658 / 0,9789 |
| hills | 0,691 / 0,9880 | 0,689 / 0,9880 |
| improvements | 0,583 / 0,9878 | 0,580 / 0,9879 |
| large | 2,245 / 0,9634 | 2,245 / 0,9634 |
| metals | 0,582 / 0,9878 | 0,580 / 0,9879 |
| move_range | 0,477 / 0,9906 | 0,476 / 0,9906 |
| resources | 0,569 / 0,9881 | 0,567 / 0,9882 |
| rivers | 0,464 / 0,9906 | 0,449 / 0,9908 |
| roads | 0,791 / 0,9890 | 0,495 / 0,9898 |
| selection | 0,615 / 0,9882 | 0,609 / 0,9882 |
| shore | 0,497 / 0,9914 | 0,496 / 0,9914 |
| small_objects | 0,300 / 0,9889 | 0,295 / 0,9890 |
| terrain | 0,782 / 0,9862 | 0,781 / 0,9863 |
| unit_march | 0,681 / 0,9870 | 0,678 / 0,9870 |
| unit_moved | 0,589 / 0,9885 | 0,581 / 0,9886 |
| units | 0,631 / 0,9871 | 0,629 / 0,9871 |
| units_era | 0,630 / 0,9871 | 0,628 / 0,9871 |
| units_era_b | 0,625 / 0,9873 | 0,623 / 0,9873 |
| units_era_c | 0,626 / 0,9873 | 0,624 / 0,9874 |
| villages | 0,604 / 0,9877 | 0,588 / 0,9878 |
| wonders | 0,454 / 0,9898 | 0,453 / 0,9898 |
| wonders_b | 0,458 / 0,9898 | 0,456 / 0,9898 |
| wonders_c | 0,460 / 0,9897 | 0,458 / 0,9897 |
| wonders_d | 0,458 / 0,9895 | 0,457 / 0,9895 |
| worker_fields | 0,570 / 0,9875 | 0,560 / 0,9876 |

Bez zmian: `relief_objects`, `token_signs`, sześć scen `labels_*`, `clouds_low` i `clouds_medium`.

**Pojedyncze ROI nie wszystkie idą w dobrą stronę.** SSIM spada najwyżej o 0,0015 (pig@5,4, przy niższym MAE), a MAE rośnie najwyżej o 0,005 (fog_object@12,2).

## Mutacje

Przywrócenie `receive = true` osobno w każdym z pięciu wierszy: za każdym razem czerwienieją test tabeli i test pikselowy (1296 px cienia zamiast 0), dla `oasis#` także `desert_batches_keep_the_web_flags`. Trzecia galera przestawiona na głębokie morze: nowa asercja pada (`models.rs:138`). Mutacje cofnięte przez kopię pliku.

ZMIANY/COMMIT: `aaaacaa23175ced767eb4fe0cc9225b2c057540d` na `claude-wip/d1-sceny-modele`, 6 plików, wszystkie z allowlisty: `rust-renderer.yml` (same komentarze), `src/gpu/effects.rs`, `tests/gpu_shadow_flags.rs`, `tests/gpu_web_compare.rs`, `tests/gpu_web_compare/models.rs`, `tools/web_compare/README.md`.

## TESTY

| bramka | wynik |
|---|---|
| `cargo fmt --check` | rc 0 |
| clippy `-D warnings`, bez cech / `gpu` | rc 0 / rc 0 |
| `cargo test --all-targets` bez cech | 840 passed, 0 failed, 2 ignored |
| to samo z `gpu`, `--test-threads=1` | 976 passed (o 1 więcej: nowy test), 0 failed, 3 ignored, 0 SKIPPED |
| `run.sh` all medium / all high, przed i po | rc 0 w każdym z czterech przebiegów, 51 scen |
| negatywy high powtórzone po poprawce | 44 przebiegi rc 1; każde z 28 ROI `herd_oasis` i `roads` pada przy braku swojego obiektu |
| `small_objects` przy 4 innych odległościach kamery, high | pełna klatka PASS, brak każdego z 4 obiektów rc 1 |
| `check-reference.sh`, actionlint, `git diff --check` | rc 0 |

- Negatywy high powtórzyłem dla scen, w których poprawka zmienia zmierzone ROI. W `relief_objects` i `galley` żadne ROI się nie zmieniło, więc ich 22 negatywów high nie powtarzałem. Negatywów medium też nie, bo klatki medium są identyczne.
- Sześć przebiegów z jednym brakującym obiektem ma rc 0: ruda i glina w `resources`, miedź w `metals`, owce w `animals`, owce i farma w `hills`. README opisywał te luki już wcześniej, SSIM ich ROI jest bez zmian.
- `src-tauri` nie uruchamiałem: publiczne API renderera bez zmian.

## Uwagi

1. Poprawka zmienia obraz gry w jakości high: na ulepszeniach, drogach, złożach, wioskach i oazach nie ma już cienia, tak jak w webie. Możliwe, że w webie to niezamierzone, bo kod prosi o cień. Zmiana po stronie weba wymagałaby osobnej decyzji i przywrócenia tych wierszy w porcie.
2. W README poprawiłem też wiersze `general_ring` i `general_ring_far`: ich wartości high nie zgadzały się z pomiarem jeszcze przed tą poprawką (0,75 zamiast 0,74 i 0,73 zamiast 0,72).
3. Wiersz „drawn bottom-up (experiment)” w sekcji „Small objects in high” zostawiłem jako historyczny; tego eksperymentu nie powtarzałem.
4. Nadal otwarta uwaga Operatora: niewidoczny staw oazy w webie, do decyzji orkiestratora.

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Final Control
DEPLOY/PUSH: NIE WYKONANO
