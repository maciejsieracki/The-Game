# Tabela limitów kreatora — pomiar D4 (epoka kamień), runda 2

**Do akceptacji właściciela, nie decyzja.** Liczby z generatora CURRENT (runda 2) oraz FAITHFUL (runda 1, `gen 1` w tabelach poniżej). Ograniczenia pomiaru i poprawka rundy 1: na końcu pliku.

**Definicje:** ostrzejszy = 100% seedów mieści wszystko; **zapas (proponowany) = co najmniej 90% seedów**; łagodniejszy = co najmniej 50%. Mapy przerwane limitem 120 s nie wchodzą do wyniku.

**Co się mieści:** tylko Malenki i Mały, tam gdzie miejsce ogranicza bardziej niż maksimum kreatora. Cywilizacje przy 0 miast-państw: 8 (pula epoki) we wszystkich zmierzonych udziałach Malenkiego i Małego (kontynenty i wyspy); dla tych rozmiarów kreator nie wymaga zmiany w tym zakresie. Standardowy wyspy 20–40% przy 0 miast-państw daje „brak” (gen 1; wynik „brak” potwierdzony na CURRENT dla 20% i 40%, seedy 1–5, wg sprawdzenia Ewaluatora rundy 3, bez powtórki w Obronie; 30% nie sprawdzone na CURRENT; 5 z 5 seedów bez klastra gracza; agregat n_brak_gracza = 5 w każdym wierszu k2–k8, łącznie 105).

Znak „≥” w kolumnie „Cywilizacje przy maks. miast-państw” oznacza dolną granicę: wyższy poziom liczby cywilizacji przy maksimum miast-państw nie był zmierzony, więc prawdziwa wartość może być wyższa (patrz „Ograniczenia”).

| Rozmiar, typ, ląd | Maksimum kreatora razem | Udział seedów, które zmieściły wszystko | Cywilizacje przy maks. miast-państw: ostrzejszy · zapas · łagodniejszy |
|---|---|---|---|
| Malenki, kontynenty, 20% | 5 × 5 | 25% (nie w zapasie) | 2 · ≥3 · ≥3 |
| Malenki, wyspy, 40% | 5 × 5 | 75% (nie w zapasie) | ≥3 · ≥3 · 5 |
| Malenki, wyspy, 30% | 5 × 5 | 80% (nie w zapasie) | ≥3 · ≥3 · 5 |
| Malenki, wyspy, 20% | 5 × 5 | 60% (nie w zapasie) | 2 · ≥3 · 5 |
| Mały, wyspy, 20% | 6 × 6 | 75% (nie w zapasie) | ≥4 · ≥4 · 6 |
| Mały, wyspy, 30% | 6 × 6 | 95% (w zapasie; nie w ostrzejszym) | ≥4 · 6 · 6 |
| Mały, kontynenty, 20% | 6 × 6 | 90% (w zapasie na granicy) | ≥4 · 6 · 6 |

Pozostałe zmierzone komórki Malenkiego i Małego mieszczą pełne maksimum kreatora (5 × 5 lub 6 × 6) we wszystkich zmierzonych seedach: Malenki kontynenty 30–50% (gen 2); Malenki kontynenty 60–80% (gen 1, FAITHFUL, nieporównane z CURRENT); Malenki wyspy 50% (gen 2); Malenki wyspy 60–80% (gen 1, FAITHFUL, nieporównane z CURRENT); Mały wyspy 40–50% (gen 2); Mały wyspy 60–80% (gen 1, FAITHFUL, nieporównane z CURRENT); Mały kontynenty 30–60% (gen 2). Mały kontynenty 70–80%: patrz ograniczenia.

