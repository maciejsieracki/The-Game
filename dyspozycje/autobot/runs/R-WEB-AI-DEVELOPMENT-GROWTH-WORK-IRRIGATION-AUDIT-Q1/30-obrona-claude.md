# 30-obrona-claude — R-WEB-AI-DEVELOPMENT-GROWTH-WORK-IRRIGATION-AUDIT-Q1, obrona Operatora (runda 1/5)

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-AI-DEVELOPMENT-GROWTH-WORK-IRRIGATION-AUDIT-Q1 (pomiar na żywo, bez zmian gra/src i gra/data)
BAZA KANDYDATA: 9927a84b99944a5fc6f0253336a76264970e0be8 (raport Evaluatora a25e26ef97ea72cef0eb0eadd42292a1246e3187)
GOAL: odpowiedzieć na zarzuty Evaluatora; skorygować wnioski tam, gdzie dane tego nie niosą; nie dokładać pomiarów gry.

## Odpowiedź na zarzuty

### Zarzut 1 — przyczynowość racji i limitu żywności: PRZYJMUJĘ
- Zrzut (`dump.cities[*]`) rzeczywiście nie zawiera limitu Spichlerza, produkcji, zużycia ani prognozy UI: pole `magazyn` jest `null` dla wszystkich miast w każdej turze obu seedów (sprawdzone na `run-4242.trim.json.gz`, `perTurn[*].dump.cities`).
- Racja spada 6 → 2 / 2,5 u obu stron już w T4 (gracz T1 6,0 → T4 2,0; AI-1 T1 6,0 → T4 2,5), zgodnie z zarzutem.
- Zdanie „Różnica wynika z limitu bezpieczeństwa żywności, nie z ustawienia” jest w poprzednim raporcie przyczynowym bez pomiaru. Usunięte. Obecnie: hipoteza do sprawdzenia (patrz sekcja „Co pozostaje niezmierzone”).

### Zarzut 2 — „pierwszy rozjazd” na seedzie 1337: PRZYJMUJĘ
- Dane potwierdzają: seed 1337, T19 gracz 4 / AI-1 3, T25 gracz 5 / AI-1 4 (tabela z 10-operator, `run-1337`). Gracz wyprzedza AI do T25 przy zerowych ulepszeniach wokół miasta.
- Porównanie nie jest 1:1 (gracz 1 miasto, AI-1 w T30 należy do grupy 9–12 miast). Stąd nie ustalam pierwszego rozjazdu przewagi AI.
- Wniosek korygowany: **NIE_ODTWORZONO przewagi AI jako przyczynowego rozjazdu** — dane pokazują różnicę w liczbie miast i pozycji startowej, nie w mechanice. Jedyne stałe, zmierzone różnice: brak ulepszeń wokół miasta gracza (obie próby) i brak irygacji u obu stron.

### Zarzut 3 — pominięte anomalie Xi'an i Pekin (seed 4242): PRZYJMUJĘ
Potwierdzone na `run-4242.trim.json.gz`, `perTurn[*].dump.cities`:
- Xi'an: pop 5 (T17) → 4 (T18); pop 10 (T29) → 9 (T30). Wzrost ułamkowy 1,4425 zamrożony od T26 do T30 przy pop 10 (w T30 pop spada, ułamek nie zmienia się).
- Pekin: pop 9 (T27) → 10 (T28), wzrost ułamkowy 1,2197 zamrożony od T28 do T30 przy pop 10 (bez spadku populacji).
- Mechanizm nie jest ustalony. Hipoteza do sprawdzenia w kodzie (nie w tej rundzie): ułamek ≥ 1 przy osiągniętym limicie populacji nie przelicza się, a spadek populacji bez zmiany ułamka nie ma w zrzucie przyczyny (brak pola magazynu, brak stanu głodu).
- Kandydat do UWAG-DLA-ORKIESTRATORA (BŁĄD-GRY, do zweryfikowania osobnym tematem).

### Zarzut 4 — luki względem dispatchu: PRZYJMUJĘ (bez zmiany wniosku)
- Luki były oznaczone jako NIE_ZMIERZONO w 10-operator (Egipt, prognoza UI, księga Pracy, zestaw technologii AI, daty odblokowania, miasta-państwa, porównanie wersji, wielokrotne naliczanie wzrostu). Nie ukrywam ich.
- Potwierdzenie: `dump` zawiera `nauka` i `zbadane` tylko dla gracza (klucze `dump`: cities, placed, nauka, zbadane, aiPraca, rationDefaults). Nauka AI nie była zrzucana — NIE_ZMIERZONO.
- Do tej rundy nie dokładam pomiarów (zakres: poprawki raportu, bez nowych przebiegów).

### Zarzut 5 — przycięte dowody i tryb auto: CZĘŚCIOWO ODRZUCAM, CZĘŚCIOWO PRZYJMUJĘ
- ODRZUCAM część „brak humanTryb / policyAfter”: plik `run-human-auto-4242.trim.json.gz` zawiera klucze `humanTryb` = `"auto"` oraz `policyAfter` = `{"focus":"zrownowazone","tryb":"auto","pracaAutoPercent":100}`. Tryb auto jest zapisany w pliku.
- PRZYJMUJĘ: brak `startDump` i dziennika decyzji (w pliku jest tylko `decisionCountsByScopeReason`, zagregowane liczniki). Pełne JSON pozostają poza repo.
- PRZYJMUJĘ: wynik auto jest identyczny z domyślnym. Sprawdzone: `perTurn[*].praca` i `perTurn[*].dump.cities` dla `run-4242` i `run-human-auto-4242` są **identyczne** (porównanie tablic JSON, wynik `true`). Liczniki `decisionCountsByScopeReason` też są identyczne.
- PRZYJMUJĘ: hipoteza „brak administratora” pochodzi z odczytu kodu (`selectCitiesForAutoImprovement`, main.ts ~46100), NIE z uruchomionego wariantu z zatrudnionym administratorem. Zapisane jako hipoteza, nie jako ustalony fakt.

