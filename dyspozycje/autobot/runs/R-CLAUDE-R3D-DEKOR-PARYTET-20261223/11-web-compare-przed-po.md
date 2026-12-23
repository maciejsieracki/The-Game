# web_compare przed/po — R-CLAUDE-R3D-DEKOR-PARYTET-20261223 (runda 1)

PRZED = czysty worktree bazowy na 34d04afe2 (bez zmian tematu); PO = worktree tematu (wersja końcowa: wydmy/oazy instancjonowane). llvmpipe (Mesa 25.2.8), `run.sh all`, MAE/SSIM z `masked`, progi compare.mjs bez zmian (maeMax 8, badPct 12, ssimMin 0.9). ROI max MAE = najgorsze ROI sceny.

Wynik run.sh: medium PRZED EXIT 0 / PO EXIT 0; high PRZED EXIT 1 / PO EXIT 1 — w obu wyłącznie `animals` (ROI animal@10,8 SSIM 0.8597, istniejące wcześniej, zadanie R3D-WEB-COMPARE-ANIMALS-HIGH); wartość ROI identyczna przed/po. Żadna scena gorsza (GORSZE: []).

## medium
| scena | MAE przed | MAE po | SSIM przed | SSIM po | ROI max MAE przed | ROI max MAE po | pass przed/po |
|---|---|---|---|---|---|---|---|
| animals | 0.3425 | 0.1214 | 0.9804 | 0.9913 | 0.170 | 0.170 | True/True |
| borders | 0.4704 | 0.1062 | 0.9754 | 0.9937 | 0.972 | 0.972 | True/True |
| camps | 0.4572 | 0.0930 | 0.9751 | 0.9934 | 0.150 | 0.150 | True/True |
| cities | 0.3929 | 0.1718 | 0.9804 | 0.9913 | 0.805 | 0.805 | True/True |
| clouds | 0.3299 | 0.2809 | 0.9903 | 0.9942 | 0.657 | 0.657 | True/True |
| coast | 0.3905 | 0.1111 | 0.9793 | 0.9933 | 0.133 | 0.133 | True/True |
| fog | 0.2836 | 0.2561 | 0.9930 | 0.9954 | 0.000 | 0.000 | True/True |
| hills | 0.2484 | 0.1585 | 0.9876 | 0.9929 | 0.523 | 0.523 | True/True |
| improvements | 0.2526 | 0.0992 | 0.9851 | 0.9937 | 0.312 | 0.312 | True/True |
| large | 0.8589 | 0.7959 | 0.9800 | 0.9815 | 0.000 | 0.000 | True/True |
| metals | 0.2521 | 0.0987 | 0.9852 | 0.9938 | 0.110 | 0.110 | True/True |
| resources | 0.3431 | 0.1220 | 0.9804 | 0.9913 | 0.105 | 0.105 | True/True |
| rivers | 0.3657 | 0.2024 | 0.9813 | 0.9951 | 0.000 | 0.000 | True/True |
| selection | 0.4272 | 0.1175 | 0.9782 | 0.9928 | 0.434 | 0.434 | True/True |
| terrain | 0.3299 | 0.2809 | 0.9903 | 0.9942 | 0.000 | 0.000 | True/True |
| units | 0.2912 | 0.1379 | 0.9841 | 0.9927 | 0.806 | 0.806 | True/True |
| villages | 0.3463 | 0.1251 | 0.9803 | 0.9912 | 0.238 | 0.238 | True/True |
## high
| scena | MAE przed | MAE po | SSIM przed | SSIM po | ROI max MAE przed | ROI max MAE po | pass przed/po |
|---|---|---|---|---|---|---|---|
| animals | 0.9492 | 0.7052 | 0.9713 | 0.9810 | 1.330 | 1.330 | False/False |
| borders | 1.1560 | 0.7543 | 0.9641 | 0.9808 | 2.661 | 2.661 | True/True |
| camps | 1.1503 | 0.7486 | 0.9641 | 0.9808 | 2.211 | 2.211 | True/True |
| cities | 1.0258 | 0.7818 | 0.9711 | 0.9808 | 1.976 | 1.976 | True/True |
| clouds | 0.9838 | 0.9345 | 0.9783 | 0.9818 | 1.445 | 1.445 | True/True |
| coast | 1.0470 | 0.7592 | 0.9700 | 0.9829 | 1.365 | 1.365 | True/True |
| fog | 0.7531 | 0.7259 | 0.9854 | 0.9875 | 0.000 | 0.000 | True/True |
| hills | 0.9037 | 0.8016 | 0.9775 | 0.9823 | 2.301 | 2.301 | True/True |
| improvements | 0.8890 | 0.7142 | 0.9734 | 0.9810 | 1.728 | 1.728 | True/True |
| large | 2.5783 | 2.5735 | 0.9587 | 0.9591 | 0.000 | 0.000 | True/True |
| metals | 0.8889 | 0.7141 | 0.9733 | 0.9810 | 0.952 | 0.952 | True/True |
| resources | 0.9519 | 0.7079 | 0.9712 | 0.9809 | 0.830 | 0.830 | True/True |
| rivers | 0.9498 | 0.7757 | 0.9703 | 0.9824 | 0.000 | 0.000 | True/True |
| selection | 1.1031 | 0.7631 | 0.9688 | 0.9818 | 1.575 | 1.575 | True/True |
| terrain | 0.9838 | 0.9345 | 0.9783 | 0.9818 | 0.000 | 0.000 | True/True |
| units | 0.9401 | 0.7653 | 0.9727 | 0.9803 | 1.825 | 1.825 | True/True |
| villages | 0.9900 | 0.7460 | 0.9707 | 0.9804 | 2.226 | 2.226 | True/True |
GORSZE: []