**Propozycja do wyboru (zapas, ≥90%):** każda para liczb jest zmierzona w siatce pomiaru (dokładnie 90% seedów mieści tę parę). Pary nie są maksimum: tam, gdzie w tabeli powyżej stoi „≥”, wyższy poziom przy tym samym maksimum miast-państw nie był zmierzony, więc prawdziwy limit może być wyższy.
- Malenki kontynenty 20%: najwyżej 3 cywilizacje przy 5 miastach-państwach na cywilizację (3 × 5 = 90%; poziom 4 przy 5 niezmierzony, dolna granica).
- Malenki wyspy 40%: najwyżej 4 cywilizacje przy najwyżej 4 miastach-państwach na cywilizację (4 × 4 = 90%; w tabeli powyżej poziom 4 przy 5 niezmierzony, dolna granica).
- Malenki wyspy 30%: 5 cywilizacji, najwyżej 4 miasta-państwa na cywilizację (5 × 4 = 90%; w tabeli poziom 4 przy 5 niezmierzony, dolna granica).
- Malenki wyspy 20%: 5 cywilizacji, najwyżej 3 miasta-państwa na cywilizację (5 × 3 = 90%; w tabeli poziom 4 przy 5 niezmierzony, dolna granica).
- Mały wyspy 20%: 6 cywilizacji, najwyżej 5 miast-państw na cywilizację (6 × 5 = 90%; w tabeli poziom 5 przy 6 niezmierzony, dolna granica).

**Rekomendacja:** wariant zapas. Ostrzejszy = kolumna 100%, łagodniejszy = kolumna 50% (pełne tabele niżej).

**Duży, Ogromny, Superogromny: NIE_ZMIERZONO (liczby miast nie zmierzono).** Te rozmiary są większe niż Normalna, więc limity z pozycji 26 ich nie dotyczą. Zmierzono tylko czas jednej mapy (generator CURRENT, seed 1, 30% lądu, kontynenty; jeden przebieg na rozmiar): Duży 153 s; Superogromny 929 s; Ogromny nie skończył się w 1800 s (przerwany). Czasy z maszyny współdzielonej (obciążenie 4–8 przy 4 rdzeniach), więc są pojedynczym przebiegiem, nie stałą. Szczegóły: sekcja „Większe rozmiary” na końcu pliku.

---

## Pełne tabele (wszystkie komórki)

Kazda komorka: **ostrzejszy · zapas · łagodniejszy**. Ostrzejszy = wszystkie seedy (100%), zapas = co najmniej 90% seedow, łagodniejszy = co najmniej 50% seedow. Liczba to najwieksza wartosc, przy ktorej odpowiedni odsetek seedow zmiescil wszystko, co zadano. `(pula)` = limit daje pula cywilizacji epoki (8), `(sufit)` = sufit kreatora (9 miast-panstw), `brak` = zaden poziom nie spelnil progu. Wyjasnienia i wnioski: 14-operator-r2.md (runda 2); kolumna gen: 1 = generator FAITHFUL (runda 1), 2 = generator CURRENT (runda 2).

## Malenki, kontynenty

