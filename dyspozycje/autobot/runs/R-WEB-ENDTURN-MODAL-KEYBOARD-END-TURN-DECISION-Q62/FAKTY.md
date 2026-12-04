# FAKTY — Q62: koniec tury klawiszem N przy otwartym oknie (audiencja dyplomatyczna / karta odkrycia technologii / panel łączenia armii)
Źródło: runs/R-WEB-ENDTURN-MODAL-KEYBOARD-SHORTCUT-LIVE-Q1 (FC PASS-WITH-NOTES, refs/keep/MODALKEY-r1-fc = 8bd146fd8, cand b7ab95e26; raporty -r1.md, evidence/r2 = 12 logów i 12 zrzutów). Kod gry: wdrożona FALA 960 (main f3379986c).

## Zmierzone na żywo (Chromium, 12 przebiegów: kontrola + 3 okna × {klawisz N, klik myszą, hak końca tury}; tura odczytana dwukrotnie po ≥3 s)
- Klawisz N (jedyny klawisz kończący turę) i hak końca tury KOŃCZĄ turę (1→2) przy otwartym oknie audiencji dyplomatycznej, karty odkrycia technologii i panelu łączenia armii; okno zostaje otwarte w nowej turze (audiencja widoczna w turze 2).
- Klik myszą w przycisk „Zakończ turę” NIE kończy tury (1→1): audiencja zasłania przycisk (nakładka), a karta technologii i panel armii zamykają się po kliknięciu poza nimi.
- Kontrola bez okna: wszystkie trzy wejścia kończą turę.
- Funkcja decydująca o możliwości zakończenia tury (canPlayerInitiateEndTurn, main.ts ~:43962) nie sprawdza żadnego z trzech okien. Kod zawiera podpowiedź przy zablokowanym końcu tury wspominającą kartę technologii (:44057), ale funkcja decydująca jej nie wywołuje — to sugeruje zamiar, nie dowodzi go.
- Okna, które BLOKUJĄ koniec tury dziś: oferty handlowe AI do rozpatrzenia, prognoza skarbca/spichlerza < 0, oczekujący pokój wymuszony, otwarta bitwa, brak pierwszego miasta; te blokady działają dla wszystkich wejść (przycisk, N, hak).

## Zastrzeżenia (NIE ZMIERZONO)
- Karta technologii i panel armii otwarte w pomiarze sztucznie (hak / bundle pomiarowy); droga naturalna otwarcia nie była mierzona (w 25 turach naturalnej gry modal się nie pojawił w sondzie, ale w pomiarach LIVEHARN karta technologii blokowała koniec tury dwukrotnie w ciągu 8 tur).
- Wpływ na oferty i negocjacje (audiencja otwarta w nowej turze), utrata odkrycia technologii, stan jednostek po turze, zachowanie AI — nie zmierzono.
- Skutek dla gracza, którego dotyka klawisz N przypadkiem: tura się kończy pod otwartym oknem; czy gracz traci przez to treść okna — nie zmierzono.

## Warianty kierunkowe
A. Zablokować koniec tury (klawisz N i hak) dopóki któreś z tych trzech okien jest otwarte, z komunikatem „zamknij okno” (spójnie z kliknięciem myszą, które dziś też nie kończy tury).
B. Klawisz N najpierw zamyka okno i dopiero kończy turę (jedno naciśnięcie).
C. Zostawić jak jest (tura kończy się pod otwartym oknem; okno zostaje w nowej turze).
Konsekwencje implementacyjne: A — dopisać sprawdzenie trzech okien w funkcji decydującej (zmiana ~kilka linii w main.ts) + komunikat; B — zamykanie każdego okna ma inną ścieżkę zamknięcia (audiencja, karta, panel łączenia — panel łączenia ma przyciski rozdziel/scal), wymaga ustalenia, co znaczy „zamknij” bez utraty decyzji gracza; C — brak.
Konsekwencje testowe: A — nowe sprawdzenia w teście końca tury (wejście × okno), test blokad; B — nowe sprawdzenia zamknięcia każdego okna; C — brak.
Rekomendacja orkiestratora: A (spójne z kliknięciem; chroni przed utratą treści okna).
