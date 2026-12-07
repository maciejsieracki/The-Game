# Rozbicie wzrostu miasta gracza vs AI, T5-T40, katalog B7123

Zrodlo: surowe zrzuty per miasto z rozszerzonego __growthAudit.dump (rozbicie WZROST% z silnika tury).

ziarno 7: snapshotow 40, done=True, miast gracza (ostatnia tura T40): 1, error=
ziarno 123: snapshotow 40, done=True, miast gracza (ostatnia tura T40): 1, error=

Liczba obserwacji: gracz=72, AI=8077

### Wszystkie rozmiary (ten sam rozmiar, wazone rozkladem gracza) (n gracz=72, n AI=8077)

Wartosci pre-pace w pp na ture; wagi = rozklad rozmiarow miast GRACZA (ten sam rozmiar). Roznica = AI - gracz.

| skladnik | gracz | AI | roznica AI-gracz (pp) |
|---|---|---|---|
| racje | -0.65 | 2.21 | +2.86 |
| maleMiasto | 2.99 | 2.99 | +0.00 |
| spichlerz | 0.00 | 0.38 | +0.38 |
| zdrowie | 0.00 | 0.00 | +0.00 |
| szczescie | 0.67 | 2.91 | +2.24 |
| cywilizacja | 3.00 | 2.19 | -0.81 |
| trudnoscGracza | 0.00 | 2.00 | +2.00 |
| zaopatrzenie | -2.11 | -0.54 | +1.57 |
| inne_order | -1.00 | -1.33 | -0.33 |
| paceDelta | 1.44 | 5.40 | +3.96 |
| total | 4.33 | 16.21 | +11.88 |
| real | 0.08 | 0.39 | +0.30 |

Rozmiary porownywalne: [1, 2, 3, 4, 5], wagi gracza: 1:11, 2:17, 3:20, 4:8, 5:16

### Rozmiar pop 2-4 (przed tura) (n gracz=56, n AI=3778)

Wartosci pre-pace w pp na ture; wagi = rozklad rozmiarow miast GRACZA (ten sam rozmiar). Roznica = AI - gracz.

| skladnik | gracz | AI | roznica AI-gracz (pp) |
|---|---|---|---|
| racje | -0.27 | 2.16 | +2.43 |
| maleMiasto | 3.55 | 3.55 | -0.00 |
| spichlerz | 0.00 | 0.28 | +0.28 |
| zdrowie | 0.00 | 0.00 | +0.00 |
| szczescie | 0.86 | 3.08 | +2.22 |
| cywilizacja | 3.00 | 2.19 | -0.81 |
| trudnoscGracza | 0.00 | 2.00 | +2.00 |
| zaopatrzenie | -2.29 | -0.57 | +1.72 |
| inne_order | -1.24 | -1.32 | -0.08 |
| paceDelta | 1.81 | 5.69 | +3.88 |
| total | 5.43 | 17.06 | +11.63 |
| real | 0.10 | 0.34 | +0.24 |

Rozmiary porownywalne: [1, 2, 3, 4], wagi gracza: 1:11, 2:17, 3:20, 4:8

### Rozmiar pop 5+ (przed tura) (n gracz=16, n AI=4299)

Wartosci pre-pace w pp na ture; wagi = rozklad rozmiarow miast GRACZA (ten sam rozmiar). Roznica = AI - gracz.

| skladnik | gracz | AI | roznica AI-gracz (pp) |
|---|---|---|---|
| racje | -2.00 | 2.38 | +4.38 |
| maleMiasto | 1.00 | 1.02 | +0.02 |
| spichlerz | 0.00 | 0.73 | +0.73 |
| zdrowie | 0.00 | 0.00 | +0.00 |
| szczescie | 0.00 | 2.32 | +2.32 |
| cywilizacja | 3.00 | 2.20 | -0.80 |
| trudnoscGracza | 0.00 | 2.00 | +2.00 |
| zaopatrzenie | -1.50 | -0.45 | +1.05 |
| inne_order | -0.17 | -1.37 | -1.19 |
| paceDelta | 0.16 | 4.42 | +4.26 |
| total | 0.49 | 13.26 | +12.77 |
| real | 0.02 | 0.56 | +0.53 |

