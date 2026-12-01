# #417A — wznowienie Codex, 2026-12-01

- r2: kandydat ab7071b61ba2f110390791aaad2afa29ad69e6a5 zachowuje Obrone ee919d28c i usuwa luki w porownaniu liczebnosci oraz pozycji rosterow. 53 testy celowane PASS. Wektory WEB z pinu 07d2fbd72: 1470 krokow, w tym 1170 przypadkow w tescie atomowym. Regeneracja identyczna bajtowo (MD5 4712cb66e49c6d2f546df66edbaa4f0e). Niezalezny Final Control: PASS dla zakresu celowanego. Pełna bramka i integracja pozostają otwarte.
- r3 WIP: regresja na ProdBody dla busy-gate kolejki. Sprawdza brak wykonania do 39 ms, wznowienie po 40 ms, oczekiwanie na done, acted i odswiezenie po zakonczeniu. 41 testow w p4_417a_manual_mode_state PASS. Oddzielny generator kolejki odtworzony bajtowo z WEB. Wektory laczace kolejke WEB z ProdBody, oblezenie reczne r3 i #422 nadal otwarte.
- Routing wlasciciela: tworzenie grafiki 3D przez Operatora i Obrone na Astrze. Testy, weryfikacja oraz programowanie bez tworzenia grafiki moga korzystac z Sol.
