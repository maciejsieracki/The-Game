# FAKTY 2 — R-WEB-QUESTIONS-FAKTY-COMPILE-QUEUE-Q1 · kreator: wybór 14 przeciwników AI, a świat tworzy 7

**Status gotowości: GOTOWE DO TURNIEJU**

## Co się dzieje dziś
- Kreator pozwala wybrać liczbę przeciwników AI do 14, gdy w grze jest 15 cywilizacji (wg audytu limit to liczba cywilizacji minus 1).
- Przy wyborze 14 przeciwników świat tworzy 7 przeciwników AI.
- Zmierzono jeden przypadek: wybór 14 daje świat identyczny jak brak wyboru. Czyli przy 14 wybór nie zmienia świata.
- W tym samym pomiarze dwa sprawdzenia nie przeszły (wg raportu), zgodnie z tym, że wybór jest ignorowany.

## Czego NIE zmierzono
- Czy inne wybory (np. 3, 5, 10 przeciwników) też dają 7: NIE ZMIERZONO.
- Jak wygląda rozgrywka, w której gracz oczekuje więcej rywali niż dostaje: NIE ZMIERZONO.
- Czy wybór liczby przeciwników wydłużyłby start gry: NIE ZMIERZONO.

## Warianty (skutek dla gracza)
- A. Wybór działa: świat tworzy tylu przeciwników AI, ile zaznaczono (do 14). Skutek: na mapie może być dwukrotnie więcej rywali, ale start i generowanie świata mogą trwać dłużej.
- B. Limit w kreatorze spada do 7, czyli tyle, ile świat dziś tworzy. Skutek: mniej opcji w menu, a kreator nie obiecuje tego, czego gra nie daje.
- C. Wybór zostaje bez zmian, a kreator pokazuje przy wyborze wyraźną informację, ile przeciwników powstanie. Skutek: gracz wie, na co się umawia, ale nadal dostaje 7.

## Co obejmuje decyzja
Ile przeciwników AI ma powstać po wyborze w kreatorze i czy gra ma dotrzymać tej liczby.

## Pomiar, którego brakuje
Wybór 3, 7 i 14 przeciwników przy 15 cywilizacjach, z porównaniem liczby przeciwników AI na mapie po starcie.

Źródła: runs/R-WEB-SETTINGS-ADMINISTRATORS-WIZARD-Q1 i runs/R-WEB-NEWGAME-WIZARD-REMAINING-SETTINGS-MEASURE-Q1 (raport Final Control, commit 14404b15f); runs/R-WEB-NEWGAME-WIZARD-SETTINGS-WIRING-AUDIT-Q1 (raport r5, commit c50096ee5); rejestr: wpis K-AI-MAX-IGNORED.
