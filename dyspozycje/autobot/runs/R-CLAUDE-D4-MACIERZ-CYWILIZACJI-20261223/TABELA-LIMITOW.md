# Tabela limitów kreatora — pomiar D4 (epoka kamień), runda 5

**Do akceptacji właściciela, nie decyzja.** Malenki i Mały: generator bieżący (gen 2), filtr miast zgodny z sesją (patrz „Ograniczenia”). Standardowy: dane rundy 1 (gen 1), sprzed poprawki filtra, nieprzeliczone.

**Definicje:** ostrzejszy = 100% seedów mieści wszystko; **zapas (proponowany) = co najmniej 90% seedów**; łagodniejszy = co najmniej 50%. Mapy przerwane limitem 120 s nie wchodzą do rozkładów (komórki oznaczone „LIMIT_CZASU”).

**Co się mieści (Malenki i Mały, tylko tam, gdzie miejsce ogranicza bardziej niż maksimum kreatora):**
- Cywilizacje przy 0 miast-państw: 8 (pula epoki) we wszystkich zmierzonych komórkach. Kreator nie wymaga tu zmiany.
- W części komórek 20–40% lądu liczba cywilizacji spada już przy zadanych miastach-państwach, nie tylko przy maksimum: np. Malenki wyspy 40% — przy 3 miastach-państwach w zapasie 4 cywilizacje, przy 0 miast-państw 8 (pula). Wiersz 40% w tabeli „Malenki, wyspy”.
- Maksimum razem (5 × 5 Malenki, 6 × 6 Mały) nie mieści się w zapasie w komórkach z tabeli niżej (bez oznaczenia „na granicy”). Na granicy (dokładnie 90%): Malenki wyspy 50%. Liczby zapasu każdej wymienionej komórki (największa wartość, przy której zmieściło się co najmniej 90% seedów; zgodne z pełnymi tabelami poniżej):

| Komórka | Cywilizacje przy min. miast-państw | Cywilizacje przy dom. miast-państw | Miasta-państwa na cywilizację przy min. cywilizacji | Miasta-państwa na cywilizację przy dom. cywilizacji |
|---|---|---|---|---|
| Malenki, kontynenty 20% | 3 | 2 | 6 | 3 |
| Malenki, kontynenty 30% | 6 | 5 | 8 | 7 |
| Malenki, kontynenty 50% | 7 | 6 | 9 (sufit) | 9 (sufit) |
| Malenki, kontynenty 60% (16 zmierzonych seedów, 4 przerwane) | 8 (pula) | 5 | 9 (sufit) | 9 (sufit) |
| Malenki, wyspy 20% | 4 | 3 | 8 | 4 |
| Malenki, wyspy 30% | 4 | 3 | 9 (sufit) | 6 |
| Malenki, wyspy 40% | 4 | 3 | 9 (sufit) | 4 |
| Malenki, wyspy 50% (na granicy) | 7 | 6 | 9 (sufit) | 9 (sufit) |
| Mały, kontynenty 20% | 6 | 5 | 8 | 8 |
| Mały, wyspy 20% | 5 | 4 | 8 | 5 |
| Mały, wyspy 30% | 7 | 6 | 9 (sufit) | 9 (sufit) |

Progi kreatora: Malenki — miasta-państwa 3/4, cywilizacje 2/3 (min./dom.); Mały — 4/5 i 3/4. Przy 0 miast-państw: 8 (pula) we wszystkich tych komórkach.

- Pary w zapasie (co najmniej 90% seedów): nie są wypisane pojedynczo, zob. akapit „Pary w zapasie” pod „Pełne tabele”.

**Rekomendacja:** wariant zapas (co najmniej 90% seedów); ostrzejszy = 100%, łagodniejszy = 50% (kolumny w tabelach niżej). Wyniki nie są monotoniczne (np. Malenki kontynenty 50%: 6 przy 4 miastach-państwach = 100%, 5 przy 4 = 90%), więc każdą parę czytaj osobno.

**Duży, Ogromny, Superogromny: NIE_ZMIERZONO** (liczby miast; limity z pozycji 26 ich nie dotyczą). Czasy jednej mapy: sekcja „Większe rozmiary” na końcu pliku.

---

## Pełne tabele (wszystkie komórki)

