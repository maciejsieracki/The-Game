# F1029 — zapis, tura i drzewo technologii

Stan dla wersji `2c78ffb3b12d3db949ad3811f29cb7cae596ebd0` z 29 grudnia 2026 roku. Opisane wyniki pochodzą z prób w odizolowanym środowisku. Próba tury odbyła się z wyłączonym rysowaniem mapy.

## Zapis i tura

W kontrolowanej próbie gra utworzyła zapis miasta Rzym. Ustawiono 25 mieszkańców oraz początkowe zapasy pięciu surowców po 1000 sztuk. Dla Rzymian ukończone były spichlerz II, studnia i akwedukt. Łaźni nie było. Przy modyfikatorze Rzymian +2 limit populacji wynosił 22. Po zapisaniu gry zmniejszono ludność w pamięci do 23. Wczytanie przywróciło 25 mieszkańców. Po przejściu z tury 1 do 2 miasto nadal liczyło 25 mieszkańców.

Po turze pracowało 25 mieszkańców, a bezczynnych było 0. Skarbiec wzrósł z 0 do 20 sztuk złota. Dochód wyniósł 38, utrzymanie budynków kosztowało 18, a jednostek 0.

Końcowe zapasy zgadzały się z przychodem i zużyciem w każdym z pięciu przypadków.

- **Drewno**  **1000 + 5 − 30 = 975**
- **Kamień**  **1000 + 5 − 5 = 1000**
- **Glina**  **1000 + 153 − 25 = 1128**
- **Cegła**  **1000 + 0 − 4 = 996**
- **Ceramika**  **1000 + 0 − 47 = 953**

Kolejność znaczników faz w obserwacji to `load-complete → turn-start → resources → labor → upkeep → population → turn-commit`. Wymagana kolejność była inna, z populacją przed pracą i zasobami po utrzymaniu. Znacznik `resources` pokazywał wczesną dostępność księgi rozliczeń. Końcowe równania zapasów sprawdzono na wartościach po zakończeniu tury. Zgodność tych równań nie usuwa rozbieżności kolejności, dlatego pełne zaliczenie przebiegu pozostaje zablokowane.

Próba dotyczyła zapisu utworzonego przez bieżącą grę. Nie dowodzi wczytania historycznego pliku TASK10.

## Format archiwalnych plików testowych

Dwa archiwalne warianty przeszły odczyt JSON i numeru wersji. Funkcja `checkSaveIntegrity` zgłosiła dla obu problem `no_map_meta`, ponieważ brakowało rozpoznanych metadanych mapy. Sam ten wynik nie rozstrzyga o odrzuceniu przez cały proces wczytywania.

Kod gry odczytuje z R2 pola `population`, `ownerId`, `q` i `r`. Wariant R3 używa pól z innej definicji miasta, `ludnosc`, `wlasciciel` i `lokalizacja`. Odczyt JSON nie przekształca pól R3. Kontrola integralności sprawdza obecność tablicy miast, ale nie jej pola.

## Drzewo technologii

Odizolowany moduł widoku uzyskał **14 zgodnych wyników na 14 prób**. Siedem przypadków sprawdzono po dwa razy. Wyniki obejmowały stan i postęp badań, powody blokad, reakcje na kliknięcia oraz przełączanie stanów dwóch właścicieli. Powtórzenia były zgodne, a przekazane widokowi dane pozostały bez zmian.

Ta próba sprawdzała odczyt i działanie modułu widoku. Nie ustala, któremu właścicielowi gra przypisałaby zapis rozpoczętego badania, ponieważ wywołanie rozpoczęcia przyjmuje tylko identyfikator technologii. Sprawdzone przyciski informacyjne obsługiwały klawiaturę. Zablokowane węzły nie miały natywnych atrybutów wyłączenia. Grafiki nie były weryfikowane. Zrzuty ekranu nie zawierają tożsamości gracza.
