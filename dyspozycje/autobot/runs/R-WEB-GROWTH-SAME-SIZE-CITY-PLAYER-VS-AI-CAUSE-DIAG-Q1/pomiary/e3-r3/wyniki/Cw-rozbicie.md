# Rozbicie wzrostu miasta gracza vs AI, T5-T40, katalog out-Cw

Zrodlo: surowe zrzuty per miasto z rozszerzonego __growthAudit.dump (rozbicie WZROST% z silnika tury).

ziarno 7: snapshotow 40, done=True, miast gracza (ostatnia tura T40): 1, error=

Liczba obserwacji: gracz=36, AI=2213

### Wszystkie rozmiary (ten sam rozmiar, wazone rozkladem gracza) (n gracz=36, n AI=2213)

Wartosci pre-pace w pp na ture; wagi = rozklad rozmiarow miast GRACZA (ten sam rozmiar). Roznica = AI - gracz.

| skladnik | gracz | AI | roznica AI-gracz (pp) |
|---|---|---|---|
| racje | -1.81 | 2.91 | +4.71 |
| maleMiasto | 1.69 | 1.70 | +0.00 |
| spichlerz | 0.00 | 0.37 | +0.37 |
| zdrowie | 0.00 | 0.01 | +0.01 |
| szczescie | 0.47 | 2.79 | +2.32 |
| cywilizacja | 3.00 | 2.12 | -0.88 |
| trudnoscGracza | 1.00 | 0.00 | -1.00 |
| zaopatrzenie | -1.00 | -0.42 | +0.58 |
| inne_order | -0.08 | -0.40 | -0.31 |
| paceDelta | 1.84 | 4.54 | +2.70 |
| total | 5.11 | 13.62 | +8.50 |
| real | 0.12 | 0.44 | +0.31 |

Rozmiary porownywalne: [1, 2, 3, 4, 5, 6], wagi gracza: 1:3, 2:3, 3:3, 4:2, 5:21, 6:4

### Rozmiar pop 2-4 (przed tura) (n gracz=11, n AI=1149)

Wartosci pre-pace w pp na ture; wagi = rozklad rozmiarow miast GRACZA (ten sam rozmiar). Roznica = AI - gracz.

| skladnik | gracz | AI | roznica AI-gracz (pp) |
|---|---|---|---|
| racje | 1.73 | 3.99 | +2.26 |
| maleMiasto | 3.64 | 3.64 | -0.00 |
| spichlerz | 0.00 | 0.27 | +0.27 |
| zdrowie | 0.00 | 0.02 | +0.02 |
| szczescie | 1.55 | 2.94 | +1.39 |
| cywilizacja | 3.00 | 2.15 | -0.85 |
| trudnoscGracza | 1.00 | 0.00 | -1.00 |
| zaopatrzenie | -1.00 | -0.65 | +0.35 |
| inne_order | 0.00 | -0.83 | -0.83 |
| paceDelta | 4.95 | 5.76 | +0.81 |
| total | 14.86 | 17.28 | +2.42 |
| real | 0.31 | 0.37 | +0.06 |

Rozmiary porownywalne: [1, 2, 3, 4], wagi gracza: 1:3, 2:3, 3:3, 4:2

### Rozmiar pop 5+ (przed tura) (n gracz=25, n AI=1064)

Wartosci pre-pace w pp na ture; wagi = rozklad rozmiarow miast GRACZA (ten sam rozmiar). Roznica = AI - gracz.

| skladnik | gracz | AI | roznica AI-gracz (pp) |
|---|---|---|---|
| racje | -3.36 | 2.43 | +5.79 |
| maleMiasto | 0.84 | 0.85 | +0.01 |
| spichlerz | 0.00 | 0.42 | +0.42 |
| zdrowie | 0.00 | 0.00 | +0.00 |
| szczescie | 0.00 | 2.72 | +2.72 |
| cywilizacja | 3.00 | 2.11 | -0.89 |
| trudnoscGracza | 1.00 | 0.00 | -1.00 |
| zaopatrzenie | -1.00 | -0.32 | +0.68 |
| inne_order | -0.12 | -0.20 | -0.08 |
| paceDelta | 0.47 | 4.00 | +3.54 |
| total | 0.82 | 12.00 | +11.18 |
| real | 0.04 | 0.46 | +0.42 |

