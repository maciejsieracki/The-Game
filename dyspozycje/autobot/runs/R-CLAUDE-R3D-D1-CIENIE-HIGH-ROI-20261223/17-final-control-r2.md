# FINAL CONTROL, runda 2

STATUS: PASS-WITH-NOTES (jedna poprawka komentarza przed integracją: ustalenie 1)
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-CIENIE-HIGH-ROI-20261223
GOAL: Cienie miast i jednostek w high porównane z webem na poziomie ROI, ciemne pasy na cudach mają dowiedzioną przyczynę i znikają, wąski margines `borders` ma dowiedzioną przyczynę.
ZMIANY/COMMIT: oceniany stan 4ad9dce479d591a76f254fa20e1dd0b5669096b9. Final Control nie zmienił kodu i nie commitował.

## Podsumowanie

Trzy zarzuty są zasadne i naprawione. Kod, bramki i negatywy spełniają kryteria. Niespełnione w jednym miejscu jest R2-3: `.github/workflows/rust-renderer.yml:224` podaje dla trzech scen `units_era*` MAE 0.63, a `units_era_b` ma 0.62. To ta sama liczba co w zarzucie 3, tylko w innym pliku. Zmieniła ją poprawka z tego tematu (wip 0,6254, teraz 0,6247).

## Zakres i baza

- `git merge-base --is-ancestor 32fc0a70 HEAD`: tak, baza rundy 2 jest przodkiem. Rodzice scalenia: aa07ffd7 (runda 1) i c39a9cad (wip).
- `git diff --name-only c39a9cad HEAD`: 18 plików, wszystkie w allowliście. Od bazy rundy 2 zmienione są 4 pliki: dispatch, dwa testy i README.
- Commit obrony 4ad9dce4: tylko README, 3 linie.
- `git diff --check c39a9cad HEAD`: rc=0.

## Zarzuty

1. NAPRAW, wykonane. README:180 ma 0.9951; własny przebieg high: `wonder@10,8 SSIM=0.9951`.
2. NAPRAW, wykonane. README:181 ma 0.9817; własny przebieg: `SSIM=0.9817`.
3. NAPRAW, wykonane w README. README:636 ma 0.62; własny pomiar: MAE 0,6247. Ta sama nieaktualna liczba została w yml:224 (ustalenie 1).

Porównanie skryptem wierszy tabel README z własnymi logami: 20 wierszy negatywów (high bez usunięcia i margines) oraz 26 wierszy scena/jakość, 0 rozbieżności.

## Kryteria końca (K1)

Pomiary własne na świeżym worktree stanu 4ad9dce4, chyba że podano inaczej.

