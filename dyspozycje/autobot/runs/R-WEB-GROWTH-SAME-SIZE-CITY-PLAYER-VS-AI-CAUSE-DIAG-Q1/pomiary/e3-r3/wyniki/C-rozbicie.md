# Rozbicie wzrostu miasta gracza vs AI, T5-T40, katalog out-C

Zrodlo: surowe zrzuty per miasto z rozszerzonego __growthAudit.dump (rozbicie WZROST% z silnika tury).

ziarno 42: snapshotow 40, done=True, miast gracza (ostatnia tura T40): 0, error=
ziarno 7: snapshotow 40, done=True, miast gracza (ostatnia tura T40): 1, error=
ziarno 123: snapshotow 40, done=True, miast gracza (ostatnia tura T40): 0, error=
ziarno 4242: snapshotow 40, done=True, miast gracza (ostatnia tura T40): 1, error=

Liczba obserwacji: gracz=125, AI=7542

### Wszystkie rozmiary (ten sam rozmiar, wazone rozkladem gracza) (n gracz=125, n AI=7542)

Wartosci pre-pace w pp na ture; wagi = rozklad rozmiarow miast GRACZA (ten sam rozmiar). Roznica = AI - gracz.

| skladnik | gracz | AI | roznica AI-gracz (pp) |
|---|---|---|---|
| racje | -0.03 | 3.08 | +3.11 |
| maleMiasto | 2.14 | 2.14 | +0.00 |
| spichlerz | 0.00 | 0.38 | +0.38 |
| zdrowie | 0.00 | 0.01 | +0.01 |
| szczescie | 0.49 | 2.79 | +2.30 |
| cywilizacja | 3.00 | 2.16 | -0.84 |
| trudnoscGracza | 1.00 | 0.00 | -1.00 |
| zaopatrzenie | -1.99 | -0.60 | +1.39 |
| inne_order | -0.43 | -0.49 | -0.06 |
| paceDelta | 2.09 | 4.73 | +2.64 |
| total | 6.26 | 14.20 | +7.94 |
| real | 0.16 | 0.41 | +0.25 |

Rozmiary porownywalne: [1, 2, 3, 4, 5, 6, 7], wagi gracza: 1:15, 2:15, 3:19, 4:27, 5:21, 6:18, 7:10

### Rozmiar pop 2-4 (przed tura) (n gracz=76, n AI=3753)

Wartosci pre-pace w pp na ture; wagi = rozklad rozmiarow miast GRACZA (ten sam rozmiar). Roznica = AI - gracz.

| skladnik | gracz | AI | roznica AI-gracz (pp) |
|---|---|---|---|
| racje | 0.45 | 3.51 | +3.07 |
| maleMiasto | 3.24 | 3.24 | -0.00 |
| spichlerz | 0.00 | 0.29 | +0.29 |
| zdrowie | 0.00 | 0.02 | +0.02 |
| szczescie | 0.80 | 2.88 | +2.08 |
| cywilizacja | 3.00 | 2.15 | -0.85 |
| trudnoscGracza | 1.00 | 0.00 | -1.00 |
| zaopatrzenie | -2.18 | -0.75 | +1.44 |
| inne_order | -0.39 | -0.63 | -0.25 |
| paceDelta | 2.96 | 5.36 | +2.40 |
| total | 8.87 | 16.07 | +7.20 |
| real | 0.19 | 0.38 | +0.19 |

Rozmiary porownywalne: [1, 2, 3, 4], wagi gracza: 1:15, 2:15, 3:19, 4:27

### Rozmiar pop 5+ (przed tura) (n gracz=49, n AI=3789)

Wartosci pre-pace w pp na ture; wagi = rozklad rozmiarow miast GRACZA (ten sam rozmiar). Roznica = AI - gracz.

| skladnik | gracz | AI | roznica AI-gracz (pp) |
|---|---|---|---|
| racje | -0.78 | 2.40 | +3.17 |
| maleMiasto | 0.43 | 0.44 | +0.01 |
| spichlerz | 0.00 | 0.51 | +0.51 |
| zdrowie | 0.00 | 0.00 | +0.00 |
| szczescie | 0.00 | 2.65 | +2.65 |
| cywilizacja | 3.00 | 2.18 | -0.82 |
| trudnoscGracza | 1.00 | 0.00 | -1.00 |
| zaopatrzenie | -1.69 | -0.38 | +1.31 |
| inne_order | -0.49 | -0.27 | +0.22 |
| paceDelta | 0.74 | 3.76 | +3.02 |
| total | 2.21 | 11.29 | +9.08 |
| real | 0.10 | 0.45 | +0.34 |

