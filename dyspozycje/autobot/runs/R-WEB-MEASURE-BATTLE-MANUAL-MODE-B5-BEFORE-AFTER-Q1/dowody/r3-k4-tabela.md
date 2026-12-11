# K4 r3 - tabela zbiorcza (poziom maksymalny: speedIdx 9, trudnosc 1,05 symetrycznie; ziarna jak w kolumnie n; cap 30 rund)
Wynik bitwy: A=wygrywa atakujacy (strona gracza w recznej), O=obronca (komputer), L=limit tur (nierozstrzygnieta). Zywi/HP = stan KONCOWY. Obrazenia = suma zadanych w calej bitwie.


## piechota lustro: Hastati 6 vs Hastati 6

| wariant | n | A/O/L | rundy med (min-max) | zywi atk (koniec, srednia) | zywi obr (koniec, srednia) | HP zywych obroncow na koncu (suma, srednia; max na start 228 lustro / 268 mieszana) | ciosy atk/obr | obrazenia atk/obr | zabici przez atk / przez obr | rozkazy gracza med |
|---|---|---|---|---|---|---|---|---|---|---|
| AUTO kandydat (ed46bfefe) | 6 | 2/1/3 | 30.5 (27-32) | 3.5 | 1.8 | 44 | 137/113 | 189/136 | 3.7/1.5 | 0.0 |
| AUTO baza (1a571aee1) | 6 | 0/0/6 | 32.0 (32-32) | 4.7 | 5.0 | 114 | 78/80 | 99/117 | 0.0/0.2 | 0.0 |
| RECZNA B7+B5 (ce03de1b3), produkcja, rozkaz attack | 6 | 0/5/1 | 28.0 (22-32) | 0.3 | 6.0 | 174 | 44/134 | 54/224 | 0.0/5.0 | 6.0 |
| RECZNA B7 bez B5 (ebfb05805), produkcja (shim=0), attack | 6 | 0/5/1 | 28.0 (22-32) | 0.3 | 6.0 | 174 | 44/134 | 54/224 | 0.0/5.0 | 6.0 |
| RECZNA B7 bez B5 + komputer jak AUTO (shim=1), attack | 6 | 0/5/1 | 28.0 (22-32) | 0.3 | 6.0 | 174 | 44/134 | 54/224 | 0.0/5.0 | 6.0 |
| RECZNA kandydat z MUTACJA nofmr (poprawka), attack | 6 | 3/1/2 | 27.5 (22-32) | 3.5 | 2.3 | 54 | 131/113 | 177/139 | 3.5/2.0 | 12.5 |

## mieszana: Hastati 6 + Lucznik 4 vs Hastati 6 + Lucznik 4

| wariant | n | A/O/L | rundy med (min-max) | zywi atk (koniec, srednia) | zywi obr (koniec, srednia) | HP zywych obroncow na koncu (suma, srednia; max na start 228 lustro / 268 mieszana) | ciosy atk/obr | obrazenia atk/obr | zabici przez atk / przez obr | rozkazy gracza med |
|---|---|---|---|---|---|---|---|---|---|---|
| AUTO kandydat (ed46bfefe) | 6 | 5/0/1 | 25.5 (18-32) | 8.5 | 0.3 | 4 | 184/90 | 298/92 | 8.8/0.0 | 0.0 |
| AUTO baza (1a571aee1) | 6 | 0/0/6 | 32.0 (32-32) | 6.7 | 8.2 | 140 | 108/119 | 112/164 | 0.3/1.7 | 0.0 |
| RECZNA B7+B5 (ce03de1b3), produkcja, rozkaz attack | 6 | 0/6/0 | 27.5 (17-28) | 0.0 | 10.0 | 228 | 34/167 | 40/293 | 0.0/8.8 | 10.0 |
| RECZNA B7 bez B5 (ebfb05805), produkcja (shim=0), attack | 6 | 0/6/0 | 25.0 (15-28) | 0.0 | 10.0 | 228 | 34/165 | 40/296 | 0.0/9.2 | 10.0 |
| RECZNA B7 bez B5 + komputer jak AUTO (shim=1), attack | 6 | 0/6/0 | 27.5 (17-28) | 0.0 | 10.0 | 228 | 34/167 | 40/293 | 0.0/8.8 | 10.0 |
| RECZNA kandydat z MUTACJA nofmr (poprawka), attack | 6 | 2/2/2 | 27.0 (18-32) | 3.7 | 4.7 | 67 | 147/160 | 205/196 | 4.2/5.2 | 15.0 |

Uwaga: w wierszach AUTO nie ma rozkazow gracza (0); atk=strona gracza (reczna) albo atakujacy AI (AUTO), obr=komputer. n=6 ziaren (1-6) w kazdym wierszu.
