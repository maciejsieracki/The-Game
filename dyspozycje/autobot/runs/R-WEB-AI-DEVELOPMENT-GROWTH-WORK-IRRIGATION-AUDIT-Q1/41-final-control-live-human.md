# Final Control — ręczna próba FALA949

**Kontrolowany HEAD:** `4c65d22d7d4b7d5e90e7a1db2fbab6fc89d2fb7e` (`codex/ai-development-growth-irrigation-audit-q1`).  
**Dowody:** operator ręcznej próby `6d4bcf7d34d70f28db349a300d45ab6312cdac15`; operator oddzielnego builda diagnostycznego `23eb94c51`; recenzje `c18d1e3ec` i `4c65d22d7`.  
**Werdykt:** **zamknąć jako opisową próbę ręczną do T20 z udokumentowanymi ograniczeniami; nie zamykać jako rozstrzygającego audytu przyczynowego wzrostu AI względem gracza ani irygacji.**

## Ustalenia

- **Próba ręczna, wydany build FALA949:** człowiek grał bez autopilota. W T20 Rzym miał populację 4, żywność 0 i przepływ żywności −6/t; skarbiec 34 (−5/t), Praca 127, Nauka 79. Próbki agregatów AI wynosiły `[6,6,5,5]`. Kapua była 4-osobowa w T20; zapisane punkty kontrolne to T4/T13/T20, więc nie dowodzą, kiedy Rzym i Kapua się zrównały ani przewagi Rzymu pośrednio. Jest to opis konkretnego przebiegu, nie dopasowane porównanie miast. Gracz wybrał Pałac (64 Pracy), ukończony między T15 a T16, i badania; irygacji nie postawiono.
- **Oddzielna próba na lokalnym buildzie diagnostycznym:** poprawne wiersze per miasto istnieją tylko dla T2–T11. Są stałe ID miast, populacja, bufor i rozbicie wzrostu, ale to inna świeża gra: Rzym miał racje 4 i domyślne badania, podczas gdy próba ręczna miała racje 5 i ręcznie wybrane badania. Nie należy łączyć obu przebiegów jako jednej trajektorii ani ekstrapolować telemetrii do T20.
- **Wydatki diagnostycznego AI:** 132 komunikaty zakupu potwierdzają 32 farmy × 20 + 2 tartaki × 25 = **690 Pracy** oraz 98 ukończeń technologii × 20 = **1 960 Nauki**. Komunikaty sukcesu są emitowane po odjęciu kosztu. Zapisany turn dla zdarzeń to `{}`, więc wydatków nie da się przypisać do tur; pula `autoImprovementCost` nie jest księgą wydatków. Snapshoty nie zawierają irygacji.
- Recenzje niezależne potwierdzają zakres dowodów, a nie odtwarzają pełnej gry. Nie ma identyfikatorów miast dla agregatów z próby T20, porównywalnego dziennika wydatków/badań dla tej próby ani wspólnych ustawień i lokacji między przebiegami. Brak danych nie pozwala wskazać przyczyny obserwowanych różnic.

## Kontrole i granice zamknięcia

Read-only przeliczenie JSON potwierdziło punkt T20 i punkty Kapui; kontrola telemetrii potwierdziła tury T2–T11; zliczenie pliku zdarzeń dało 32 farmy, 2 tartaki i 98 technologii. SHA-256: telemetria `e20c8d80391bf8062c4594d7cec22a243e40234e5d424824436e6a4d4cbd0ce5`, zdarzenia `0db3ac7e7441db11e8515b6a43608773ba2912883755bc73e0d825d176d5d46f`, podsumowanie diagnostyczne `0551fa5a6675fad28568128a65b4cd830481c0a947ce1d088c992b69ea7fc98e`.

Nie powtarzano wielogodzinnej gry; nie uruchamiano testów ani buildu, nie zmieniano gry/danych i nie wykonywano push. Dalsze wnioskowanie przyczynowe wymaga nowego kontrolowanego przebiegu z per-turową telemetrią dla stałych ID miast, dziennikiem wydatków i porównywalnymi ustawieniami; nie jest to warunek zamknięcia tej opisowej próby.
