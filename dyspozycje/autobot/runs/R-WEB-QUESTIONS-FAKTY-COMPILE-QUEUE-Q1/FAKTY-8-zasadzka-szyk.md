# FAKTY 8 — R-WEB-QUESTIONS-FAKTY-COMPILE-QUEUE-Q1 · szyk zasadzki w bitwie

**Status gotowości: GOTOWE DO TURNIEJU**

## Co się dzieje dziś
- Zasadzka armii jest wdrożona. Zasadzka jest niewidoczna dla wroga; wejście wroga na jej pole otwiera bitwę.
- Przy rozstawieniu w bitwie zastawiający może rozstawić wojska także na polu wroga (całe pole, bez mgły).
- Zaskoczeni stoją w długiej linii, najwyżej 3 w szeregu. Konnica i rydwany stoją w linii.
- Nie ma premii liczbowych za zasadzkę. Zwykła bitwa działa bez zmian.
- Późniejsza zmiana: zasadzkę może zastawić tylko armia z generałem; utrata generała wygasza zasadzkę.

## Czego NIE zmierzono
- Faza rozstawiania zasadzki w żywej przeglądarce: NIE ZMIERZONO (w teście automatycznym 18 sprawdzeń przeszło, 3 nie przeszły, identycznie na poprzedniej wersji).
- Autozapis w trakcie rozstawiania jest blokowany: ustalenie statyczne.
- Czy zachowanie AUTO na mapie (gdy gracz nie rozstawia) uwzględnia zasadzkę: pytanie zgłoszone wcześniej, bez pomiaru.
- Czego brakuje: nie ma premii ani kary za szyk; nie ma wyboru ustawienia (linia/kolumna) przy rozstawieniu.

## Warianty (skutek dla gracza)
- A. Zostaje dzisiejszy szyk: zaskoczeni w linii, bez premii. Skutek: zasadzka działa jak fortyfikacja w bitwie, bez dodatkowej korzyści.
- B. Zaskoczeni dostają premię obrony za ustawienie. Skutek: zasadzka staje się bardziej opłacalna, ryzyko dla zastawiającego spada.
- C. Gracz wybiera szyk przy rozstawieniu (linia lub kolumna). Skutek: więcej kontroli nad bitwą, większy zakres pracy w interfejsie.

## Co obejmuje decyzja
Czy zasadzka ma dawać bonus w bitwie, czy gracz ma wybierać szyk, czy zostaje obecny układ.

## Pomiar, którego brakuje
Przebieg rozstawiania zasadzki w żywej przeglądarce: jeden przebieg z wrogiem wchodzącym na pole zasadzki i zrzut ustawienia.

Źródła: runs/R-WEB-ARMY-AMBUSH-DEPLOY-BATTLE-Q1 (wdrożenie FALA 788); rejestr: R-WEB-ARMY-AMBUSH-REQUIRES-GENERAL-Q1 (wdrożone na ROBOCZĄ, FC PASS-WITH-NOTES d024ea7fe); wpisy o zasadzce armii (FALA 786).
