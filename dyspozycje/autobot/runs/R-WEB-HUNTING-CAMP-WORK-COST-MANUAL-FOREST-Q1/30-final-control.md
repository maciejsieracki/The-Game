# Final Control — obóz łowiecki

**Kandydat:** `a66feded7` (`Correct hunting camp guide and encyclopedia details`), zawiera `6c2b13719` i korektę `e7b6bc347` z oceną pierwszego kandydata.  
**Werdykt:** `PASS-WITH-NOTES` dla ceny, warunku, zakresu ręcznej budowy i aktualizacji bundle; nie zamykać kontroli treści poradnika/CivPedii przed uzgodnieniem opisu plonów.  
**Metoda:** niezależny przegląd commita i uruchomienie testów w istniejącym worktree `/workspace/work/hunting-camp`. Bez zmian produktu, bez push.

## Ustalenia

1. **Zakres zmiany zgodny.** Koszt bazowy obozu w `terrain-improvements.json` wynosi teraz 5; kod skaluje koszt względem epoki właściciela. Własny test `improvement-cost-owner-era-test.cjs` potwierdza 5/10/20 Pracy dla Kamienia/Brązu/Żelaza. Ręczny kwalifikator nadal wymaga własnego terytorium, nakładki Las i istniejącego Tartaku na tym samym polu. Nie zmieniono selektora automatu ani kosztów innych ulepszeń w tym zakresie.
2. **Zakresy brzegowe ręcznej ścieżki przechodzą.** `oboz-lowiecki-wymaga-tartaku-test.cjs`: 33 PASS, 0 FAIL. Obejmuje las bez tartaku (odmowa), las z tartakiem (akceptacja), sześć typów terenu bazowego pod nakładką Las, koszt requestu w trzech epokach, brak Łowiectwa, brak lasu, tooltip CivPedia, brak regresji dostępności Tartaku oraz ograniczenie do właściwego heksu.
3. **Automat i yield regression przechodzą.** Ten sam test raportuje brak decyzji obozu bez Tartaku w scenariuszu A oraz 13 decyzji na wcześniej przygotowanych tartakach w B. Uwaga interpretacyjna: symulator A zaczyna bez Tartaków, ale mutuje mapę po każdej decyzji w turze; `hadTartakBefore=true` może znaczyć Tartak dodany wcześniej w tym samym przebiegu/turze, a nie ukończony przed rozpoczęciem tury. To potwierdza kolejność decyzji w symulacji, nie niezależnie wymóg ukończenia budowy w poprzedniej turze. `improvement-era-scaling-test.cjs`: 144 PASS, 0 FAIL.
4. **Poprawka po ocenie jest widoczna w źródłach i bundle.** Poradnik oraz hasło encyklopedii zawierają 5/10/20 i las na dowolnym podłożu z Tartakiem. `wikiBundle.json` ma odświeżony wpis CivPedia z tym samym kosztem i warunkiem. Poprzedni zarzut o starych 18 Pracy i dzikiej zwierzynie jest usunięty z tych treści.
5. **Otwarte uzgodnienie plonów w poradniku i CivPedii.** Hasło i poradnik opisują obóz jako `+1 żywność, +1 podatek`, a uproszczony zwrot jako `+1/t`. Model danych (`terrain-improvements.json`) ma w Kamieniu `zywnosc: 1`, `praca: 1`, `pieniadz: 1`, `handel: 2`; `improvementAdapter.ts` sumuje `handel` i `pieniadz` do Podatku, a test `improvement-era-scaling-test.cjs` potwierdza `+3 Podatku` w Kamieniu (`+5` Brąz, `+7` Żelazo) oraz rosnącą Pracę. Karta odkrycia Łowiectwa już opisuje `+1 Pracy, +3 podatku`, co potwierdza rozbieżność z hasłem/poradnikiem. Należy uzgodnić i poprawić opis/zwrot w obu źródłach (i odświeżyć bundle), albo jawnie uzasadnić skrót.

## Bramki i rekomendacja

- **Zamknięte:** koszt 5/10/20; teren i Tartak; ręczna ścieżka; aktualizacja CivPedia bundle; brak błędów w uruchomionych testach.
- **Do uzgodnienia przed pełnym zamknięciem:** zgodność plonów poradnika/hasła z modelem i kartą technologii. Po korekcie wystarczy kontrola diffu źródeł/bundle oraz ponowne odpalenie testu skali plonów i testu CivPedia/poradnika.
- Raport nie ocenia live UI ani nie stanowi zgody na integrację/wydanie.
