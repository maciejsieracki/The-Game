# Luka wzrostu AI - gracz (pp/ture przed tempem), T5-T40, ten sam rozmiar miasta (wagi = rozklad rozmiarow miast gracza)

- seria B: ziarna ['123', '42', '4242', '7']; obserwacji gracz 144, AI 16053
- seria L: ziarna ['123', '4242', '7']; obserwacji gracz 271, AI 12059

## Tabela luk: laczna luka total (pp/ture), mediana i srednia z par, rozstep ziaren

| seria | zbior | n par (gracz) | n AI | luka total (srednia wazona) | srednia z par | mediana z par | per ziarno (n gracz) | min-max ziaren | luka realna pop/ture |
|---|---|---|---|---|---|---|---|---|---|
| B | wszystkie | 144 | 16053 | +12.93 | +12.93 | +13.99 | 123: +13.28 (n 36); 42: +13.90 (n 36); 4242: +14.18 (n 36); 7: +10.73 (n 36) | +10.73 .. +14.18 | +0.294 |
| B | pop 2-4 | 128 | 7410 | +12.94 | +12.94 | +14.63 | 123: +13.28 (n 36); 42: +13.90 (n 36); 4242: +14.18 (n 36); 7: +8.51 (n 20) | +8.51 .. +14.18 | +0.265 |
| B | pop 5+ | 16 | 8643 | +12.87 | +12.87 | +12.87 | 123: - (n 0); 42: - (n 0); 4242: - (n 0); 7: +13.49 (n 16) | +13.49 .. +13.49 | +0.532 |
| L | wszystkie | 271 | 12059 | +8.99 | +8.99 | +9.45 | 123: +8.92 (n 89); 4242: +9.57 (n 89); 7: +8.48 (n 93) | +8.48 .. +9.57 | +0.170 |
| L | pop 2-4 | 260 | 5617 | +8.97 | +8.97 | +9.45 | 123: +8.89 (n 85); 4242: +9.57 (n 89); 7: +8.42 (n 86) | +8.42 .. +9.57 | +0.163 |
| L | pop 5+ | 11 | 6442 | +9.39 | +9.39 | +9.30 | 123: +9.55 (n 4); 4242: - (n 0); 7: +9.25 (n 7) | +9.25 .. +9.55 | +0.356 |

## Skladniki luki (srednia wazona, AI - gracz, pp/ture), wszystkie rozmiary

| skladnik | B | L |
|---|---|---|
| racje | +3.76 | +2.10 |
| maleMiasto | +0.00 | -0.02 |
| spichlerz | +0.34 | +0.18 |
| zdrowie | +0.00 | +0.00 |
| szczescie | +2.27 | +1.03 |
| cywilizacja | -0.82 | -0.81 |
| trudnoscGracza | +2.00 | +2.00 |
| zaopatrzenie | +1.54 | +0.97 |
| inne | -0.47 | +0.55 |
| pace | +4.31 | +2.99 |
| total | +12.93 | +8.99 |
| real | +0.294 | +0.170 |

## Srednie surowe gracz vs AI (wszystkie obserwacje T5-T40): kultura miasta, szczescie, koszt armii imperium, zapas imperium

| seria | rodzaj | n | kultura | szczescie | koszt armii (imperium) | zapas imperium | odsetek niedokarmionych |
|---|---|---|---|---|---|---|---|
| B | gracz | 144 | +0.0 | +12.8 | +5.3 | +29.0 | 0.0% |
| B | ai | 16053 | +27.1 | +36.5 | +0.0 | +322.4 | 0.0% |
| L | gracz | 271 | +9.6 | +24.3 | +5.5 | +5.0 | 0.0% |
| L | ai | 12059 | +26.5 | +36.1 | +0.0 | +362.1 | 0.0% |

## Rozklad rozmiarow miast gracza (pop przed tura)

- B: 1:24, 2:37, 3:59, 4:8, 5:16
- L: 1:121, 2:75, 3:42, 4:22, 5:11
