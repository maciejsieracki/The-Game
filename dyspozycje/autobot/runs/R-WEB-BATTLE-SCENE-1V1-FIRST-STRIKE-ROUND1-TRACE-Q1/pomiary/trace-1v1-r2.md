# Scena 1 na 1, runda 2: slad pierwszego ciosu i kontrole (tryb pewny, seedy 1-6, obie orientacje)

Zrodlo: `pomiary/dane-surowe-r2.json.gz` (72 przebiegi). Sonda: `pomiary/_trace-entry-r2.ts` + driver `pomiary/_trace-driver-r2.cjs` (kopie; w gra/ nic nie zostaje). Wojownik vs Wojownik, Rownina, bez fortu, hit=pewne, sciezka pomin.

## Tabela 1: kontrole i wynik (12 przebiegow na konfiguracje = 6 seedow x 2 orientacje)

| Konfiguracja | Odleglosc start | Zamiana kolejnosci fal (K1) | Zatrzask wymuszony | Pierwszy cios rundy 1 (atk/def) | Obronca / atakujacy wygrywa | Mediana rund |
|---|---|---|---|---|---|---|
| B5: baza, start 5 kratek | 5 | nie | nie | 0/12 | 12 / 0 | 6.0 |
| D5: K1 obronca pierwszy (zamiana fal), 5 kratek | 5 | tak | nie | 12/0 | 0 / 12 | 7.0 |
| L5: zatrzask wymuszony, 5 kratek | 5 | nie | tak | 12/0 | 0 / 12 | 6.0 |
| B4: baza, start 4 kratki | 4 | nie | nie | 0/12 | 12 / 0 | 6.0 |
| D4: K1 obronca pierwszy, 4 kratki | 4 | tak | nie | 12/0 | 0 / 12 | 7.0 |
| L4: zatrzask wymuszony, 4 kratki | 4 | nie | tak | 12/0 | 0 / 12 | 6.0 |

## Tabela 2: slad rundy 1 (seed 1, orientacja barb; sekwencja identyczna dla wszystkich seedow i orientacji)

| Konfiguracja | Fala 1 | Fala 2 | Pierwszy cios | Pozycje w chwili ciosu (atk, def) | MP atakujacego po dojsciu do ciosu | Morale przed ciosem (atk/def) | Pierwsze 4 ciosy rundy 1 |
|---|---|---|---|---|---|---|---|
| b5 | atk:a0 | def:d0 | def (dmg 5) | atk 35 / def 36 | n/d (cios obroncy) | 50/50 | def dmg5; atk dmg3 |
| d5 | def:d0 | atk:a0 | atk (dmg 5) | atk 31 / def 32 | 4 | 50/50 | atk dmg5; def dmg3 |
| l5 | atk:a0 | def:d0 | atk (dmg 5) | atk 35 / def 36 | 0 | 50/50 | atk dmg5; def dmg3; def dmg3; atk dmg3 |
| b4 | atk:a0 | def:d0 | def (dmg 5) | atk 35 / def 36 | n/d (cios obroncy) | 50/50 | def dmg5; atk dmg3 |
| d4 | def:d0 | atk:a0 | atk (dmg 5) | atk 32 / def 33 | 4 | 50/50 | atk dmg5; def dmg3 |
| l4 | atk:a0 | def:d0 | atk (dmg 5) | atk 35 / def 36 | 1 | 50/50 | atk dmg5; def dmg3; def dmg3; atk dmg3 |

## Tabela 3: pierwszy cios per seed i orientacja (wszystkie 72 przebiegi)

