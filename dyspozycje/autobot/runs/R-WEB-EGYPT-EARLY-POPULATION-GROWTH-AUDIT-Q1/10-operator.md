# R-WEB-EGYPT-EARLY-POPULATION-GROWTH-AUDIT-Q1 — Operator

**Status:** DIAGNOZA CZĘŚCIOWA; bez zmian w kodzie gry.
**Baza pomiaru:** `9b1d15444b0a08234eacdf72dfbc4eab0abd854f` (FALA 947).
**Zakres:** odtworzyć składnik wzrostu cywilizacja/epoka i porównać Egipt z Grekami przy identycznych wejściach.
**Ograniczenie:** nie otrzymałem pierwotnego zapisu, ziarna, tury ani ustawień nowej gry; rzeczywistej rozgrywki nie udało się więc odtworzyć.

## Reprodukcja

Uruchomiono istniejące testy na przypiętym commicie oraz nowy, wąski test odczytujący ten sam kod TypeScript co gra:

```sh
node dyspozycje/autobot/runs/R-WEB-EGYPT-EARLY-POPULATION-GROWTH-AUDIT-Q1/egypt-early-population-audit.cjs
node gra/tools/population-growth-v85-bonus-test.cjs
node gra/tools/population-civ-matrix-wiring-test.cjs
```

Test audytowy sprawdza wszystkie 15 cywilizacji × 3 epoki (45 wartości JSON względem `populationGrowthCivEraBonus`) i trzy porównania sumy wzrostu. W kontrolowanym fixture oba miasta są AI, mają ludność 3, racje 4, zdrowie 20, szczęście netto 10, brak spichlerza i brak pozostałych różnic. Trudność jest normalna; bonus człowieka nie wchodzi do obliczenia.

| Epoka | Egipt: bonus cywilizacji / wzrost łączny | Grecy: bonus cywilizacji / wzrost łączny | Różnica |
|---|---:|---:|---:|
| Kamień | +2 p.p. / 12,5% | +1 p.p. / 11,5% | +1 p.p. |
| Brąz | +3 p.p. / 13,5% | +2 p.p. / 12,5% | +1 p.p. |
| Żelazo | +4 p.p. / 14,5% | +3 p.p. / 13,5% | +1 p.p. |

## Wyniki i granice wniosku

- Test przypięty do commita potwierdził 45/45 wartości civ-era; w trzech sparowanych fixture’ach różnica Egipt–Grecy wyniosła dokładnie +1 p.p. na turę.
- Istniejący `population-growth-v85-bonus-test.cjs`: **71/71 PASS**; `population-civ-matrix-wiring-test.cjs`: **122/122 PASS**.
- Ta różnica sama nie tłumaczy obserwacji „miasta 10 kontra miasta 1–3” w pojedynczym porównaniu o równych wejściach. Egipt ma też w macierzy limitu ludności `+2`, a Grecy `+1`; wyższy limit może pozwolić Egiptowi rosnąć dłużej. Rzeczywisty wynik zależy również od wieku miasta, epoki startowej, faktycznie przyjętych racji, szczęścia/porządku, zdrowia i początkowego stanu imperiów.
- **Nieustalone:** czy w zgłoszonej rozgrywce wystąpił błąd, czy różnica wynikała z tych warunków. Ten test sprawdza statyczną ścieżkę wzrostu, nie symuluje całej nowej rozgrywki.

Do rozstrzygnięcia przyczyny potrzebny jest pierwotny zapis albo odtwarzalny seed wraz z turą i ustawieniami startu; wtedy należy porównać miasta podobnego wieku oraz zapisać ich racje rozliczone w turze, zdrowie, szczęście netto, epokę i cap. Do tego czasu wynik nie uzasadnia kolejnej zmiany balansu ani stwierdzenia, że zgłoszony przypadek został naprawiony.

## Artefakty

- `egypt-early-population-audit.cjs` — przypięty, powtarzalny test kontrolny.
- `gate-egypt-early-population-audit.txt` — wynik 45/45 i tabele fixture’ów.
- `gate-population-growth-v85-bonus-test.txt` — 71/71.
- `gate-population-civ-matrix-wiring-test.txt` — 122/122.
