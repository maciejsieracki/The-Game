# Final Control #241 — ręczny zapis i wczytanie z menu w turach 3 i 10

**Werdykt: PASS WITH NOTES** dla wyłącznie ręcznego zapisu i odtworzenia nazwanego slotu z produkcyjnego menu w turach 3 i 10. **Gotowość tego zakresu do integracji: TAK.**

## Zakres i źródła

- Zweryfikowana baza: zdalny `main` `b6e86da1de42c81195bbaddede6d403653ea1f42`.
- Dowody Operatora: commit `8750d6f03a5c78a3a564dd7df9ef49383442d8f4` na `codex/test-zapisu-menu-241`.
- Raport Evaluatora: commit `952a71436bcc2462df2bbc453ef2123c22fb2a2d` na `codex/test-zapisu-menu-241-evaluator`.
- Przejrzałem runner, kompletny `result.json`, raport, pięć zarchiwizowanych zrzutów i lokalny pinned bundle. SHA-256 bundle’a to `98c23918d14ab05b4eb5c3da903ef7c0a124a2817b76955e9b07f837e11c9d1e`, zgodne z wartością oczekiwaną przez runner.

## Niezależne potwierdzenie

- Wynik runnera to `PASS`; `pageErrors` i `unexpected404` są puste.
- T3: UI potwierdza zapis `Q241 tura 3`; gra została rozwinięta do T6. Produkcyjna lista wczytywania zawiera nazwany slot, a UI potwierdza jego wczytanie. Stan po odtworzeniu zgadza się z oczekiwanym we wszystkich pięciu sprawdzanych polach: `turn=3`, `cities=9`, `units=12`, `playerCities=1`, `awaitingFirstCity=false`.
- T10: UI potwierdza zapis `Q241 tura 10`; gra została rozwinięta do T11. Produkcyjna lista zawiera nazwany slot, a UI potwierdza jego wczytanie. Te same pięć pól zgadza się z fixture: `turn=10`, `cities=9`, `units=23`, `playerCities=1`, `awaitingFirstCity=false`.
- Zrzuty pokazują konfigurację po założeniu stolicy, pauzę przy zapisie i stan gry po odtworzeniu w obu turach. Runner klika produkcyjne menu, dialogi i nazwane wiersze slotów; rozpoczęcie gry i założenie stolicy korzystają z hooków testowych, a postęp tur wywołuje ścieżkę końca tury silnika.

## Uwagi i granice werdyktu

- Nie uruchamiałem ponownie scenariusza w przeglądarce; zweryfikowałem zapisane artefakty i hash dostępnego pinned bundle’a.
- Fixture porównuje pięć wybranych pól. Nie dowodzi identyczności całego serializowanego zapisu ani zachowania wszystkich systemów gry.
- Ten werdykt nie zamyka pełnej macierzy SAVEMAT, pozostałych przypadków #241, autosave’ów ani testów żywności/zasobów.
- Obrona pominięta: Evaluator nie zgłosił konkretnych zarzutów wymagających odpowiedzi Operatora.
- Nie zmieniono plików produktu; ten raport nie wykonuje integracji, deployu ani publikacji wydania.
