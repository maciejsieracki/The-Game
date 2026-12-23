# 15 EVALUATOR, runda 2

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-REFERENCJA-HIGH-LLVMPIPE-20261223
GOAL: Referencja web_compare w high jest renderowana na llvmpipe zamiast SwiftShadera, a scena animals wraca na listę high, bez zmiany progów i kodu renderera.

## Wynik

Cel jest osiągnięty dla wszystkich 24 scen. We własnym worktree 24/24 sceny przechodzą w high na llvmpipe z 4 próbkami i 24/24 w medium. Wszystkie 20 negatywów czerwienieje w obu jakościach. Nie mam ustaleń do naprawy, Obrona nie jest potrzebna.

Uwagi, które nie blokują:

1. **Ciemne pasy w Rust na platformach cudów w high są prawdziwe.** Widzę je na wycinkach `roquepertuse` i `osada_aschaffenburg`. Na `wyrocznia` (wonders wonder@15,7) cokół też jest w Rust nierówno przyciemniony; README podaje dla niej tylko podwyższone MAE. Naprawa wymaga `renderer/src`, poza allowlistą. Kandydat do D1-9 CIENIE-HIGH-ROI, razem z `wyrocznia`.
2. **Sześć pojedynczych braków przechodzi w high niezauważonych**, tak samo na SwiftShaderze. README je wymienia.
3. **Workflow nie był uruchomiony na GitHub.** CI zainstaluje Chromium 149, lokalnie działało 153.
4. **Zgodność na llvmpipe nie jest dowodem zgodności na fizycznym GPU**, bo Rust też rysuje na Mesie.

## Kryteria końca

| nr | ocena | dowód własny |
|---|---|---|
| 1 | spełnione | 24/24 PASS w high; animals@10,8 SSIM 0,8597 -> 0,9522; lista CI równa `run.sh --list-scenes` |
| 2 | spełnione | żadna metryka klatki nie jest gorsza; 53 ze 191 ROI ma gorszą metrykę (29 w `clouds`, 24 w pozostałych), jak w README |
| 3 | spełnione | 24 sceny: llvmpipe, samples 4; ukryty sterownik EGL = błąd; `wonders` na SwiftShaderze w high = FAIL mimo dobrych metryk |
| 4 | spełnione | 24 obrazy web medium identyczne co do bajtu z narzędziami bazy; SwiftShader, 0 próbek |
| 5 | spełnione | 20/20 FAIL przez ROI w high i medium, klatka PASS; wartości i marginesy zgodne z README |
| 6 | spełnione | kroki instalacji bez zmian od rundy 1, gdy sprawdziłem je w czystym Ubuntu 24.04; brak uruchomienia na GitHub jest napisany w README |
| 7 | spełnione | opis referencji, liczba scen i komentarze workflow zgodne z działaniem i pomiarem |
| 8 | spełnione | tabele README i komentarz cities/units zgodne z moim pomiarem medium i high |

## PRZED/PO w high (klatka MASKED, MAE / BAD% / SSIM)

PRZED: narzędzia z bazy d4580e9be na tych samych klatkach Rust, własna paczka web.

| scena | PRZED | PO | wynik |
|---|---|---|---|
| terrain | 0,93 / 0,13 / 0,9818 | 0,78 / 0,11 / 0,9862 | PASS -> PASS |
| rivers | 0,78 / 0,03 / 0,9824 | 0,63 / 0,01 / 0,9879 | PASS -> PASS |
| fog | 0,73 / 0,12 / 0,9875 | 0,64 / 0,11 / 0,9898 | PASS -> PASS |
| cities | 0,78 / 0,05 / 0,9808 | 0,65 / 0,03 / 0,9880 | PASS -> PASS |
| units | 0,77 / 0,05 / 0,9804 | 0,63 / 0,02 / 0,9871 | PASS -> PASS |
| large | 2,57 / 0,70 / 0,9591 | 2,24 / 0,62 / 0,9634 | PASS -> PASS |
| improvements | 0,71 / 0,03 / 0,9811 | 0,58 / 0,02 / 0,9878 | PASS -> PASS |
| resources | 0,71 / 0,04 / 0,9809 | 0,57 / 0,02 / 0,9881 | PASS -> PASS |
| villages | 0,75 / 0,04 / 0,9804 | 0,60 / 0,02 / 0,9877 | PASS -> PASS |
| coast | 0,76 / 0,03 / 0,9829 | 0,65 / 0,02 / 0,9884 | PASS -> PASS |
| clouds | 0,93 / 0,13 / 0,9818 | 0,78 / 0,11 / 0,9862 | PASS -> PASS |
| selection | 0,76 / 0,04 / 0,9818 | 0,62 / 0,03 / 0,9881 | PASS -> PASS |
| borders | 0,75 / 0,04 / 0,9808 | 0,59 / 0,03 / 0,9880 | PASS -> PASS |
| metals | 0,72 / 0,03 / 0,9810 | 0,58 / 0,02 / 0,9878 | PASS -> PASS |
| animals | 0,71 / 0,04 / 0,9810 | 0,57 / 0,02 / 0,9882 | FAIL -> PASS |
| camps | 0,75 / 0,03 / 0,9808 | 0,59 / 0,02 / 0,9880 | PASS -> PASS |
| hills | 0,80 / 0,04 / 0,9823 | 0,69 / 0,02 / 0,9880 | PASS -> PASS |
| wonders | 0,65 / 0,04 / 0,9828 | 0,53 / 0,02 / 0,9889 | PASS -> PASS |
| wonders_b | 0,61 / 0,04 / 0,9836 | 0,49 / 0,02 / 0,9896 | PASS -> PASS |
| wonders_c | 0,57 / 0,03 / 0,9837 | 0,46 / 0,02 / 0,9897 | PASS -> PASS |
| wonders_d | 0,58 / 0,04 / 0,9834 | 0,47 / 0,02 / 0,9894 | PASS -> PASS |
| units_era | 0,77 / 0,05 / 0,9804 | 0,63 / 0,03 / 0,9871 | PASS -> PASS |
| units_era_b | 0,76 / 0,04 / 0,9806 | 0,63 / 0,03 / 0,9873 | PASS -> PASS |
| units_era_c | 0,76 / 0,04 / 0,9806 | 0,63 / 0,02 / 0,9873 | PASS -> PASS |

