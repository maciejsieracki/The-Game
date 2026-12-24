# FINAL CONTROL R-CLAUDE-R3D-D1-CIENIE-HIGH-ROI-20261223, runda 1

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-CIENIE-HIGH-ROI-20261223
GOAL: Cienie miast i jednostek w high porównane z webem na poziomie ROI, ciemne pasy na cudach z dowiedzioną przyczyną i usunięte, wąski margines borders z dowiedzioną przyczyną.
ZMIANY/COMMIT: 05bd22760be544f5000c4c829bec442d5db787c9 (na 82aa2b41 i dispatchu d48c1093). Final Control nic nie zmieniał ani nie commitował.

## Zakres

- `git merge-base HEAD 1f3686a8` = 1f3686a840a3276a5772524fba3db9e8aeff5a8a, zgodnie z dispatchem.
- `git diff --stat d48c1093 HEAD`: 13 plików, wszystkie z allowlisty (renderer/src/gpu, renderer/tests, tools/web_compare, rust-renderer.yml). Progi `THRESHOLDS`, lista SCENES, gra/, src-tauri i engine bez zmian.

## Zarzuty

1. **NAPRAW: zarzut zasadny, wykonane w 05bd2276, nic do dalszej naprawy.**
   - Web, pomiar na modułach pinu (esbuild i node, liczenie flag siatek `buildSiegeCampGroup`): bez maszyn i z taranem 13 siatek tylko rzuca, 13 bez flag; wieża 12 i 16; taran z wieżą 15 i 21. Tarcza i pierścień z `siegeMarker.ts` (bez flag, bez scalania) dają razem 28 siatek i 15 bez flag dla obozu z taranem. Zgodne z testem portu we wszystkich 4 wariantach.
   - Kod: `tag_node_shadow` w siege_cache.rs:71-74, wiersz `node_row("siege:", ...)` w effects.rs:539-544.
   - Mutacje: bez `tag_node_shadow` test FAILED (26 rzuca, 0 przyjmuje zamiast 13 i 0); bez wiersza tabeli FAILED (26 i 26), razem z `flag_table_matches_web_pin`.
   - README mówi, że audyt 16 scen nie obejmował oblężenia i że obóz sprawdzono flagami partii, a nie klatką.
   - Przegląd prefiksów: własny grep etykiet w src/gpu, map_units i src-tauri/src/gpu3d nie znalazł prefiksu spoza tabeli WEB_SHADOW_FLAGS i listy w README.
   - Złoża: moduł pinu daje 12-38 siatek dla wszystkich 16 wariantów, więc próg scalania 7 jest zawsze przekroczony i wiersz `deposit:` jest poprawny.

## Kryteria końca

| kryterium | pomiar (polecenie i wynik) | wynik |
|---|---|---|
| 1. ROI cieni miast i jednostek z geometrii, wynik high w README, bez nowej sceny | Kod `shadow_rois`: rzut trójkątów modelu wzdłuż kierunku słońca (60,100,40) na płaszczyznę heksa, obraz nie jest czytany. `run.sh` high: 9 ROI miast PASS, SSIM 0,9512-0,9985, MAE do 2,87; 16 ROI jednostek PASS, SSIM 0,9794-1,0000. Liczby zgodne z README. Lista SCENES bez zmian | spełnione |
| 2. Negatyw: brak cieni i cień przesunięty, progi bez zmian, marginesy | `WEB_COMPARE_SHADOW=off`: 9/9 ROI miast FAIL, SSIM 0,0340-0,2108. `shift` 0,1 i 0,2 w kierunkach ±x, ±z (8 przebiegów): 9/9 FAIL w każdym; najsłabszy 0,9242 przy MAE 12,59, więc FAIL przez MAE > 8. Najmniejszy margines pozytywu 0,0512. SUN_MIN 12, 24, 36: te same werdykty (high, off, shift 0,1) | spełnione dla miast |
| 2. To samo dla jednostek | Web: 0 px cienia w 15 z 16 ROI (w 1 ROI 35 px od dekoru terenu); `units.ts` pinu nie ustawia żadnej flagi cienia. Brak lub przesunięcie nieistniejącego cienia nie może dać FAIL. Negatyw odwrotny `units` (jednostki rzucają): 16/16 FAIL, SSIM 0,0401-0,2579 | niemierzalne w brzmieniu dispatchu, patrz niżej |
| 3. Przyczyna pasów, poprawka zgodna z webem, pasów nie ma na obu cudach | src/gpu z bazy a stan końcowy, high: roquepertuse MAE/SSIM 3,142/0,9491 → 0,680/0,9847; aschaffenburg 1,517/0,9808 → 0,507/0,9869. Piksele ciemniejsze od weba o co najmniej 3 w ROI: 2090 → 214 i 1698 → 223. Płaski fragment 25x10 px aschaffenburg: web 138, przed 128-136, po 138. Obejrzane powiększenia: pasów nie ma na żadnym z dwóch. Dowód przyczyny: `receiveShadow` włączone w webie dla cyl i cone daje te same pasy (web wobec starego portu 0,67/0,9855 i 0,51/0,9868). Parametry cienia portu bez zmian i równe webowi | spełnione |
| 3. Ta sama wada w innych modelach | Flagi 19 cudów policzone w module pinu, plus 2 pudełka chorągwi właściciela, równe tabeli testu portu. Znalezione i poprawione także wydma i obóz oblężenia | spełnione |
| 4. Przyczyna marginesu borders, progi i ROI bez zmian | ROI border0@11,8>11,9 medium: SSIM 0,9028, 323 px, różnica powyżej 1 w 10 px; 9 z nich to zamiana dwóch odcieni (67,132,40 i 46,106,22) na wspólnej krawędzi pryzmów. Współczynnik 1,0 zamiast 1,008 po obu stronach: SSIM 0,9918, zostaje 1 px (386,277). Współczynnik 1,008 jest w pinie, więc port nie ma tu wady | spełnione |
| 5. Test czerwieniejący po cofnięciu zmiany | 4 mutacje, każda FAILED: tag oblężenia, wiersz oblężenia, tag cudów (piramidy 4,0,0 zamiast 2,2,0), wiersz wydmy | spełnione |
| 5. Pozostałe sceny i negatywy bez regresji | Medium: wszystkie 35 klatek Rust bajtowo równe klatkom z src/gpu bazy. High: tabela klatek niżej, żadna scena nie przekracza progu. `WEB_COMPARE_DROP_OBJECT=1` dla 10 scen: pierwszy obiekt FAIL w high i medium | spełnione |