| kryterium | pomiar (polecenie i wynik) | wynik |
|---|---|---|
| 1. ROI cieni z geometrii, wynik high w README, bez nowej sceny | `shadow_rois` (gpu_web_compare.rs) rzutuje trójkąty modelu wzdłuż kierunku słońca na górną płaszczyznę heksu i nie czyta obrazu. `run.sh` high: 9 ROI miast PASS, SSIM 0,9512-0,9985, piksele cienia web 38-239; 16 ROI jednostek PASS, SSIM 0,9794-1,0000. Tabele w README. Lista scen z diffu bez zmian (38) | spełnione |
| 2. Negatyw: brak cieni | `WEB_COMPARE_SHADOW=off`: `cities` 3/3 i `cities-size` 6/6 ROI cienia FAIL, SSIM 0,0340-0,2108 | spełnione dla miast |
| 2. Negatyw: cień przesunięty | `shift` o 0,1 i 0,2 w czterech kierunkach: 16 przebiegów, wszystkie 3/3 i 6/6 FAIL. Progi w compare.mjs bez zmian (8 / 12 / 0,90). Marginesy w README | spełnione dla miast |
| 2. Jednostki | Pin: `units.ts` nie ustawia `castShadow` ani `receiveShadow`, więc nie ma cienia do usunięcia. `off` zostawia 15 z 16 ROI zielonych; `units_era_b` unit@12,5 czerwienieje przez cień dekoru. Odwrotny negatyw `WEB_COMPARE_SHADOW=units`: 16/16 FAIL | spełnione w wersji wykonalnej, opisane w README |
| 3. Pasy na cudach | Pin `wonderModels.ts`: `box` rzuca i przyjmuje cień, `cyl` i `cone` tylko rzucają, arena tylko przyjmuje. MAE / SSIM wonder@10,10, klatka wip i obecna wobec tego samego web.png: roquepertuse 3,14 / 0,9491 → 0,68 / 0,9847; osada 1,52 / 0,9808 → 0,51 / 0,9869. Płaska łata osady, kanał R: web 138, przed 129-138, po 138. Bias i parametry mapy cieni nie są w diffie | spełnione |
| 3. Inne modele | Poprawione też obozy oblężnicze (`siegeCampModels.ts`: tylko `castShadow`) i wydma (`mapRenderStyle.ts:1935`). Asercja `unlisted` przeszła we wszystkich 38 scenach | spełnione |
| 4. Margines `borders` | ROI border0@11,8>11,9: SSIM 0,90275. Różnicę powyżej 1 ma 10 z 323 pikseli: 9 to zamiana dwóch odcieni trawy, 1 na krawędzi pasa. Eksperyment 1.0 zamiast 1.008 po obu stronach: SSIM 0,9918. Próg i ROI bez zmian | spełnione |
| 5. Test czerwieniejący po cofnięciu | 4 mutacje, każda rc=101 w `gpu_shadow_flags`: bez flag cudów, bez flag obozów, wydma z `receiveShadow`, wiersz cudów bez flag węzłów | spełnione |
| 5. Bez regresji, klatki przed i po | high: 30 klatek zmienionych, 8 identycznych z wip; tabela niżej. Negatywy `DROP_OBJECT` w high: 34 sceny rc=1. W `rivers` nie ma obiektu do usunięcia (rc=0); jej negatyw `NO_RIVERS` rc=1, 10 ROI FAIL. Warstwy brzegu: 8 z 8 rc=1 | spełnione |
| R2-1. Warstwa cienia i checkDrawOrder | 6 scen wyrenderowanych bez ROI cienia: `web.png` identyczny bajtowo, wypisane podsumowanie `drawOrder` równe. Negatywy `off`, `shift` i `units`: 0 błędów renderu weba, czerwone tylko ROI `shadow:*` | spełnione |
| R2-2. Flagi nowych partii | Pin: `rangeOverlay`, `cityOkolicaOverlay` i `workerFieldOverlay` nie ustawiają flag cienia. Test `overlay_batches_neither_cast_nor_receive` zielony; `shore` używa partii `coast:`, które mają wiersz w tabeli | spełnione |
| R2-3. README, yml, liczby scen | README zgodne z pomiarem. Liczba scen (38) zgodna w yml, README i `run.sh`. yml:224: „three units_era* (0.63 / …)”, pomiar 0,6298 / 0,6247 / 0,6261, czyli 0.62-0.63 | **niespełnione w jednym miejscu** |
| R2-4. `run.sh all` | medium rc=0, 38/38 PASS; high rc=0, 38/38 PASS; 0 SKIPPED; `check-reference.sh` rc=0 | spełnione |
| R2-4. Medium identyczne z wip | `cmp` rust.png: 38/38 identyczne | spełnione |
| R2-4. Bramki | Patrz TESTY: wszystkie rc=0 | spełnione |

Nie zmierzono ponownie: audytu trójkątów według flag dla 38 scen, udziałów pikseli w pasach (66 / 10 / 79 / 95 %) i próby z `receiveShadow` włączonym w webie. To jednorazowe eksperymenty bez skryptu w repo. Kryteria opierają się na pomiarach z tabeli.

## Klatki high zmienione wobec wip

MASKED MAE / SSIM wobec tego samego web.png:

