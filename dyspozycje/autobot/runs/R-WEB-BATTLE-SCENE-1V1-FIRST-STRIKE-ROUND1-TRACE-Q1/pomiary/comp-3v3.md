# Sklady poza 1 na 1 (scena, tryb losowy, ziarna 1-8, obie orientacje)

Zrodlo: `dane-surowe.json.gz` (klucz `comp_3v3`). Skladniki: 3v3 = 3 Wojownik vs 3 Wojownik; mieszany = 2 Wojownik + 1 Lucznik vs to samo; dystansowy = 3 Lucznik + 3 Oszczepnik vs to samo. Sciezka `pomin`, teren Rownina, bez fortu.

Obroncy wygrywaja = `winner == obronca`. Mediana rund z wynikow sceny.

| Sklad | Orientacja (rola barb/player) | N | Obronca wygrywa % | Atakujacy wygrywa % | Mediana rund |
|---|---|---|---|---|---|
| P3v3wrecz | barb | 8 | 100.0 | 0.0 | 16.0 |
| P3v3wrecz | player | 8 | 100.0 | 0.0 | 16.0 |
| Pdystansowy | barb | 8 | 37.5 | 62.5 | 15.0 |
| Pdystansowy | player | 8 | 37.5 | 62.5 | 15.0 |
| Pmieszany | barb | 8 | 50.0 | 50.0 | 15.0 |
| Pmieszany | player | 8 | 50.0 | 50.0 | 15.0 |

Uwaga: wyniki dla orientacji barb i player sa identyczne (ta sama para ziaren i ta sama symetria sceny). Tryb losowy: N=8 na skladnik i orientacje; to probka male n, bez przedzialow ufnosci.
