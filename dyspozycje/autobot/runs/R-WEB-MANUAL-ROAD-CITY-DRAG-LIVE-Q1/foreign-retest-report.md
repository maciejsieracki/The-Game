# Uzupełniająca próba obcego miasta — 2026-12-01

## Zakres i izolacja

- Odczytano kolejkę `origin/codex/auto-infra-roads-frontier-intake` i raport Evaluatora `2f4b23e6` (`12-evaluator-live-four-cases.md`). Zarzut E1: obcy cel testowano z 0 Pracy, więc nie dało się oddzielić odrzucenia celu od braku zasobów.
- Uruchomiono niezależny headless Chromium z osobnym kontekstem i lokalnym HTTP na porcie 18765, na bundlu `gra-robocza/Gra-ROBOCZA.html` (wydanie FALA 948; `origin/main` `b6e86da1`). Nie użyto wspólnego okna ani zapisu gry. Repozytorium i kod gry pozostały nietknięte.
- Świat utworzono w osobnej sesji przez normalną ścieżkę nowej gry; hook `?civTest=1` przygotował tylko stan scenariusza i pulę Pracy. Przed próbą stan: gracz 0, Rzym `(29,49)`, obce miasto-państwo Ostia `(31,52)`, właściciel 15, Praca 120. UI pokazywał Drogę za 30 P, zatem pula wystarczała na co najmniej jeden odcinek. Tryb budowy i Droga były aktywne.

## Wejście i wynik

Playwright wysłał dwa gesty przez `page.mouse`: `move → LMB down → move` (10 kroków) → zrzut podglądu → `LMB up`; cele kursora ustawiono odpowiednio `(720,475)→(1040,670)` i `(675,457)→(1036,670)`. Punkty końcowe kierowano z widocznego kafla Rzymu na widoczny kafel obcego miasta-państwa Ostii.

- W zrzucie w trakcie pierwszej próby nie było podglądu trasy. Widać czerwony chip `Niedozwolone — Droga musi łączyć się z miastem lub już istniejącą drogą`.
- Praca pozostała 120 po zwolnieniu przy obu próbach.
- Nie widać nowych dróg ani zmiany korytarza na zrzucie po próbie; stan miast/właścicieli pozostał taki sam.
- To zamyka lukę 0-Pracy z E1: brak budowy wystąpił przy dodatniej puli większej od kosztu pojedynczego odcinka. Wynik jest zgodny z blokadą obcego miasta jako celu; nie wykazał kosztowego odrzucenia.

## Artefakty i granice

- `/dev/shm/road-foreign-retest-open.png` — przed gestem, aktywny tryb budowania.
- `/dev/shm/road-foreign-retest-preview.png` — zrzut podczas gestu.
- `/dev/shm/road-foreign-retest-post.png` — zrzut po zwolnieniu.
- `/dev/shm/road-foreign-retest.cjs` — runner Playwright; zawiera konkretne sekwencje LPM.

Nie podpięto surowego nasłuchu DOM `pointerdown/move/up`, a zrzut stanu po próbie nie enumeruje bezpośrednio warstw na każdym heksie korytarza. Dowód to niezależna interakcja UI, brak wizualnej trasy/zmiany i niezmieniona pula Pracy; nie stanowi bajtowego audytu wszystkich heksów.
