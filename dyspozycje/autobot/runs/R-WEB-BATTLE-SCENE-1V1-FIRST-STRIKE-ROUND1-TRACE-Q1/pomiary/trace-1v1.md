# Slad aktywacji rundy 1, 1 na 1 (Wojownik vs Wojownik, rownina, bez fortu, tryb pewny)

Zrodlo: `dane-surowe.json.gz` (klucz `trace_1v1_ctrl_none`). Sonda: `pomiary/trace-driver.cjs` + `pomiary/instrumentacja.patch` (kopia, bez zmian w gra/).

| Seed | Orientacja | Akt. 1 (strona, poz., odl. od wroga, MP) | Ruch w akt. 1 | Akt. 2 (strona, odl. od wroga) | Pierwszy cios | Zwyciezca |
|---|---|---|---|---|---|---|
| 1 | barb | atk a0 (31,77), odl. 5, MP 4 | dystans 5 -> 1 (MP 4 -> 0), BEZ ciosu | def d0 (36,77), odl. 1 | def (dmg 5) | obronca |
| 1 | player | atk a0 (31,77), odl. 5, MP 4 | dystans 5 -> 1 (MP 4 -> 0), BEZ ciosu | def d0 (36,77), odl. 1 | def (dmg 5) | obronca |
| 2 | barb | atk a0 (31,77), odl. 5, MP 4 | dystans 5 -> 1 (MP 4 -> 0), BEZ ciosu | def d0 (36,77), odl. 1 | def (dmg 5) | obronca |
| 2 | player | atk a0 (31,77), odl. 5, MP 4 | dystans 5 -> 1 (MP 4 -> 0), BEZ ciosu | def d0 (36,77), odl. 1 | def (dmg 5) | obronca |
| 3 | barb | atk a0 (31,77), odl. 5, MP 4 | dystans 5 -> 1 (MP 4 -> 0), BEZ ciosu | def d0 (36,77), odl. 1 | def (dmg 5) | obronca |
| 3 | player | atk a0 (31,77), odl. 5, MP 4 | dystans 5 -> 1 (MP 4 -> 0), BEZ ciosu | def d0 (36,77), odl. 1 | def (dmg 5) | obronca |
| 4 | barb | atk a0 (31,77), odl. 5, MP 4 | dystans 5 -> 1 (MP 4 -> 0), BEZ ciosu | def d0 (36,77), odl. 1 | def (dmg 5) | obronca |
| 4 | player | atk a0 (31,77), odl. 5, MP 4 | dystans 5 -> 1 (MP 4 -> 0), BEZ ciosu | def d0 (36,77), odl. 1 | def (dmg 5) | obronca |
| 5 | barb | atk a0 (31,77), odl. 5, MP 4 | dystans 5 -> 1 (MP 4 -> 0), BEZ ciosu | def d0 (36,77), odl. 1 | def (dmg 5) | obronca |
| 5 | player | atk a0 (31,77), odl. 5, MP 4 | dystans 5 -> 1 (MP 4 -> 0), BEZ ciosu | def d0 (36,77), odl. 1 | def (dmg 5) | obronca |
| 6 | barb | atk a0 (31,77), odl. 5, MP 4 | dystans 5 -> 1 (MP 4 -> 0), BEZ ciosu | def d0 (36,77), odl. 1 | def (dmg 5) | obronca |
| 6 | player | atk a0 (31,77), odl. 5, MP 4 | dystans 5 -> 1 (MP 4 -> 0), BEZ ciosu | def d0 (36,77), odl. 1 | def (dmg 5) | obronca |

Pozycje startu (wszystkie przebiegi): atk (31,77), def (36,77). Morale startowe 50, HP 22 (obie strony). Sekwencja ciosow rundy 1: d1 a1 a2 d2 ... (wszystkie 12 przebiegow identyczne).

## Kontrola K1: wymuszona zamiana kolejnosci aktywacji (swap)

Wynik: NIE ZMIERZONO. Zamiana par w `turnOrder` (setter w sondzie) byla wywolywana (zarejestrowane 6 ustawien), ale slad aktywacji pozostal `atk` przed `def` we wszystkich 12 przebiegach, a sekwencja ciosow byla identyczna. Przyczyna nieustalona (sonda nie trafia w kolejnosc uzywana przez petle tury). Kontrola NIE rozdziela przyczyny.

| Seed | Orientacja | Akt. 1 | Ruch w akt. 1 | Pierwszy cios | Zwyciezca |
|---|---|---|---|---|---|
| 1 | barb | atk odl. 5 | odl. -> 1 | def | obronca |
| 1 | player | atk odl. 5 | odl. -> 1 | def | obronca |
| 2 | barb | atk odl. 5 | odl. -> 1 | def | obronca |
| 2 | player | atk odl. 5 | odl. -> 1 | def | obronca |
| 3 | barb | atk odl. 5 | odl. -> 1 | def | obronca |
| 3 | player | atk odl. 5 | odl. -> 1 | def | obronca |
| 4 | barb | atk odl. 5 | odl. -> 1 | def | obronca |
| 4 | player | atk odl. 5 | odl. -> 1 | def | obronca |
| 5 | barb | atk odl. 5 | odl. -> 1 | def | obronca |
| 5 | player | atk odl. 5 | odl. -> 1 | def | obronca |
| 6 | barb | atk odl. 5 | odl. -> 1 | def | obronca |
| 6 | player | atk odl. 5 | odl. -> 1 | def | obronca |