### Zarzut 6 — „pula AI jest wydawana”: PRZYJMUJĘ
- Dane: `dump.aiPraca` (`run-4242`): AI-1 (owner 1) 2,25 (T5), 23,5 (T10), 3 (T20), 3,75 (T30) — zgodnie z zarzutem.
- Wydatku nie zmierzono (brak księgi przepływów). Sformułowanie „AI wydaje swoją pulę” usunięte. Stwierdzam tylko: pula zmienia się niemonotonicznie (np. AI-4 22,5 → 71,25 → 35 w T10/T20/T30), co jest pośrednią przesłanką wydatku, nie pomiarem.

## Skorygowany wniosek (zastępuje poprzedni wniosek „rozjazd Praca → ulepszenia”)

1. **Stwierdzone (dane):**
   - Gracz gromadzi Pracę bez wydatku: pula gracza 39 (T10) → 116 (T20) → 196 (T30) w seedzie 4242; 72 → 191 → 354 w seedzie 1337 (`perTurn[*].praca`, ustawienie pracaAutoPercent 100).
   - Brak ulepszeń w promieniu miasta gracza w T1, T16, T30 (obie próby). Harness nie zatrudnił administratora ulepszeń.
   - Wariant `auto` jest numerycznie identyczny z domyślnym (zarzut 5).
   - Irygacja: 0 w każdej turze obu stron i obu seedów.
   - Racja miast obu stron spada do 1,0–2,5 od ok. T4–T19; różnica racji gracz–AI nie jest 1:1 (1 miasto gracza vs 9–12 AI).
   - Anomalia wzrostu w Xi'an i Pekinie (zarzut 3).
2. **Hipotezy (nie zmierzone):**
   - Brak administratora ulepszeń jest powodem braku wydatku Pracy gracza (wynika z kodu, nie z przebiegu z administratorem).
   - Spadek racji miast jest związany z limitem bezpieczeństwa żywności (nie potwierdzono; brak pól Spichlerza w zrzucie).
   - Irygacja: „Gospodarka wodna” jest w zestawie startowym gracza w T1 (`zbadane`), więc bramka badania dla gracza jest otwarta od początku; zestaw AI nie zmierzony.
3. **Pierwszy odtwarzalny rozjazd:** NIE_ODTWORZONO jako przewaga AI w łańcuchu populacja → Praca/Nauka → ulepszenia → żywność → wzrost. Odtwarzalnie stwierdzony jest tylko punkt 1 (Praca gracza bez wydatku przy braku administratora), który jest bramką harnessu/UI, a nie dowodem przewagi AI.

## Co pozostaje niezmierzone (NIE_ZMIERZONO)
- Księga przepływów Pracy (wpływy, premie, podział, utrzymanie), nauka AI, zestaw technologii AI i daty odblokowania irygacji.
- Limit Spichlerza, produkcja i zużycie żywności, prognoza UI vs rzeczywisty przyrost.
- Egipt vs gracz (symetryczne kultura/religia), miasta-państwa, porównanie wersji obecnej z wcześniejszą.
- Przebieg z zatrudnionym administratorem gracza (hipoteza z punktu 2.1).

## TESTY / BRAMKI
- W tej obronie NIE uruchamiano nowych przebiegów Chromium ani buildu; korekty dotyczą wyłącznie treści raportu i liczb odczytanych z istniejących JSON.
- Liczby z surowego wyjścia: skrypt odczytu `run-4242`, `run-1337`, `run-human-auto-4242` (gunzip + JSON.parse); identyczność praca/cities potwierdzona porównaniem tablic (`true`).
- `git diff --check`: wykonany przed commitem (patrz sekcja ZMIANY/COMMIT).

## BLOKADY
Brak blokad technicznych. Zarzuty 1, 2, 3, 6 przyjęte; zarzut 5 częściowo odrzucony z dowodem (humanTryb = "auto" w pliku).

## RUNDY
2/5 (runda obrony po werdykcie Evaluatora; werdykt Operatora w 10-operator-claude.md pozostaje jako dokument pierwotny).

## NASTĘPNY KROK
Evaluator weryfikuje korektę wniosków. Orkiestrator decyduje o wykonaniu UWAG-DLA-ORKIESTRATORA (poniżej), w tym o osobnym temacie weryfikacji anomalii wzrostu (zarzut 3).

## UWAGI-DLA-ORKIESTRATORA
1. BŁĄD-GRY kandydat (do osobnego tematu, nie naprawiany tutaj): ułamek wzrostu ≥ 1 przy pop 10 zamrożony i spadek pop bez zmiany ułamka (Xi'an T17→T18, T29→T30; Pekin od T28). Dowód: `run-4242.trim.json.gz`, `perTurn[*].dump.cities`.
2. Pytanie ABC do właściciela (z 10-operator, pkt 1, bez zmiany): czy wskaźnik „Budżet niewydany” ma pokazywać pulę Pracy także bez administratora ulepszeń.
3. Pomiar uzupełniający do przyszłej rundy (nie w tej): przebieg z zatrudnionym administratorem gracza, zapis pola magazynu w dumpie (obecnie `null`) i zrzut dziennika decyzji dla trybu auto.

## DEPLOY/PUSH
NIE WYKONANO (commit tylko pliku raportu obrony; bez push na main, bez deployu).
