# Tabela limitów kreatora — pomiar D4 (epoka kamień), runda 4

**Do akceptacji właściciela, nie decyzja.** Malenki i Mały: generator CURRENT (gen 2), filtr miast zgodny z sesją (runda 4, poprawka po zarzutach 1–2 Evaluatora; patrz „Ograniczenia”). Standardowy: dane rundy 1 (FAITHFUL), sprzed poprawki filtra, nie przeliczone.

**Definicje:** ostrzejszy = 100% seedów mieści wszystko; **zapas (proponowany) = co najmniej 90% seedów**; łagodniejszy = co najmniej 50%. Mapy przerwane limitem 120 s nie wchodzą do rozkładów (komórki oznaczone „LIMIT_CZASU”).

**Co się mieści (Malenki i Mały, tylko tam, gdzie miejsce ogranicza bardziej niż maksimum kreatora):**
- Cywilizacje przy 0 miast-państw: 8 (pula epoki) we wszystkich zmierzonych komórkach. Kreator nie wymaga tu zmiany.
- Maksimum razem (5 × 5 dla Malenkiego, 6 × 6 dla Małego) nie mieści się w zapasie w: Malenki kontynenty 20% (5%), 30% (75%), 50% (75%), 60% (87,5%); Malenki wyspy 20% (20%), 30% (30%), 40% (50%); Mały kontynenty 20% (60%); Mały wyspy 20% (45%), 30% (80%). Na granicy: Malenki wyspy 50% (90%).
- Pary w zapasie (co najmniej 90% seedów), liczby zmierzone, bez interpolacji:
  - Malenki kontynenty 20%: 3 cywilizacje przy 3 miastach-państwach (100%); 2 przy 6 (90%).
  - Malenki kontynenty 30%: 5 przy 4 (95%); 6 przy 3 (95%).
  - Malenki kontynenty 40%: 5 × 5 (95%) mieści się w zapasie.
  - Malenki kontynenty 50%: 6 przy 4 (100%); 5 przy 4 (90%); 7 przy 3 (90%).
  - Malenki kontynenty 60%: 5 przy 4 (94%).
  - Malenki wyspy 20%: 4 przy 3 (100%); 3 przy 4 (90%); 2 przy 8 (95%).
  - Malenki wyspy 30%: 4 przy 3 (95%); 3 przy 4 (95%); 3 przy 6 (90%); 2 przy 9 (100%).
  - Malenki wyspy 40%: 4 przy 3 (90%); 3 przy 4 (100%).
  - Malenki wyspy 50%–80%: 5 × 5 (90–95%) mieści się w zapasie.
  - Mały kontynenty 20%: 6 przy 4 (100%); 5 przy 5 (95%).
  - Mały kontynenty 30%: 6 × 6 (95%) mieści się w zapasie.
  - Mały wyspy 20%: 5 przy 4 (95%); 4 przy 5 (95%).
  - Mały wyspy 30%: 6 przy 5 (100%); 7 przy 4 (90%).
  - Mały wyspy 40%: 6 × 6 (95%) mieści się w zapasie.

**Rekomendacja:** wariant zapas (co najmniej 90% seedów). Ostrzejszy = kolumna 100%, łagodniejszy = kolumna 50% (pełne tabele niżej). Wyniki nie są monotoniczne w liczbie cywilizacji (np. Malenki kontynenty 50%: 6 przy 4 miastach-państwach = 100%, a 5 przy 4 = 90%), więc każdą parę trzeba czytać osobno.

**Duży, Ogromny, Superogromny: NIE_ZMIERZONO (liczby miast nie zmierzono).** Te rozmiary są większe niż Normalna, więc limity z pozycji 26 ich nie dotyczą. Zmierzono tylko czas jednej mapy (generator CURRENT, seed 1, 30% lądu, kontynenty; jeden przebieg na rozmiar): Duży 153 s; Superogromny 929 s; Ogromny nie skończył się w 1800 s (przerwany). Czasy z maszyny współdzielonej (obciążenie 4–8 przy 4 rdzeniach), więc są pojedynczym przebiegiem, nie stałą. Szczegóły: sekcja „Większe rozmiary” na końcu pliku.

---

## Pełne tabele (wszystkie komórki)

Każda komórka: **ostrzejszy · zapas · łagodniejszy**. Ostrzejszy = wszystkie seedy (100%), zapas = co najmniej 90% seedów, łagodniejszy = co najmniej 50% seedów. Liczba to największa wartość, przy której odpowiedni odsetek seedów zmieścił wszystko, co zadano. `(pula)` = limit daje pula cywilizacji epoki (8), `(sufit)` = sufit kreatora (9 miast-państw), `brak` = żaden poziom nie spełnił progu. Kolumna gen: 1 = FAITHFUL (runda 1), 2 = CURRENT (runda 4 dla Malenkiego i Małego).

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

