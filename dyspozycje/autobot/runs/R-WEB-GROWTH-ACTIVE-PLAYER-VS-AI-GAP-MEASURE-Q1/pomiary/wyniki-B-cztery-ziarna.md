# Rozbicie wzrostu miasta gracza vs AI, T5-T40, katalog out-B

Zrodlo: surowe zrzuty per miasto z rozszerzonego __growthAudit.dump (rozbicie WZROST% z silnika tury).

ziarno 42: snapshotow 40, done=True, miast gracza (ostatnia tura T40): 1, error=
ziarno 7: snapshotow 40, done=True, miast gracza (ostatnia tura T40): 1, error=
ziarno 123: snapshotow 40, done=True, miast gracza (ostatnia tura T40): 1, error=
ziarno 4242: snapshotow 40, done=True, miast gracza (ostatnia tura T40): 1, error=

Liczba obserwacji: gracz=144, AI=16053

### Wszystkie rozmiary (ten sam rozmiar, wazone rozkladem gracza) (n gracz=144, n AI=16053)

Wartosci pre-pace w pp na ture; wagi = rozklad rozmiarow miast GRACZA (ten sam rozmiar). Roznica = AI - gracz.

| skladnik | gracz | AI | roznica AI-gracz (pp) |
|---|---|---|---|
| racje | -1.52 | 2.24 | +3.76 |
| maleMiasto | 3.31 | 3.31 | +0.00 |
| spichlerz | 0.00 | 0.34 | +0.34 |
| zdrowie | 0.00 | 0.00 | +0.00 |
| szczescie | 0.76 | 3.04 | +2.27 |
| cywilizacja | 3.00 | 2.18 | -0.82 |
| trudnoscGracza | 0.00 | 2.00 | +2.00 |
| zaopatrzenie | -2.06 | -0.52 | +1.54 |
| inne_order | -0.85 | -1.32 | -0.47 |
| paceDelta | 1.32 | 5.64 | +4.31 |
| total | 3.97 | 16.91 | +12.93 |
| real | 0.07 | 0.36 | +0.29 |

Rozmiary porownywalne: [1, 2, 3, 4, 5], wagi gracza: 1:24, 2:37, 3:59, 4:8, 5:16

### Rozmiar pop 2-4 (przed tura) (n gracz=128, n AI=7410)

Wartosci pre-pace w pp na ture; wagi = rozklad rozmiarow miast GRACZA (ten sam rozmiar). Roznica = AI - gracz.

| skladnik | gracz | AI | roznica AI-gracz (pp) |
|---|---|---|---|
| racje | -1.46 | 2.22 | +3.68 |
| maleMiasto | 3.60 | 3.60 | -0.00 |
| spichlerz | 0.00 | 0.29 | +0.29 |
| zdrowie | 0.00 | 0.00 | +0.00 |
| szczescie | 0.86 | 3.12 | +2.26 |
| cywilizacja | 3.00 | 2.17 | -0.83 |
| trudnoscGracza | 0.00 | 2.00 | +2.00 |
| zaopatrzenie | -2.12 | -0.53 | +1.59 |
| inne_order | -0.94 | -1.30 | -0.37 |
| paceDelta | 1.47 | 5.78 | +4.31 |
| total | 4.41 | 17.35 | +12.94 |
| real | 0.08 | 0.34 | +0.26 |

Rozmiary porownywalne: [1, 2, 3, 4], wagi gracza: 1:24, 2:37, 3:59, 4:8

### Rozmiar pop 5+ (przed tura) (n gracz=16, n AI=8643)

Wartosci pre-pace w pp na ture; wagi = rozklad rozmiarow miast GRACZA (ten sam rozmiar). Roznica = AI - gracz.

| skladnik | gracz | AI | roznica AI-gracz (pp) |
|---|---|---|---|
| racje | -2.00 | 2.41 | +4.41 |
| maleMiasto | 1.00 | 1.02 | +0.02 |
| spichlerz | 0.00 | 0.74 | +0.74 |
| zdrowie | 0.00 | 0.00 | +0.00 |
| szczescie | 0.00 | 2.39 | +2.39 |
| cywilizacja | 3.00 | 2.22 | -0.78 |
| trudnoscGracza | 0.00 | 2.00 | +2.00 |
| zaopatrzenie | -1.50 | -0.42 | +1.08 |
| inne_order | -0.17 | -1.46 | -1.28 |
| paceDelta | 0.16 | 4.45 | +4.29 |
| total | 0.49 | 13.36 | +12.87 |
| real | 0.02 | 0.56 | +0.53 |

