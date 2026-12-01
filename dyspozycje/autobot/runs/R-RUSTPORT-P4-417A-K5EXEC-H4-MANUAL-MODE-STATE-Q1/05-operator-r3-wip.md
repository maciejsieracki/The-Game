# #417A r3 — raport Operatora

STATUS: PASS dla testów celowanych, WIP dla pełnego zakresu r3.

- WEB: commit 07d2fbd72. 12 scen wejścia na mur i przypadek marszu wieży przeszły w obu trybach marszu. Testy wykonano na silniku skompilowanym Rust 1.97.0. Generatory odtworzyły pliki bajt w bajt. MD5: wspinanie cedc697b5ea1b7181e463504d27a94ff, marsz wieży 688938a7b6d142d97836f26706bf15cb.
- Regresja wznowienia kolejki po 40 ms: 41/41 testów p4_417a_manual_mode_state.
- Otwarte: taran, piechota pod wieżę, porównanie skutków bezpiecznego podejścia i pełne wektory kolejki na ProdBody. Silnik wyznacza cel bezpiecznego podejścia. Wykonanie marszu figuruje w zakresie #422.
- Zmiany produkcyjne: brak. Wydanie testowe: nie wykonano.
- Następna rola po potwierdzeniu raportu przez właściciela.
