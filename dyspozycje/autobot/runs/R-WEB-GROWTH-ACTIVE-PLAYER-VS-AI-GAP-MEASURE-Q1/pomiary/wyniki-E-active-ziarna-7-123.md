# Rozbicie wzrostu miasta gracza vs AI, T5-T40, katalog out-E2

Zrodlo: surowe zrzuty per miasto z rozszerzonego __growthAudit.dump (rozbicie WZROST% z silnika tury).

ziarno 42: snapshotow 7, done=False, miast gracza (ostatnia tura T7): 3, error=Error: tura nie przechodzi: {"ms":2068.899999999907,"turn0":7,"turn1":7}
    at main (/tmp/claude-0/
ziarno 7: snapshotow 40, done=True, miast gracza (ostatnia tura T40): 3, error=
ziarno 123: snapshotow 40, done=True, miast gracza (ostatnia tura T40): 3, error=
ziarno 4242: snapshotow 3, done=False, miast gracza (ostatnia tura T3): 3, error=Error: tura nie przechodzi: {"ms":2324.600000000093,"turn0":3,"turn1":3}
    at main (/tmp/claude-0/

Liczba obserwacji: gracz=225, AI=8138

### Wszystkie rozmiary (ten sam rozmiar, wazone rozkladem gracza) (n gracz=225, n AI=8138)

Wartosci pre-pace w pp na ture; wagi = rozklad rozmiarow miast GRACZA (ten sam rozmiar). Roznica = AI - gracz.

| skladnik | gracz | AI | roznica AI-gracz (pp) |
|---|---|---|---|
| racje | 0.85 | 0.32 | -0.53 |
| maleMiasto | 0.16 | 0.18 | +0.03 |
| spichlerz | 0.99 | 0.94 | -0.05 |
| zdrowie | 0.00 | 0.00 | +0.00 |
| szczescie | 0.60 | 3.31 | +2.71 |
| cywilizacja | 3.00 | 2.34 | -0.66 |
| trudnoscGracza | 0.00 | 2.00 | +2.00 |
| zaopatrzenie | -1.75 | -0.52 | +1.23 |
| inne_order | -1.35 | -0.74 | +0.61 |
| paceDelta | 1.25 | 3.92 | +2.67 |
| total | 3.75 | 11.77 | +8.02 |
| real | 0.10 | 0.09 | -0.02 |

Rozmiary porownywalne: [2, 3, 5, 6, 7, 8, 9, 10, 11, 12], wagi gracza: 2:6, 3:3, 5:8, 6:5, 7:5, 8:12, 9:28, 10:143, 11:9, 12:6

### Rozmiar pop 2-4 (przed tura) (n gracz=9, n AI=3847)

Wartosci pre-pace w pp na ture; wagi = rozklad rozmiarow miast GRACZA (ten sam rozmiar). Roznica = AI - gracz.

| skladnik | gracz | AI | roznica AI-gracz (pp) |
|---|---|---|---|
| racje | 3.22 | 2.10 | -1.12 |
| maleMiasto | 3.00 | 3.67 | +0.67 |
| spichlerz | 1.00 | 0.24 | -0.76 |
| zdrowie | 0.00 | 0.00 | +0.00 |
| szczescie | 1.11 | 3.11 | +2.00 |
| cywilizacja | 3.00 | 2.19 | -0.81 |
| trudnoscGracza | 0.00 | 2.00 | +2.00 |
| zaopatrzenie | -2.89 | -0.61 | +2.28 |
| inne_order | -2.96 | -1.26 | +1.70 |
| paceDelta | 2.74 | 5.72 | +2.98 |
| total | 8.23 | 17.17 | +8.94 |
| real | 0.90 | 0.32 | -0.58 |

Rozmiary porownywalne: [2, 3], wagi gracza: 2:6, 3:3

### Rozmiar pop 5+ (przed tura) (n gracz=216, n AI=4291)

Wartosci pre-pace w pp na ture; wagi = rozklad rozmiarow miast GRACZA (ten sam rozmiar). Roznica = AI - gracz.

| skladnik | gracz | AI | roznica AI-gracz (pp) |
|---|---|---|---|
| racje | 0.75 | 0.25 | -0.50 |
| maleMiasto | 0.04 | 0.04 | +0.00 |
| spichlerz | 0.99 | 0.97 | -0.02 |
| zdrowie | 0.00 | 0.00 | +0.00 |
| szczescie | 0.58 | 3.32 | +2.74 |
| cywilizacja | 3.00 | 2.35 | -0.65 |
| trudnoscGracza | 0.00 | 2.00 | +2.00 |
| zaopatrzenie | -1.70 | -0.51 | +1.19 |
| inne_order | -1.28 | -0.71 | +0.56 |
| paceDelta | 1.19 | 3.85 | +2.66 |
| total | 3.56 | 11.54 | +7.98 |
| real | 0.07 | 0.08 | +0.01 |

Rozmiary porownywalne: [5, 6, 7, 8, 9, 10, 11, 12], wagi gracza: 5:8, 6:5, 7:5, 8:12, 9:28, 10:143, 11:9, 12:6

### Wzrost nominalny vs faktyczny (z uwzglednieniem bramki nakarmione) wg rozmiaru

| pop przed | gracz n | gracz nom% | gracz fed% | gracz faktyczny (obyw/ture x100/pop) | AI n | AI nom% | AI fed% | AI faktyczny |
|---|---|---|---|---|---|---|---|---|
| 1 | 0 | - | - | - | 1425 | 17.94 | 100 | 17.94 |
| 2 | 6 | 8.94 | 100 | 35.97 | 1065 | 17.37 | 100 | 14.93 |
| 3 | 3 | 6.83 | 100 | 42.43 | 801 | 16.79 | 100 | 12.58 |
| 4 | 0 | - | - | - | 556 | 15.70 | 100 | 12.88 |
| 5 | 8 | 5.06 | 100 | 5.06 | 496 | 13.34 | 100 | 11.41 |
| 6 | 5 | 6.34 | 100 | 6.34 | 504 | 12.59 | 100 | 8.83 |
| 7 | 5 | 5.75 | 100 | 5.75 | 555 | 12.64 | 100 | 6.35 |
| 8 | 12 | 4.88 | 100 | 2.70 | 794 | 11.42 | 100 | 3.38 |
| 9 | 28 | 4.09 | 100 | 3.95 | 1284 | 11.18 | 100 | 0.58 |
| 10 | 143 | 3.09 | 100 | -0.25 | 566 | 11.50 | 100 | 0.02 |
| 11 | 9 | 3.68 | 100 | 0.00 | 45 | 11.18 | 100 | 1.41 |
| 12 | 6 | 3.41 | 100 | 0.00 | 31 | 10.80 | 100 | 1.08 |

### Odsetek miast-tur NIEDOKARMIONYCH (fed=false)

- gracz: 0 / 225 = 0.0%
- ai: 0 / 8138 = 0.0%

### Racja efektywna, zapas, koszt armii, zaopatrzenie, Spichlerz, irygacja (srednie, wg rozmiaru 2-4 / 5+)

| grupa | n | racja | produkcja miasta | koszt racji | zapas imperium (przed) | koszt armii (imperium) | brakujace surowce | % miast ze Spichlerzem | irygacja d<=2 | farmy d<=2 |
|---|---|---|---|---|---|---|---|---|---|---|
| gracz 2-4 | 9 | 2.78 | 20.4 | 19.8 | 10.7 | 0.0 | 2.89 | 100 | 0.00 | 0.00 |
| gracz 5+ | 216 | 1.82 | 59.7 | 50.7 | 68.5 | 21.3 | 1.70 | 100 | 0.00 | 0.00 |
| ai 2-4 | 3847 | 2.42 | 17.7 | 18.8 | 93.0 | 0.0 | 0.59 | 29 | 0.05 | 0.49 |
| ai 5+ | 4291 | 1.98 | 63.3 | 45.8 | 615.5 | 0.0 | 0.55 | 94 | 0.67 | 1.93 |

### Przebieg w czasie: nominalny wzrost% (pre-pace baza), racja, koszt armii

| tury | gracz n | gracz wzr% | gracz racja | gracz koszt armii | AI n | AI wzr% | AI racja | AI koszt armii |
|---|---|---|---|---|---|---|---|---|
| T5-10 | 45 | 4.36 | 2.39 | 0.0 | 508 | 17.05 | 2.20 | 0.0 |
| T11-15 | 30 | 3.58 | 2.45 | 0.0 | 836 | 17.61 | 2.03 | 0.0 |
| T16-20 | 30 | 3.51 | 1.85 | 25.6 | 1185 | 17.53 | 2.15 | 0.0 |
| T21-30 | 60 | 3.43 | 1.48 | 32.0 | 2740 | 14.30 | 2.35 | 0.0 |
| T31-40 | 60 | 3.82 | 1.55 | 32.0 | 2869 | 11.80 | 2.09 | 0.0 |