- **Poprawka filtra miast (runda 4, zarzuty 1–2 Evaluatora).** Pomiar liczy miasta postawione przez filtr sesji: kopia `check_can_found` (`playable/first_city.rs:177-216`) w kolejności `found_first_city` (stolica gracza, potem rywale tego samego typu z `build_same_type_rival_candidate_hexes`, próg 5, potem przyjęte sloty z progiem 4, a 5 przy mieście-państwie). Walidacja: 46 uruchomień prawdziwej sesji (`PlayableGame::new` + `found_first_city`, test `d4_capacity_session_check`) zgadza się z pomiarem w 46 z 46 przypadków; stary pomiar rozjeżdżał się w 15 z 46. Wpływ na udział seedów, w których mieści się maksimum (5 × 5 / 6 × 6; dla Malenkiego 60–80% i Małego wyspy 60–80% porównanie łączy zmianę filtra i generatora, bo stare dane były FAITHFUL): Malenki kontynenty 20%: 25% → 5%; 30%: 100% → 75%; 40%: 100% → 95%; 50%: 100% → 75%; 60%: 100% → 88%. Malenki wyspy 20%: 60% → 20%; 30%: 80% → 30%; 40%: 75% → 50%; 50%: 100% → 90%; 60–80%: 100% → 95%. Mały kontynenty 20%: 90% → 60%; 30%: 100% → 95%. Mały wyspy 20%: 75% → 45%; 30%: 95% → 80%; 40%: 100% → 95%.
- **Przerwane mapy (LIMIT_CZASU, limit 120 s na mapę).** Razem 34 z 560 map Malenkiego i Małego: Malenki kontynenty 60–80% (27 map: 80% — 10; 70% — 13; 60% — 4), Mały kontynenty 70–80% (4 mapy), Mały wyspy 60–70% (3 mapy). Liczba seedów w komórce jest w kolumnie „Seedy zmierzone”. Komórki z przerwanymi mapami są obciążone: Malenki kontynenty 70% ma 7 z 20 seedów, 80% — 10 z 20. Rozszerzenie limitu dla tych 34 map (np. do 600 s) to decyzja kierownika działu; nie wykonano.
- **Generator dla 60–80% (Malenki oba typy, Mały wyspy 60–80%).** W rundzie 1 mierzono FAITHFUL. W rundzie 4 przemierzono je na CURRENT, czyli generatorze, którym startuje nowa gra. Dane FAITHFUL usunięto z katalogu danych (kopia w historii gita, commit 208eb790f). Porównanie generatorów z rundy 2 (11 różnic w 1728 parach) obejmowało tylko udziały 20–50%.
- **Standardowy: dane rundy 1, sprzed poprawki filtra.** Nie przeliczono go po poprawce, więc jego kolumny nie uwzględniają filtra rywali i miast-państw z rundy 4. Kontrola rundy 4: wyspy 20–40%, seedy 1–5, CURRENT (15 map) — „brak” przy 0 miast-państw potwierdzony: 5 z 5 seedów bez klastra gracza na każdym udziale. Z 540 porównanych wierszy jeden różni się (20%, seed 3, k7 c7: civs 6 wobec 7). Ten sam seed na FAITHFUL z nowym filtrem daje wynik zgodny z danymi rundy 1, więc różnica pochodzi z generatora, nie z filtra. Wpływ filtra na pozostałe komórki Standardowego nie jest zmierzony.
- **Siatka przy maksimum miast-państw:** zmierzono cywilizacje 2, 3 i 5 dla Malenkiego (5 miast-państw na cywilizację) oraz 3, 4 i 6 dla Małego (6 miast-państw na cywilizację). Kolumna „cywilizacje przy maks. miast-państw” jest więc dolnym ograniczeniem tam, gdzie brakuje punktu pośredniego (np. 4 cywilizacje przy 5 miastach-państwach).
- **Start gracza (kryterium 7 dispatchu):** nie zmierzono; uzasadnienie w 14-operator-r2.md, „Uzupełnienie rundy 4”.
- **Duży, Ogromny, Superogromny:** patrz sekcja „Większe rozmiary” poniżej.

## Większe rozmiary (runda 4, poprawka po Final Control rundy 3)

Pomiar czasu jednej mapy: test `d4_capacity_map_time`, generator CURRENT (gen 2), seed 1, 30% lądu, kontynenty, jeden przebieg na rozmiar. Dane: `tests/p6_d4_civ_capacity_data/mapy-czas-duze.csv`. Maszyna współdzielona (obciążenie 4–8 przy 4 rdzeniach); pojedynczy przebieg, nie stała.

| Rozmiar | Czas jednej mapy | Status | Uwaga |
|---|---|---|---|
| Duży (240×168) | 153 s | zmierzony | Runda 1 (FAITHFUL): 102,5 s |
| Ogromny (336×238) | > 1800 s | przerwany (limit 1800 s) | Runda 1 (FAITHFUL): > 1200 s, przerwany; wynik nieznany |
| Superogromny (672×476) | 929 s | zmierzony | Runda 1 (FAITHFUL): 677,8 s |

Liczba cywilizacji i miast-państw dla tych rozmiarów: **NIE_ZMIERZONO**. Limity z pozycji 26 dotyczą rozmiarów mniejszych niż Normalna; wpis ma tylko podać czas jednej mapy.