Rozmiary porownywalne: [5, 6], wagi gracza: 5:21, 6:4

### Wzrost nominalny vs faktyczny (z uwzglednieniem bramki nakarmione) wg rozmiaru

| pop przed | gracz n | gracz nom% | gracz fed% | gracz faktyczny (obyw/ture x100/pop) | AI n | AI nom% | AI fed% | AI faktyczny |
|---|---|---|---|---|---|---|---|---|
| 1 | 3 | 20.00 | 100 | 20.00 | 548 | 19.21 | 100 | 19.21 |
| 2 | 3 | 15.75 | 100 | 15.75 | 266 | 17.87 | 100 | 17.87 |
| 3 | 3 | 12.00 | 100 | 12.00 | 185 | 16.77 | 100 | 16.59 |
| 4 | 2 | 10.12 | 100 | 10.13 | 150 | 14.28 | 100 | 12.27 |
| 5 | 21 | 0.93 | 100 | 0.93 | 151 | 12.11 | 100 | 9.08 |
| 6 | 4 | 0.28 | 100 | 0.28 | 139 | 11.43 | 100 | 8.41 |
| 7 | 0 | - | - | - | 127 | 13.02 | 100 | 7.80 |
| 8 | 0 | - | - | - | 166 | 12.17 | 100 | 4.87 |
| 9 | 0 | - | - | - | 333 | 9.24 | 100 | 0.89 |
| 10 | 0 | - | - | - | 147 | 10.27 | 100 | -1.02 |
| 11 | 0 | - | - | - | 1 | 20.25 | 100 | 20.25 |

### Odsetek miast-tur NIEDOKARMIONYCH (fed=false)

- gracz: 0 / 36 = 0.0%
- ai: 0 / 2213 = 0.0%

### Racja efektywna, zapas, koszt armii, zaopatrzenie, Spichlerz, irygacja (srednie, wg rozmiaru 2-4 / 5+)

| grupa | n | racja | produkcja miasta | koszt racji | zapas imperium (przed) | koszt armii (imperium) | brakujace surowce | % miast ze Spichlerzem | irygacja d<=2 | farmy d<=2 |
|---|---|---|---|---|---|---|---|---|---|---|
| gracz 2-4 | 11 | 1.91 | 18.5 | 18.5 | 2.1 | 0.0 | 1.00 | 0 | 0.00 | 0.00 |
| gracz 5+ | 25 | 0.84 | 32.8 | 17.4 | 4.8 | 15.4 | 1.00 | 0 | 0.00 | 0.00 |
| ai 2-4 | 1149 | 3.73 | 18.9 | 26.3 | 41.3 | 0.0 | 0.59 | 27 | 0.03 | 1.14 |
| ai 5+ | 1064 | 2.23 | 59.9 | 50.9 | 62.3 | 0.0 | 0.31 | 87 | 0.07 | 3.00 |

### Przebieg w czasie: nominalny wzrost% (pre-pace baza), racja, koszt armii

| tury | gracz n | gracz wzr% | gracz racja | gracz koszt armii | AI n | AI wzr% | AI racja | AI koszt armii |
|---|---|---|---|---|---|---|---|---|
| T5-10 | 6 | 17.88 | 2.17 | 0.0 | 78 | 14.01 | 1.97 | 0.0 |
| T11-15 | 5 | 11.25 | 1.60 | 0.0 | 65 | 11.13 | 1.78 | 0.0 |
| T16-20 | 5 | 1.20 | 0.90 | 12.8 | 65 | 9.70 | 1.89 | 0.0 |
| T21-30 | 10 | 0.75 | 0.80 | 16.0 | 695 | 14.64 | 2.91 | 0.0 |
| T31-40 | 10 | 0.71 | 0.85 | 16.0 | 1310 | 14.96 | 3.23 | 0.0 |
