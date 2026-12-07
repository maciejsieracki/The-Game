# FAKTY — R-WEB-MAP-QUALITY-SCOPE-DECISION-Q101 · czy jakość grafiki ma zmieniać świat
Źródło: runs/R-WEB-MAP-QUALITY-CHANGES-WORLD-DETAIL-DENSITY-PLAN-Q1 (FC PASS-WITH-NOTES, refs/keep/MAPQ-r1-fc 5228e98e3), pomiary w pomiary/.

## Sytuacja
- Właściciel zdecydował (Q96=C), że jakość mapy ma zmieniać sam świat. Dziś w kreatorze to jedno ustawienie „Jakość renderu mapy 3D (GPU)” — niska / średnia / wysoka — i steruje wyłącznie grafiką (cienie, wygładzanie, szczegółowość dekoracji, tryb uproszczony). Świat jest identyczny dla wszystkich trzech.
- Ta sama wartość jest dziś jedyną, którą gracz wybiera zarówno dla grafiki, jak i (po zmianie) dla świata. Gracz ze słabszym komputerem wybiera „niską” dla płynności — i dostałby przy tym inny świat niż gracz z silnym komputerem przy tym samym numerze ziarna.
- Stare zapisy nie zmienią się (zapis zawiera gotową mapę). Wyjątek: uszkodzony zapis mapy odtwarza świat od nowa.
- Zapis bez ustawionej jakości wczytuje się jako „średnia”.

## Czego nie zmierzono
- Czy gracze wybierają jakość ze względu na wydajność, czy ze względu na wygląd: NIE ZMIERZONO.
- Czas generowania przy czystym obciążeniu (pomiary robione przy obciążeniu 7,5–9,4 na 4 rdzeniach, rozrzut do ±30%).

## Warianty (skutek dla gracza)
- A. Jedno ustawienie jakości steruje i grafiką, i światem (jak w decyzji Q96=C). Skutek: słabszy komputer + niska jakość = inny, uboższy świat; ten sam numer ziarna daje różne światy przy różnej jakości. Wdrożenie najprostsze.
- B. Dodać osobne ustawienie „Szczegółowość świata” (niska/średnia/wysoka, domyślnie średnia, jak dziś), niezależne od jakości grafiki. Skutek: gracz wybiera grafikę dla wydajności, a szczegółowość świata dla wyglądu mapy; jedna nowa pozycja w kreatorze. Zmienia się kreator i zapis ustawień.
- C. Wrócić do stanu dziś: jakość tylko grafika, świat bez zmian. Skutek: bez zmian w grze; decyzja Q96=C nie zostaje wykonana.