| Konfiguracja | Seed | Orientacja (rola barb/player) | Pierwszy cios rundy 1 | Odleglosc start | Zwyciezca |
|---|---|---|---|---|---|
| b5 | 1 | barb | def | 5 | obronca |
| d5 | 1 | barb | atk | 5 | atakujacy |
| l5 | 1 | barb | atk | 5 | atakujacy |
| b4 | 1 | barb | def | 4 | obronca |
| l4 | 1 | barb | atk | 4 | atakujacy |
| d4 | 1 | barb | atk | 4 | atakujacy |
| b5 | 1 | player | def | 5 | obronca |
| d5 | 1 | player | atk | 5 | atakujacy |
| l5 | 1 | player | atk | 5 | atakujacy |
| b4 | 1 | player | def | 4 | obronca |
| l4 | 1 | player | atk | 4 | atakujacy |
| d4 | 1 | player | atk | 4 | atakujacy |
| b5 | 2 | barb | def | 5 | obronca |
| d5 | 2 | barb | atk | 5 | atakujacy |
| l5 | 2 | barb | atk | 5 | atakujacy |
| b4 | 2 | barb | def | 4 | obronca |
| l4 | 2 | barb | atk | 4 | atakujacy |
| d4 | 2 | barb | atk | 4 | atakujacy |
| b5 | 2 | player | def | 5 | obronca |
| d5 | 2 | player | atk | 5 | atakujacy |
| l5 | 2 | player | atk | 5 | atakujacy |
| b4 | 2 | player | def | 4 | obronca |
| l4 | 2 | player | atk | 4 | atakujacy |
| d4 | 2 | player | atk | 4 | atakujacy |
| b5 | 3 | barb | def | 5 | obronca |
| d5 | 3 | barb | atk | 5 | atakujacy |
| l5 | 3 | barb | atk | 5 | atakujacy |
| b4 | 3 | barb | def | 4 | obronca |
| l4 | 3 | barb | atk | 4 | atakujacy |
| d4 | 3 | barb | atk | 4 | atakujacy |
| b5 | 3 | player | def | 5 | obronca |
| d5 | 3 | player | atk | 5 | atakujacy |
| l5 | 3 | player | atk | 5 | atakujacy |
| b4 | 3 | player | def | 4 | obronca |
| l4 | 3 | player | atk | 4 | atakujacy |
| d4 | 3 | player | atk | 4 | atakujacy |
| b5 | 4 | barb | def | 5 | obronca |
| d5 | 4 | barb | atk | 5 | atakujacy |
| l5 | 4 | barb | atk | 5 | atakujacy |
| b4 | 4 | barb | def | 4 | obronca |
| l4 | 4 | barb | atk | 4 | atakujacy |
| d4 | 4 | barb | atk | 4 | atakujacy |
| b5 | 4 | player | def | 5 | obronca |
| d5 | 4 | player | atk | 5 | atakujacy |
| l5 | 4 | player | atk | 5 | atakujacy |
| b4 | 4 | player | def | 4 | obronca |
| l4 | 4 | player | atk | 4 | atakujacy |
| d4 | 4 | player | atk | 4 | atakujacy |
| b5 | 5 | barb | def | 5 | obronca |
| d5 | 5 | barb | atk | 5 | atakujacy |
| l5 | 5 | barb | atk | 5 | atakujacy |
| b4 | 5 | barb | def | 4 | obronca |
| l4 | 5 | barb | atk | 4 | atakujacy |
| d4 | 5 | barb | atk | 4 | atakujacy |
| b5 | 5 | player | def | 5 | obronca |
| d5 | 5 | player | atk | 5 | atakujacy |
| l5 | 5 | player | atk | 5 | atakujacy |
| b4 | 5 | player | def | 4 | obronca |
| l4 | 5 | player | atk | 4 | atakujacy |
| d4 | 5 | player | atk | 4 | atakujacy |
| b5 | 6 | barb | def | 5 | obronca |
| d5 | 6 | barb | atk | 5 | atakujacy |
| l5 | 6 | barb | atk | 5 | atakujacy |
| b4 | 6 | barb | def | 4 | obronca |
| l4 | 6 | barb | atk | 4 | atakujacy |
| d4 | 6 | barb | atk | 4 | atakujacy |
| b5 | 6 | player | def | 5 | obronca |
| d5 | 6 | player | atk | 5 | atakujacy |
| l5 | 6 | player | atk | 5 | atakujacy |
| b4 | 6 | player | def | 4 | obronca |
| l4 | 6 | player | atk | 4 | atakujacy |
| d4 | 6 | player | atk | 4 | atakujacy |
