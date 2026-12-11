# Tabela różnic map: baza 1a571aee1 vs kandydat 38284195 (LAKES5 r3)

Metoda: generujSwiat() z bazy i kandydata dla 20 konfiguracji testu map-gen-hash-identity (te same ziarna i parametry). Porównanie heks po heksie: zmienione terenBazowy, inne pola poza terenem. Składowe = spójne składowe zmienionych heksów (sąsiedztwo 6-kierunkowe; przybliżona liczba jezior, NIE liczba jezior z raportu lakes-end). Wszystkie zmienione heksy zmieniają się na 'morze' (na_Morze = zmienione_teren; inne_niz_Morze = 0). Kolumna 'inne_roznice_poza_terenem' = 0 we wszystkich konfiguracjach.

| konfiguracja | heksy | zmienione (-> morze) | składowe (jeziora ~) | inne różnice poza terenem |
|---|---|---|---|---|
| pangea-Maly-rzNormalnie-s42 | 7992 | 21 | 4 | 0 |
| pangea-Maly-rzNormalnie-s42-wdHigh | 7992 | 21 | 4 | 0 |
| pangea-Maly-rzDużo-s42 | 7992 | 5 | 1 | 0 |
| pangea-Standardowy-rzNormalnie-s42 | 20160 | 21 | 6 | 0 |
| pangea-Standardowy-rzDużo-s42 | 20160 | 27 | 4 | 0 |
| kontynenty-Maly-rzNormalnie-s42 | 7992 | 0 | 0 | 0 |
| kontynenty-Maly-rzDużo-s42 | 7992 | 12 | 3 | 0 |
| kontynenty-Standardowy-rzNormalnie-s42 | 20160 | 15 | 5 | 0 |
| kontynenty-Standardowy-rzDużo-s42 | 20160 | 21 | 4 | 0 |
| ziemia-Maly-rzNormalnie-s42 | 7992 | 0 | 0 | 0 |
| ziemia-Maly-rzDużo-s42 | 7992 | 0 | 0 | 0 |
| ziemia-Standardowy-rzNormalnie-s42 | 20160 | 15 | 4 | 0 |
| ziemia-Standardowy-rzDużo-s42 | 20160 | 7 | 2 | 0 |
| pangea-Standardowy-rzDuzo-s7 | 20160 | 24 | 6 | 0 |
| kontynenty-Standardowy-rzDuzo-s7 | 20160 | 8 | 2 | 0 |
| pangea-Standardowy-rzDuzo-pustynDuzo-s42 | 20160 | 25 | 6 | 0 |
| pangea-Maly-rzNormalnie-land80-s42 | 7992 | 23 | 6 | 0 |
| kontynenty-Standardowy-rzDużo-s42-wdLow | 20160 | 21 | 4 | 0 |
| kontynenty-Standardowy-rzDużo-s42-wdHigh | 20160 | 21 | 4 | 0 |
| pangea-Maly-rzNormalnie-s42-wdLow | 7992 | 21 | 4 | 0 |


Skróty hash-identity: 20/20 OK (log: /home/user/vb-lakes5-logs/hash.log).

## Obrona r4 (Operator, runda 4): uzupełnienie wiersza pangea-Maly-rzNormalnie-s42-wdHigh

- Wiersz dopisany i zweryfikowany ponownie (surowe wyjście `cmp.cjs`, konfiguracja pangea-Maly-rzNormalnie-s42-wdHigh, baza 1a571aee1 vs kandydat 206343cc0):
  `hexy=7992 zmienione_teren=21 na_Morze=21 inne_niz_Morze=0 skladowe=4 inne_roznice_poza_terenem=0`.
  Kierunek zmian: wszystkie 21 zmienionych heksów zmieniło terenBazowy NA 'morze' (zero zmian w inną stronę).
  Poprzedni przebieg klasyfikatora dał dla tej konfiguracji `na_Morze=0 inne_niz_Morze=21` (błąd kierunku, błędny przebieg; NIE używać).
- Skrót REF tej konfiguracji (28bbfac0...): sprawdzenie w przebiegu map-gen-hash-identity-test r4 (log: /home/user/vb-lakes5-r4/hash.log) — przy zakończeniu rundy wpis w tym logu był w toku; NIE podaję wyniku bez surowego wyjścia.
- Pozostałe 19 wierszy: generator (`gra/src`) nie zmienił się między 38284195 a 206343cc0 (`git diff --stat` puste dla gra/src i gra/data),
  więc wiersze z r3 pozostają aktualne. Pełny ponowny przebieg 20/20 (cmp.cjs, pliki: /home/user/vb-lakes5-r4/cmp-all.log) był w toku
  przy zakończeniu rundy; wyniki częściowe NIE zmieniają tabeli. NIE ZMIERZONO ponownie: skutek jezior w pozostałych 19 konfiguracjach (zakładany z r3).