Największe pogorszenia ROI, zgodne z README: SSIM -0,0100 (border1@13,5>13,6), MAE +0,22 (border0@11,8>12,7), BAD% +0,20 (hill@17,8). Pięć nowych ROI z raportu Operatora potwierdzam; najwyżej 0,0002 SSIM albo 0,04 BAD%.

## Porównanie README z pomiarem

- **Tabele medium, high i negatywów:** skrypt odtworzył każdy wiersz z moich wyników, wszystkie 68 występują w README dosłownie. Tak samo 7 wierszy tabeli medalionów.
- **Rust bez MSAA (terrain, units) i bez rzek (high, medium):** wartości zgodne.
- **Eksperyment z odwróceniem obrazu:** powtórzyłem go dla wszystkich 18 scen, używając skryptów Operatora po ich przeczytaniu. MAE klatki 0,046-0,143, README podaje 0,05-0,14. MAE powyżej 1 zostaje w tych samych 5 ROI: camp@10,8 1,08; roquepertuse 2,74; wyrocznia 1,56; osada 1,18; stupa 1,17.
- **Pasy na platformie osady:** znalazłem fragment 10 × 25 px, w którym web ma 138 na obu rasteryzerach, a Rust 129-136 w high i 138 w medium.

## Czułość bramki

Usuwałem obiekty pojedynczo własną mutacją testu.

- **Cuda i jednostki:** wszystkie 36 obiektów wykrytych w high i w medium. Najmniejszy margines: units_era_b unit@12,5, SSIM 0,8885 / 0,8819.
- **resources, metals, animals, hills:** w high niewykryte są ruda 0,9386, glina 0,9195, miedź 0,9006, owce w animals 0,9881, owce w hills 0,9656 i farma 0,9400. Te same ROI mieszczą się w progu na SwiftShaderze. W medium wykrywane są z nich ruda i miedź. Wszystko zgodne z README.

## ZMIANY/COMMIT

Oceniony commit `ed2239f45c984cfc1dad2631bf563929bba237b9` względem d4580e9be0a110181d8323cea281fae2b0959965. 11 plików, wszystkie z allowlisty (w tym dispatch). Progi, `renderer/src/**`, src-tauri, engine i gra/ bez zmian. Evaluator nie zmienił kodu tematu i nie commitował.

## TESTY

| bramka | wynik |
|---|---|
| run.sh high, lista z CI / all medium | rc 0 / rc 0, 24/24 w obu, 0 pominięć |
| negatywy high / medium | rc 1 / rc 1 (oczekiwane), 20/20 FAIL w obu |
| check-reference.sh (z reference.test.mjs) | rc 0 |
| high na SwiftShaderze (wonders) | rc 1, reference=FAIL |
| cargo test bez cech | 814 passed, 0 failed, 1 ignored |
| cargo test, cecha gpu | 928 passed, 0 failed, 2 ignored |
| clippy -D warnings (oba), fmt --check | rc 0 |
| actionlint, git diff --check | rc 0 |

Pierwszą próbę usuwania pojedynczych jednostek odrzuciłem: moja mutacja przerywała test, więc nie powstawał obraz Rust. Wyniki wyżej pochodzą z poprawionego powtórzenia, 32/32 przebiegi bez błędu.

Czego nie sprawdziłem: próby w czystym Ubuntu 24.04 nie powtarzałem w tej rundzie; Chromium 149 i uruchomienie na GitHub pozostają niesprawdzone.

Własne worktree, target i pliki robocze usunięte.

BLOKADY: brak
RUNDY: 2/5
NASTĘPNY KROK: Final Control
DEPLOY/PUSH: NIE WYKONANO