Każda komórka: **ostrzejszy · zapas · łagodniejszy**. Ostrzejszy = wszystkie seedy (100%), zapas = co najmniej 90% seedów, łagodniejszy = co najmniej 50% seedów. Liczba to największa wartość, przy której odpowiedni odsetek seedów zmieścił wszystko, co zadano. `(pula)` = limit daje pula cywilizacji epoki (8), `(sufit)` = sufit kreatora (9 miast-państw), `brak` = żaden poziom nie spełnił progu. Kolumna gen: 1 = FAITHFUL (runda 1), 2 = CURRENT (Malenki i Mały: wszystkie komórki zmierzone w rundzie 4, po poprawce filtra miast; Malenki 60–80% i Mały wyspy 60–80% pierwszy raz na CURRENT w rundzie 4).

**Pary w zapasie (co najmniej 90% seedów) — nie są wypisywane pojedynczo.** Przy progu 90% jest 887 par (cywilizacje × miasta-państwa) w 28 komórkach Malenkiego i Małego (gen 2), więc lista byłaby niepełna albo nieczytelna. Wartości zapasu są w tabelach niżej (środkowa liczba w każdej trójce, definicja w akapicie powyżej). Pojedynczą parę sprawdza się w `tests/p6_d4_civ_capacity_data/agregat-pomiar.csv`: wiersz z `gen` = 2, `k_req` (cywilizacje), `c_req` (miasta-państwa), kolumna `share_fits` (udział seedów, które się zmieściły; próg 0,90).

**Minimum, 10. centyl i mediana** postawionych cywilizacji i miast-państw (kryterium 5) są w `tests/p6_d4_civ_capacity_data/agregat-pomiar.csv`, kolumny `civs_min`, `civs_p10`, `civs_med`, `cs_min`, `cs_p10`, `cs_med`, `cs_civ_min`, `cs_civ_p10`, `cs_civ_med` (jeden wiersz na komórkę; `n_limit` = mapy przerwane). Standardowy w tym pliku: dane rundy 1.

## Malenki, kontynenty

| Udział lądu | Cywilizacje przy 0 miast-państw | Cywilizacje przy min. miast-państw | Cywilizacje przy dom. miast-państw | Miasta-państwa na cywilizację przy min. cywilizacji | Miasta-państwa na cywilizację przy dom. cywilizacji | Seedy bez klastra gracza przy 0 miast-państw (maks. po cywilizacjach) | Seedy zmierzone |
|---|---|---|---|---|---|---|---|
| 80% | 8 (pula) · 8 (pula) · 8 (pula) | 8 (pula) · 8 (pula) · 8 (pula) | 8 (pula) · 8 (pula) · 8 (pula) | 9 (sufit) · 9 (sufit) · 9 (sufit) | 9 (sufit) · 9 (sufit) · 9 (sufit) | 0 | 10 (gen 2); przerwane LIMIT_CZASU: 10 |
| 70% | 8 (pula) · 8 (pula) · 8 (pula) | 8 (pula) · 8 (pula) · 8 (pula) | 8 (pula) · 8 (pula) · 8 (pula) | 9 (sufit) · 9 (sufit) · 9 (sufit) | 9 (sufit) · 9 (sufit) · 9 (sufit) | 0 | 7 (gen 2); przerwane LIMIT_CZASU: 13 |
| 60% | 8 (pula) · 8 (pula) · 8 (pula) | 8 (pula) · 8 (pula) · 8 (pula) | 4 · 5 · 8 (pula) | 9 (sufit) · 9 (sufit) · 9 (sufit) | 8 · 9 (sufit) · 9 (sufit) | 0 | 16 (gen 2); przerwane LIMIT_CZASU: 4 |
| 50% | 8 (pula) · 8 (pula) · 8 (pula) | 6 · 7 · 8 (pula) | 6 · 6 · 7 | 9 (sufit) · 9 (sufit) · 9 (sufit) | 8 · 9 (sufit) · 9 (sufit) | 0 | 20 (gen 2) |
| 40% | 8 (pula) · 8 (pula) · 8 (pula) | 5 · 6 · 8 (pula) | 5 · 6 · 6 | 8 · 9 (sufit) · 9 (sufit) | 4 · 7 · 9 (sufit) | 0 | 20 (gen 2) |
| 30% | 8 (pula) · 8 (pula) · 8 (pula) | 5 · 6 · 7 | 4 · 5 · 6 | 4 · 8 · 9 (sufit) | 6 · 7 · 9 (sufit) | 0 | 20 (gen 2) |
| 20% | 8 (pula) · 8 (pula) · 8 (pula) | 3 · 3 · 4 | 2 · 2 · 4 | 5 · 6 · 8 | 3 · 3 · 5 | 0 | 20 (gen 2) |

## Malenki, wyspy

