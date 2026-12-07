# Rozbicie wzrostu miasta gracza vs AI, T5-T40, katalog out-E

Zrodlo: surowe zrzuty per miasto z rozszerzonego __growthAudit.dump (rozbicie WZROST% z silnika tury).

ziarno 42: snapshotow 40, done=True, miast gracza (ostatnia tura T40): 0, error=
ziarno 7: snapshotow 40, done=True, miast gracza (ostatnia tura T40): 1, error=
ziarno 123: snapshotow 40, done=True, miast gracza (ostatnia tura T40): 1, error=
ziarno 4242: snapshotow 40, done=True, miast gracza (ostatnia tura T40): 1, error=

Liczba obserwacji: gracz=143, AI=7524

### Wszystkie rozmiary (ten sam rozmiar, wazone rozkladem gracza) (n gracz=143, n AI=7524)

Wartosci pre-pace w pp na ture; wagi = rozklad rozmiarow miast GRACZA (ten sam rozmiar). Roznica = AI - gracz.

| skladnik | gracz | AI | roznica AI-gracz (pp) |
|---|---|---|---|
| racje | 1.15 | 2.53 | +1.38 |
| maleMiasto | 1.38 | 1.39 | +0.00 |
| spichlerz | 0.41 | 0.52 | +0.11 |
| zdrowie | 0.01 | 0.01 | +0.00 |
| szczescie | 0.69 | 2.90 | +2.20 |
| cywilizacja | 3.00 | 2.21 | -0.79 |
| trudnoscGracza | 1.00 | 0.00 | -1.00 |
| zaopatrzenie | -2.43 | -0.52 | +1.91 |
| inne_order | -0.62 | -0.37 | +0.25 |
| paceDelta | 2.30 | 4.33 | +2.03 |
| total | 6.90 | 13.00 | +6.10 |
| real | 0.23 | 0.37 | +0.14 |

Rozmiary porownywalne: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], wagi gracza: 1:11, 2:14, 3:12, 4:14, 5:23, 6:26, 7:20, 8:8, 9:5, 10:10

### Rozmiar pop 2-4 (przed tura) (n gracz=51, n AI=3736)

Wartosci pre-pace w pp na ture; wagi = rozklad rozmiarow miast GRACZA (ten sam rozmiar). Roznica = AI - gracz.

| skladnik | gracz | AI | roznica AI-gracz (pp) |
|---|---|---|---|
| racje | 2.25 | 3.63 | +1.38 |
| maleMiasto | 3.43 | 3.43 | -0.00 |
| spichlerz | 0.33 | 0.28 | -0.05 |
| zdrowie | 0.02 | 0.02 | +0.00 |
| szczescie | 1.39 | 2.92 | +1.52 |
| cywilizacja | 3.00 | 2.16 | -0.84 |
| trudnoscGracza | 1.00 | 0.00 | -1.00 |
| zaopatrzenie | -2.53 | -0.75 | +1.78 |
| inne_order | -0.30 | -0.67 | -0.37 |
| paceDelta | 4.29 | 5.51 | +1.21 |
| total | 12.88 | 16.52 | +3.64 |
| real | 0.28 | 0.37 | +0.09 |

Rozmiary porownywalne: [1, 2, 3, 4], wagi gracza: 1:11, 2:14, 3:12, 4:14

### Rozmiar pop 5+ (przed tura) (n gracz=92, n AI=3788)

Wartosci pre-pace w pp na ture; wagi = rozklad rozmiarow miast GRACZA (ten sam rozmiar). Roznica = AI - gracz.

| skladnik | gracz | AI | roznica AI-gracz (pp) |
|---|---|---|---|
| racje | 0.54 | 1.92 | +1.38 |
| maleMiasto | 0.25 | 0.25 | +0.00 |
| spichlerz | 0.46 | 0.66 | +0.20 |
| zdrowie | 0.00 | 0.00 | +0.00 |
| szczescie | 0.30 | 2.88 | +2.58 |
| cywilizacja | 3.00 | 2.24 | -0.76 |
| trudnoscGracza | 1.00 | 0.00 | -1.00 |
| zaopatrzenie | -2.37 | -0.39 | +1.98 |
| inne_order | -0.80 | -0.21 | +0.59 |
| paceDelta | 1.19 | 3.68 | +2.49 |
| total | 3.58 | 11.04 | +7.46 |
| real | 0.20 | 0.36 | +0.16 |

