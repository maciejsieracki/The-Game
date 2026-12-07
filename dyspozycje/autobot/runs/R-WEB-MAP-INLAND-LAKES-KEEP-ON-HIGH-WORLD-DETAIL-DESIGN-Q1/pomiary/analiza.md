## Mapa: rec (usuwanie jezior dziś) vs nodel (bez usuwania)
| mapa | ms rec | ms nodel | load rec | load nodel | woda rec | woda nodel | lądu rec | lądu nodel | heksy z dostępem do wody (rec) | (nodel) | jeziora nodel | rzeki rec | rzeki nodel |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| kontynenty:1 | 57400 | 61263 | 10.83 | 11.38 | 14112 | 14113 | 6048 | 6047 | 3978 | 3966 | 0 | 747 | 672 |
| kontynenty:2 | 44902 | 43970 | 10.51 | 10.08 | 14114 | 14114 | 6046 | 6046 | 4011 | 4011 | 0 | 702 | 702 |
| kontynenty:3 | 55259 | 53910 | 10.2 | 10.61 | 14112 | 14112 | 6048 | 6048 | 4024 | 4026 | 0 | 696 | 646 |
| kontynenty:4 | 37422 | 34927 | 11.91 | 11.82 | 14112 | 14112 | 6048 | 6048 | 3887 | 4076 | 0 | 672 | 643 |
| kontynenty:5 | 35466 | 44170 | 10.8 | 8.94 | 14114 | 14115 | 6046 | 6045 | 3944 | 3803 | 0 | 715 | 696 |
| kontynenty:6 | 35305 | 51063 | 7.88 | 8.16 | 14112 | 14112 | 6048 | 6048 | 3869 | 3976 | 0 | 678 | 636 |
| pangea:1 | 115898 | 120029 | 9.14 | 7.1 | 8159 | 8159 | 12001 | 12001 | 3723 | 3723 | 0 | 365 | 365 |

## Składowe jezior usuwane dziś (rec), per mapa
| mapa | składowych | heksów razem | 1 heks | 2 heksy | 3–5 | 6–20 | 21–100 | >100 | dotyka rzeki |
|---|---|---|---|---|---|---|---|---|---|
| kontynenty:1 | 1 | 14 | 0 | 0 | 0 | 1 | 0 | 0 | 0 |
| kontynenty:2 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| kontynenty:3 | 3 | 110 | 0 | 0 | 1 | 1 | 0 | 1 | 0 |
| kontynenty:4 | 1 | 50 | 0 | 0 | 0 | 0 | 1 | 0 | 0 |
| kontynenty:5 | 1 | 14 | 0 | 0 | 0 | 1 | 0 | 0 | 0 |
| kontynenty:6 | 1 | 13 | 0 | 0 | 0 | 1 | 0 | 0 | 0 |
| pangea:1 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |

## Reguły zostawiania (heksy wody zostają jeziorem zamiast lądu) — suma po 7 mapach
| reguła | jezior zostaje (suma 7 map) | heksów wody zostaje | średnio jezior/mapę | średnio heksów/mapę |
|---|---|---|---|---|
| R0 dziś: usuń wszystko | 0 | 0 | 0.0 | 0.0 |
| R1 zostaw ≥3 heksy | 7 | 201 | 1.0 | 28.7 |
| R2 zostaw ≥6 heksów | 6 | 198 | 0.9 | 28.3 |
| R3 zostaw ≥6 i nie przy rzece | 6 | 198 | 0.9 | 28.3 |
| R4 zostaw ≥3 i nie przy rzece | 7 | 201 | 1.0 | 28.7 |
| R5 zostaw ≥21 heksów | 2 | 151 | 0.3 | 21.6 |
| R6 zostaw nie przy rzece (dowolny rozmiar) | 7 | 201 | 1.0 | 28.7 |

Mapy: kontynenty:1, kontynenty:2, kontynenty:3, kontynenty:4, kontynenty:5, kontynenty:6, pangea:1

## Wszystkie składowe (rec): mapa, etap wywołania, rozmiar, dotyka rzeki
```
kontynenty:1 etap=8 n=14 riv=false
kontynenty:3 etap=7 n=101 riv=false
kontynenty:3 etap=8 n=3 riv=false
kontynenty:3 etap=8 n=6 riv=false
kontynenty:4 etap=8 n=50 riv=false
kontynenty:5 etap=8 n=14 riv=false
kontynenty:6 etap=8 n=13 riv=false
```