| Udział lądu | Cywilizacje przy 0 miast-państw | Cywilizacje przy min. miast-państw | Cywilizacje przy dom. miast-państw | Miasta-państwa na cywilizację przy min. cywilizacji | Miasta-państwa na cywilizację przy dom. cywilizacji | Seedy bez klastra gracza przy 0 miast-państw (maks. po cywilizacjach) | Seedy zmierzone |
|---|---|---|---|---|---|---|---|
| 80% | 8 (pula) · 8 (pula) · 8 (pula) | 7 · 8 (pula) · 8 (pula) | 7 · 7 · 8 (pula) | 9 (sufit) · 9 (sufit) · 9 (sufit) | 9 (sufit) · 9 (sufit) · 9 (sufit) | 0 | 20 (gen 2) |
| 70% | 8 (pula) · 8 (pula) · 8 (pula) | 7 · 8 (pula) · 8 (pula) | 7 · 7 · 8 (pula) | 9 (sufit) · 9 (sufit) · 9 (sufit) | 9 (sufit) · 9 (sufit) · 9 (sufit) | 0 | 20 (gen 2) |
| 60% | 8 (pula) · 8 (pula) · 8 (pula) | 7 · 8 (pula) · 8 (pula) | 4 · 8 (pula) · 8 (pula) | 9 (sufit) · 9 (sufit) · 9 (sufit) | 8 · 9 (sufit) · 9 (sufit) | 0 | 20 (gen 2) |
| 50% | 8 (pula) · 8 (pula) · 8 (pula) | 6 · 7 · 8 (pula) | 4 · 6 · 8 (pula) | 9 (sufit) · 9 (sufit) · 9 (sufit) | 6 · 9 (sufit) · 9 (sufit) | 0 | 20 (gen 2) |
| 40% | 8 (pula) · 8 (pula) · 8 (pula) | 3 · 4 · 5 | 3 · 3 · 5 | 6 · 9 (sufit) · 9 (sufit) | 4 · 4 · 9 (sufit) | 0 | 20 (gen 2) |
| 30% | 8 (pula) · 8 (pula) · 8 (pula) | 3 · 4 · 6 | 2 · 3 · 5 | 9 (sufit) · 9 (sufit) · 9 (sufit) | 3 · 6 · 9 (sufit) | 0 | 20 (gen 2) |
| 20% | 8 (pula) · 8 (pula) · 8 (pula) | 4 · 4 · 6 | 2 · 3 · 4 | 4 · 8 · 9 (sufit) | 1 · 4 · 8 | 0 | 20 (gen 2) |

## Mały, kontynenty

| Udział lądu | Cywilizacje przy 0 miast-państw | Cywilizacje przy min. miast-państw | Cywilizacje przy dom. miast-państw | Miasta-państwa na cywilizację przy min. cywilizacji | Miasta-państwa na cywilizację przy dom. cywilizacji | Seedy bez klastra gracza przy 0 miast-państw (maks. po cywilizacjach) | Seedy zmierzone |
|---|---|---|---|---|---|---|---|
| 80% | 8 (pula) · 8 (pula) · 8 (pula) | 8 (pula) · 8 (pula) · 8 (pula) | 8 (pula) · 8 (pula) · 8 (pula) | 9 (sufit) · 9 (sufit) · 9 (sufit) | 9 (sufit) · 9 (sufit) · 9 (sufit) | 0 | 17 (gen 2); przerwane LIMIT_CZASU: 3 |
| 70% | 8 (pula) · 8 (pula) · 8 (pula) | 8 (pula) · 8 (pula) · 8 (pula) | 8 (pula) · 8 (pula) · 8 (pula) | 9 (sufit) · 9 (sufit) · 9 (sufit) | 9 (sufit) · 9 (sufit) · 9 (sufit) | 0 | 19 (gen 2); przerwane LIMIT_CZASU: 1 |
| 60% | 8 (pula) · 8 (pula) · 8 (pula) | 8 (pula) · 8 (pula) · 8 (pula) | 8 (pula) · 8 (pula) · 8 (pula) | 9 (sufit) · 9 (sufit) · 9 (sufit) | 9 (sufit) · 9 (sufit) · 9 (sufit) | 0 | 20 (gen 2) |
| 50% | 8 (pula) · 8 (pula) · 8 (pula) | 7 · 8 (pula) · 8 (pula) | 7 · 8 (pula) · 8 (pula) | 9 (sufit) · 9 (sufit) · 9 (sufit) | 9 (sufit) · 9 (sufit) · 9 (sufit) | 0 | 20 (gen 2) |
| 40% | 8 (pula) · 8 (pula) · 8 (pula) | 8 (pula) · 8 (pula) · 8 (pula) | 6 · 7 · 8 (pula) | 9 (sufit) · 9 (sufit) · 9 (sufit) | 9 (sufit) · 9 (sufit) · 9 (sufit) | 0 | 20 (gen 2) |
| 30% | 8 (pula) · 8 (pula) · 8 (pula) | 7 · 8 (pula) · 8 (pula) | 6 · 7 · 8 (pula) | 4 · 9 (sufit) · 9 (sufit) | 9 (sufit) · 9 (sufit) · 9 (sufit) | 0 | 20 (gen 2) |
| 20% | 8 (pula) · 8 (pula) · 8 (pula) | 5 · 6 · 7 | 4 · 5 · 6 | 6 · 8 · 9 (sufit) | 7 · 8 · 9 (sufit) | 0 | 20 (gen 2) |

