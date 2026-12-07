# Rozbicie wzrostu miasta gracza vs AI, T5-T40, katalog out-B

Zrodlo: surowe zrzuty per miasto z rozszerzonego __growthAudit.dump (rozbicie WZROST% z silnika tury).

ziarno 42: snapshotow 40, done=True, miast gracza (ostatnia tura T40): 0, error=
ziarno 7: snapshotow 40, done=True, miast gracza (ostatnia tura T40): 1, error=
ziarno 123: snapshotow 40, done=True, miast gracza (ostatnia tura T40): 0, error=
ziarno 4242: snapshotow 40, done=True, miast gracza (ostatnia tura T40): 1, error=

Liczba obserwacji: gracz=135, AI=7532

### Wszystkie rozmiary (ten sam rozmiar, wazone rozkladem gracza) (n gracz=135, n AI=7532)

Wartosci pre-pace w pp na ture; wagi = rozklad rozmiarow miast GRACZA (ten sam rozmiar). Roznica = AI - gracz.

| skladnik | gracz | AI | roznica AI-gracz (pp) |
|---|---|---|---|
| racje | -0.77 | 3.14 | +3.92 |
| maleMiasto | 2.29 | 2.29 | +0.00 |
| spichlerz | 0.00 | 0.35 | +0.35 |
| zdrowie | 0.00 | 0.02 | +0.02 |
| szczescie | 0.49 | 2.76 | +2.27 |
| cywilizacja | 3.00 | 2.16 | -0.84 |
| trudnoscGracza | 1.00 | 0.00 | -1.00 |
| zaopatrzenie | -2.01 | -0.63 | +1.39 |
| inne_order | -0.35 | -0.51 | -0.16 |
| paceDelta | 1.82 | 4.79 | +2.97 |
| total | 5.46 | 14.37 | +8.92 |
| real | 0.13 | 0.41 | +0.28 |

Rozmiary porownywalne: [1, 2, 3, 4, 5, 6], wagi gracza: 1:15, 2:16, 3:27, 4:32, 5:25, 6:20

### Rozmiar pop 2-4 (przed tura) (n gracz=90, n AI=3743)

Wartosci pre-pace w pp na ture; wagi = rozklad rozmiarow miast GRACZA (ten sam rozmiar). Roznica = AI - gracz.

| skladnik | gracz | AI | roznica AI-gracz (pp) |
|---|---|---|---|
| racje | -0.34 | 3.49 | +3.83 |
| maleMiasto | 3.16 | 3.15 | -0.00 |
| spichlerz | 0.00 | 0.30 | +0.30 |
| zdrowie | 0.00 | 0.02 | +0.02 |
| szczescie | 0.73 | 2.88 | +2.15 |
| cywilizacja | 3.00 | 2.16 | -0.84 |
| trudnoscGracza | 1.00 | 0.00 | -1.00 |
| zaopatrzenie | -2.22 | -0.75 | +1.47 |
| inne_order | -0.36 | -0.61 | -0.25 |
| paceDelta | 2.48 | 5.32 | +2.84 |
| total | 7.45 | 15.97 | +8.52 |
| real | 0.16 | 0.39 | +0.23 |

Rozmiary porownywalne: [1, 2, 3, 4], wagi gracza: 1:15, 2:16, 3:27, 4:32

### Rozmiar pop 5+ (przed tura) (n gracz=45, n AI=3789)

Wartosci pre-pace w pp na ture; wagi = rozklad rozmiarow miast GRACZA (ten sam rozmiar). Roznica = AI - gracz.

| skladnik | gracz | AI | roznica AI-gracz (pp) |
|---|---|---|---|
| racje | -1.64 | 2.44 | +4.09 |
| maleMiasto | 0.56 | 0.57 | +0.01 |
| spichlerz | 0.00 | 0.45 | +0.45 |
| zdrowie | 0.00 | 0.01 | +0.01 |
| szczescie | 0.00 | 2.52 | +2.52 |
| cywilizacja | 3.00 | 2.16 | -0.84 |
| trudnoscGracza | 1.00 | 0.00 | -1.00 |
| zaopatrzenie | -1.60 | -0.39 | +1.21 |
| inne_order | -0.33 | -0.30 | +0.03 |
| paceDelta | 0.49 | 3.73 | +3.24 |
| total | 1.48 | 11.18 | +9.71 |
| real | 0.08 | 0.45 | +0.37 |

