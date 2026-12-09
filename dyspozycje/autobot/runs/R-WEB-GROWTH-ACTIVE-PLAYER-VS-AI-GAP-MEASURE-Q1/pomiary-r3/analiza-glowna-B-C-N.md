# Luka wzrostu AI - gracz (pp/ture przed tempem), T5-T40, ten sam rozmiar miasta (wagi = rozklad rozmiarow miast gracza)

- seria B: ziarna ['123', '42', '4242', '7']; obserwacji gracz 144, AI 16053
- seria C: ziarna ['123', '42', '4242', '7']; obserwacji gracz 358, AI 15907
- seria N: ziarna ['123', '7']; obserwacji gracz 186, AI 3897

## Tabela luk: laczna luka total (pp/ture), mediana i srednia z par, rozstep ziaren

| seria | zbior | n par (gracz) | n AI | luka total (srednia wazona) | srednia z par | mediana z par | per ziarno (n gracz) | min-max ziaren | luka realna pop/ture |
|---|---|---|---|---|---|---|---|---|---|
| B | wszystkie | 144 | 16053 | +12.93 | +12.93 | +13.99 | 123: +13.28 (n 36); 42: +13.90 (n 36); 4242: +14.18 (n 36); 7: +10.73 (n 36) | +10.73 .. +14.18 | +0.294 |
| B | pop 2-4 | 128 | 7410 | +12.94 | +12.94 | +14.63 | 123: +13.28 (n 36); 42: +13.90 (n 36); 4242: +14.18 (n 36); 7: +8.51 (n 20) | +8.51 .. +14.18 | +0.265 |
| B | pop 5+ | 16 | 8643 | +12.87 | +12.87 | +12.87 | 123: - (n 0); 42: - (n 0); 4242: - (n 0); 7: +13.49 (n 16) | +13.49 .. +13.49 | +0.532 |
| C | wszystkie | 358 | 15907 | +8.25 | +8.25 | +8.14 | 123: +7.31 (n 89); 42: +9.11 (n 90); 4242: +9.57 (n 89); 7: +7.13 (n 90) | +7.13 .. +9.57 | +0.169 |
| C | pop 2-4 | 322 | 7345 | +8.16 | +8.16 | +8.04 | 123: +7.45 (n 78); 42: +9.10 (n 86); 4242: +9.57 (n 89); 7: +6.03 (n 69) | +6.03 .. +9.57 | +0.145 |
| C | pop 5+ | 36 | 8562 | +9.05 | +9.05 | +9.33 | 123: +6.35 (n 11); 42: +9.33 (n 4); 4242: - (n 0); 7: +10.73 (n 21) | +6.35 .. +10.73 | +0.385 |
| N | wszystkie | 186 | 3897 | +5.74 | +5.74 | +4.92 | 123: +6.25 (n 91); 7: +5.07 (n 95) | +5.07 .. +6.25 | +0.085 |
| N | pop 2-4 | 108 | 1807 | +5.24 | +5.24 | +4.44 | 123: +7.34 (n 64); 7: +2.20 (n 44) | +2.20 .. +7.34 | +0.112 |
| N | pop 5+ | 78 | 2090 | +6.43 | +6.43 | +6.10 | 123: +3.45 (n 27); 7: +7.60 (n 51) | +3.45 .. +7.60 | +0.046 |

## Skladniki luki (srednia wazona, AI - gracz, pp/ture), wszystkie rozmiary

| skladnik | B | C | N |
|---|---|---|---|
| racje | +3.76 | +1.13 | +1.13 |
| maleMiasto | +0.00 | -0.02 | -0.02 |
| spichlerz | +0.34 | -0.25 | -0.22 |
| zdrowie | +0.00 | +0.00 | -0.35 |
| szczescie | +2.27 | +1.31 | +1.52 |
| cywilizacja | -0.82 | -0.81 | -0.79 |
| trudnoscGracza | +2.00 | +2.00 | +0.00 |
| zaopatrzenie | +1.54 | +1.35 | +1.67 |
| inne | -0.47 | +0.80 | +0.88 |
| pace | +4.31 | +2.74 | +1.91 |
| total | +12.93 | +8.25 | +5.74 |
| real | +0.294 | +0.169 | +0.085 |

## Srednie surowe gracz vs AI (wszystkie obserwacje T5-T40): kultura miasta, szczescie, koszt armii imperium, zapas imperium

| seria | rodzaj | n | kultura | szczescie | koszt armii (imperium) | zapas imperium | odsetek niedokarmionych |
|---|---|---|---|---|---|---|---|
| B | gracz | 144 | +0.0 | +12.8 | +5.3 | +29.0 | 0.0% |
| B | ai | 16053 | +27.1 | +36.5 | +0.0 | +322.4 | 0.0% |
| C | gracz | 358 | +7.1 | +21.6 | +5.8 | +4.7 | 0.0% |
| C | ai | 15907 | +27.0 | +36.3 | +0.0 | +347.2 | 0.0% |
| N | gracz | 186 | +11.1 | +18.2 | +2.6 | +8.8 | 0.0% |
| N | ai | 3897 | +49.3 | +35.2 | +0.0 | +144.3 | 0.0% |

## Rozklad rozmiarow miast gracza (pop przed tura)

- B: 1:24, 2:37, 3:59, 4:8, 5:16
- C: 1:162, 2:80, 3:43, 4:37, 5:23, 6:13
- N: 1:51, 2:30, 3:15, 4:12, 5:11, 6:18, 7:16, 8:8, 9:7, 10:7, 11:5, 12:2, 13:3, 14:1
