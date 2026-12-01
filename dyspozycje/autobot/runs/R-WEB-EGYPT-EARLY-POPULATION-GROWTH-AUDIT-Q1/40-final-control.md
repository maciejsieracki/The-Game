# Final Control — obserwacja wzrostu Egiptu

**Werdykt: PASS-WITH-NOTES dla zamknięcia wąskiego dowodu obserwacyjnego FALA947.** Oceniono `7982c886` i niezależną ewaluację zapisaną w `71d72e2d` dla `R-WEB-EGYPT-EARLY-POPULATION-GROWTH-AUDIT-Q1`. Bez zmian produktu, push ani checkoutu.

## Rozstrzygnięcia

1. **Zakres/metryki — ODDAL z ograniczeniem.** Raport i JSON potwierdzają 25 ukończonych przejść (tury 1–26), próbki agregatów Egiptu i Grecji oraz timeout następnej tury. To wystarcza do zamknięcia jako ograniczonej obserwacji FALA947; nie osiągnięto celu 30 tur.
2. **Przyczynowość/kohorta — ODDAL ograniczenie jako jawnie zaakceptowaną granicę.** Brak stałych ID i dopasowania miast wyklucza wniosek przyczynowy. Nie zamyka to zgłoszonej anomalii ani nie przypisuje różnicy bonusowi Egiptu lub ustawieniom kultury/religii.
3. **Audytowalność/bramka — ODDAL jako blokadę, zachowaj uwagę.** Surowy stdout nie został zachowany, a runner ma warunkową ścieżkę zmiany zasobów. Artefakt twierdzi, że żadna próbka nie użyła obejścia; brak surowego logu ogranicza niezależne potwierdzenie, lecz nie dowodzi, że zmiana nastąpiła. Ograniczenie należy zachować przy obserwacji.
4. **FALA948 — ODDAL jako zarzut wobec FALA947, WYŁĄCZ FALA948.** Próba FALA948 zatrzymała się przed grywalną mapą (0 miast, 0 tur); jest blokadą środowiska i nie jest dowodem gameplay za ani przeciw wzrostowi Egiptu. Nie włączać jej do zamykanej obserwacji.
5. **Powtórzenie/audyt AI — ODDAL dla tego zakresu.** Nie powtarzać tej samej agregacji jako kohortowego/causal testu. Przyczynę można ponownie badać po uzyskaniu oryginalnego save/seed albo nowego testu z dopasowanymi, stałymi ID miast.

**Zakres zamknięcia:** wyłącznie zapis, że w FALA947 w tej konkretnej sesji zaobserwowano agregaty populacji podane w JSON. Anomalia i jej przyczyna pozostają nierozstrzygnięte. FALA948 pozostaje osobną blokadą INFRA. Gotowość do integracji kodu: nie dotyczy — nie ma zmiany kodu do integracji.

**Następna rola:** integrator/orkiestrator może odnotować zamknięcie ograniczonej obserwacji i utrzymać anomalię jako otwartą; nowy Operator jest kwalifikowany dopiero po uzyskaniu save/seed lub działającego środowiska do niezależnego pomiaru.