## Mały, wyspy

| Udział lądu | Cywilizacje przy 0 miast-państw | Cywilizacje przy min. miast-państw | Cywilizacje przy dom. miast-państw | Miasta-państwa na cywilizację przy min. cywilizacji | Miasta-państwa na cywilizację przy dom. cywilizacji | Seedy bez klastra gracza przy 0 miast-państw (maks. po cywilizacjach) | Seedy zmierzone |
|---|---|---|---|---|---|---|---|
| 80% | 8 (pula) · 8 (pula) · 8 (pula) | 8 (pula) · 8 (pula) · 8 (pula) | 8 (pula) · 8 (pula) · 8 (pula) | 9 (sufit) · 9 (sufit) · 9 (sufit) | 9 (sufit) · 9 (sufit) · 9 (sufit) | 0 | 20 (gen 2) |
| 70% | 8 (pula) · 8 (pula) · 8 (pula) | 8 (pula) · 8 (pula) · 8 (pula) | 8 (pula) · 8 (pula) · 8 (pula) | 9 (sufit) · 9 (sufit) · 9 (sufit) | 9 (sufit) · 9 (sufit) · 9 (sufit) | 0 | 18 (gen 2); przerwane LIMIT_CZASU: 2 |
| 60% | 8 (pula) · 8 (pula) · 8 (pula) | 8 (pula) · 8 (pula) · 8 (pula) | 7 · 8 (pula) · 8 (pula) | 9 (sufit) · 9 (sufit) · 9 (sufit) | 9 (sufit) · 9 (sufit) · 9 (sufit) | 0 | 19 (gen 2); przerwane LIMIT_CZASU: 1 |
| 50% | 8 (pula) · 8 (pula) · 8 (pula) | 8 (pula) · 8 (pula) · 8 (pula) | 7 · 8 (pula) · 8 (pula) | 9 (sufit) · 9 (sufit) · 9 (sufit) | 9 (sufit) · 9 (sufit) · 9 (sufit) | 0 | 20 (gen 2) |
| 40% | 8 (pula) · 8 (pula) · 8 (pula) | 7 · 8 (pula) · 8 (pula) | 7 · 8 (pula) · 8 (pula) | 9 (sufit) · 9 (sufit) · 9 (sufit) | 7 · 9 (sufit) · 9 (sufit) | 0 | 20 (gen 2) |
| 30% | 8 (pula) · 8 (pula) · 8 (pula) | 6 · 7 · 8 (pula) | 6 · 6 · 8 (pula) | 7 · 9 (sufit) · 9 (sufit) | 5 · 9 (sufit) · 9 (sufit) | 0 | 20 (gen 2) |
| 20% | 8 (pula) · 8 (pula) · 8 (pula) | 4 · 5 · 7 | 3 · 4 · 6 | 5 · 8 · 9 (sufit) | 4 · 5 · 9 (sufit) | 0 | 20 (gen 2) |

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

## Ograniczenia pomiaru i poprawki

