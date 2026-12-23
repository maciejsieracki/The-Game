# Tabela limitów kreatora — pomiar D4 (epoka kamień), runda 2

**Do akceptacji właściciela, nie decyzja.** Liczby z generatora CURRENT (runda 2) oraz FAITHFUL (runda 1, oznaczone `gen 1` w tabelach poniżej).

**Definicje:** ostrzejszy = 100% seedów mieści wszystko; **zapas (proponowany) = co najmniej 90%** seedów; łagodniejszy = co najmniej 50%. Mapy przerwane limitem 120 s nie wchodzą do wyniku (patrz uwagi).

**Co się mieści, tylko Malenki i Mały, tylko tam, gdzie miejsce ogranicza bardziej niż maksimum kreatora (Malenki: 5 cywilizacji, 5 miast-państw; Mały: 6 i 6):**

- Cywilizacje przy 0 miast-państw: 8 (pula epoki) wszędzie. Kreator nie wymaga zmiany.
- Miasta-państwa przy minimalnej i domyślnej liczbie cywilizacji: do maksimum kreatora mieszczą się w zapasie we wszystkich zmierzonych komórkach.
- Maksimum razem (cywilizacje × miasta-państwa), udział seedów, które zmieściły wszystko:

| Rozmiar, typ, ląd | Maksimum kreatora razem | Udział seedów | Cywilizacje przy maks. miast-państw: ostrzejszy · zapas · łagodniejszy |
|---|---|---|---|
| Malenki, kontynenty, 20% | 5 × 5 | 25% (nie w zapasie) | 2 · 3 · 3 |
| Malenki, wyspy, 40% | 5 × 5 | 75% (nie w zapasie) | 3 · 3 · 5 |
| Malenki, wyspy, 30% | 5 × 5 | 80% (nie w zapasie) | 3 · 3 · 5 |
| Malenki, wyspy, 20% | 5 × 5 | 60% (nie w zapasie) | 2 · 3 · 5 |
| Mały, wyspy, 20% | 6 × 6 | 75% (nie w zapasie) | 4 · 4 · 6 |
| Mały, wyspy, 30% | 6 × 6 | 95% (w zapasie; nie w ostrzejszym) | 4 · 6 · 6 |
| Mały, kontynenty, 20% | 6 × 6 | 90% (w zapasie na granicy) | 4 · 6 · 6 |

Pozostałe zmierzone komórki (Malenki kontynenty 30–80%, Malenki wyspy 50–80%, Mały wyspy 40–80%, Mały kontynenty 30–60%) mieszczą pełne maksimum kreatora we wszystkich seedach. Mały kontynenty 70–80%: patrz uwagi.

**Propozycja do wyboru (zapas, ≥90%) dla komórek powyżej:**
- Malenki kontynenty 20%: najwyżej 3 cywilizacje (3 × 5 mieści się w 90%, 5 × 5 nie).
- Malenki wyspy 40%: najwyżej 4 cywilizacje (4 × 3 i 4 × 4 mieszczą się; 5 × 3 daje 85%).
- Malenki wyspy 30%: 5 cywilizacji, najwyżej 4 miasta-państwa na cywilizację (5 × 4 = 90%).
- Malenki wyspy 20%: 5 cywilizacji, najwyżej 3 miasta-państwa na cywilizację (5 × 4 = 80%).
- Mały wyspy 20%: 6 cywilizacji, najwyżej 5 miast-państw (6 × 5 = 90%).

**Warianty:** ostrzejszy = jak wyżej w kolumnie 100%; łagodniejszy = kolumna 50%. Rekomendacja: zapas.

**Ograniczenia (ważne przed decyzją):**
- Kolumna „cywilizacje przy maks. miast-państw” ma w pomiarze tylko punkty 3 i 5 (Malenki) oraz 4 i 6 (Mały). Wartości pośrednie (np. 4 cywilizacje przy 5 miastach-państwach) nie były mierzone; podane liczby to dolne ograniczenia.
- Mały kontynenty 70% i 80%: przerwane limitem 120 s odpowiednio 4 i 5 seedów (LIMIT_CZASU), zmierzone 16 i 15. Przerwane mapy są z definicji najwolniejszymi, więc ich brak może zmieniać wynik. Wynik 100% na zmierzonych seedach nie dowodzi zapasu.
- Mały kontynenty 60% i 50%: pełne 20 seedów, bez przerwań.
- Malenki i Mały wyspy 20–50% oraz Mały kontynenty 20–80%: generator CURRENT (runda 2). Malenki 60–80% (oba typy) i Mały wyspy 60–80%: generator FAITHFUL (runda 1), bez powtórki. Na próbie porównania różnice są rzadkie (11 z 1728 par w 4 komórkach), ale nie zerowe.
- Standardowy: wszystko FAITHFUL (runda 1, 5 seedów), bez zmian.

**Poprawka do rundy 1:** zdanie „cywilizacje nie wymagają zmiany” było za ogólne. Przy 20–40% lądu i zadanych miastach-państwach liczba cywilizacji spada wyraźnie: np. Malenki wyspy 40% przy 3 miastach-państwach na cywilizację mieści w zapasie tylko 4 cywilizacje (z 8 przy 0 miast-państw).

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