| Udział lądu | Cywilizacje przy 0 miast-państw | Cywilizacje przy min. miast-państw | Cywilizacje przy dom. miast-państw | Miasta-państwa na cywilizację przy min. cywilizacji | Miasta-państwa na cywilizację przy dom. cywilizacji | Seedy bez klastra gracza przy 0 miast-państw (maks. po cywilizacjach) | Seedy zmierzone |
|---|---|---|---|---|---|---|---|
| 80% | 8 (pula) · 8 (pula) · 8 (pula) | 8 (pula) · 8 (pula) · 8 (pula) | 8 (pula) · 8 (pula) · 8 (pula) | 9 (sufit) · 9 (sufit) · 9 (sufit) | 9 (sufit) · 9 (sufit) · 9 (sufit) | 0 | 20 (gen 1) |
| 70% | 8 (pula) · 8 (pula) · 8 (pula) | 8 (pula) · 8 (pula) · 8 (pula) | 8 (pula) · 8 (pula) · 8 (pula) | 9 (sufit) · 9 (sufit) · 9 (sufit) | 9 (sufit) · 9 (sufit) · 9 (sufit) | 0 | 20 (gen 1) |
| 60% | 8 (pula) · 8 (pula) · 8 (pula) | 8 (pula) · 8 (pula) · 8 (pula) | 8 (pula) · 8 (pula) · 8 (pula) | 9 (sufit) · 9 (sufit) · 9 (sufit) | 9 (sufit) · 9 (sufit) · 9 (sufit) | 0 | 20 (gen 1) |
| 50% | 8 (pula) · 8 (pula) · 8 (pula) | 8 (pula) · 8 (pula) · 8 (pula) | 8 (pula) · 8 (pula) · 8 (pula) | 9 (sufit) · 9 (sufit) · 9 (sufit) | 9 (sufit) · 9 (sufit) · 9 (sufit) | 0 | 20 (gen 2) |
| 40% | 8 (pula) · 8 (pula) · 8 (pula) | 7 · 8 (pula) · 8 (pula) | 7 · 7 · 8 (pula) | 9 (sufit) · 9 (sufit) · 9 (sufit) | 4 · 9 (sufit) · 9 (sufit) | 0 | 20 (gen 2) |
| 30% | 8 (pula) · 8 (pula) · 8 (pula) | 6 · 6 · 8 (pula) | 6 · 6 · 7 | 9 (sufit) · 9 (sufit) · 9 (sufit) | 9 (sufit) · 9 (sufit) · 9 (sufit) | 0 | 20 (gen 2) |
| 20% | 8 (pula) · 8 (pula) · 8 (pula) | 3 · 3 · 5 | 2 · 3 · 4 | 9 (sufit) · 9 (sufit) · 9 (sufit) | 3 · 5 · 9 (sufit) | 0 | 20 (gen 2) |

## Malenki, wyspy

| Udział lądu | Cywilizacje przy 0 miast-państw | Cywilizacje przy min. miast-państw | Cywilizacje przy dom. miast-państw | Miasta-państwa na cywilizację przy min. cywilizacji | Miasta-państwa na cywilizację przy dom. cywilizacji | Seedy bez klastra gracza przy 0 miast-państw (maks. po cywilizacjach) | Seedy zmierzone |
|---|---|---|---|---|---|---|---|
| 80% | 8 (pula) · 8 (pula) · 8 (pula) | 8 (pula) · 8 (pula) · 8 (pula) | 7 · 8 (pula) · 8 (pula) | 9 (sufit) · 9 (sufit) · 9 (sufit) | 9 (sufit) · 9 (sufit) · 9 (sufit) | 0 | 20 (gen 1) |
| 70% | 8 (pula) · 8 (pula) · 8 (pula) | 8 (pula) · 8 (pula) · 8 (pula) | 7 · 8 (pula) · 8 (pula) | 9 (sufit) · 9 (sufit) · 9 (sufit) | 9 (sufit) · 9 (sufit) · 9 (sufit) | 0 | 20 (gen 1) |
| 60% | 8 (pula) · 8 (pula) · 8 (pula) | 8 (pula) · 8 (pula) · 8 (pula) | 8 (pula) · 8 (pula) · 8 (pula) | 9 (sufit) · 9 (sufit) · 9 (sufit) | 9 (sufit) · 9 (sufit) · 9 (sufit) | 0 | 20 (gen 1) |
| 50% | 8 (pula) · 8 (pula) · 8 (pula) | 8 (pula) · 8 (pula) · 8 (pula) | 7 · 8 (pula) · 8 (pula) | 9 (sufit) · 9 (sufit) · 9 (sufit) | 9 (sufit) · 9 (sufit) · 9 (sufit) | 0 | 20 (gen 2) |
| 40% | 8 (pula) · 8 (pula) · 8 (pula) | 3 · 4 · 8 (pula) | 3 · 4 · 6 | 9 (sufit) · 9 (sufit) · 9 (sufit) | 9 (sufit) · 9 (sufit) · 9 (sufit) | 0 | 20 (gen 2) |
| 30% | 8 (pula) · 8 (pula) · 8 (pula) | 5 · 6 · 8 (pula) | 4 · 5 · 7 | 9 (sufit) · 9 (sufit) · 9 (sufit) | 6 · 9 (sufit) · 9 (sufit) | 0 | 20 (gen 2) |
| 20% | 8 (pula) · 8 (pula) · 8 (pula) | 4 · 5 · 7 | 3 · 4 · 6 | 9 (sufit) · 9 (sufit) · 9 (sufit) | 4 · 8 · 9 (sufit) | 0 | 20 (gen 2) |

