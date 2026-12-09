# PLAN parametrów generowania rzek — typ lądu × wielkość mapy × klasa rzeki × poziom gracza

Status: PLAN DO DECYZJI WŁAŚCICIELA. Sekcje 2–5 = wartości AKTUALNE (nic nie zmieniane, cele). Sekcja 6 = PROPOZYCJE nowych reguł ziaren N i M (warianty A/B/C — to parametr rozgrywki, wartości wybiera właściciel; to szkic, nie decyzja). Kod generatora NIE jest zmieniany do czasu decyzji.

## 1. Struktura planu
- Typy lądu (kreator): **Kontynenty, Pangea, Wyspy, Ziemia** (Ziemia = stały szablon, bez suwaka lądu).
- Wielkości map: **Maleńki, Mały, Standardowy, Duży, Ogromny, Superogromny** (6).
- Klasy rzek: **Duża (główna), Średnia, Mała** (+ krótki ciek na bardzo małych wyspach 8–56 pól).
- Poziom rzek wybrany przez gracza: **Mało / Normalnie / Dużo**.
- Razem 4 × 6 × 3 klasy × 3 poziomy = 216 kombinacji. W kodzie TYP LĄDU nie jest parametrem rzek (sekcja 3), więc komórki dla typów są wyprowadzone z wielkości mas lądu; część parametrów jest stała i nie zależy od poziomu ani rozmiaru (oznaczone „stałe”).

## 2. DUŻA rzeka (kończy w morzu; budowa od ujścia w głąb lądu; ≤3 próby; wybieramy najbliższą celowi)
Cel długości min–maks (pola), siatka pokrycia mainCell (mniejsza = gęściej), długość ogona do morza, minimalna odległość źródła od morza, promień szukania źródła.

| Rozmiar | Poziom | Cel min–maks | mainCell | ogon do morza | min. od morza | promień szukania | maks. odstęp ujść | mnożnik liczby głównych |
|---|---|---|---|---|---|---|---|---|
| Maleńki | Mało | 10–30 | 10 | 3 | 2 | 6 | 5 | ×0.6 |
| Maleńki | Normalnie | 16–39 | 5 | 3 | 2 | 6 | 5 | ×1 |
| Maleńki | Dużo | 18–39 | 5 | 3 | 2 | 6 | 5 | ×3 |
| Mały | Mało | 10–30 | 10 | 3 | 2 | 9 | 7 | ×0.6 |
| Mały | Normalnie | 16–48 | 5 | 3 | 2 | 9 | 7 | ×1 |
| Mały | Dużo | 23–55 | 5 | 3 | 2 | 9 | 7 | ×3 |
| Standardowy | Mało | 15–45 | 10 | 5 | 2 | 14 | 7 | ×0.6 |
| Standardowy | Normalnie | 25–75 | 5 | 5 | 2 | 14 | 7 | ×1 |
| Standardowy | Dużo | 35–90 | 5 | 5 | 2 | 14 | 7 | ×3 |
| Duży | Mało | 15–45 | 10 | 5 | 2 | 20 | 7 | ×0.6 |
| Duży | Normalnie | 25–75 | 5 | 5 | 2 | 20 | 7 | ×1 |
| Duży | Dużo | 35–105 | 5 | 5 | 2 | 20 | 7 | ×3 |
| Ogromny | Mało | 15–52 | 10 | 5 | 2 | 28 | 7 | ×0.6 |
| Ogromny | Normalnie | 25–75 | 5 | 5 | 2 | 28 | 7 | ×1 |
| Ogromny | Dużo | 35–105 | 5 | 5 | 2 | 28 | 7 | ×3 |
| Superogromny | Mało | 15–104 | 10 | 5 | 2 | 28 | 7 | ×0.6 |
| Superogromny | Normalnie | 25–104 | 5 | 5 | 2 | 28 | 7 | ×1 |
| Superogromny | Dużo | 35–105 | 5 | 5 | 2 | 28 | 7 | ×3 |

Stałe dla dużej: min. odległość między głównymi 3 pola; hex lądu na jedno drzewo 140; liczba głównych na masę = max(1, zaokr(masa/140 × mnożnik)). Uwaga: maks. odstęp ujść dla Maleńkiego 5 (dla mas ≥57), dla Małego 7 wg zrzutu — do potwierdzenia, bo kod (mapSizeLabelFromDims) daje 5 dla etykiety „mala”.

