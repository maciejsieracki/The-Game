# 19 EVALUATOR, runda 3

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-REFERENCJA-HIGH-LLVMPIPE-20261223
GOAL: Referencja web_compare w high jest renderowana na llvmpipe zamiast SwiftShadera, a scena animals wraca na listę high, bez zmiany progów i kodu renderera.

## Wynik

Cel jest osiągnięty, a ustalenie Final Control z rundy 2 (numer wersji Chromium) naprawione. Nie mam ustaleń do naprawy, Obrona nie jest potrzebna.

Uwagi, które nie blokują, wszystkie znane z rundy 2:

1. **Workflow nie był uruchomiony na GitHub.** CI zainstaluje Chromium 149.0.7827.55 (playwright-core 1.61.0 z pinu), lokalnie działa 159. README mówi to wprost.
2. **Zgodność na llvmpipe nie jest dowodem zgodności na fizycznym GPU**, bo Rust też rysuje na Mesie.
3. **README wymienia sześć pojedynczych obiektów, których brak przechodzi w high niezauważony**, oraz ciemne pasy w Rust na platformach dwóch cudów. Naprawa pasów wymaga `renderer/src`, poza allowlistą.

## Poprawka rundy 3

- Diff ed2239f4..4c2b5720 to jeden plik (`rust-port/renderer/tools/web_compare/README.md`), 2 wiersze, w każdym tylko 153 -> 159.
- **Linia 80 (pomiar):** przeglądarka uruchomiona przez playwright z `/usr/bin/google-chrome` zgłasza 159.0.8154.112. Zgadza się.
- **Linia 384 (czysty Ubuntu 24.04):** w zapisie poleceń z rundy 1 do czystego systemu skopiowano `/opt/pw-browsers/chromium-1243/real/chrome-linux64`; ten plik zwraca 159.0.8154.112. Zgadza się.
- Innych wystąpień „153” jako wersji Chromium w README, skryptach web_compare i workflow nie ma.
- Mesa 25.2.8 zgadza się z zainstalowanymi pakietami.

## Kryteria końca (własny pomiar na 4c2b5720)

| nr | ocena | dowód |
|---|---|---|
| 1 | spełnione | 24/24 PASS w high; animals@10,8 SSIM 0,8597 -> 0,9522; lista CI równa `run.sh --list-scenes` |
| 2 | spełnione | żadna metryka klatki nie jest gorsza; 53 ze 191 ROI ma gorszą metrykę (29 w `clouds`), jak w README; wszystkie w progach |
| 3 | spełnione | `metrics.json` 24 scen: llvmpipe, samples 4; ukryty sterownik EGL = błąd; high na SwiftShaderze = FAIL w 24/24 |
| 4 | spełnione | medium: SwiftShader, samples 0, 24/24 PASS; 24 obrazy web identyczne co do bajtu z narzędziami bazy d4580e9be |
| 5 | spełnione | 20/20 negatywów FAIL przez ROI w high i medium, cała klatka PASS; marginesy zgodne z README |
| 6 | spełnione | CI instaluje `libegl1`; brak uruchomienia na GitHub napisany wprost; próby w czystym Ubuntu nie powtarzałem |
| 7 | spełnione | opis referencji, 24 sceny i liczby w komentarzach workflow zgodne z pomiarem |
| 8 | spełnione | 89 wierszy README odtworzonych skryptem, 0 niezgodnych: medium i high 48, negatywy 20, cuda i jednostki ery 14, medaliony 7 |

Najwęższe marginesy negatywów: high metals 0,0709, coast 0,0929, borders 0,1279; medium metals 0,0766, coast 0,0909, borders 0,1059.

### PRZED/PO w high (klatka MASKED i najgorsze ROI, MAE / BAD% / SSIM)

PRZED: ta sama strona web na SwiftShaderze wobec tych samych klatek Rust. Wynik PRZED liczę z progów.

