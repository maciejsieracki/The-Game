# FAKTY — R-WEB-MAP-RIVER-TREE-DECISION-Q46 (rzeki: co zrobić z konsekwencjami nowego układu 1:4:16)

Źródła (jedyne): `dyspozycje/analizy/RZEKI-DRZEWO-1-4-16-2026-11-28.md` i `dyspozycje/analizy/RZEKI-WARIANTY-B-C-2026-11-28.md`
(na gałęzi `RIVERTREE2-wip`; commit Operatora 9ae5e7729). Wszystkie liczby to pomiary na generatorze map; w żywej grze w przeglądarce NIE zmierzono.

## Co właściciel już zdecydował (nie podważać)
- Q40=A: rzeki mają mieć nowy układ „drzewo”: jedna duża rzeka ma mieć co najmniej 4 średnie dopływy i 16 małych (proporcja 1:4:16).
- Wcześniej (decyzja 37A): mało dużych rzek, za to rozgałęzionych.

## Co zrobił nowy układ (wdrożony tylko jako kod roboczy, NIE w grze; wymaga tej decyzji)
Pomiar na 6 mapach zestawu. „Dziś” = obecny generator w grze. „Drzewo” = nowy układ.
| mapa | duże rzeki dziś → drzewo | pokrycie mapy rzekami dziś → drzewo | największa luka między ujściami (pola) dziś → drzewo |
|---|---|---|---|
| 84×60 kontynenty, ziarno 1 | 47 → 2 | 0,97 → 0,35 | 9 → 84 |
| 84×60 kontynenty, ziarno 7 | 40 → 3 | 1,00 → 0,38 | 20 → 70 |
| 84×60 kontynenty, ziarno 42 | 45 → 4 | 1,00 → 0,64 | 17 → 47 |
| 84×60 pangea | 23 → 7 | 0,77 → 0,84 | 6 → 23 |
| 168×120 kontynenty | 120 → 9 | 0,99 → 0,53 | 18 → 112 |
| 168×120 Ziemia | 51 → 4 | 0,85 → 0,38 | 15 → 78 |
Znaczenie: „pokrycie mapy rzekami” = jaka część pól siatki 5×5 nałożonej na mapę ma w sobie rzekę (1,0 = wszędzie). „Luka między ujściami” = największy odstęp (w polach) wzdłuż wybrzeża bez ujścia rzeki; dotychczasowy limit jakości = 7 pól. Obecna gra dla większości map też przekracza 7 (9–20), tylko mniej.
Liczba rzek małych rośnie (np. 8 → 32, 12 → 50, 67 → 286), średnich spada lub jest podobna. Proporcja 1:4:16 jest spełniona na każdej mapie (test 49/0, czerwieni się po mutacji).
Udział lądu pod rzekami: nowy układ ≤ dzisiejszy wszędzie poza pangeą (0,37 wobec 0,16; dziś na pangei 0 małych rzek).
Czas generowania mapy: kontynenty i Ziemia 75–85% KRÓCEJ; pangea 84×60 o 40–52% DŁUŻEJ (cel był ≤ +20%).
Wyspy: 1–6 „dużych” mas lądu zostaje bez rzeki, bo mała wyspa nie mieści drzewa 1+4+16.
Poziom gęstości rzek „wysoki” (maksimum): tylko dla dziś/A/B i 1 powtórzenie; liczby w pliku pomiarowym, ten sam kierunek.

## Trzy możliwe kierunki (zmierzone; różnią się SKUTKIEM dla gracza)
**A — zaakceptować nowy układ tak jak jest.** Mało dużych rzek (2–9 na mapę); na kontynentach rzeki są w 35–64% obszarów mapy (dziś 97–100%); duże połacie lądu bez rzeki; ujścia daleko od siebie (luka 47–112 pól na kontynentach). Najszybsze generowanie na kontynentach. Stare testy generatora (pokrycie siatki, odstęp ujść, skala map) trzeba przepiąć na nowy kontrakt; test pokrycia czerwony (np. Ziemia 38% wobec wymaganego 55%).
**B — dołożyć po drzewach krótkie „rzeki do morza” w pustych obszarach (prototyp v1 zmierzony).** Pokrycie wraca do 0,85–0,92 na kontynentach, na pangei 0,91 (więcej niż dziś 0,77); luka ujść spada do 14–40 pól (nadal ponad limit 7); około 9–108 dodatkowych rzek na mapę. Te dodatkowe rzeki są krótkie i bez dopływów, więc NIE spełniają proporcji 1:4:16 (dotyczy tylko ich). Na mapie Ziemi brak jakiegokolwiek efektu (wynik jak A; przyczyny NIE zbadano). Pangea generuje się o ~82% dłużej niż dziś. Prototyp nie jest dostrojony; limit luki 7 pól nie jest spełniony na żadnej z 6 map.
**C — zwiększyć budżet dużych rzek (jedna duża na 100/70/50 pól lądu zamiast 140).** Pokrycie rośnie tylko do 0,46–0,58 na kontynentach, luka ujść prawie bez zmiany (56–112), czas generowania rośnie o 10–50% względem A. Na pangei i na mapie 168×120 bez poprawy jakości (ograniczeniem jest odstęp między drzewami i kształt lądu, nie budżet). Zmiana to jedna linia kodu.
Żaden wariant nie spełnia jednocześnie: pokrycie ≥ dzisiejszego, luka ≤ 7 pól, czas ≤ +20%.

## Czego nie zmierzono
- Wygląd i odczucie w żywej grze (przeglądarka): NIE zmierzono.
- Wariant C na poziomie gęstości „wysoki”: NIE zmierzono. Pomiar „wysoki” dla pozostałych: 1 powtórzenie.
- Testy regresji generatora (odstęp rzek od morza, kontrakt ujść, determinizm zapisów) dla B i C: NIE zmierzono.
- Dlaczego B nie działa na Ziemi: NIE zbadano.
