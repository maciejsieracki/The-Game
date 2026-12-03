# 30-obrona-claude — R-WEB-MAP-RIVER-Q47B-COAST-STREAMS-Q1 (obrona, runda 5/5)

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-MAP-RIVER-Q47B-COAST-STREAMS-Q1
GOAL: Odpowiedź na zarzuty Evaluatora r5 (raport 1525968da) wobec kandydata 97da2672a. Kod gry bez zmian: obrona dotyczy wyłącznie dowodów i wyjaśnień.
ZMIANY/COMMIT: brak zmian w `gra/`. Commit obejmuje tylko ten raport i plik dowodowy `evidence/q47b-r5-obrona-liczba-sciezek-84x60.md`. Kod kandydata pozostaje 46aac1e4a.

## Odpowiedzi na zarzuty

1. **Brak zmian przy wyłączonym B: PRZYJMUJĘ (doprecyzowanie, bez zmiany kodu).** Literalnie nie jest spełnione względem bazy 4aadd3f01, bo kandydat zawiera kod Q40=C. Operator tego nie nazwał w raporcie r5, to błąd opisu.
   DOWÓD (zmierzony w tej rundzie, `evidence/q47b-r5-obrona-liczba-sciezek-84x60.md`): na 6 mapach 84×60 (kontynenty i wyspy, seedy 42/7/777, rivers=high) liczba ścieżek i rodzaje dla kandydata z wyłączonym B są identyczne z gałęzią Q40=C (f6befb250). Wyłączenie B przywraca więc zachowanie Q40=C, a nie bazy.
   Wniosek: właściwy punkt odniesienia dla „B wyłączone” to Q40=C, nie 4aadd3f01. Ten sam wynik wynika z ładunku tabeli r5 (kolumna „B wył.”).

2. **rivers=high z wyłączonym B: PRZYJMUJĘ jako NIE_ZMIERZONO (luka).** Sieroty i naruszenia dopływów dla B wyłączonego przy rivers=high nie zostały zmierzone w tej rundzie. Częściowa przesłanka: dla 6 map high liczba ścieżek B wył. = Q40=C (punkt 1). Brak pełnego pomiaru sieci dla tej kombinacji.

3. **Zrzuty Chromium nie spełniają maksimum: PRZYJMUJĘ.** Zrzuty r5 (`evidence/q47b-r5-chromium-*.png`) powstały przy ograniczeniach haka opisanych w 10-operator-claude.md pkt 4: gęstość rzek „Normalnie”, ląd 30%, rozmiar 108×74 zamiast 84×60. Nie są dowodem maksimum ani identyfikacji strumieni B. Nie ponawiam w tej rundzie (koszt i brak możliwości odtworzenia maksimum bez zmiany haka). Ocena czytelności pozostaje NIE_ZMIERZONO.

4. **Mniej ścieżek na wyspach względem bazy: PRZYJMUJĘ, zbadane.** Przyczyna: Q40=C, nie B (dowód z punktu 1). Ustalenie ponad zarzut: na wyspach z rivers=high Q40=C nie daje ŻADNEJ ścieżki main, medium ani tributary; wszystkie ścieżki są krótkie (short), a pokryte heksy rzek spadają z 884–924 (baza) do 150–163. Kandydat (B wł. i wył.) ma tę samą cechę na wyspach (B wył. = Q40=C; B wł. daje 53–62 ścieżek, wszystkie short). To nie jest błąd wariantu B. Jest to skutek Q40=C dziedziczony przez kandydata i wymaga decyzji właściciela (Q40=C była już decyzją). Nie zmieniam kodu w obronie.

5. **Test trwa około 8 min: ODRZUCAM (brak zmiany).** Zarzut sam wskazuje „nie błąd”. Brak zmian.

6. **Pangea nieregularna FAIL 4/5 jako przedistniejące: PRZYJMUJĘ z dowodem.** `cmp` plików `evidence/q47b-r5-pangea-baza-4aadd3f01.jsonl` i `evidence/q47b-r5-pangea-kandydat.jsonl`: IDENTICAL (po 5 linii każdy, ten sam wynik na każdym seedzie). FAIL jest więc przedistniejący, nie regresja kandydata. Nie mierzę ponownie.

7. **Pokrycie wnętrz lądów (najdalszy ląd): PRZYJMUJĘ jako informację dla właściciela.** Liczby z `evidence/q47b-r5-najdalszy-lad.txt`: Ziemia 168×120 s7, r2 → kandydat: lądy dalej niż 5 heksów od rzeki 68 → 357; maks. odległość 8 → 9; lądy dalej niż 8 heksów 0 → 10. Mechanizm: pętla wariantu B kończy się po osiągnięciu limitu 7 pól między ujściami, więc mniej krótkich rzek wnętrza. Nie rozstrzygam wpływu na gracza; to decyzja właściciela.

## Bramki w tej rundzie
- Zakres obrony nie uruchamiał pełnego zestawu bramek. Wykonano pomiar generatora (npm ci --ignore-scripts w gra/, bez build i dev, bez zapisów w repo poza raportem i dowodem). Liczby z surowego wyjścia `node` (6 map × 4 warianty) są w evidence.
- Poprzednie bramki r5 (`river-coast-streams-q47b-test.cjs` 10/0, `river-tree-proportion-test.cjs --quick` 68/0, tsc) nie były ponownie uruchamiane w tej obronie na tym samym kodzie. Wyniki r5 pozostają jak w raporcie 10-operator-claude.md.

## Ograniczenia i uczciwość
- Dowody z tej obrony obejmują 6 map 84×60 (rivers=high), nie 40 map ani 168×120.
- Nie zbadano przyczyny braku ścieżek main/medium na wyspach w kodzie Q40=C (punkt 4). To jest zadanie dla zakresu Q40 lub dla decyzji właściciela, nie dla obrony.
- NIE_ZMIERZONO: sieroty i dopływy B wył. przy rivers=high (punkt 2); zrzuty w maksimum (punkt 3); czas generowania (informacja, Q54=A).

## Uwagi dla orkiestratora (poza zakresem obrony)
- Wyspy: Q40=C (dziedziczone przez kandydata) usuwa wszystkie ścieżki main/medium/tributary na mapach wysp z rivers=high (84×60). Wymaga decyzji właściciela przed wdrożeniem: czy to zamierzone.
- Prośba o decyzję właściciela (pytanie ABC wg zasad, nie do rozstrzygnięcia przez Operatora): pokrycie wnętrz lądów (punkt 7).

RUNDY: 5/5 (ta obrona jest ostatnią rundą tego ID; ostatni werdykt Evaluatora: zarzuty 1–7 wyżej).
NASTĘPNY KROK: Evaluator ocenia odpowiedzi; Final Control decyduje o wdrożeniu przy zgodzie na decyzje z punktu 4 i 7.
DEPLOY/PUSH: NIE WYKONANO