Rozmiary porownywalne: [5, 6, 7, 8, 9, 10], wagi gracza: 5:23, 6:26, 7:20, 8:8, 9:5, 10:10

### Wzrost nominalny vs faktyczny (z uwzglednieniem bramki nakarmione) wg rozmiaru

| pop przed | gracz n | gracz nom% | gracz fed% | gracz faktyczny (obyw/ture x100/pop) | AI n | AI nom% | AI fed% | AI faktyczny |
|---|---|---|---|---|---|---|---|---|
| 1 | 11 | 19.23 | 100 | 19.23 | 1809 | 19.05 | 100 | 19.11 |
| 2 | 14 | 14.25 | 100 | 14.25 | 836 | 17.88 | 100 | 17.88 |
| 3 | 12 | 12.69 | 100 | 12.69 | 580 | 16.34 | 100 | 16.29 |
| 4 | 14 | 6.70 | 100 | 6.70 | 511 | 13.32 | 100 | 10.90 |
| 5 | 23 | 3.33 | 100 | 3.33 | 514 | 11.79 | 100 | 9.03 |
| 6 | 26 | 2.53 | 100 | 2.53 | 572 | 10.37 | 100 | 7.32 |
| 7 | 20 | 3.04 | 100 | 3.04 | 538 | 11.68 | 100 | 6.33 |
| 8 | 8 | 5.84 | 100 | 5.84 | 600 | 11.72 | 100 | 4.86 |
| 9 | 5 | 6.08 | 100 | 6.08 | 1082 | 9.48 | 100 | 0.50 |
| 10 | 10 | 4.95 | 100 | 0.00 | 472 | 10.03 | 100 | -0.71 |
| 11 | 0 | - | - | - | 6 | 18.25 | 100 | 13.72 |
| 12 | 0 | - | - | - | 1 | 15.75 | 100 | 15.75 |

### Odsetek miast-tur NIEDOKARMIONYCH (fed=false)

- gracz: 0 / 143 = 0.0%
- ai: 0 / 7524 = 0.0%

### Racja efektywna, zapas, koszt armii, zaopatrzenie, Spichlerz, irygacja (srednie, wg rozmiaru 2-4 / 5+)

| grupa | n | racja | produkcja miasta | koszt racji | zapas imperium (przed) | koszt armii (imperium) | brakujace surowce | % miast ze Spichlerzem | irygacja d<=2 | farmy d<=2 |
|---|---|---|---|---|---|---|---|---|---|---|
| gracz 2-4 | 51 | 2.16 | 21.5 | 20.4 | 1.6 | 0.9 | 2.53 | 100 | 0.00 | 0.00 |
| gracz 5+ | 92 | 1.64 | 43.7 | 39.6 | 5.2 | 3.7 | 2.37 | 100 | 0.00 | 0.00 |
| ai 2-4 | 3736 | 3.62 | 18.7 | 24.9 | 105.2 | 0.0 | 0.70 | 26 | 0.07 | 0.90 |
| ai 5+ | 3788 | 2.23 | 63.7 | 51.2 | 194.8 | 0.0 | 0.40 | 85 | 0.18 | 2.48 |

### Przebieg w czasie: nominalny wzrost% (pre-pace baza), racja, koszt armii

| tury | gracz n | gracz wzr% | gracz racja | gracz koszt armii | AI n | AI wzr% | AI racja | AI koszt armii |
|---|---|---|---|---|---|---|---|---|
| T5-10 | 24 | 16.66 | 2.44 | 0.0 | 312 | 13.97 | 2.20 | 0.0 |
| T11-15 | 20 | 11.40 | 2.05 | 0.0 | 260 | 11.46 | 1.94 | 0.0 |
| T16-20 | 20 | 3.74 | 1.52 | 6.4 | 260 | 9.65 | 1.92 | 0.0 |
| T21-30 | 40 | 3.00 | 1.60 | 4.4 | 2216 | 13.69 | 2.78 | 0.0 |
| T31-40 | 39 | 4.21 | 1.72 | 2.1 | 4476 | 14.74 | 3.15 | 0.0 |
