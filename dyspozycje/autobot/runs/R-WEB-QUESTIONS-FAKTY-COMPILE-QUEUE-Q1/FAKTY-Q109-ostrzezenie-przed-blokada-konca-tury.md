# FAKTY — R-WEB-ECON-END-TURN-BLOCK-WARNING-DECISION-Q109 · ostrzeżenie przed blokadą końca tury przy kosztownym wojsku
Źródło: runs/R-WEB-ECON-HIGH-UNIT-COST-END-TURN-BLOCK-AND-SHRINK-DIAG-Q1 (FC PASS-WITH-NOTES, refs/keep/HIGHCOST-r2-fc f2eb367c0, kandydat c6fd05575), raport obrony r3 i pomiary/surowe-r3.

## Sytuacja
- Gra nie pozwala zakończyć tury, gdy skarbiec zeszedłby poniżej zera (zasada „bez ujemnych zapasów” z wcześniejszej decyzji). Gracz dostaje wtedy komunikat o zmniejszeniu wydatków przez rozwiązanie części jednostek, z podaniem, ile brakuje i które dźwignie pomogą (podatek, rozwiązanie jednostek).
- Zmierzone (Egipt, mapa mała, Normalna trudność, gracz z jednym miastem i startowym składem: Zwiadowca i Wojownik; 4 światy po 40 tur; koszt jednostek „wysoki”): utrzymanie Wojownika kosztuje 16 złota i 16 żywności na turę od 17. tury (przy koszcie „normalny”: 8 i 8; Zwiadowca nie kosztuje). W 3 z 4 światów blokada pojawiła się w turze 18 (ziarno 4242) i 22 (ziarna 42 i 123); w 4. świecie (ziarno 7) gracz podniósł podatek do 80% i przeszedł 40 tur. Przy koszcie „normalny” żaden z 4 światów nie został zablokowany w 40 turach.
- W teście gracz nie budował nic i miał jedno miasto; wpływ aktywnej gry na blokadę: NIE ZMIERZONO.
- Komunikat o blokadzie pojawia się dopiero wtedy, gdy blokada już jest; wcześniejszego ostrzeżenia gra dziś nie daje.

## Czego NIE zmierzono
- Czy rozwiązanie jednostek w grze zdejmuje blokadę (wynika z kodu, w pomiarze harness nie wybierał tej opcji): NIE ZMIERZONO.
- Złoto i podatek na turę (brak w zrzucie): NIE ZMIERZONO.
- Jak często gracz z kilkoma miastami i budową trafia na blokadę: NIE ZMIERZONO.

## Warianty (skutek dla gracza)
- A. Gra ostrzega kilka tur przed blokadą (ile tur zostało i ile jednostek trzeba rozwiązać). Skutek: gracz nie jest zaskoczony; nowy komunikat, także gdy zapas wystarcza.
- B. Blokada zostaje jak jest: komunikat po fakcie, bez wcześniejszego ostrzeżenia. Skutek: brak zmian w grze; gracz może dostać blokadę bez zapowiedzi.