## Mały, kontynenty

| Udział lądu | Cywilizacje przy 0 miast-państw | Cywilizacje przy min. miast-państw | Cywilizacje przy dom. miast-państw | Miasta-państwa na cywilizację przy min. cywilizacji | Miasta-państwa na cywilizację przy dom. cywilizacji | Seedy bez klastra gracza przy 0 miast-państw (maks. po cywilizacjach) | Seedy zmierzone |
|---|---|---|---|---|---|---|---|
| 80% | 8 (pula) · 8 (pula) · 8 (pula) | 8 (pula) · 8 (pula) · 8 (pula) | 8 (pula) · 8 (pula) · 8 (pula) | 9 (sufit) · 9 (sufit) · 9 (sufit) | 9 (sufit) · 9 (sufit) · 9 (sufit) | 0 | 15 (gen 2); przerwane LIMIT_CZASU: 5 |
| 70% | 8 (pula) · 8 (pula) · 8 (pula) | 8 (pula) · 8 (pula) · 8 (pula) | 8 (pula) · 8 (pula) · 8 (pula) | 9 (sufit) · 9 (sufit) · 9 (sufit) | 9 (sufit) · 9 (sufit) · 9 (sufit) | 0 | 16 (gen 2); przerwane LIMIT_CZASU: 4 |
| 60% | 8 (pula) · 8 (pula) · 8 (pula) | 8 (pula) · 8 (pula) · 8 (pula) | 8 (pula) · 8 (pula) · 8 (pula) | 9 (sufit) · 9 (sufit) · 9 (sufit) | 9 (sufit) · 9 (sufit) · 9 (sufit) | 0 | 20 (gen 2) |
| 50% | 8 (pula) · 8 (pula) · 8 (pula) | 8 (pula) · 8 (pula) · 8 (pula) | 8 (pula) · 8 (pula) · 8 (pula) | 9 (sufit) · 9 (sufit) · 9 (sufit) | 9 (sufit) · 9 (sufit) · 9 (sufit) | 0 | 20 (gen 2) |
| 40% | 8 (pula) · 8 (pula) · 8 (pula) | 8 (pula) · 8 (pula) · 8 (pula) | 8 (pula) · 8 (pula) · 8 (pula) | 9 (sufit) · 9 (sufit) · 9 (sufit) | 9 (sufit) · 9 (sufit) · 9 (sufit) | 0 | 20 (gen 2) |
| 30% | 8 (pula) · 8 (pula) · 8 (pula) | 8 (pula) · 8 (pula) · 8 (pula) | 7 · 8 (pula) · 8 (pula) | 9 (sufit) · 9 (sufit) · 9 (sufit) | 9 (sufit) · 9 (sufit) · 9 (sufit) | 0 | 20 (gen 2) |
| 20% | 8 (pula) · 8 (pula) · 8 (pula) | 6 · 7 · 8 (pula) | 6 · 6 · 8 (pula) | 9 (sufit) · 9 (sufit) · 9 (sufit) | 7 · 9 (sufit) · 9 (sufit) | 0 | 20 (gen 2) |

## Mały, wyspy