Rozmiary porownywalne: [5, 6, 7], wagi gracza: 5:21, 6:18, 7:10

### Wzrost nominalny vs faktyczny (z uwzglednieniem bramki nakarmione) wg rozmiaru

| pop przed | gracz n | gracz nom% | gracz fed% | gracz faktyczny (obyw/ture x100/pop) | AI n | AI nom% | AI fed% | AI faktyczny |
|---|---|---|---|---|---|---|---|---|
| 1 | 15 | 16.40 | 100 | 16.40 | 1819 | 18.98 | 100 | 18.94 |
| 2 | 15 | 13.15 | 100 | 13.15 | 842 | 17.82 | 100 | 17.69 |
| 3 | 19 | 7.11 | 100 | 7.11 | 579 | 16.32 | 100 | 16.12 |
| 4 | 27 | 3.56 | 100 | 3.56 | 513 | 13.31 | 100 | 10.73 |
| 5 | 21 | 3.00 | 100 | 3.00 | 522 | 11.76 | 100 | 8.79 |
| 6 | 18 | 1.88 | 100 | 1.88 | 559 | 10.48 | 100 | 7.65 |
| 7 | 10 | 1.16 | 100 | -0.08 | 535 | 11.76 | 100 | 6.34 |
| 8 | 0 | - | - | - | 599 | 11.69 | 100 | 4.81 |
| 9 | 0 | - | - | - | 1087 | 9.49 | 100 | 0.48 |
| 10 | 0 | - | - | - | 477 | 9.98 | 100 | -0.80 |
| 11 | 0 | - | - | - | 6 | 16.75 | 100 | 9.98 |
| 12 | 0 | - | - | - | 2 | 13.50 | 100 | 8.25 |

### Odsetek miast-tur NIEDOKARMIONYCH (fed=false)

- gracz: 0 / 125 = 0.0%
- ai: 17 / 7542 = 0.2%

### Racja efektywna, zapas, koszt armii, zaopatrzenie, Spichlerz, irygacja (srednie, wg rozmiaru 2-4 / 5+)

| grupa | n | racja | produkcja miasta | koszt racji | zapas imperium (przed) | koszt armii (imperium) | brakujace surowce | % miast ze Spichlerzem | irygacja d<=2 | farmy d<=2 |
|---|---|---|---|---|---|---|---|---|---|---|
| gracz 2-4 | 76 | 1.64 | 20.0 | 17.5 | 1.7 | 2.5 | 2.18 | 0 | 0.00 | 0.00 |
| gracz 5+ | 49 | 1.30 | 34.6 | 30.2 | 4.3 | 3.9 | 1.69 | 0 | 0.00 | 0.00 |
| ai 2-4 | 3753 | 3.62 | 18.7 | 24.9 | 104.3 | 0.0 | 0.70 | 26 | 0.08 | 0.89 |
| ai 5+ | 3789 | 2.23 | 63.6 | 51.1 | 193.2 | 0.0 | 0.39 | 85 | 0.18 | 2.47 |

### Przebieg w czasie: nominalny wzrost% (pre-pace baza), racja, koszt armii

| tury | gracz n | gracz wzr% | gracz racja | gracz koszt armii | AI n | AI wzr% | AI racja | AI koszt armii |
|---|---|---|---|---|---|---|---|---|
| T5-10 | 24 | 15.28 | 2.17 | 0.0 | 312 | 13.97 | 2.20 | 0.0 |
| T11-15 | 20 | 9.77 | 1.70 | 0.0 | 260 | 11.46 | 1.94 | 0.0 |
| T16-20 | 20 | 3.36 | 1.12 | 6.4 | 260 | 9.65 | 1.92 | 0.0 |
| T21-30 | 40 | 2.97 | 1.35 | 4.4 | 2216 | 13.71 | 2.78 | 0.0 |
| T31-40 | 21 | 1.65 | 1.24 | 3.8 | 4494 | 14.71 | 3.15 | 0.0 |