Rozmiary porownywalne: [5], wagi gracza: 5:16

### Wzrost nominalny vs faktyczny (z uwzglednieniem bramki nakarmione) wg rozmiaru

| pop przed | gracz n | gracz nom% | gracz fed% | gracz faktyczny (obyw/ture x100/pop) | AI n | AI nom% | AI fed% | AI faktyczny |
|---|---|---|---|---|---|---|---|---|
| 1 | 24 | 11.24 | 100 | 11.24 | 2728 | 18.10 | 100 | 18.24 |
| 2 | 37 | 5.75 | 100 | 5.75 | 2103 | 17.56 | 100 | 15.16 |
| 3 | 59 | 0.99 | 100 | 0.99 | 1516 | 17.09 | 100 | 13.30 |
| 4 | 8 | 2.93 | 100 | 2.92 | 1063 | 16.05 | 100 | 13.75 |
| 5 | 16 | 0.49 | 100 | 0.49 | 996 | 13.36 | 100 | 11.14 |
| 6 | 0 | - | - | - | 873 | 12.84 | 100 | 10.36 |
| 7 | 0 | - | - | - | 1229 | 12.96 | 100 | 5.74 |
| 8 | 0 | - | - | - | 1640 | 12.18 | 100 | 3.34 |
| 9 | 0 | - | - | - | 2443 | 11.33 | 100 | 0.55 |
| 10 | 0 | - | - | - | 1285 | 12.08 | 100 | 0.14 |
| 11 | 0 | - | - | - | 125 | 12.02 | 100 | 0.44 |
| 12 | 0 | - | - | - | 41 | 10.54 | 100 | 0.61 |

### Odsetek miast-tur NIEDOKARMIONYCH (fed=false)

- gracz: 0 / 144 = 0.0%
- ai: 0 / 16053 = 0.0%

### Racja efektywna, zapas, koszt armii, zaopatrzenie, Spichlerz, irygacja (srednie, wg rozmiaru 2-4 / 5+)

| grupa | n | racja | produkcja miasta | koszt racji | zapas imperium (przed) | koszt armii (imperium) | brakujace surowce | % miast ze Spichlerzem | irygacja d<=2 | farmy d<=2 |
|---|---|---|---|---|---|---|---|---|---|---|
| gracz 2-4 | 128 | 1.30 | 17.6 | 10.7 | 23.4 | 5.0 | 2.12 | 0 | 0.00 | 0.00 |
| gracz 5+ | 16 | 1.00 | 31.0 | 20.0 | 73.5 | 8.0 | 1.50 | 0 | 0.00 | 0.00 |
| ai 2-4 | 7410 | 2.45 | 17.4 | 19.0 | 59.9 | 0.0 | 0.54 | 31 | 0.03 | 0.48 |
| ai 5+ | 8643 | 1.95 | 62.0 | 45.2 | 547.4 | 0.0 | 0.48 | 95 | 0.63 | 1.83 |

### Przebieg w czasie: nominalny wzrost% (pre-pace baza), racja, koszt armii

| tury | gracz n | gracz wzr% | gracz racja | gracz koszt armii | AI n | AI wzr% | AI racja | AI koszt armii |
|---|---|---|---|---|---|---|---|---|
| T5-10 | 24 | 11.79 | 2.38 | 0.0 | 854 | 17.03 | 2.18 | 0.0 |
| T11-15 | 20 | 7.51 | 1.73 | 0.0 | 1650 | 17.50 | 2.01 | 0.0 |
| T16-20 | 20 | 3.06 | 1.02 | 6.4 | 2366 | 17.71 | 2.14 | 0.0 |
| T21-30 | 40 | 1.41 | 0.88 | 8.0 | 5446 | 14.64 | 2.37 | 0.0 |
| T31-40 | 40 | 0.54 | 0.88 | 8.0 | 5737 | 12.18 | 2.08 | 0.0 |
