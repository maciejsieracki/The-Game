# Rozbicie wzrostu miasta gracza vs AI, T5-T40, katalog out-D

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
| racje | 0.50 | 2.63 | +2.13 |
| maleMiasto | 1.51 | 1.51 | +0.00 |
| spichlerz | 0.38 | 0.48 | +0.09 |
| zdrowie | 0.01 | 0.01 | +0.00 |
| szczescie | 0.71 | 2.84 | +2.13 |
| cywilizacja | 3.00 | 2.20 | -0.80 |
| trudnoscGracza | 1.00 | 0.00 | -1.00 |
| zaopatrzenie | -2.45 | -0.53 | +1.92 |
| inne_order | -0.49 | -0.40 | +0.09 |
| paceDelta | 2.08 | 4.37 | +2.28 |
| total | 6.25 | 13.10 | +6.85 |
| real | 0.19 | 0.38 | +0.18 |

Rozmiary porownywalne: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], wagi gracza: 1:11, 2:17, 3:11, 4:17, 5:26, 6:33, 7:10, 8:6, 9:5, 10:7

### Rozmiar pop 2-4 (przed tura) (n gracz=56, n AI=3736)

Wartosci pre-pace w pp na ture; wagi = rozklad rozmiarow miast GRACZA (ten sam rozmiar). Roznica = AI - gracz.

| skladnik | gracz | AI | roznica AI-gracz (pp) |
|---|---|---|---|
| racje | 1.71 | 3.58 | +1.87 |
| maleMiasto | 3.39 | 3.39 | -0.00 |
| spichlerz | 0.32 | 0.28 | -0.04 |
| zdrowie | 0.02 | 0.02 | +0.00 |
| szczescie | 1.36 | 2.92 | +1.56 |
| cywilizacja | 3.00 | 2.16 | -0.84 |
| trudnoscGracza | 1.00 | 0.00 | -1.00 |
| zaopatrzenie | -2.59 | -0.76 | +1.83 |
| inne_order | -0.33 | -0.66 | -0.32 |
| paceDelta | 3.94 | 5.47 | +1.53 |
| total | 11.82 | 16.42 | +4.60 |
| real | 0.26 | 0.37 | +0.11 |

Rozmiary porownywalne: [1, 2, 3, 4], wagi gracza: 1:11, 2:17, 3:11, 4:17

### Rozmiar pop 5+ (przed tura) (n gracz=87, n AI=3788)

Wartosci pre-pace w pp na ture; wagi = rozklad rozmiarow miast GRACZA (ten sam rozmiar). Roznica = AI - gracz.

| skladnik | gracz | AI | roznica AI-gracz (pp) |
|---|---|---|---|
| racje | -0.29 | 2.01 | +2.30 |
| maleMiasto | 0.30 | 0.30 | +0.01 |
| spichlerz | 0.43 | 0.60 | +0.18 |
| zdrowie | 0.00 | 0.00 | +0.00 |
| szczescie | 0.29 | 2.78 | +2.50 |
| cywilizacja | 3.00 | 2.22 | -0.78 |
| trudnoscGracza | 1.00 | 0.00 | -1.00 |
| zaopatrzenie | -2.36 | -0.39 | +1.97 |
| inne_order | -0.59 | -0.23 | +0.36 |
| paceDelta | 0.89 | 3.65 | +2.77 |
| total | 2.66 | 10.96 | +8.30 |
| real | 0.15 | 0.38 | +0.23 |

Rozmiary porownywalne: [5, 6, 7, 8, 9, 10], wagi gracza: 5:26, 6:33, 7:10, 8:6, 9:5, 10:7

### Wzrost nominalny vs faktyczny (z uwzglednieniem bramki nakarmione) wg rozmiaru

| pop przed | gracz n | gracz nom% | gracz fed% | gracz faktyczny (obyw/ture x100/pop) | AI n | AI nom% | AI fed% | AI faktyczny |
|---|---|---|---|---|---|---|---|---|
| 1 | 11 | 18.89 | 100 | 18.89 | 1809 | 19.05 | 100 | 19.11 |
| 2 | 17 | 12.93 | 100 | 12.93 | 836 | 17.88 | 100 | 17.88 |
| 3 | 11 | 11.86 | 100 | 11.86 | 580 | 16.34 | 100 | 16.29 |
| 4 | 17 | 6.11 | 100 | 6.11 | 511 | 13.32 | 100 | 10.90 |
| 5 | 26 | 3.01 | 100 | 3.01 | 514 | 11.79 | 100 | 9.03 |
| 6 | 33 | 1.62 | 100 | 1.62 | 572 | 10.37 | 100 | 7.32 |
| 7 | 10 | 3.04 | 100 | 3.04 | 538 | 11.68 | 100 | 6.33 |
| 8 | 6 | 3.75 | 100 | 3.75 | 600 | 11.72 | 100 | 4.86 |
| 9 | 5 | 4.28 | 100 | 4.27 | 1082 | 9.48 | 100 | 0.50 |
| 10 | 7 | 3.70 | 100 | 0.00 | 472 | 10.03 | 100 | -0.71 |
| 11 | 0 | - | - | - | 6 | 18.25 | 100 | 13.72 |
| 12 | 0 | - | - | - | 1 | 15.75 | 100 | 15.75 |

### Odsetek miast-tur NIEDOKARMIONYCH (fed=false)

- gracz: 0 / 143 = 0.0%
- ai: 0 / 7524 = 0.0%

### Racja efektywna, zapas, koszt armii, zaopatrzenie, Spichlerz, irygacja (srednie, wg rozmiaru 2-4 / 5+)

| grupa | n | racja | produkcja miasta | koszt racji | zapas imperium (przed) | koszt armii (imperium) | brakujace surowce | % miast ze Spichlerzem | irygacja d<=2 | farmy d<=2 |
|---|---|---|---|---|---|---|---|---|---|---|
| gracz 2-4 | 56 | 2.02 | 21.9 | 18.8 | 13.1 | 1.4 | 2.59 | 100 | 0.00 | 0.00 |
| gracz 5+ | 87 | 1.43 | 41.7 | 32.4 | 66.4 | 3.5 | 2.36 | 100 | 0.00 | 0.00 |
| ai 2-4 | 3736 | 3.62 | 18.7 | 24.9 | 105.2 | 0.0 | 0.70 | 26 | 0.07 | 0.90 |
| ai 5+ | 3788 | 2.23 | 63.7 | 51.2 | 194.8 | 0.0 | 0.40 | 85 | 0.18 | 2.48 |

### Przebieg w czasie: nominalny wzrost% (pre-pace baza), racja, koszt armii

| tury | gracz n | gracz wzr% | gracz racja | gracz koszt armii | AI n | AI wzr% | AI racja | AI koszt armii |
|---|---|---|---|---|---|---|---|---|
| T5-10 | 24 | 15.94 | 2.25 | 0.0 | 312 | 13.97 | 2.20 | 0.0 |
| T11-15 | 20 | 11.10 | 2.00 | 0.0 | 260 | 11.46 | 1.94 | 0.0 |
| T16-20 | 20 | 4.44 | 1.50 | 6.4 | 260 | 9.65 | 1.92 | 0.0 |
| T21-30 | 40 | 2.64 | 1.45 | 4.4 | 2216 | 13.69 | 2.78 | 0.0 |
| T31-40 | 39 | 2.42 | 1.42 | 2.1 | 4476 | 14.74 | 3.15 | 0.0 |