| Udział lądu | Cywilizacje przy 0 miast-państw | Cywilizacje przy min. miast-państw | Cywilizacje przy dom. miast-państw | Miasta-państwa na cywilizację przy min. cywilizacji | Miasta-państwa na cywilizację przy dom. cywilizacji | Seedy bez klastra gracza przy 0 miast-państw (maks. po cywilizacjach) | Seedy zmierzone |
|---|---|---|---|---|---|---|---|
| 80% | 8 (pula) · 8 (pula) · 8 (pula) | 8 (pula) · 8 (pula) · 8 (pula) | 8 (pula) · 8 (pula) · 8 (pula) | 9 (sufit) · 9 (sufit) · 9 (sufit) | 9 (sufit) · 9 (sufit) · 9 (sufit) | 0 | 20 (gen 1) |
| 70% | 8 (pula) · 8 (pula) · 8 (pula) | 8 (pula) · 8 (pula) · 8 (pula) | 8 (pula) · 8 (pula) · 8 (pula) | 9 (sufit) · 9 (sufit) · 9 (sufit) | 9 (sufit) · 9 (sufit) · 9 (sufit) | 0 | 20 (gen 1) |
| 60% | 8 (pula) · 8 (pula) · 8 (pula) | 8 (pula) · 8 (pula) · 8 (pula) | 8 (pula) · 8 (pula) · 8 (pula) | 9 (sufit) · 9 (sufit) · 9 (sufit) | 9 (sufit) · 9 (sufit) · 9 (sufit) | 0 | 20 (gen 1) |
| 50% | 8 (pula) · 8 (pula) · 8 (pula) | 8 (pula) · 8 (pula) · 8 (pula) | 8 (pula) · 8 (pula) · 8 (pula) | 9 (sufit) · 9 (sufit) · 9 (sufit) | 9 (sufit) · 9 (sufit) · 9 (sufit) | 0 | 20 (gen 2) |
| 40% | 8 (pula) · 8 (pula) · 8 (pula) | 8 (pula) · 8 (pula) · 8 (pula) | 8 (pula) · 8 (pula) · 8 (pula) | 9 (sufit) · 9 (sufit) · 9 (sufit) | 9 (sufit) · 9 (sufit) · 9 (sufit) | 0 | 20 (gen 2) |
| 30% | 8 (pula) · 8 (pula) · 8 (pula) | 8 (pula) · 8 (pula) · 8 (pula) | 8 (pula) · 8 (pula) · 8 (pula) | 9 (sufit) · 9 (sufit) · 9 (sufit) | 9 (sufit) · 9 (sufit) · 9 (sufit) | 0 | 20 (gen 2) |
| 20% | 8 (pula) · 8 (pula) · 8 (pula) | 5 · 6 · 7 | 5 · 6 · 7 | 9 (sufit) · 9 (sufit) · 9 (sufit) | 6 · 9 (sufit) · 9 (sufit) | 0 | 20 (gen 2) |

## Standardowy, kontynenty

| Udział lądu | Cywilizacje przy 0 miast-państw | Cywilizacje przy min. miast-państw | Cywilizacje przy dom. miast-państw | Miasta-państwa na cywilizację przy min. cywilizacji | Miasta-państwa na cywilizację przy dom. cywilizacji | Seedy bez klastra gracza przy 0 miast-państw (maks. po cywilizacjach) | Seedy zmierzone |
|---|---|---|---|---|---|---|---|
| 80% | 8 (pula) · 8 (pula) · 8 (pula) | 8 (pula) · 8 (pula) · 8 (pula) | 8 (pula) · 8 (pula) · 8 (pula) | 9 (sufit) · 9 (sufit) · 9 (sufit) | 9 (sufit) · 9 (sufit) · 9 (sufit) | 0 | 5 (gen 1) |
| 70% | 8 (pula) · 8 (pula) · 8 (pula) | 8 (pula) · 8 (pula) · 8 (pula) | 8 (pula) · 8 (pula) · 8 (pula) | 9 (sufit) · 9 (sufit) · 9 (sufit) | 9 (sufit) · 9 (sufit) · 9 (sufit) | 0 | 5 (gen 1) |
| 60% | 8 (pula) · 8 (pula) · 8 (pula) | 8 (pula) · 8 (pula) · 8 (pula) | 8 (pula) · 8 (pula) · 8 (pula) | 9 (sufit) · 9 (sufit) · 9 (sufit) | 9 (sufit) · 9 (sufit) · 9 (sufit) | 0 | 5 (gen 1) |
| 50% | 8 (pula) · 8 (pula) · 8 (pula) | 8 (pula) · 8 (pula) · 8 (pula) | 8 (pula) · 8 (pula) · 8 (pula) | 9 (sufit) · 9 (sufit) · 9 (sufit) | 9 (sufit) · 9 (sufit) · 9 (sufit) | 0 | 5 (gen 1) |
| 40% | 8 (pula) · 8 (pula) · 8 (pula) | 8 (pula) · 8 (pula) · 8 (pula) | 8 (pula) · 8 (pula) · 8 (pula) | 9 (sufit) · 9 (sufit) · 9 (sufit) | 9 (sufit) · 9 (sufit) · 9 (sufit) | 0 | 5 (gen 1) |
| 30% | 8 (pula) · 8 (pula) · 8 (pula) | 8 (pula) · 8 (pula) · 8 (pula) | 8 (pula) · 8 (pula) · 8 (pula) | 9 (sufit) · 9 (sufit) · 9 (sufit) | 9 (sufit) · 9 (sufit) · 9 (sufit) | 0 | 5 (gen 1) |
| 20% | 8 (pula) · 8 (pula) · 8 (pula) | 8 (pula) · 8 (pula) · 8 (pula) | 8 (pula) · 8 (pula) · 8 (pula) | 9 (sufit) · 9 (sufit) · 9 (sufit) | 9 (sufit) · 9 (sufit) · 9 (sufit) | 0 | 5 (gen 1) |

