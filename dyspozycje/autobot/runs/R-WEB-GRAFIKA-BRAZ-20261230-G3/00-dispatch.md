# R-WEB-GRAFIKA-BRAZ-20261230-G3

Prośba właściciela (2026-12-30): „Zajmij się teraz jeszcze jednostkami z epoki brązu”, „Robimy je ponownie na Sonnet High”, „po akceptacji najpierw wersja webowa, a potem Rust”.

GOAL: modele jednostek epoki brązu z listy mają jakość co najmniej 5–6/10, w tym samym stylu (Roblox, klockowy) co nowe jednostki epoki kamienia z F1041.

Jednostki (pliki):
- gra/src/render/braz-rydwan-konny-opus5.ts
- gra/src/render/braz-rydwan-kapadokijski-opus5.ts
- gra/src/render/braz-rydwan-woly-opus5.ts

Wzór jakości i sposobu pracy: commit a3e12ef35 oraz dyspozycje/autobot/runs/R-WEB-GRAFIKA-KAMIEN-20261230-G1/opisy-jednostek.md i zrzuty. Przed kodem napisz w katalogu runu bardzo szczegółowy opis każdej jednostki (sylwetka, proporcje, broń, strój, kolory, kolor gracza).

Allowlista: wymienione pliki, nowe pliki gra/src/render/braz-*.ts, testy w gra/tools dotyczące tych modeli, katalog runu. Pliki wspólne z epoką kamienia i logika gry: bez zmian.

Kryteria końca: każda jednostka ma zrzut przed/po (przeglądarka, obraz w katalogu runu); kolor gracza działa; liczba draw calli i trójkątów zmierzona przed/po i bez rażącego wzrostu; tsc i istniejące testy modeli zielone. Zakaz `npm run build`/`npm run dev` w gra/, zakaz `git add -A`. Bez deployu i bez merge: ocenę robi właściciel.

Model: Sonnet, effort high, wszystkie role.
