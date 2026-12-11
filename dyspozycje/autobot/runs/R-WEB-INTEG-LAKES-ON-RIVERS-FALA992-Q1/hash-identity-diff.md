# hash-identity-diff: R-WEB-INTEG-LAKES-ON-RIVERS-FALA992-Q1

Porownanie heks po heksie (sygnatura: terenBazowy|nakladka|rzeka|wioska) dla 20 konfiguracji, ziarno jak w testach.
Kolumny: main 118dbc683 vs wynik scalenia (merge a22c45d98) = zmiany wynikajace z JEZIOR LAKES5 na mapie FALI 992; kolumna ostatnia = liczba heksow roznych miedzy main a kandydatem 25d8c2cd3 na bazie 1a571aee1 (NIE jest czystym efektem jezior: zawiera tez rzeki FALI 992, ktorych kandydat nie ma). Kandydat osobno NIE stanowi kryterium integracji.

Wynik: wszystkie zmiany scalenia wzgledem main to „teren -> Morze” (jezioro). Zadnych zmian rzek, nakladek ani wiosek. Liczba zmienionych heksow = 0 w 8 konfiguracjach.

| konfiguracja | heksy zmienione main vs scalenie | zmiany inne niz teren->Morze | zmiany terenu (z -> do) | main vs kandydat 25d8c2cd3 (1a571aee1) heksy roznych |
|---|---|---|---|---|
| kontynenty-Maly-rzDużo-s42 | 0 | 0 (tylko teren to Morze) | brak | 1547 |
| kontynenty-Maly-rzNormalnie-s42 | 0 | 0 (tylko teren to Morze) | brak | 1595 |
| kontynenty-Standardowy-rzDuzo-s7 | 11 | 0 (tylko teren to Morze) | rownina to morze 5, gory to morze 3, pustynia to morze 1, wzgorza to morze 2 | 3834 |
| kontynenty-Standardowy-rzDużo-s42 | 0 | 0 (tylko teren to Morze) | brak | 3825 |
| kontynenty-Standardowy-rzDużo-s42-wdHigh | 0 | 0 (tylko teren to Morze) | brak | 3825 |
| kontynenty-Standardowy-rzDużo-s42-wdLow | 0 | 0 (tylko teren to Morze) | brak | 3825 |
| kontynenty-Standardowy-rzNormalnie-s42 | 0 | 0 (tylko teren to Morze) | brak | 3830 |
| pangea-Maly-rzDużo-s42 | 16 | 0 (tylko teren to Morze) | pustynia to morze 5, rownina to morze 7, wzgorza to morze 4 | 1273 |
| pangea-Maly-rzNormalnie-land80-s42 | 23 | 0 (tylko teren to Morze) | rownina to morze 4, pustynia to morze 10, wzgorza to morze 4, gory to morze 5 | 3002 |
| pangea-Maly-rzNormalnie-s42 | 13 | 0 (tylko teren to Morze) | pustynia to morze 4, wzgorza to morze 3, rownina to morze 3, gory to morze 3 | 1297 |
| pangea-Maly-rzNormalnie-s42-wdHigh | 13 | 0 (tylko teren to Morze) | pustynia to morze 4, wzgorza to morze 3, rownina to morze 3, gory to morze 3 | 1297 |
| pangea-Maly-rzNormalnie-s42-wdLow | 13 | 0 (tylko teren to Morze) | pustynia to morze 4, wzgorza to morze 3, rownina to morze 3, gory to morze 3 | 1297 |
| pangea-Standardowy-rzDuzo-pustynDuzo-s42 | 24 | 0 (tylko teren to Morze) | rownina to morze 9, laka to morze 5, gory to morze 2, wzgorza to morze 5, pustynia to morze 3 | 3422 |
| pangea-Standardowy-rzDuzo-s7 | 20 | 0 (tylko teren to Morze) | laka to morze 3, wzgorza to morze 6, gory to morze 7, rownina to morze 4 | 3345 |
| pangea-Standardowy-rzDużo-s42 | 26 | 0 (tylko teren to Morze) | laka to morze 15, gory to morze 7, wzgorza to morze 2, rownina to morze 2 | 3419 |
| pangea-Standardowy-rzNormalnie-s42 | 14 | 0 (tylko teren to Morze) | rownina to morze 5, wzgorza to morze 3, gory to morze 2, pustynia to morze 1, laka to morze 3 | 2912 |
| ziemia-Maly-rzDużo-s42 | 0 | 0 (tylko teren to Morze) | brak | 637 |
| ziemia-Maly-rzNormalnie-s42 | 0 | 0 (tylko teren to Morze) | brak | 726 |
| ziemia-Standardowy-rzDużo-s42 | 4 | 0 (tylko teren to Morze) | laka to morze 3, wzgorza to morze 1 | 1553 |
| ziemia-Standardowy-rzNormalnie-s42 | 7 | 0 (tylko teren to Morze) | laka to morze 5, rownina to morze 2 | 1532 |