## 3. ŚREDNIA rzeka (wypływa z dużej co N heksów; kończy w dużej; źródło zatrzymuje się 1 heks od cudzej rzeki)
| Rozmiar | Poziom | liczba na dużą (cel/limit) | cel / min długości (pola poza rodzicem) | min. długość netto wg mapy | feederMinLen | feederSourceSepMult | tributaryCell | N (ziarno, dziś) |
|---|---|---|---|---|---|---|---|---|
| Maleńki | Mało | 4 / 6 | 12 / 6 | 4 | 4 | 0.35 | 5 | 4 |
| Maleńki | Normalnie | 4 / 6 | 12 / 6 | 4 | 4 | 0.35 | 3 | 4 |
| Maleńki | Dużo | 4 / 6 | 12 / 6 | 4 | 4 | 0.35 | 3 | 4 |
| Mały | Mało | 4 / 6 | 12 / 6 | 5 | 4 | 0.35 | 5 | 4 |
| Mały | Normalnie | 4 / 6 | 12 / 6 | 5 | 5 | 0.35 | 3 | 4 |
| Mały | Dużo | 4 / 6 | 12 / 6 | 5 | 5 | 0.35 | 3 | 4 |
| Standardowy | Mało | 4 / 6 | 12 / 6 | 7 | 4 | 0.35 | 5 | 4 |
| Standardowy | Normalnie | 4 / 6 | 12 / 6 | 7 | 5 | 0.35 | 3 | 4 |
| Standardowy | Dużo | 4 / 6 | 12 / 6 | 7 | 5 | 0.35 | 3 | 4 |
| Duży | Mało | 4 / 6 | 12 / 6 | 7 | 4 | 0.35 | 5 | 4 |
| Duży | Normalnie | 4 / 6 | 12 / 6 | 7 | 5 | 0.35 | 3 | 4 |
| Duży | Dużo | 4 / 6 | 12 / 6 | 7 | 5 | 0.35 | 3 | 4 |
| Ogromny | Mało | 4 / 6 | 12 / 6 | 7 | 4 | 0.35 | 5 | 4 |
| Ogromny | Normalnie | 4 / 6 | 12 / 6 | 7 | 5 | 0.35 | 3 | 4 |
| Ogromny | Dużo | 4 / 6 | 12 / 6 | 7 | 5 | 0.35 | 3 | 4 |
| Superogromny | Mało | 4 / 6 | 12 / 6 | 7 | 4 | 0.35 | 5 | 4 |
| Superogromny | Normalnie | 4 / 6 | 12 / 6 | 7 | 5 | 0.35 | 3 | 4 |
| Superogromny | Dużo | 4 / 6 | 12 / 6 | 7 | 5 | 0.35 | 3 | 4 |


## 4. MAŁA rzeka (wypływa ze średniej co M heksów; kończy w średniej)
| Rozmiar | Poziom | liczba na średnią (cel/limit) | cel / min długości | maks. odległość krótkiego cieku od średniej | M (ziarno, dziś) |
|---|---|---|---|---|---|
| Maleńki | Mało | 4 / 8 | 3 / 2 | 5 | brak jawnej reguły |
| Maleńki | Normalnie | 4 / 8 | 3 / 2 | 5 | brak jawnej reguły |
| Maleńki | Dużo | 4 / 8 | 3 / 2 | 5 | brak jawnej reguły |
| Mały | Mało | 4 / 8 | 3 / 2 | 5 | brak jawnej reguły |
| Mały | Normalnie | 4 / 8 | 3 / 2 | 5 | brak jawnej reguły |
| Mały | Dużo | 4 / 8 | 3 / 2 | 5 | brak jawnej reguły |
| Standardowy | Mało | 4 / 8 | 3 / 2 | 5 | brak jawnej reguły |
| Standardowy | Normalnie | 4 / 8 | 3 / 2 | 5 | brak jawnej reguły |
| Standardowy | Dużo | 4 / 8 | 3 / 2 | 5 | brak jawnej reguły |
| Duży | Mało | 4 / 8 | 3 / 2 | 5 | brak jawnej reguły |
| Duży | Normalnie | 4 / 8 | 3 / 2 | 5 | brak jawnej reguły |
| Duży | Dużo | 4 / 8 | 3 / 2 | 5 | brak jawnej reguły |
| Ogromny | Mało | 4 / 8 | 3 / 2 | 5 | brak jawnej reguły |
| Ogromny | Normalnie | 4 / 8 | 3 / 2 | 5 | brak jawnej reguły |
| Ogromny | Dużo | 4 / 8 | 3 / 2 | 5 | brak jawnej reguły |
| Superogromny | Mało | 4 / 8 | 3 / 2 | 5 | brak jawnej reguły |
| Superogromny | Normalnie | 4 / 8 | 3 / 2 | 5 | brak jawnej reguły |
| Superogromny | Dużo | 4 / 8 | 3 / 2 | 5 | brak jawnej reguły |

