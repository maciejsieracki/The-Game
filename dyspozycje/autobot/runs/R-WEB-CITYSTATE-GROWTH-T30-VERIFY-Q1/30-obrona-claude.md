# R-WEB-CITYSTATE-GROWTH-T30-VERIFY-Q1 — obrona Operatora (runda 2/5)

STATUS: PASS-WITH-NOTES
DOMAIN: GAME (pomiar; bez zmian w gra/src, gra/data, WERSJE.md)
TEMAT: R-WEB-CITYSTATE-GROWTH-T30-VERIFY-Q1
GOAL: skorygować raport 10-operator-claude.md tak, by każdy wniosek miał dowód z danych; usunąć korektę ręczną; wyłączyć jawnie okna po zdarzeniach (eliminacja gracza, zmiana własności miasta); odpowiedzieć na 8 zarzutów Evaluatora.
Baza: bfd310acf (kandydat). Zmiany: tylko ten raport (bez zmian kodu harnessu i danych).

## Źródło liczb

Wszystkie liczby poniżej pochodzą z `dane/compare.txt` (wyjście compare) oraz z `dane/run-*.json` (sprawdzone skryptem odczytu `perTurn[].dump.cities`, bez ręcznej edycji). Nazwa pliku zestawienia: `dane/compare.txt` (poprawna); `dane/compare-tabela.txt` NIE ISTNIEJE — błąd w 10-operator-claude.md. Dodatkowo istnieje `dane/compare-summary.json`.

## Odpowiedzi na zarzuty

### Zarzut 1 — korekta T30 spoza harnessu — PRZYJMUJĘ
Usunięto korektę „+3 pop Heliopolis” z tabeli i z werdyktu. Surowy wynik T30 (egipt/1337): suma rywali tego samego typu 8 vs grecy 12, różnica 4 — ROZNICA, zapisana jako surowa. T30 NIE wchodzi do werdyktu wzrostu z powodu zdarzenia własnościowego (zarzut 3); zob. odpowiedź 3.

### Zarzut 2 — niewyjaśniona różnica T11–T16 (1337) — PRZYJMUJĘ (nie zdiagnozowano)
Dane (compare.txt, run-*-1337.json):
- T11: egipt 3 (rywale 53/54/55 pop 1/1/1 → 2/2/2 dopiero w T12), grecy 6 (pop 2/2/2). Różnica 3 = 50%.
- T12: 6 vs 7; T16: 6 vs 10 (różnica 4 = 40%); T20: 11 vs 12 (OK).
- Błąd w 10-operator: dla grecy T8 podano „2,2,3”. Prawidłowo: T8 grecy = 1,1,2 (Sparta 1, Korynt 1, Teby 2).
- Świat NIE jest identyczny między wariantami: w T1 egipt/1337 ma 28 miast-państw, grecy/1337 ma 29 (`compare.txt`, linie T1). Zestawy właścicieli różnią się (np. właściciel 35 to „hetyci” w egipt/1337 i „egipt” w grecy/1337). Porównanie „po tym samym ziarnie” nie jest więc kontrolowanym eksperymentem na tych samych miastach.
- W T7 rywale różnią się wejściami wzrostu: egipt/1337 rywale mają poziomRacji 2/2/2 i wzrostProcent 14,25 u wszystkich; grecy/1337 mają poziomRacji 2/3/2,5 i wzrostProcent 17,25/15,75/19,5.
- Reguła neutralizacji jest symetryczna w kodzie: `growthCivMapForSameTypeRivals` (`gra/src/game/population-growth-v85.ts:166-180`) usuwa civ dla każdego rywala tego samego typu co dowolny człowiek, niezależnie od tego, który gracz to jest; wołana w `gra/src/game/turn-economy.ts:2211` i `:2704`. Asymetrii reguły nie wykazano.
- PRZYCZYNA NIE ZWERYFIKOWANA. Poprzednie zdanie „różnica może wynikać z położenia rywali” traktuję jako hipotezę, nie ustalenie. Wymagany jest rozkład wzrostu per miasto (składniki `computeGrowthPercentV85`), którego nie zebrano w tej rundzie.
- Kandydat BŁĘDU GRY NIE został potwierdzony linią kodu. Dispatch wymaga diagnozy `plik:linia` przed poprawką — brak diagnozy = brak poprawki. Zgłaszam jako temat diagnostyczny (zob. UWAGI-DLA-ORKIESTRATORA).

