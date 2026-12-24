# FINAL CONTROL, runda 3

STATUS: PASS
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-CIENIE-HIGH-ROI-20261223
GOAL: Cienie miast i jednostek w high są porównane z webem na poziomie ROI, ciemne pasy na cudach mają dowiedzioną przyczynę i znikają, a wąski margines borders ma dowiedzioną przyczynę.
ZMIANY/COMMIT: oceniany stan eec72d508e0dbbe55f635ce21e7c5abece154eb2; FC nie zmienia kodu i nie commituje.

## Zarzuty

Brak zarzutów i odpowiedzi. Nie ma czego orzekać (NAPRAW / ODDAL / DO DECYZJI CZŁOWIEKA: 0 pozycji).

## Baza i zakres

- `git merge-base 32fc0a70 HEAD` = 32fc0a70ca65f106310be227ae27ee0b1d7e6d38 (baza rundy 2); `git merge-base 1f3686a84 HEAD` = 1f3686a840a3276a5772524fba3db9e8aeff5a8a (baza rundy 1).
- `git diff --stat 32fc0a70 HEAD`: 5 plików (rust-renderer.yml, 00-dispatch.md, gpu_shadow_flags.rs, gpu_web_compare.rs, README web_compare). Zgodne z allowlistą.
- Cały temat względem scalonego wip (`git diff --stat 32fc0a70^2 HEAD`, wip = c39a9cad): 18 plików, wszystkie w allowliście (src tylko `src/gpu/{effects,objects,siege_cache,wonders}.rs`). Bez gra/, src-tauri i engine.
- Pomiary na świeżym worktree stanu eec72d50, referencje web z pinu 07d2fbd72.

## Kryteria końca