Krótki ciek (samodzielny): masy lądu 8–56 pól, max 8 pól; masy ≥57 dostają pełne drzewo 1:4:16.

## 5. Typ lądu — co faktycznie zależy od typu (wielkość lądu)
Domyślny udział lądu: Pangea 60%, Wyspy 50%, Kontynenty 30%, Ziemia ≈21% (szablon). Łączny ląd = szerokość × wysokość × udział (heksy). Budżet głównych wg wzoru dla JEDNEJ masy (Pangea): masa/140 × mnożnik; dla Wysp i Kontynentów wynik liczony osobno dla każdej masy (zaokrąglenie), więc suma jest zbliżona, nie równa. To budżet wzorem — faktycznie ogranicza go odstęp ujść i długość wybrzeża. Dla porównania ZMIERZONE (baza dbf0f9f8e, ziarno 42, Pangea Standardowy, poziom Mało): 16 głównych, 67 średnich, 370 małych, 7 krótkich — czyli wzór (52) to górny budżet, nie wynik.

| Rozmiar | ląd Pangea (60%) | główne Pangea Mało/Norm./Dużo | ląd Wyspy (50%) | ląd Kontynenty (30%) | ląd Ziemia (≈21%) |
|---|---|---|---|---|---|
| Maleńki | 2371 | 10 / 17 / 51 | 1976 | 1186 | 830 |
| Mały | 4795 | 21 / 34 / 103 | 3996 | 2398 | 1678 |
| Standardowy | 12096 | 52 / 86 / 259 | 10080 | 6048 | 4234 |
| Duży | 24192 | 104 / 173 / 518 | 20160 | 12096 | 8467 |
| Ogromny | 47981 | 206 / 343 / 1028 | 39984 | 23990 | 16793 |
| Superogromny | 191923 | 823 / 1371 / 4113 | 159936 | 95962 | 67173 |

Właściwości typów dla rzek: **Pangea** — jedna masa, profil „pangea” (mało rund domykania, dobudowa głównych we wnętrzu); **Kontynenty** — kilka dużych mas, pełne drzewa; **Wyspy** — wiele małych mas, głównie krótkie cieki i mini-drzewa (cele 15/25/35 często nieosiągalne → miękki cel); **Ziemia** — szablon, masy stałe. Liczba i rozkład mas dla typu × rozmiaru: NIE_ZMIERZONO (zmierzę po zmianach generatora).

## 6. PROPOZYCJE reguł ziaren N (średnie z dużej) i M (małe ze średniej) — DO DECYZJI
Dziś: N = 4 heksy dla wszystkich map i poziomów; M = brak jawnej reguły. Poniżej trzy warianty (szkic; ostateczne pytanie ABC po turnieju):
- **A — bez zmian:** N = 4, M = 3 na każdej mapie i każdym poziomie. Gracz nie zobaczy różnicy; zero ryzyka, ale mapy Superogromne mają rzadsze pokrycie względem lądu.
- **B — zależne od wielkości mapy:** N: Maleńki 3, Mały 3, Standardowy 4, Duży 5, Ogromny 5, Superogromny 6; M: 2/2/3/3/4/4. Większe mapy = rzadsze, dłuższe dopływy (mniej rzek do narysowania i obliczenia); małe mapy gęściej.
- **C — zależne od wielkości mapy i poziomu gracza:** jak B, a poziom Mało +2 heksy (rzadziej), Dużo −1 heks (gęściej). Gracz wybierając „Dużo” widzi wyraźnie gęstszą sieć.
Dla każdego wariantu: konsekwencja implementacyjna (stałe N/M w generateRiverTree, do 1 funkcji) i testowa (testy gęstości rzek) — do rozpisania w pytaniu.
