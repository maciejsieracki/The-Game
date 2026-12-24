STATUS: PASS
DOMAIN: GAME
TEMAT: R-CLAUDE-D4-NAZWY-MIAST-KLASTER-20261223
GOAL: Nazwy miast startowych (stolica gracza, stolice obcych cywilizacji, miasta-państwa) w sesji portu są takie same jak w nowej grze webu dla tych samych map i ustawień, a dowodzi tego test na seedach.

WYNIK
- Blokada z rundy 1 usunięta: wektory p6_m12 mają nazwy z webu pinu 07d2fbd72, a 4 czerwone testy p6_m12_spawn są zielone.
- W tej rundzie zmienił się jeden plik poza katalogiem runu. Kod z 34dd27207 i kod testów bez zmian.
- Pomiar przed naprawą, mutacje i kryterium 5: raport 10-operator-r1.md, nie powtarzałem.

ZMIANY/COMMIT: 4aee2b33851097381a3125479ffff8c17ea1c94b (wektory); ten raport jest w następnym commicie
- rust-port/engine/tests/p6_m12_vectors/web-vectors.json, sha256 c16b909720c2b9b65ec8804d7a055751eeec38bf608eb9e3ea1e3bb7658392d5 (ta sama suma co w rundzie 1).

KRYTERIUM 7 (pochodzenie nazw i zakres zmiany)
- Źródło: świeży git archive pinu 07d2fbd72 (gra/src, gra/data). Skrypt 10-operator-r1-propozycja-m12-names.mjs uruchomił jego buildClusterSpawnPlan na wszystkich 385 zapisanych przypadkach.
- Zmienione: 211 nazw w 56 przypadkach.
- Dowód niezależny od skryptu: osobne porównanie całego JSON sprzed zmiany (34dd27207) i po niej, pole po polu, razem z kolejnością kluczy. Różnic 211, wszystkie pod cases/spawn/<nr>/result/slots/<nr>/nazwa, poza tym 0.
- Przykład: przypadek 34, slot 57, „Teby" → „Heliopolis".
- Przyczyna leży w kodzie webu, nie w danych: między 23dd158e9 a pinem civs.json i city-names-pools.json są identyczne, a cluster-spawn.ts zamienił zbiór per cywilizacja na jeden zbiór (commit webu ae4efd7c5).
- W nowym pliku nazwy powtarzają się tylko w przypadkach 372, 373 i 382. Mają one celowo puste listy nazw (namesLimit 0, bez pul), więc web daje nazwy zastępcze „Rywal 1", „Rywal 2" itd., liczone osobno dla każdej cywilizacji.

KRYTERIUM 8 (meta.pin)
Wartość edb8fb56 jest wpisana na stałe w generatorze gen-m12-vectors.mjs (linie 434 i 638) i nie zmieniła się, gdy commit 08ba9f38d przeliczył plik z webu 23dd158e9; pól pin i meta nie zmieniałem.

TESTY
| zestaw | runda 1 po naprawie | teraz |
|---|---|---|
| p6_m12_spawn | 4 zielone, 4 czerwone | 8/8 |
| p6_m12_compute | zielony | 12/12 |
| p6_m12_integration | zielony | 4/4 |
| p6_m12_tables | zielony | 5/5 |
| p6_d4_start_city_names | 3/3 | 3/3 (207,6 s) |

- cargo fmt --check i git diff --check: czyste. Diff wobec bazy 9731ca97e mieści się w allowliście z dopiskiem rundy 2.
- Nie powtarzałem clippy ani pozostałych testów z kryterium 6. Były zielone w rundzie 1, od tamtej pory nie zmienił się żaden plik .rs, a podmieniony JSON czytają tylko zestawy p6_m12_*.
- Pełny zestaw testów silnika: NIE_ZMIERZONO.

ZMIENIONE OCZEKIWANIA ISTNIEJĄCYCH TESTÓW
Tylko 211 nazw opisanych wyżej. Stare wartości odbiegają od webu pinu. Żadna asercja nie jest osłabiona ani pominięta.

BLOKADY: brak
KANDYDATY: brak nowych

RUNDY: 2/5
NASTĘPNY KROK: Evaluator
DEPLOY/PUSH: NIE WYKONANO