### Zarzut 3 — utrata Heliopolis w T26 opisana jako „nie zweryfikowano” — PRZYJMUJĘ
Dane: Heliopolis w T25: ownerId 54, pop 4. W T26: ownerId -1, pop 3. Grupa -1 rośnie z 2 miast / pop 2 (T25) do 3 miast / pop 5 (T26). To zmiana własności, nie wzrost. Przyczyna (barbarzyńcy vs inne) nie zweryfikowana. Okno pomiaru wzrostu dla egipt/1337 kończy się na T25; T26–T30 wyłączone jawnie (zob. tabelę poniżej).

### Zarzut 4 — spadek miast-państw 28 → 3 między T7 a T8 — PRZYJMUJĘ (częściowo zweryfikowane danymi)
Dane (egipt/1337, właściciele 1,3,4,5,7,8): T7 — właściciel 1: 2 miasta, 3: 1, 4: 1, 5: 2, 7: 1, 8: 1 (razem 8). T8 — właściciel 1: 4, 5: 4 (razem 8). Łączna liczba miast tych właścicieli nie zmienia się; miasta przechodzą do właścicieli 1 i 5 (cywilizacje obcego typu). Dla pozostałych ~20 właścicieli miast-państw nie prześledzono przeniesienia. Grupa „tego samego typu” (53/54/55) ma n=3 stale w T1–T25 w obu wariantach — ten spadek jej nie dotyczy. Przyczyna w kodzie (ścieżka klasyfikacji) NIE ZBADANA.

### Zarzut 5 — ziarno 4242: utrata jedynego miasta gracza — PRZYJMUJĘ
Dane (`compare.txt`): gracz n=0 od T22 (grecy/4242) i od T23 (egipt/4242). Wartości po eliminacji gracza NIE są dowodem neutralizacji przy żywym graczu. Okno ważne dla ziarna 4242: T1–T21 (w tym T11, T16, T20: różnica 0). T25 i T30 dla 4242 wykluczone z werdyktu. Przyczyna eliminacji NIE ZBADANA.

### Zarzut 6 — 4 przebiegi zamiast 8 — PRZYJMUJĘ jako uwagę
Wykonano 4 przebiegi (2 cywilizacje × 2 ziarna). Dispatch podaje „8”, nie zdefiniowano czym różnią się kolejne 4; nie wykonywano dodatkowych przebiegów. Decyzja o dołożeniu — po stronie orkiestratora.

### Zarzut 7 — presety playtestu: odczyt bez pomiaru — PRZYJMUJĘ
Część pomiarowa dla presetów: NIE ZMIERZONO. Powód: kopia `gra-patched` i `dist` z poprzedniej rundy zostały usunięte po sprzątaniu, a odbudowa harnessu i przejście presetów przez UI nie zostały wykonane w tej rundzie. Odczyt kodu (`main.ts:51768/52067/52297`, wywołania `runWorldEndTurn` z `_menuCivIdByOwner` ustawionym na gracza) pozostaje ustaleniem z kodu, nie z pomiaru. Presety mają `civTypesCount: 3` (`main.ts:51804, 52092, 52326`), a nie maksimum 14 — pomiar wymagałby powtórzenia przy 14.

### Zarzut 8 — niespójność nazwy pliku — PRZYJMUJĘ
Poprawna nazwa: `dane/compare.txt`. Odwołania do `dane/compare-tabela.txt` są błędne.

## Tabela (surowe liczby z compare.txt; suma populacji miast-państw tego samego typu co gracz: Egipt / Grecy)

