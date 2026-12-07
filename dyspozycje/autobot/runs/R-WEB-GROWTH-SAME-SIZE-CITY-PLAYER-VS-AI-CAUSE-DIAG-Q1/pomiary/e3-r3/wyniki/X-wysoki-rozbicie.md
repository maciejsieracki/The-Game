# Rozbicie wzrostu miasta gracza vs AI, T5-T40, katalog out-ext

Zrodlo: surowe zrzuty per miasto z rozszerzonego __growthAudit.dump (rozbicie WZROST% z silnika tury).

ziarno 42: snapshotow 22, done=False, miast gracza (ostatnia tura T22): 1, error=Error: tura nie przechodzi: {"ms":2366.699999999255,"turn0":22,"turn1":22}
    at main (/tmp/claude-
ziarno 7: snapshotow 40, done=True, miast gracza (ostatnia tura T40): 1, error=
ziarno 123: snapshotow 22, done=False, miast gracza (ostatnia tura T22): 1, error=Error: tura nie przechodzi: {"ms":2500.39999999851,"turn0":22,"turn1":22}
    at main (/tmp/claude-0
ziarno 4242: snapshotow 18, done=False, miast gracza (ostatnia tura T18): 1, error=Error: tura nie przechodzi: {"ms":2316.099999997765,"turn0":18,"turn1":18}
    at main (/tmp/claude-

Liczba obserwacji: gracz=86, AI=2863

### Wszystkie rozmiary (ten sam rozmiar, wazone rozkladem gracza) (n gracz=86, n AI=2863)

Wartosci pre-pace w pp na ture; wagi = rozklad rozmiarow miast GRACZA (ten sam rozmiar). Roznica = AI - gracz.

| skladnik | gracz | AI | roznica AI-gracz (pp) |
|---|---|---|---|
| racje | -2.17 | 2.88 | +5.04 |
| maleMiasto | 2.94 | 2.94 | +0.00 |
| spichlerz | 0.00 | 0.21 | +0.21 |
| zdrowie | 0.00 | 0.01 | +0.01 |
| szczescie | 0.66 | 2.79 | +2.12 |
| cywilizacja | 3.00 | 2.16 | -0.84 |
| trudnoscGracza | 1.00 | 0.00 | -1.00 |
| zaopatrzenie | -1.84 | -0.92 | +0.92 |
| inne_order | 0.08 | -0.48 | -0.56 |
| paceDelta | 2.19 | 4.80 | +2.61 |
| total | 5.87 | 14.39 | +8.52 |
| real | 0.09 | 0.36 | +0.27 |

Rozmiary porownywalne: [1, 2, 3, 4, 5], wagi gracza: 1:15, 2:16, 3:28, 4:3, 5:24

### Rozmiar pop 2-4 (przed tura) (n gracz=62, n AI=1712)

Wartosci pre-pace w pp na ture; wagi = rozklad rozmiarow miast GRACZA (ten sam rozmiar). Roznica = AI - gracz.

| skladnik | gracz | AI | roznica AI-gracz (pp) |
|---|---|---|---|
| racje | -0.69 | 3.20 | +3.89 |
| maleMiasto | 3.69 | 3.69 | -0.00 |
| spichlerz | 0.00 | 0.18 | +0.18 |
| zdrowie | 0.00 | 0.01 | +0.01 |
| szczescie | 0.92 | 2.79 | +1.88 |
| cywilizacja | 3.00 | 2.18 | -0.82 |
| trudnoscGracza | 1.00 | 0.00 | -1.00 |
| zaopatrzenie | -2.16 | -1.10 | +1.06 |
| inne_order | -0.08 | -0.60 | -0.52 |
| paceDelta | 3.04 | 5.18 | +2.14 |
| total | 8.72 | 15.53 | +6.81 |
| real | 0.16 | 0.34 | +0.18 |

Rozmiary porownywalne: [1, 2, 3, 4], wagi gracza: 1:15, 2:16, 3:28, 4:3

### Rozmiar pop 5+ (przed tura) (n gracz=24, n AI=1151)

Wartosci pre-pace w pp na ture; wagi = rozklad rozmiarow miast GRACZA (ten sam rozmiar). Roznica = AI - gracz.

| skladnik | gracz | AI | roznica AI-gracz (pp) |
|---|---|---|---|
| racje | -6.00 | 2.02 | +8.02 |
| maleMiasto | 1.00 | 1.00 | +0.00 |
| spichlerz | 0.00 | 0.32 | +0.32 |
| zdrowie | 0.00 | 0.00 | +0.00 |
| szczescie | 0.00 | 2.76 | +2.76 |
| cywilizacja | 3.00 | 2.13 | -0.87 |
| trudnoscGracza | 1.00 | 0.00 | -1.00 |
| zaopatrzenie | -1.00 | -0.45 | +0.55 |
| inne_order | 0.50 | -0.17 | -0.67 |
| paceDelta | 0.00 | 3.81 | +3.81 |
| total | -1.50 | 11.42 | +12.92 |
| real | -0.07 | 0.43 | +0.50 |

Rozmiary porownywalne: [5], wagi gracza: 5:24

### Wzrost nominalny vs faktyczny (z uwzglednieniem bramki nakarmione) wg rozmiaru

| pop przed | gracz n | gracz nom% | gracz fed% | gracz faktyczny (obyw/ture x100/pop) | AI n | AI nom% | AI fed% | AI faktyczny |
|---|---|---|---|---|---|---|---|---|
| 1 | 15 | 16.30 | 100 | 16.30 | 725 | 17.96 | 100 | 17.96 |
| 2 | 16 | 11.86 | 100 | 11.86 | 435 | 15.63 | 100 | 15.63 |
| 3 | 28 | 2.84 | 100 | 2.84 | 304 | 14.50 | 100 | 14.39 |
| 4 | 3 | 9.00 | 100 | 9.00 | 248 | 12.49 | 100 | 10.74 |
| 5 | 24 | -1.50 | 100 | -1.50 | 203 | 11.42 | 100 | 8.55 |
| 6 | 0 | - | - | - | 163 | 10.98 | 100 | 8.03 |
| 7 | 0 | - | - | - | 135 | 12.79 | 100 | 7.53 |
| 8 | 0 | - | - | - | 167 | 12.20 | 100 | 4.93 |
| 9 | 0 | - | - | - | 335 | 9.25 | 100 | 0.88 |
| 10 | 0 | - | - | - | 147 | 10.27 | 100 | -1.02 |
| 11 | 0 | - | - | - | 1 | 20.25 | 100 | 20.25 |

### Odsetek miast-tur NIEDOKARMIONYCH (fed=false)

- gracz: 0 / 86 = 0.0%
- ai: 0 / 2863 = 0.0%

### Racja efektywna, zapas, koszt armii, zaopatrzenie, Spichlerz, irygacja (srednie, wg rozmiaru 2-4 / 5+)

| grupa | n | racja | produkcja miasta | koszt racji | zapas imperium (przed) | koszt armii (imperium) | brakujace surowce | % miast ze Spichlerzem | irygacja d<=2 | farmy d<=2 |
|---|---|---|---|---|---|---|---|---|---|---|
| gracz 2-4 | 62 | 1.53 | 17.8 | 12.8 | 8.4 | 3.6 | 2.16 | 0 | 0.00 | 0.00 |
| gracz 5+ | 24 | 0.50 | 32.0 | 10.0 | 99.0 | 16.0 | 1.00 | 0 | 0.00 | 0.00 |
| ai 2-4 | 1712 | 3.19 | 18.7 | 23.5 | 28.3 | 0.0 | 1.03 | 18 | 0.02 | 0.91 |
| ai 5+ | 1151 | 2.20 | 58.8 | 50.0 | 58.2 | 0.0 | 0.35 | 82 | 0.06 | 2.93 |

### Przebieg w czasie: nominalny wzrost% (pre-pace baza), racja, koszt armii

| tury | gracz n | gracz wzr% | gracz racja | gracz koszt armii | AI n | AI wzr% | AI racja | AI koszt armii |
|---|---|---|---|---|---|---|---|---|
| T5-10 | 24 | 14.91 | 2.08 | 0.0 | 312 | 13.97 | 2.20 | 0.0 |
| T11-15 | 20 | 8.91 | 1.62 | 0.0 | 260 | 11.46 | 1.93 | 0.0 |
| T16-20 | 18 | 0.27 | 0.69 | 12.4 | 234 | 9.78 | 1.93 | 0.0 |
| T21-30 | 14 | -1.50 | 0.50 | 16.0 | 747 | 14.19 | 2.83 | 0.0 |
| T31-40 | 10 | -1.50 | 0.50 | 16.0 | 1310 | 14.96 | 3.23 | 0.0 |
