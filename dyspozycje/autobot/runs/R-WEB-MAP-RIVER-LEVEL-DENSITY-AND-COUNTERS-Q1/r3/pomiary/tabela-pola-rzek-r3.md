# Pola rzek (riverHexes) — baza b8e312917 vs r3 (kod: ten commit)
Mało = bit-identyczne z bazą (md5 riverPaths, patrz mallo-md5-*.txt i test D5). Ziemia Normalnie bez zmian (osobna gałąź).
Dużo r3 = wartości r2 (gałąź „Dużo” nie zmieniona w r3).

| typ | rozmiar | ziarno | Mało (=baza) | Normalnie baza → r3 (zmiana) | N/M | Dużo baza → r3 | Dużo/Normalnie |
|---|---|---|---|---|---|---|---|
| kontynenty | 84x60 | 42 | 787 | 824 → 827 (+0,4%) | 1,051 | 821 → 882 | 1,067 |
| kontynenty | 84x60 | 7 | 741 | 836 → 861 (+3,0%) | 1,162 | 827 → 930 | 1,080 |
| kontynenty | 84x60 | 777 | 682 | 814 → 828 (+1,7%) | 1,214 | 796 → 856 | 1,034 |
| kontynenty | 168x120 | 42 | 2141 | 2396 → 2425 (+1,2%) | 1,133 | 2629 → 2735 | 1,128 |
| kontynenty | 168x120 | 7 | 2285 | 2303 → 2522 (+9,5%) | 1,104 | 2692 → 2806 | 1,113 |
| kontynenty | 168x120 | 777 | 2241 | 2433 → 2579 (+6,0%) | 1,151 | 2638 → 2751 | 1,067 |
| ziemia | 168x120 | 42 | 575 | 691 → 691 (0,0%) | 1,202 | 1014 → 1014 | 1,467 |
| ziemia | 168x120 | 7 | 582 | 675 → 675 (0,0%) | 1,160 | 998 → 998 | 1,479 |
| ziemia | 168x120 | 777 | 582 | 793 → 793 (0,0%) | 1,363 | 1086 → 1086 | 1,369 |
| wyspy | 168x120 | 42 | 2296 | 2518 → 2577 (+2,3%) | 1,122 | 2557 → 2977 | 1,155 |
| wyspy | 168x120 | 7 | 2197 | 2404 → 2584 (+7,5%) | 1,176 | 2552 → 3034 | 1,174 |
| wyspy | 168x120 | 777 | 2229 | 2502 → 2445 (**−2,3%**) | 1,097 | 2507 → 2943 | 1,204 |
| pangea | 168x120 | 42 | 1992 | 2203 → 2082 (**−5,5%**) | 1,045 | 2581 → 2581 | 1,240 |
| pangea | 168x120 | 7 | 2041 | 1979 → 2153 (+8,8%) | 1,055 | 2568 → 2597 | 1,206 |
| pangea | 168x120 | 777 | 1987 | 2189 → 2302 (+5,2%) | 1,159 | 2484 → 2506 | 1,089 |

Monotonia D1 (Mało < Normalnie < Dużo) — 15/15 map; margin D2 (≥ 1,03) — 15/15 (najmniejszy: Dużo/Normalnie Kontynenty 84x60 ziarno 777 = 1,034).

Czas generowania Pangea 168x120 Normalnie (z7), sekwencyjnie, jedna sesja: baza 47,7 s; r3 48,5 s; w parze naprzemiennej baza 49,6 s / 54,6 s, r3 54,1 s / 54,9 s (szum pomiaru ~±8%). Szacunek: +2…+10%, limit +15% — mieści się, ale z wąskim marginesem, pomiar NIE w pełni czysty.