| Ziarno | T11 | T16 | T20 | T25 | T30 | Status okna |
|---|---|---|---|---|---|---|
| 4242 | 6/6 (0) | 9/9 (0) | 11/11 (0) | 15/16 (1) | 19/19 (0) | okno ważne T1–T21; T22+ po eliminacji gracza (nie dowodzi) |
| 1337 | 3/6 (3, ROZNICA) | 6/10 (4, ROZNICA) | 11/12 (1, OK) | 12/12 (0, OK) | 8/12 (4, ROZNICA; surowo) | okno ważne T1–T25; T26–T30 po zmianie własności −1 (nie dowodzi) |

Werdykt:
- Ziarno 4242: w oknie T11–T21 różnica 0 (OK). Dowód dla ziarna 4242 ograniczony do T1–T21.
- Ziarno 1337: w oknie T1–T25 różnica 3–4 pop w T11–T16 (ponad 5%) — NIEWYJAŚNIONE, przyczyna NIE ZWERYFIKOWANA. Różnica spada do ≤1 od T20.
- Wniosek „różnica znika” NIE jest potwierdzony dla ziarna 1337 w T11–T16. Dla T20–T25 — potwierdzony (różnica ≤1).

Kontrola (gracz): 4242 — gracz traci jedyne miasto w T22/T23 (oba warianty). 1337 — Egipt pop 4 (T16) vs Grecy pop 3 (T16); różnica 1 zgodna z premią Egiptu (nie analizowano dalej).

## Ustawienia maksymalne (zasada testowania 2026-11-26)

Suwak Żywności 6 (WYŻYWIENIE_MAX), pula Pracy na ulepszenia 100%, trudność gry `hard`, trudność miast-państw `hard`, koszt jednostek `wysoki`, barbarzyńcy `trudny`, kultura i religia `trudny`, civTypesCount 14. `cityStatesCount` = 3 (parametr startu, nie zmieniano) — NIEJEDNOZNACZNE: nie wiadomo, czy wyższa wartość to maksimum; zapisano.

## TESTY

- Nie uruchamiano ponownie przebiegów; dane z 10-operator (4 przebiegi do T30, 0 stalli) są źródłem liczb.
- Sprawdzono liczbowo z danych: tabele T11–T30, liczby miast per właściciel (T7/T8), przeniesienie Heliopolis (T25→T26), eliminację gracza (T22/T23).
- Nie zmieniano kodu; `gra/src` nietknięty; bramki gra/src nie dotyczą.

## BLOKADY

- Przyczyna różnicy T11–T16 (1337): NIE ZWERYFIKOWANA (wymaga rozkładu składników wzrostu per miasto).
- Przyczyny: utrata Heliopolis (T26) i Memfis (eliminacja gracza) NIE ZWERYFIKOWANE.
- Presety: NIE ZMIERZONO na żywo.

## RUNDY

2/5. Runda 1: PASS-WITH-NOTES (10-operator-claude.md). Runda 2 (ta): odpowiedź na zarzuty 1–8; bez zmian kodu.

## NASTĘPNY KROK

Orkiestrator decyduje:
(a) temat diagnostyczny: rozkład składników `computeGrowthPercentV85` per miasto dla rywali 53/54/55 w T7–T16, obu wariantów 1337 (przyczyna różnicy 3–4 pop);
(b) temat diagnostyczny: ścieżka klasyfikacji miast-państw w T7→T8 (`csOwner` / `simplifiedDiplomacyOwners`);
(c) temat diagnostyczny: przyczyna eliminacji gracza w 4242 (T22/T23);
(d) decyzja o liczbie przebiegów (4 vs 8) i o powtórzeniu presetów przy civTypesCount 14.

DEPLOY/PUSH: NIE WYKONANO

## UWAGI-DLA-ORKIESTRATORA

- Znaleziska poza zakresem (do decyzji orkiestratora, nie zakładano tematów): (a)–(c) jak wyżej.
- Świat różni się między wariantami (28 vs 29 miast-państw w T1 dla tego samego ziarna) — ważne dla każdego przyszłego porównania „egipt vs grecy”.
- Błąd w 10-operator-claude.md: „G = 2,2,3 (T8)” powinno być „1,1,2”; nazwa pliku „compare-tabela.txt” błędna (poprawna: `compare.txt`). Oryginał nie był modyfikowany; korekty są w tym raporcie.
- Dane `dane/` ≈ 8,1 MB (w allowliście).