## Standardowy, wyspy

| Udział lądu | Cywilizacje przy 0 miast-państw | Cywilizacje przy min. miast-państw | Cywilizacje przy dom. miast-państw | Miasta-państwa na cywilizację przy min. cywilizacji | Miasta-państwa na cywilizację przy dom. cywilizacji | Seedy bez klastra gracza przy 0 miast-państw (maks. po cywilizacjach) | Seedy zmierzone |
|---|---|---|---|---|---|---|---|
| 80% | 8 (pula) · 8 (pula) · 8 (pula) | 8 (pula) · 8 (pula) · 8 (pula) | 8 (pula) · 8 (pula) · 8 (pula) | 9 (sufit) · 9 (sufit) · 9 (sufit) | 9 (sufit) · 9 (sufit) · 9 (sufit) | 0 | 5 (gen 1) |
| 70% | 8 (pula) · 8 (pula) · 8 (pula) | 8 (pula) · 8 (pula) · 8 (pula) | 8 (pula) · 8 (pula) · 8 (pula) | 9 (sufit) · 9 (sufit) · 9 (sufit) | 9 (sufit) · 9 (sufit) · 9 (sufit) | 0 | 5 (gen 1) |
| 60% | 8 (pula) · 8 (pula) · 8 (pula) | 8 (pula) · 8 (pula) · 8 (pula) | 8 (pula) · 8 (pula) · 8 (pula) | 9 (sufit) · 9 (sufit) · 9 (sufit) | 9 (sufit) · 9 (sufit) · 9 (sufit) | 0 | 5 (gen 1) |
| 50% | 8 (pula) · 8 (pula) · 8 (pula) | 8 (pula) · 8 (pula) · 8 (pula) | 8 (pula) · 8 (pula) · 8 (pula) | 9 (sufit) · 9 (sufit) · 9 (sufit) | 9 (sufit) · 9 (sufit) · 9 (sufit) | 0 | 5 (gen 1) |
| 40% | brak · brak · brak | 8 (pula) · 8 (pula) · 8 (pula) | 8 (pula) · 8 (pula) · 8 (pula) | 9 (sufit) · 9 (sufit) · 9 (sufit) | 9 (sufit) · 9 (sufit) · 9 (sufit) | 5 | 5 (gen 1) |
| 30% | brak · brak · brak | 8 (pula) · 8 (pula) · 8 (pula) | 8 (pula) · 8 (pula) · 8 (pula) | 9 (sufit) · 9 (sufit) · 9 (sufit) | 9 (sufit) · 9 (sufit) · 9 (sufit) | 5 | 5 (gen 1) |
| 20% | brak · brak · brak | 8 (pula) · 8 (pula) · 8 (pula) | 8 (pula) · 8 (pula) · 8 (pula) | 9 (sufit) · 9 (sufit) · 9 (sufit) | 9 (sufit) · 9 (sufit) · 9 (sufit) | 5 | 5 (gen 1) |

---

## Ograniczenia pomiaru i poprawka rundy 1