| kryterium | pomiar (polecenie i wynik) | wynik |
|---|---|---|
| 1. ROI cieni miast i jednostek z rzutu geometrii, wynik high w README, bez nowej sceny | Kod `shadow_rois` (tests/gpu_web_compare.rs): trójkąty modelu rzutowane wzdłuż kierunku słońca na płaszczyznę heksu, potem kamerą; obraz nie jest używany. `run.sh` high: 9 ROI miast (cities 3, cities-size 6), SSIM 0,9512-0,9985, MAE najwyżej 2,86, piksele cienia web/Rust 38-239 / 38-244, wszystkie PASS; 16 ROI jednostek, SSIM 0,9794-1,0000, PASS. Tabele README zgodne z pomiarem. Lista scen bez zmiany względem wip: 38 | spełnione |
| 2. Negatywy: brak cieni i przesunięcie dają FAIL przy tych samych progach, z marginesami | `WEB_COMPARE_SHADOW=off`: 9 z 9 ROI miast FAIL (SSIM 0,0340-0,2108, próg 0,90; pozytyw najniżej 0,9512, margines 0,0512). `shift` 0,2 i 0,1 w kierunkach +x, -x, +z, -z: 72 z 72 ROI FAIL; trzy przy 0,1 tylko na MAE (12,59, 18,46, 13,65 przy progu 8). Jednostki w webie nie rzucają cienia (0 flag w units.ts, 0 pikseli cienia w 15 z 16 ROI; 35 px w units_era_b unit@12,5 daje dekor), więc ich negatywem jest `units` (port rzuca): 16 z 16 FAIL, MAE 19,58-67,62. Progi 8 / 12 / 0,90 bez zmian | spełnione |
| 3. (B) przyczyna pasów, poprawka zgodna z webem, liczby PRZED i PO, inne modele | Web: `box` rzuca i przyjmuje cień (wonderModels.ts:38-39), `cyl` i `cone` tylko rzucają (:49, :59), arena tylko przyjmuje (:278); port dawał całemu cudowi obie flagi. Światło, near 0,5, far 500, zakres i bias 0 bez zmian w diffie. PRZED = wip c39a9cad wobec tej samej klatki web: roquepertuse 3,14 / 0,9491, PO 0,68 / 0,9847; osada 1,52 / 0,9808, PO 0,51 / 0,9869. Płaski fragment 25 x 10 px osady (228,325), kanał czerwony: web 138, PRZED 129-138, PO 138. Piksele ROI ciemniejsze od weba o 4-30: 1894 do 173 oraz 1260 do 191. Inne modele: własny audyt trójkątów wg pary flag, web i Rust, 38 scen: pary „tylko rzuca”, „tylko przyjmuje” i „żadna” równe wszędzie; „obie” różne o 324 (large: 57 484), tyle podaje README (garby wzgórz: różnica danych wejściowych, nie flag). Naprawione też wydma i obóz oblężniczy | spełnione |
| 4. (C) przyczyna marginesu borders z liczbami, próg i ROI bez zmian | medium border0@11,8>11,9: 0,97 / 0,31 / 0,9028. 10 pikseli różni się o więcej niż 1 poziom: 9 to zamiana dwóch odcieni łąki (67,132,40 i 46,106,22), 1 na brzegu pasa (386,277). Eksperyment ze współczynnikiem 1,0 zamiast 1,008 po obu stronach: SSIM 0,9918. 1,008 jest wartością weba, więc portu nie zmieniono | spełnione |
| 5. Test czerwieniejący po cofnięciu, brak regresji, lista zmienionych klatek | Cofnięcie do wersji wip: effects.rs 4 testy FAILED, wonders.rs 1, siege_cache.rs 1; po przywróceniu 7 z 7 ok. Zmienione klatki: tabela niżej. Negatywy DROP_OBJECT (15 scen high) i NO_RIVERS: rc=1 | spełnione |
| R2-1. Warstwa cienia razem z checkDrawOrder | web.png z ROI cienia i bez nich: identyczne bajtowo w 6 z 6 scen, podsumowanie drawOrder równe. Negatywy off, shift, units: web.png bez zmian, `web render failed` 0, FAIL tylko na ROI `shadow:*` (inne ROI: 0). Kolejność przy off i shift identyczna; przy units identyczna po pominięciu zmienionej etykiety, `wrong` 0, `webOnly` 0 | spełnione |
| R2-2. Flagi nowych scen | rangeOverlay.ts, cityOkolicaOverlay.ts, workerFieldOverlay.ts: 0 wystąpień castShadow i receiveShadow. Test `overlay_batches_neither_cast_nor_receive` ok; gpu_web_compare odrzuca partię, która rzuca lub przyjmuje cień bez wiersza w tabeli (wyjątek `camp:` uzasadniony). Audyt 4 scen: zgodny jak w kryterium 3 | spełnione |
| R2-3. README, yml, liczby scen | Tabele MAE / BAD% / SSIM w README porównane skryptem z metrics.json obu jakości i z negatywami uruchomionymi w tej rundzie. Zmienione w rundach 2-3 wiersze (rivers, fog_edge, shore, units_era_b, trzy sceny nakładek, wonders, wonders_b) zgodne. yml: 38 scen na liście high; cuda 0,45-0,46 / 0,9895-0,9898, najgorszy ROI 0,9554; units_era 0,62-0,63 / 0,9871-0,9873, najgorszy 0,9690: zgodne z pomiarem | spełnione |
| R2-4. Bez regresji | `run.sh` all medium rc=0 (38 scen), high z listy yml rc=0 (38 scen, 36 z MSAA 4x), check-reference.sh rc=0; `webOnly` 0 i `wrong` 0 w 76 z 76 przebiegów. Klatki medium portu wobec wip c39a9cad: 38 z 38 identyczne bajtowo. Bramki: niżej | spełnione |

Kryteria niemierzalne: brak.

## Zmienione klatki high wobec wip (MASKED MAE / BAD% / SSIM wobec weba)

Bez zmian bajtowo: clouds_low, clouds_medium i sześć scen labels_*. Zmienionych 30:

