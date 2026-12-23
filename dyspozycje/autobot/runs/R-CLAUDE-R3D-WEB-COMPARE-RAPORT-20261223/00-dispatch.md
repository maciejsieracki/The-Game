# 00-dispatch — R-CLAUDE-R3D-WEB-COMPARE-RAPORT-20261223

TEMAT: R-CLAUDE-R3D-WEB-COMPARE-RAPORT-20261223 (lokalny; przejęta pozycja D1-20 WEB-COMPARE-RAPORT-ZBIORCZY). DOMAIN: GAME/INFORMATIONAL (3D). MODEL: OPUS/low wszystkie etapy.

GOAL: jeden aktualny raport zbiorczy parytetu wizualnego renderera z webem: wszystkie sceny web_compare (medium i high na llvmpipe wg D1-21), metryki całej klatki i ROI (SSIM/MAE), margines do progu, negatywy, oraz lista elementów webu, które nie mają jeszcze sceny ani implementacji w porcie (z kodu webu pin 07d2fbd72, plik:linia).

Kroki: uruchom pełny web_compare na bazie, zbierz metryki do tabeli; sprawdź w kodzie webu (gra/src/render/**) obiekty rysowane na mapie i porównaj z listą scen/renderera; wypisz luki z priorytetem.

Kryteria końca: K1 tabela wszystkich scen × 2 jakości z wartościami i marginesem; K2 lista luk (≥ 10 pozycji albo uzasadnienie, że jest mniej) z plik:linia webu i propozycją sceny; K3 brak zmian w kodzie (tylko raport); K4 `git diff --check` czyste.
Allowlista: dyspozycje/autobot/runs/R-CLAUDE-R3D-WEB-COMPARE-RAPORT-20261223/**. Zakazy: zmiany kodu, gra/, push/merge, git add -A.
