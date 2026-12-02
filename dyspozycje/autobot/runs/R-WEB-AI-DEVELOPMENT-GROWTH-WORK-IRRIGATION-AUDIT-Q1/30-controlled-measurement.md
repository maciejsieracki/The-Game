# Uzupełnienie Operatora: ograniczony pomiar kontrolowany

## Zakres

Przygotowano nowy, deterministyczny fixture tylko-testowy na rzeczywistych helperach FALA949. Nie zmieniono gry, poprzednich prób ani ich raportów. Fixture rozdziela dwie ścieżki:

- `population-growth-v85.ts`: koszt racji, wkład racji do wzrostu i przyrost bufora ułamkowego, z ustalonym `fed=true` i innymi bonusami wyzerowanymi;
- `auto-improvements.ts` + `improvement-tech.ts`: kwalifikacja i wybór irygacji przy identycznym stanie mapy, mieście i puli Pracy.

Pełny skrypt, JSON wyniku i instrukcja odtworzenia: `evidence/controlled-fixture/README.md` oraz `measure.cjs`.

## Wynik

W stałym mieście pop 5 poziom racji 4 daje koszt 40 Żywności/turę, wkład 4,5% racji i ułamek wzrostu +0,275 na turę; poziom 6 daje koszt 60, wkład 7% oraz +0,4. W obu przypadkach zadziałał wspólny składnik małego miasta +1%; bonus spichlerza, zdrowia, szczęścia i cywilizacji był wyłączony. Tę część liczono osobno od mapy i decyzji inwestycyjnych.

W pickerze przed i po odblokowaniu użyto jednej farmy na kwalifikującym się polu rzecznym, jednego miasta, tego samego ownera/epoki, seed 42 i pool 200 z budżetem 33% (66 Pracy). Cena irygacji w epoce 2 to 60. Bez `Gospodarka wodna` picker zwrócił 0 irygacji; po jej dodaniu zwrócił 1 irygację za 60. Przy odblokowanej technologii i puli 150 (pułap 49,5) zwrócił 0 — koszt był ponad budżetem. Nie było grantu, ruchów tury, zmiany puli w trakcie ani stanu asymetrycznego między wariantami.

**Wąski wniosek:** sam tech gate blokuje irygację do odblokowania, a po odblokowaniu picker potrzebuje również budżetu, który pokrywa jej koszt. Wynik pokazuje tylko decyzję prawdziwego pickera na kontrolowanych wejściach. Nie mierzy przepływu Pracy i żywności podczas pełnego `endTurn`, nie ustala wzrostu populacji po postawieniu ulepszenia ani zachowania w zapisie użytkownika.

## Powiązanie z obserwacją pierwotną

Oryginalnej sesji nie odtworzono. Raporty evaluator/Operatora wskazują brak pierwotnego save/seedu i konfiguracji startowej. Ten test to nowy, ograniczony dowód o helperach, nie odpowiedź na to, co zaszło w tamtej rozgrywce; jej atrybucja pozostaje **BLOCK** do chwili uzyskania zapisu albo powtarzalnego seeda/ustawień.

## Kontrole

Uruchomiono skrypt dwukrotnie; obie emisje JSON były identyczne. Oczekiwane bramki `rationGrowthPolicy.decision` oraz `irrigationSpendingBoundary.decision` zwróciły PASS. Wykorzystano read-only helpery z FALA949 `c43bb3b279115395fd41adaa9c7f0f7174e213a2`; modyfikacje wcześniejszego, lokalnego live-probe do `main.ts` i runnera nie są używane przez tę próbę. Sumy SHA modułów i wyników w README. Brak zmian kodu gry/produktu, push ani ingerencji w poprzednie wyniki.