| scena | PRZED | PO |
|---|---|---|
| terrain | 0,78 / 0,11 / 0,9862 | 0,78 / 0,11 / 0,9862 |
| rivers | 0,47 / 0,04 / 0,9905 | 0,46 / 0,04 / 0,9906 |
| fog | 0,64 / 0,11 / 0,9898 | 0,64 / 0,11 / 0,9898 |
| cities | 0,65 / 0,03 / 0,9880 | 0,65 / 0,03 / 0,9880 |
| units | 0,63 / 0,02 / 0,9871 | 0,63 / 0,02 / 0,9871 |
| large | 2,24 / 0,62 / 0,9634 | 2,24 / 0,62 / 0,9634 |
| improvements | 0,58 / 0,02 / 0,9878 | 0,58 / 0,02 / 0,9878 |
| resources | 0,57 / 0,02 / 0,9881 | 0,57 / 0,02 / 0,9881 |
| villages | 0,60 / 0,02 / 0,9877 | 0,60 / 0,02 / 0,9877 |
| coast | 0,65 / 0,02 / 0,9884 | 0,65 / 0,02 / 0,9884 |
| clouds | 0,78 / 0,11 / 0,9862 | 0,78 / 0,11 / 0,9862 |
| selection | 0,62 / 0,03 / 0,9881 | 0,61 / 0,03 / 0,9882 |
| borders | 0,59 / 0,03 / 0,9880 | 0,59 / 0,03 / 0,9880 |
| metals | 0,58 / 0,02 / 0,9878 | 0,58 / 0,02 / 0,9878 |
| animals | 0,57 / 0,02 / 0,9882 | 0,57 / 0,02 / 0,9883 |
| camps | 0,59 / 0,02 / 0,9880 | 0,59 / 0,02 / 0,9881 |
| hills | 0,69 / 0,02 / 0,9880 | 0,69 / 0,02 / 0,9880 |
| wonders | 0,53 / 0,02 / 0,9889 | 0,45 / 0,02 / 0,9898 |
| wonders_b | 0,49 / 0,02 / 0,9896 | 0,46 / 0,02 / 0,9898 |
| wonders_c | 0,46 / 0,02 / 0,9897 | 0,46 / 0,02 / 0,9897 |
| wonders_d | 0,47 / 0,02 / 0,9894 | 0,46 / 0,02 / 0,9895 |
| cities-size | 0,71 / 0,02 / 0,9882 | 0,71 / 0,02 / 0,9882 |
| units_era | 0,63 / 0,03 / 0,9871 | 0,63 / 0,03 / 0,9871 |
| units_era_b | 0,63 / 0,03 / 0,9873 | 0,62 / 0,03 / 0,9873 |
| units_era_c | 0,63 / 0,02 / 0,9873 | 0,63 / 0,02 / 0,9873 |
| fog_edge | 0,55 / 0,39 / 0,9886 | 0,54 / 0,39 / 0,9886 |
| shore | 0,50 / 0,01 / 0,9913 | 0,50 / 0,01 / 0,9914 |
| culture_religion_range | 0,65 / 0,08 / 0,9861 | 0,64 / 0,07 / 0,9861 |
| city_okolica | 0,76 / 0,28 / 0,9846 | 0,76 / 0,28 / 0,9846 |
| worker_fields | 0,58 / 0,06 / 0,9874 | 0,57 / 0,06 / 0,9875 |

MAE klatki rośnie tylko w `large`, o 0,0001. Największe pogorszenia ROI, jakie znaleziono: river@16,5 1,11 / 0,9806 do 1,12 / 0,9805 oraz wonder@15,7 w wonders_b SSIM 0,9816 do 0,9814 przy tym samym MAE 1,12. Oba daleko od progów; flagi pochodzą z weba, więc nie jest to strojenie kosztem innej sceny.

TESTY:
- fmt rc=0; clippy -D warnings bez cech i z gpu rc=0.
- cargo test: 834 passed, 0 failed, 2 ignored. Z gpu (--test-threads=1): 961 passed, 0 failed, 3 ignored, SKIPPED 0.
- src-tauri `cargo test --features gpu3d --lib`: 178 passed, 0 failed, 2 ignored.
- reference.test.mjs rc=0; actionlint rc=0; `git diff --check 32fc0a70 HEAD` rc=0.
- Nie uruchomiono natywnej aplikacji Tauri (zakaz w dispatchu).

Nie powtórzono w tej rundzie (informacja, nie wada):
- eksperymentu README z udziałem poszczególnych części w pasach (66 %, 10 %, 79 %, 95 %) ani włączenia receiveShadow w webie; przyczynę potwierdzają niezależnie źródło weba, cofnięcie poprawki i pomiar PRZED i PO;
- negatywów, których temat nie dotyka: DROP_COAST, DROP_LABEL, LABEL_SCALE, WRONG_CLOUDS oraz DROP_OBJECT pozostałych scen.

Obóz oblężniczy sprawdza tylko test flag, bo żadna scena go nie rysuje. README mówi to wprost, a scena oblężenia jest osobną pozycją kolejki (D1-29).

BLOKADY: brak
RUNDY: 3/5
NASTĘPNY KROK: integracja przez orkiestratora
DEPLOY/PUSH: NIE WYKONANO
