# Tabela 13 scen x (medium, high) — R-CLAUDE-R3D-SCENY-2-HIGH-20261223

Progi compare.mjs bez zmian: maeMax 8, badPctMax 12, ssimMin 0.9 (frame i ROI, masked). High = QualityTier::High + MSAA 4x (log: msaa samples=4). Metryki: web_compare/<medium|high>/<scena>/metrics.json.

| scena | medium MAE | medium SSIM | medium ROI fail/all | high MAE | high SSIM | high ROI fail/all (min SSIM / max MAE) | high |
|---|---|---|---|---|---|---|---|
| terrain | 0.32 | 0.9907 | - | 0.97 | 0.9787 | - | PASS |
| rivers | 0.36 | 0.9814 | - | 0.94 | 0.9694 | - | PASS |
| fog | 0.28 | 0.9932 | - | 0.74 | 0.9856 | - | PASS |
| cities | 0.39 | 0.9805 | 0/3 (0.9910 / 0.80) | 1.00 | 0.9714 | 0/3 (0.9792 / 1.91) | PASS |
| units | 0.29 | 0.9842 | 0/4 (0.9673 / 0.81) | 0.92 | 0.9731 | 0/4 (0.9613 / 1.71) | PASS |
| large | 0.80 | 0.9832 | - | 2.53 | 0.9653 | - | PASS |
| improvements | 0.25 | 0.9853 | 0/4 (0.9829 / 0.31) | 0.87 | 0.9738 | 0/4 (0.9456 / 1.73) | PASS |
| resources | 0.34 | 0.9806 | 0/3 (0.9928 / 0.11) | 0.93 | 0.9715 | 0/3 (0.9334 / 0.83) | PASS |
| villages | 0.34 | 0.9804 | 0/3 (0.9870 / 0.24) | 0.97 | 0.9710 | 0/3 (0.9654 / 2.15) | PASS |
| coast | 0.39 | 0.9795 | 0/3 (0.9930 / 0.13) | 1.03 | 0.9702 | 0/3 (0.9729 / 1.35) | PASS |
| clouds | 0.32 | 0.9907 | 0/87 (0.9780 / 0.62) | 0.97 | 0.9787 | 0/87 (0.9732 / 1.40) | PASS |
| selection | 0.45 | 0.9785 | 0/3 (0.9890 / 1.80) | 1.11 | 0.9689 | 0/3 (0.9789 / 2.62) | PASS |
| borders | 0.46 | 0.9762 | 0/36 (0.9028 / 0.97) | 1.13 | 0.9640 | 1/36 (0.9344 / 2.48) | FAIL |

FAIL high borders: border1@12,6>11,7: MAE=2.45 BAD%=0.00 SSIM=null px=264


Przyczyna FAIL borders/high: ROI 16x17 px; maska chmur compare.mjs (piksel webu jasny i nienasycony, Rust nie) obejmuje 8 px jasnych krawedzi wygladzonych AA w webie, po jednym w kazdym oknie 8x8 -> windows=0 -> SSIM NaN -> within()=false. MAE 2.45, BAD% 0, medium tego ROI: SSIM 0.9942. Artefakt pomiaru (maska/rozmiar ROI), nie wada portu. Kandydat na temat: R3D-ROI-SSIM-OKNA (SSIM ROI przy calkowicie zamaskowanych oknach). Progow nie zmieniono.