- **Siatka przy maksimum miast-państw:** zmierzono cywilizacje 2, 3 i 5 dla Malenkiego (5 miast-państw na cywilizację) oraz 3, 4 i 6 dla Małego (6 miast-państw na cywilizację). Brak punktów: Malenki 4 cywilizacje przy 5 miastach-państwach, Mały 5 cywilizacji przy 6. Kolumna „cywilizacje przy maks. miast-państw" to więc dolne ograniczenia; propozycje w części dla właściciela podają tylko pary zmierzone.
- **Mały kontynenty 70% i 80%:** przerwane limitem 120 s odpowiednio 4 i 5 seedów (LIMIT_CZASU), zmierzone 16 i 15. Przerwane mapy są najwolniejsze, więc ich brak może zmieniać wynik. Wynik 100% na zmierzonych seedach nie dowodzi zapasu.
- **Mały kontynenty 50–60%:** pełne 20 seedów, bez przerwań.
- **Generator:** Malenki kontynenty i wyspy 20–50%, Mały wyspy 20–50% oraz Mały kontynenty 20–80%: CURRENT (gen 2, runda 2). Malenki 60–80% (oba typy) i Mały wyspy 60–80%: FAITHFUL (runda 1), bez powtórki. W porównaniu na próbie różnice między generatorami są rzadkie (11 z 1728 par w 4 komórkach), ale nie zerowe; dotyczy to tylko udziałów 20–50%. Komórki 60–80% oznaczone gen 1 (Malenki oba typy, Mały wyspy) nie były porównane z CURRENT, więc dla nich nie ma wyniku porównania.
- **Standardowy:** wszystko FAITHFUL (gen 1, runda 1, 5 seedów), bez powtórki pomiaru na CURRENT. Sprawdzenie Ewaluatora rundy 3 (wg jego zarzutu, nie odtworzone w Obronie): CURRENT dla Standardowego wyspy 20% i 40%, seedy 1–5, daje „brak” zgodnie z danymi gen 1 (wszystkie wiersze c0 to BRAK_KLASTRA_GRACZA); porównanie danych gen 1 z CURRENT: 359 z 360 porównanych wierszy identycznych, jedna różnica w polu pend_kolizje (seed 3, 20%, k7 c7: FAITHFUL 0, CURRENT 1; ponowny przebieg FAITHFUL daje 0), pola fits bez zmian. Standardowy nie jest więc w pełni porównany z CURRENT (w tym 30%).
- **Poprawka do rundy 1:** zdanie „cywilizacje nie wymagają zmiany" było za ogólne. Przy 20–40% lądu i zadanych miastach-państwach liczba cywilizacji spada wyraźnie: np. Malenki wyspy 40% przy 3 miastach-państwach na cywilizację mieści w zapasie tylko 4 cywilizacje (z 8 przy 0 miast-państw).

## Większe rozmiary (runda 4, poprawka po Final Control rundy 3)

Pomiar czasu jednej mapy: test `d4_capacity_map_time`, generator CURRENT (gen 2), seed 1, 30% lądu, kontynenty, jeden przebieg na rozmiar. Dane: `tests/p6_d4_civ_capacity_data/mapy-czas-duze.csv`. Maszyna współdzielona (obciążenie 4–8 przy 4 rdzeniach); pojedynczy przebieg, nie stała.

| Rozmiar | Czas jednej mapy | Status | Uwaga |
|---|---|---|---|
| Duży (240×168) | 153 s | zmierzony | Runda 1 (FAITHFUL): 102,5 s |
| Ogromny (336×238) | > 1800 s | przerwany (limit 1800 s) | Runda 1 (FAITHFUL): > 1200 s, przerwany; wynik nieznany |
| Superogromny (672×476) | 929 s | zmierzony | Runda 1 (FAITHFUL): 677,8 s |

Liczba cywilizacji i miast-państw dla tych rozmiarów: **NIE_ZMIERZONO**. Limity z pozycji 26 dotyczą rozmiarów mniejszych niż Normalna; wpis ma tylko podać czas jednej mapy.