Rozmiary porownywalne: [5, 6], wagi gracza: 5:25, 6:20

### Wzrost nominalny vs faktyczny (z uwzglednieniem bramki nakarmione) wg rozmiaru

| pop przed | gracz n | gracz nom% | gracz fed% | gracz faktyczny (obyw/ture x100/pop) | AI n | AI nom% | AI fed% | AI faktyczny |
|---|---|---|---|---|---|---|---|---|
| 1 | 15 | 16.30 | 100 | 16.30 | 1809 | 19.02 | 100 | 19.02 |
| 2 | 16 | 11.86 | 100 | 11.86 | 842 | 17.84 | 100 | 17.77 |
| 3 | 27 | 4.78 | 100 | 4.78 | 580 | 16.31 | 100 | 16.12 |
| 4 | 32 | 3.34 | 100 | 3.34 | 512 | 13.31 | 100 | 10.73 |
| 5 | 25 | 2.25 | 100 | 2.25 | 522 | 11.75 | 100 | 8.74 |
| 6 | 20 | 0.51 | 100 | 0.51 | 560 | 10.47 | 100 | 7.65 |
| 7 | 0 | - | - | - | 533 | 11.77 | 100 | 6.36 |
| 8 | 0 | - | - | - | 600 | 11.66 | 100 | 4.80 |
| 9 | 0 | - | - | - | 1085 | 9.50 | 100 | 0.50 |
| 10 | 0 | - | - | - | 478 | 10.04 | 100 | -0.63 |
| 11 | 0 | - | - | - | 6 | 16.75 | 100 | 9.98 |
| 12 | 0 | - | - | - | 2 | 13.50 | 100 | 8.25 |

### Odsetek miast-tur NIEDOKARMIONYCH (fed=false)

- gracz: 0 / 135 = 0.0%
- ai: 7 / 7532 = 0.1%

### Racja efektywna, zapas, koszt armii, zaopatrzenie, Spichlerz, irygacja (srednie, wg rozmiaru 2-4 / 5+)

| grupa | n | racja | produkcja miasta | koszt racji | zapas imperium (przed) | koszt armii (imperium) | brakujace surowce | % miast ze Spichlerzem | irygacja d<=2 | farmy d<=2 |
|---|---|---|---|---|---|---|---|---|---|---|
| gracz 2-4 | 90 | 1.49 | 20.6 | 15.6 | 22.8 | 2.1 | 2.22 | 0 | 0.00 | 0.00 |
| gracz 5+ | 45 | 1.09 | 33.3 | 23.6 | 88.6 | 4.3 | 1.60 | 0 | 0.00 | 0.00 |
| ai 2-4 | 3743 | 3.60 | 18.7 | 24.9 | 104.7 | 0.0 | 0.69 | 26 | 0.08 | 0.88 |
| ai 5+ | 3789 | 2.23 | 63.5 | 51.2 | 193.4 | 0.0 | 0.39 | 85 | 0.18 | 2.46 |

### Przebieg w czasie: nominalny wzrost% (pre-pace baza), racja, koszt armii

| tury | gracz n | gracz wzr% | gracz racja | gracz koszt armii | AI n | AI wzr% | AI racja | AI koszt armii |
|---|---|---|---|---|---|---|---|---|
| T5-10 | 24 | 14.91 | 2.08 | 0.0 | 312 | 13.97 | 2.20 | 0.0 |
| T11-15 | 20 | 8.91 | 1.62 | 0.0 | 260 | 11.46 | 1.94 | 0.0 |
| T16-20 | 20 | 3.09 | 1.02 | 6.4 | 260 | 9.65 | 1.92 | 0.0 |
| T21-30 | 40 | 2.20 | 1.10 | 4.4 | 2216 | 13.71 | 2.78 | 0.0 |
| T31-40 | 31 | 1.63 | 1.18 | 2.6 | 4484 | 14.72 | 3.14 | 0.0 |