Rozmiary porownywalne: [5], wagi gracza: 5:16

### Wzrost nominalny vs faktyczny (z uwzglednieniem bramki nakarmione) wg rozmiaru

| pop przed | gracz n | gracz nom% | gracz fed% | gracz faktyczny (obyw/ture x100/pop) | AI n | AI nom% | AI fed% | AI faktyczny |
|---|---|---|---|---|---|---|---|---|
| 1 | 11 | 11.65 | 100 | 11.65 | 1355 | 18.01 | 100 | 18.11 |
| 2 | 17 | 6.39 | 100 | 6.39 | 1071 | 17.34 | 100 | 14.91 |
| 3 | 20 | 2.19 | 100 | 2.19 | 796 | 16.82 | 100 | 12.80 |
| 4 | 8 | 2.93 | 100 | 2.92 | 556 | 15.74 | 100 | 12.99 |
| 5 | 16 | 0.49 | 100 | 0.49 | 503 | 13.26 | 100 | 11.13 |
| 6 | 0 | - | - | - | 478 | 12.87 | 100 | 9.46 |
| 7 | 0 | - | - | - | 596 | 12.72 | 100 | 5.84 |
| 8 | 0 | - | - | - | 777 | 11.79 | 100 | 3.54 |
| 9 | 0 | - | - | - | 1278 | 11.34 | 100 | 0.55 |
| 10 | 0 | - | - | - | 568 | 12.08 | 100 | 0.15 |
| 11 | 0 | - | - | - | 72 | 11.56 | 100 | 0.63 |
| 12 | 0 | - | - | - | 23 | 10.96 | 100 | 0.00 |

### Odsetek miast-tur NIEDOKARMIONYCH (fed=false)

- gracz: 0 / 72 = 0.0%
- ai: 0 / 8077 = 0.0%

### Racja efektywna, zapas, koszt armii, zaopatrzenie, Spichlerz, irygacja (srednie, wg rozmiaru 2-4 / 5+)

| grupa | n | racja | produkcja miasta | koszt racji | zapas imperium (przed) | koszt armii (imperium) | brakujace surowce | % miast ze Spichlerzem | irygacja d<=2 | farmy d<=2 |
|---|---|---|---|---|---|---|---|---|---|---|
| gracz 2-4 | 56 | 1.52 | 19.9 | 12.9 | 25.3 | 4.6 | 2.29 | 0 | 0.00 | 0.00 |
| gracz 5+ | 16 | 1.00 | 31.0 | 20.0 | 73.5 | 8.0 | 1.50 | 0 | 0.00 | 0.00 |
| ai 2-4 | 3778 | 2.41 | 17.9 | 19.0 | 84.3 | 0.0 | 0.57 | 30 | 0.04 | 0.51 |
| ai 5+ | 4299 | 1.96 | 62.7 | 45.3 | 600.2 | 0.0 | 0.54 | 94 | 0.65 | 1.89 |

### Przebieg w czasie: nominalny wzrost% (pre-pace baza), racja, koszt armii

| tury | gracz n | gracz wzr% | gracz racja | gracz koszt armii | AI n | AI wzr% | AI racja | AI koszt armii |
|---|---|---|---|---|---|---|---|---|
| T5-10 | 12 | 12.69 | 2.58 | 0.0 | 430 | 17.05 | 2.18 | 0.0 |
| T11-15 | 10 | 7.52 | 1.85 | 0.0 | 837 | 17.64 | 2.03 | 0.0 |
| T16-20 | 10 | 3.56 | 1.15 | 6.4 | 1186 | 17.46 | 2.15 | 0.0 |
| T21-30 | 20 | 1.85 | 1.00 | 8.0 | 2750 | 14.45 | 2.35 | 0.0 |
| T31-40 | 20 | 0.59 | 1.00 | 8.0 | 2874 | 12.05 | 2.05 | 0.0 |