| scena | PRZED klatka | PO klatka | PRZED najgorsze ROI | PO najgorsze ROI | wynik |
|---|---|---|---|---|---|
| terrain | 0,93 / 0,13 / 0,9818 | 0,78 / 0,11 / 0,9862 | - | - | PASS -> PASS |
| rivers | 0,78 / 0,03 / 0,9824 | 0,63 / 0,01 / 0,9879 | - | - | PASS -> PASS |
| fog | 0,73 / 0,12 / 0,9875 | 0,64 / 0,11 / 0,9898 | - | - | PASS -> PASS |
| cities | 0,78 / 0,05 / 0,9808 | 0,65 / 0,03 / 0,9880 | city@10,8 1,43 / 0,13 / 0,9794 | city@10,8 1,41 / 0,02 / 0,9821 | PASS -> PASS |
| units | 0,77 / 0,05 / 0,9804 | 0,63 / 0,02 / 0,9871 | unit@12,5 1,82 / 0,10 / 0,9623 | unit@12,5 1,60 / 0,00 / 0,9692 | PASS -> PASS |
| large | 2,57 / 0,70 / 0,9591 | 2,24 / 0,62 / 0,9634 | - | - | PASS -> PASS |
| improvements | 0,71 / 0,03 / 0,9811 | 0,58 / 0,02 / 0,9878 | improvement@10,8 1,65 / 0,28 / 0,9456 | improvement@10,8 1,68 / 0,00 / 0,9513 | PASS -> PASS |
| resources | 0,71 / 0,04 / 0,9809 | 0,57 / 0,02 / 0,9881 | resource@12,5 0,71 / 0,00 / 0,9334 | resource@12,5 0,39 / 0,00 / 0,9677 | PASS -> PASS |
| villages | 0,75 / 0,04 / 0,9804 | 0,60 / 0,02 / 0,9877 | village@12,5 2,23 / 0,00 / 0,9671 | village@13,10 1,48 / 0,00 / 0,9714 | PASS -> PASS |
| coast | 0,76 / 0,03 / 0,9829 | 0,65 / 0,02 / 0,9884 | coast@15,8 1,37 / 0,02 / 0,9737 | coast@15,8 1,18 / 0,00 / 0,9803 | PASS -> PASS |
| clouds | 0,93 / 0,13 / 0,9818 | 0,78 / 0,11 / 0,9862 | cloud@4#0 1,44 / 0,08 / 0,9745 | cloud@174#0 0,81 / 0,00 / 0,9800 | PASS -> PASS |
| selection | 0,76 / 0,04 / 0,9818 | 0,62 / 0,03 / 0,9881 | route 1,30 / 0,02 / 0,9783 | route 1,07 / 0,02 / 0,9821 | PASS -> PASS |
| borders | 0,75 / 0,04 / 0,9808 | 0,59 / 0,03 / 0,9880 | border1@13,5>13,6 2,57 / 0,35 / 0,9409 | border1@13,5>13,6 2,28 / 0,35 / 0,9309 | PASS -> PASS |
| metals | 0,72 / 0,03 / 0,9810 | 0,58 / 0,02 / 0,9878 | metal@12,5 0,95 / 0,06 / 0,9721 | metal@12,5 0,71 / 0,00 / 0,9796 | PASS -> PASS |
| animals | 0,71 / 0,04 / 0,9810 | 0,57 / 0,02 / 0,9882 | animal@10,8 1,09 / 0,26 / 0,8597 | animal@10,8 0,66 / 0,00 / 0,9522 | FAIL -> PASS |
| camps | 0,75 / 0,03 / 0,9808 | 0,59 / 0,02 / 0,9880 | camp@12,5 2,21 / 0,05 / 0,9682 | camp@10,8 1,99 / 0,03 / 0,9729 | PASS -> PASS |
| hills | 0,80 / 0,04 / 0,9823 | 0,69 / 0,02 / 0,9880 | hill@17,8 2,30 / 0,00 / 0,9717 | hill@17,8 1,84 / 0,20 / 0,9664 | PASS -> PASS |
| wonders | 0,65 / 0,04 / 0,9828 | 0,53 / 0,02 / 0,9889 | wonder@10,10 3,64 / 0,22 / 0,9348 | wonder@10,10 3,14 / 0,05 / 0,9491 | PASS -> PASS |
| wonders_b | 0,61 / 0,04 / 0,9836 | 0,49 / 0,02 / 0,9896 | wonder@10,10 1,88 / 0,28 / 0,9658 | wonder@10,10 1,52 / 0,00 / 0,9808 | PASS -> PASS |
| wonders_c | 0,57 / 0,03 / 0,9837 | 0,46 / 0,02 / 0,9897 | wonder@15,7 2,77 / 0,00 / 0,9506 | wonder@15,7 2,57 / 0,00 / 0,9572 | PASS -> PASS |
| wonders_d | 0,58 / 0,04 / 0,9834 | 0,47 / 0,02 / 0,9894 | wonder@10,10 2,18 / 0,00 / 0,9466 | wonder@10,10 1,67 / 0,04 / 0,9494 | PASS -> PASS |
| units_era | 0,77 / 0,05 / 0,9804 | 0,63 / 0,03 / 0,9871 | unit@15,7 1,63 / 0,00 / 0,9610 | unit@12,5 1,63 / 0,12 / 0,9690 | PASS -> PASS |
| units_era_b | 0,76 / 0,04 / 0,9806 | 0,63 / 0,03 / 0,9873 | unit@15,7 1,54 / 0,00 / 0,9641 | unit@15,7 1,36 / 0,03 / 0,9719 | PASS -> PASS |
| units_era_c | 0,76 / 0,04 / 0,9806 | 0,63 / 0,02 / 0,9873 | unit@15,7 1,61 / 0,05 / 0,9616 | unit@15,7 1,39 / 0,05 / 0,9702 | PASS -> PASS |

## ZMIANY/COMMIT

Oceniony commit `4c2b5720cd5df9e552502a5725e00ce3c84d8c3a` względem d4580e9be0a110181d8323cea281fae2b0959965 (merge-base równy bazie). 11 plików, wszystkie z allowlisty. Progi, `renderer/src/**`, src-tauri, engine i gra/ bez zmian; w `gpu_web_compare.rs` zmieniły się tylko komentarze. Evaluator nie zmienił kodu i nie commitował.

## TESTY

| bramka | wynik |
|---|---|
| run.sh high (lista z CI) / all medium | rc 0 / rc 0, 24/24 w obu, 0 pominięć |
| negatywy high / medium | rc 1 / rc 1 (oczekiwane), 20/20 FAIL w obu |
| check-reference.sh (z reference.test.mjs) | rc 0 |
| cargo test bez cech | 814 passed, 0 failed, 1 ignored |
| cargo test, cecha gpu | 928 passed, 0 failed, 2 ignored |
| clippy -D warnings (oba), fmt --check | rc 0 |
| actionlint, git diff --check | rc 0 |

Obrazy web i Rust wszystkich 24 scen w high i medium są identyczne co do bajtu z rundą 2.

Nie powtarzałem w tej rundzie: usuwania obiektów pojedynczo, odwrócenia obrazu w pionie, Rust bez MSAA, sceny bez rzek, pomiaru pasów na platformach cudów. Kod i obrazy się nie zmieniły, a w rundzie 2 Evaluator potwierdził te wartości.

Własne worktree, target i pliki robocze usunięte.

BLOKADY: brak
RUNDY: 3/5
NASTĘPNY KROK: Final Control
DEPLOY/PUSH: NIE WYKONANO