### Kryterium niemierzalne

Negatyw „bez cieni” i „przesunięty” dla jednostek: w pinie jednostki nie rzucają cienia, więc nie ma czego usunąć ani przesunąć. README mówi to wprost. ROI jednostek pilnują wady odwrotnej i nie są dowodem zgodności cienia jednostek.

### Zmienione klatki high, PRZED → PO wobec weba (MASKED MAE / SSIM)

| scena | zmienione px | PRZED | PO |
|---|---|---|---|
| wonders | 3631 | 0,529 / 0,9889 | 0,454 / 0,9898 |
| wonders_b | 3246 | 0,495 / 0,9896 | 0,458 / 0,9898 |
| wonders_c | 411 | 0,462 / 0,9897 | 0,460 / 0,9897 |
| wonders_d | 762 | 0,468 / 0,9894 | 0,458 / 0,9895 |
| selection | 533 | 0,623 / 0,9881 | 0,615 / 0,9882 |
| coast | 493 | 0,653 / 0,9884 | 0,645 / 0,9884 |
| borders | 403 | 0,593 / 0,9880 | 0,590 / 0,9880 |
| camps | 403 | 0,593 / 0,9880 | 0,591 / 0,9881 |
| fog_edge | 342 | 0,546 / 0,9886 | 0,544 / 0,9886 |
| rivers | 277 | 0,628 / 0,9879 | 0,627 / 0,9879 |
| cities-size | 243 | 0,711 / 0,9882 | 0,710 / 0,9882 |
| animals | 234 | 0,568 / 0,9882 | 0,567 / 0,9883 |
| cities | 234 | 0,647 / 0,9880 | 0,646 / 0,9880 |
| resources | 234 | 0,570 / 0,9881 | 0,569 / 0,9881 |
| villages | 234 | 0,605 / 0,9877 | 0,604 / 0,9877 |
| shore | 174 | 0,500 / 0,9913 | 0,497 / 0,9914 |
| improvements | 164 | 0,584 / 0,9878 | 0,583 / 0,9878 |
| metals | 164 | 0,583 / 0,9878 | 0,582 / 0,9878 |
| units | 164 | 0,632 / 0,9871 | 0,631 / 0,9871 |
| units_era | 164 | 0,630 / 0,9871 | 0,630 / 0,9871 |
| units_era_b | 164 | 0,625 / 0,9873 | 0,625 / 0,9873 |
| units_era_c | 164 | 0,627 / 0,9873 | 0,626 / 0,9873 |
| clouds, terrain | po 97 | 0,781 / 0,9862 | 0,780 / 0,9862 |
| hills | 79 | 0,691 / 0,9880 | 0,691 / 0,9880 |
| fog | 61 | 0,638 / 0,9898 | 0,638 / 0,9898 |
| large | 37 | 2,244 / 0,9634 | 2,245 / 0,9634 |

Sześć scen labels_* bez zmiany pikseli. Pogorszenia są znikome: large MAE +0,001; w wonders_b ROI wonder@15,7 1,120/0,9816 → 1,122/0,9814 i wonder@10,8 SSIM 0,9820 → 0,9817 przy MAE 2,012 → 1,210.

TESTY:
- `cargo fmt --check`, `clippy -D warnings` bez cech i z gpu: rc=0.
- `cargo test --locked --all-targets`: 829 passed, 0 failed, 2 ignored. Z `--features gpu`, szeregowo: 952 passed, 0 failed, 4 ignored, 0 linii SKIPPED.
- src-tauri `cargo test --locked --features gpu3d --lib`: 149 passed, 0 failed, 1 ignored.
- `run.sh` all medium: rc=0, 35 scen. High, 31 scen z rust-renderer.yml: rc=0. Dodatkowo fog_edge i shore w high PASS; clouds_low i clouds_medium odrzuca kontrola referencji (samples=0), stan znany z dispatchu.
- `check-reference.sh` rc=0, actionlint rc=0, `git diff --check` rc=0.

BLOKADY: brak

UWAGI (bez poprawki przed integracją):
1. Negatyw cienia jednostek jest niemierzalny w brzmieniu dispatchu, bo web nie rysuje tych cieni.
2. Oblężenie jest sprawdzone flagami partii, nie klatką wobec weba; żadna scena web_compare go nie rysuje.
3. Nie powtarzano: audytu flag 16 scen w całości oraz udziałów samozacienienia pasów (66 %, 10 %, 79 %, 95 %) z README. Werdykt na nich nie polega.

RUNDY: 1/5
NASTĘPNY KROK: integracja przez orkiestratora
DEPLOY/PUSH: NIE WYKONANO
