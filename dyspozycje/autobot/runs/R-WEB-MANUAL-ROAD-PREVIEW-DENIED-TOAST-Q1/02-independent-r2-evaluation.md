# Niezależna ocena uzupełnienia dowodów R2 — komunikat podglądu drogi

**WERDYKT: PASS-WITH-NOTES.** Uzupełnienie zamyka blokadę braku dowodów Chromium z oceny `71d72e2d`; zachowanie poprawnego podglądu i pozostałe wymagane scenariusze są udokumentowane. Ruch 2 px odsłonił krawędź UX i wydatek przez ścieżkę zwykłego kliknięcia; kod poprawki tooltipu tego wydatku nie wprowadza.

## Przypięte źródła

- Kandydat kodu: `18ab0b7ea25a6f59404b40844c5bf172d66518be`.
- Dowody i raport Operatora: commit `38b075c312db592a826c545193aca27db3bec9e0`, potomkiem którego jest kandydat; commit dodaje wyłącznie dispatch-kopię, raport i zrzuty.
- Dispatch R2: `7bbd77e54848dbcc5adab3112570f75c00b74f5c`.
- Poprzednia ocena: `71d72e2dd3690b28e0f0639f04e095214de9b3c5` — FAIL z powodu braku dowodów live, a nie wykazanego błędu kodu.
- Baza porównania: `b6e86da1de42c81195bbaddede6d403653ea1f42`.

## Ocena dowodów i wymagań

- Raport Operatora wiąże zrzut bazowy z `b6e86da1`, a pozostałe próby z kandydatem `18ab0b7e`. Obraz przed poprawką pokazuje błędny chip na podglądzie, a obraz poprawnego przeciągania pokazuje trasę bez chipu. Zrzut po zwolnieniu przedstawia podgląd wyczyszczony po wydaniu 90 P za trzy odcinki.
- Zwykły hover i klik niedozwolonego heksa opisano jako zachowane; pula Pracy miała się nie zmienić. Zrzuty `04-normal-hex-hover.png` i `05-normal-hex-click.png` są bajtowo identyczne. Jest to spójne z brakiem widocznej zmiany po niedozwolonym kliknięciu, ale same obrazy nie dowodzą zdarzenia kliknięcia ani dokładnego salda; dokładne saldo pochodzi z zapisu Operatora, nie z czytelnego licznika UI.
- Próba obcego miasta wykazuje brak podglądu trasy i komunikat walidacyjny po zwolnieniu. Zachowanie własności jest więc obecne w pomiarze live na kandydacie.
- Ruch 2 px jest poniżej progu `DRAG_THRESHOLD`, ale po `mousedown` na własnym mieście warunek poprawki już ukrywa chip. Po `mouseup` nie powstała trasa wieloodcinkowa; uruchomiła się zwykła ścieżka pojedynczego kliknięcia i pula spadła o 30 P. Raport ten wynik jawnie ujawnia, zgodnie z żądaniem dispatchu zmierzenia ruchu przed progiem.

## Nowe zachowanie a regresja poprawki

Poprawka w `gra/src/main.ts` ukrywa chip podczas ruchu myszy, gdy `roadDragStartCity` jest uzbrojone. To wyjaśnia zniknięcie chipu już po 2 px, zanim rozpoznano przeciąganie. To nowa krawędź UX poprawki: chip pojedynczego pola znika podczas gestu, który nadal może zakończyć się zwykłym kliknięciem.

Wydatek 30 P wynika ze ścieżki zwykłego kliknięcia przy `moveDist < DRAG_THRESHOLD`; poprawka tooltipu nie zmienia warunku rozpoznania drag ani logiki budowania przy zwolnieniu. Nie jest więc wykazanym regresem kosztu wprowadzonego przez tę poprawkę. Jest to istniejące zachowanie / osobna krawędź obsługi gestu, którą warto skierować do osobnego UX triage. Dispatch R2 wymagał zachowanie zwykłego kliknięcia, a raport nie twierdzi, że 2 px to zaakceptowany drag.

## Bramy i ograniczenia

Ocena `71d72e2d` podaje PASS dla testu regresji wraz z mutacją, parytetu gracza (17/0), sieci dróg miejskich (57/0), TypeScript i `git diff --check`. W `38b075c31` nie ma zmian kodu ani testów, więc wyniki dotyczą tego samego kandydata `18ab0b7e`; nie powtarzałem ich w tej niezależnej ocenie.

Nie stwierdzam blokady do zamknięcia brakujących dowodów R2. Odnotować należy ograniczenie dowodowe identycznych zrzutów hover/klik oraz osobno rozważyć zachowanie 2 px. Dowody dotyczą lokalnego kandydata z Chromium, nie builda wdrożonej gry; raport Operatora sam zastrzega ten zakres.