| scena | przed | po |
|---|---|---|
| animals | 0,5683 / 0,98824 | 0,5673 / 0,98825 |
| borders | 0,5930 / 0,98802 | 0,5904 / 0,98803 |
| camps | 0,5933 / 0,98804 | 0,5907 / 0,98805 |
| cities | 0,6469 / 0,98795 | 0,6459 / 0,98796 |
| cities-size | 0,7111 / 0,98816 | 0,7100 / 0,98817 |
| city_okolica | 0,7646 / 0,98458 | 0,7558 / 0,98462 |
| clouds | 0,7809 / 0,98623 | 0,7804 / 0,98624 |
| coast | 0,6527 / 0,98836 | 0,6453 / 0,98839 |
| culture_religion_range | 0,6471 / 0,98608 | 0,6445 / 0,98609 |
| fog | 0,6383 / 0,98978 | 0,6382 / 0,98978 |
| fog_edge | 0,5457 / 0,98859 | 0,5438 / 0,98860 |
| hills | 0,6911 / 0,98799 | 0,6907 / 0,98799 |
| improvements | 0,5838 / 0,98784 | 0,5831 / 0,98784 |
| large | 2,2445 / 0,96336 | 2,2446 / 0,96336 |
| metals | 0,5829 / 0,98783 | 0,5821 / 0,98783 |
| resources | 0,5700 / 0,98813 | 0,5690 / 0,98814 |
| rivers | 0,4743 / 0,99054 | 0,4637 / 0,99058 |
| selection | 0,6234 / 0,98813 | 0,6148 / 0,98817 |
| shore | 0,4999 / 0,99134 | 0,4971 / 0,99136 |
| terrain | 0,7809 / 0,98623 | 0,7804 / 0,98624 |
| units | 0,6322 / 0,98708 | 0,6315 / 0,98708 |
| units_era | 0,6305 / 0,98712 | 0,6298 / 0,98712 |
| units_era_b | 0,6254 / 0,98727 | 0,6247 / 0,98728 |
| units_era_c | 0,6268 / 0,98733 | 0,6261 / 0,98734 |
| villages | 0,6050 / 0,98770 | 0,6039 / 0,98770 |
| wonders | 0,5288 / 0,98892 | 0,4544 / 0,98977 |
| wonders_b | 0,4946 / 0,98959 | 0,4581 / 0,98979 |
| wonders_c | 0,4618 / 0,98971 | 0,4600 / 0,98972 |
| wonders_d | 0,4683 / 0,98942 | 0,4584 / 0,98951 |
| worker_fields | 0,5809 / 0,98742 | 0,5697 / 0,98747 |

MAE całej klatki rośnie tylko w `large`, o 0,0001. Najgorsza zmiana pojedynczego ROI: SSIM -0,0003 (`wonders_b` wonder@10,8, przy MAE lepszym o 0,80). To nie jest regresja.

## Ustalenia do naprawy

1. `.github/workflows/rust-renderer.yml:224`: zamiast `three units_era* (0.63 / 0.9871-0.9873, …)` ma być `three units_era* (0.62-0.63 / 0.9871-0.9873, …)`. Zmiana dotyczy wyłącznie komentarza, więc klatek nie trzeba renderować ponownie; wystarczą actionlint i `git diff --check`.

TESTY: cargo test bez cech 834 zielone, 0 czerwonych, 2 ignorowane; z `gpu` 961 / 0 / 3, 0 SKIPPED; clippy -D warnings (oba warianty) rc=0; fmt --check rc=0; src-tauri `--features gpu3d --lib` 178 / 0 / 2; reference.test.mjs rc=0; actionlint rc=0 (lokalnie bez shellcheck, więc bloki `run:` niesprawdzone; diff ich nie zmienia); git diff --check rc=0.
BLOKADY: brak
RUNDY: 2/5
NASTĘPNY KROK: Obrona poprawia yml:224, potem kontrola tej jednej linii i integracja przez orkiestratora.
DEPLOY/PUSH: NIE WYKONANO

Sprzątanie: worktree kontrolne, `.target`, klatki i kopia weba usunięte. Logi zostały w /tmp/claude-0/s/218333677448/scratchpad/tmp-cienie/fc2.
