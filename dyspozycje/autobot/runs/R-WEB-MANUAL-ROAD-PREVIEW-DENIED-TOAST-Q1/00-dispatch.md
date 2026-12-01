STATUS: DISPATCH-READY — runda 2
DOMAIN: GAME / UI

# Mylący komunikat podczas podglądu ręcznej drogi

Zapis koordynatora przed rundą 2. Zgłoszenie ma istniejący wpis w rejestrze na intake (`01d486f7`), a kolejka `5ce5d698` odnotowuje powrót do Operatora. Ten dokument nie jest dispatch’em rundy 1.

## Cel
W trakcie prawidłowego przeciągania drogi między własnymi miastami gracz widzi podgląd trasy bez mylącego komunikatu walidacji pojedynczego pola. Zachować koszty, walidację własności i ciągłości, reguły budowy oraz zwykłe kliknięcie. Sprawdzić również minimalny ruch przed progiem przeciągania, wskazany przez Evaluatora.

## Wejście i zakres zmian
- Baza do porównania: ROBOCZA FALA 948, `main b6e86da1`; odczytać bieżący main przed pracą.
- Kandydat kodu `3b5573a1`, Evaluator `4785296f` i Final Control FAIL `1fde7d3dd` na `R-WEB-MANUAL-ROAD-DRAG-TOOLTIP-Q1`.
- Zakres: odpowiedni blok podglądu/hovera w `gra/src/main.ts`, testy ręcznej drogi oraz dowody i raporty w katalogu tego zgłoszenia. W raporcie Evaluatora dopuszczona korekta końcowych białych znaków bez zmiany werdyktu.

## Kryteria rundy 2
1. Test regresji przechodzi na kandydacie i zawodzi po usunięciu dokładnej instrukcji ukrycia komunikatu z badanego bloku.
2. Dowód z Chromium przed i po poprawce obejmuje poprawny podgląd, niedozwolony cel i zwykłe kliknięcie. Odnotować zachowanie ruchu przed progiem przeciągania. Jeśli środowisko blokuje pomiar, zachować dokładny błąd i zgłosić blokadę; nie zaliczać testu na podstawie statycznej kontroli.
3. Ukierunkowane testy ręcznych dróg, parytet gracza, sieć dróg miejskich, TypeScript i `git diff --check` przechodzą.
4. Najpierw raport Operatora z przypiętym commitem i dowodami, potem niezależny Evaluator i Final Control. Routing Operatora, Evaluatora i Final Control: Codex `gpt-6-luna/high`.