- **Poprawka filtra miast (runda 4, zarzuty 1–2 Evaluatora).** Pomiar liczy miasta naprawdę postawione przez filtr sesji: kopia reguły zakładania miasta z gry, w tej samej kolejności (stolica gracza, potem rywale tego samego typu, próg 5, potem przyjęte sloty z progiem 4, a 5 przy mieście-państwie). Nazwy funkcji i miejsca w kodzie są w raporcie rundy 5 (`26-operator-r5.md`). Walidacja: 46 uruchomień prawdziwej sesji (test walidacji sesji w `tests/p6_d4_civ_capacity.rs`) zgadza się z pomiarem w 46 z 46 przypadków; stary pomiar rozjeżdżał się w 15 z 46. Wpływ na udział seedów, w których mieści się maksimum (5 × 5 / 6 × 6; dla Malenkiego 60–80% i Małego wyspy 60–80% porównanie łączy zmianę filtra i generatora, bo stare dane były FAITHFUL): Malenki kontynenty 20%: 25% → 5%; 30%: 100% → 75%; 40%: 100% → 95%; 50%: 100% → 75%; 60%: 100% → 88%. Malenki wyspy 20%: 60% → 20%; 30%: 80% → 30%; 40%: 75% → 50%; 50%: 100% → 90%; 60–80%: 100% → 95%. Mały kontynenty 20%: 90% → 60%; 30%: 100% → 95%. Mały wyspy 20%: 75% → 45%; 30%: 95% → 80%; 40%: 100% → 95%.
- **Przerwane mapy (LIMIT_CZASU, limit 120 s na mapę).** Razem 34 z 560 map Malenkiego i Małego: Malenki kontynenty 60–80% (27 map: 80% — 10; 70% — 13; 60% — 4), Mały kontynenty 70–80% (4 mapy), Mały wyspy 60–70% (3 mapy). Liczba seedów w komórce jest w kolumnie „Seedy zmierzone”. Komórki z przerwanymi mapami są obciążone: Malenki kontynenty 70% ma 7 z 20 seedów, 80% — 10 z 20. Rozszerzenie limitu dla tych 34 map (np. do 600 s) to decyzja kierownika działu; nie wykonano.
- **Generator dla 60–80% (Malenki oba typy, Mały wyspy 60–80%).** W rundzie 1 mierzono FAITHFUL. W rundzie 4 przemierzono je na CURRENT, czyli generatorze, którym startuje nowa gra. Dane FAITHFUL usunięto z katalogu danych (kopia w historii gita, commit 208eb790f). Porównanie generatorów z rundy 2 (11 różnic w 1728 parach) obejmowało tylko udziały 20–50%.
- **Standardowy: dane rundy 1, sprzed poprawki filtra.** Nie przeliczono go po poprawce, więc jego kolumny nie uwzględniają filtra rywali i miast-państw z rundy 4. Kontrola rundy 4: wyspy 20–40%, seedy 1–5, CURRENT (15 map) — „brak” przy 0 miast-państw potwierdzony: 5 z 5 seedów bez klastra gracza na każdym udziale. Z 540 porównanych wierszy jeden różni się (20%, seed 3, k7 c7: civs 6 wobec 7). Ten sam seed na FAITHFUL z nowym filtrem daje wynik zgodny z danymi rundy 1, więc różnica pochodzi z generatora, nie z filtra. Wpływ filtra na pozostałe komórki Standardowego nie jest zmierzony.
- **Siatka przy maksimum miast-państw:** zmierzono cywilizacje 2, 3 i 5 dla Malenkiego (5 miast-państw na cywilizację) oraz 3, 4 i 6 dla Małego (6 miast-państw na cywilizację). Kolumna „cywilizacje przy maks. miast-państw” jest więc dolnym ograniczeniem tam, gdzie brakuje punktu pośredniego (np. 4 cywilizacje przy 5 miastach-państwach).
- **Start gracza (kryterium 7 dispatchu):** nie zmierzono; uzasadnienie w 14-operator-r2.md, „Uzupełnienie rundy 4”.
- **Duży, Ogromny, Superogromny:** patrz sekcja „Większe rozmiary” poniżej.

## Większe rozmiary (runda 4, poprawka po Final Control rundy 3)

Pomiar czasu jednej mapy: plik `tests/p6_d4_civ_capacity.rs`, generator CURRENT (gen 2), seed 1, 30% lądu, kontynenty, jeden przebieg na rozmiar. Dane: `tests/p6_d4_civ_capacity_data/mapy-czas-duze.csv`. Maszyna współdzielona (obciążenie 4–8 przy 4 rdzeniach); pojedynczy przebieg, nie stała.

| Rozmiar | Czas jednej mapy | Status | Uwaga |
|---|---|---|---|
| Duży (240×168) | 153 s | zmierzony | Runda 1 (FAITHFUL): 102,5 s |
| Ogromny (336×238) | > 1800 s | przerwany (limit 1800 s) | Runda 1 (FAITHFUL): > 1200 s, przerwany; wynik nieznany |
| Superogromny (672×476) | 929 s | zmierzony | Runda 1 (FAITHFUL): 677,8 s |

Liczba cywilizacji i miast-państw dla tych rozmiarów: **NIE_ZMIERZONO**. Limity z pozycji 26 dotyczą rozmiarów mniejszych niż Normalna; wpis ma tylko podać czas jednej mapy.
