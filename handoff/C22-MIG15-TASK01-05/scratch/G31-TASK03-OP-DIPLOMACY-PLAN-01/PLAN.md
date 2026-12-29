# G31 TASK03 — plan wejścia do publicznej dyplomacji

**Klucz:** `C22/MIG15/TASK03/G31/OP/DIPLOMACY-PLAN/01`  
**Stan:** PLAN GOTOWY; próba hosta nie została wykonana  
**Zakres:** instrukcja dla host-ui-14 po ukończeniu produkcji Pałacu; żadnego Chrome z tej sesji, żadnego LIVE, żadnej zmiany produktu.

## Podstawa i pin

- Sekwencja koordynatora: G30 kończy się na seq 8005 według `HOST-INBOX-G31.md` i `HOST-P0-G31.json`. Wykonanie jest odrębnym etapem po 7999. Nie przyjmuję ani nie rekonstruuję seq 7864.
- `scratch/G30-host-ui-14.json`: SHA-256 `6449cec747520860632a5451d6f55c13e7df27f42825e5f3667c33f1fa6ba3c8`; zapis UTC `2026-12-28T20:49:04.939Z`, `diagnosticOnly=true`, 23 stany.
- Przypięty build z host-ui-14: `6d5853d1ca02c34ce524687d13d26909b6aaf8500458e10e8d58fc0186e76c26`.
- host-ui-14 pokazuje konfigurację hot-seat i ekran miasta ATENY z Pałacem w produkcji `0/80`, a nie ukończenie Pałacu, mapę po ukończeniu ani publiczną rozmowę. To jest ograniczenie dowodu.
- W zapisie host-ui-14 wykryta cywilizacja: `Grecy`; tekst rozmowy przypisuje wypowiedź Temistoklesowi. Etykieta gracza na widocznym panelu produkcji to `ATENY`. Druga cywilizacja/gracz nie została potwierdzona jako etykieta na mapie. Nie wolno uznać samej karty konfiguracji `Fotel 2 — Drugi Gracz` za dowód nazwy drugiego gracza.

## Instrukcja dla hosta

1. Otwórz przypięty build wskazany wyżej. Przed interakcją zapisz z hosta odcisk załadowanego buildu; jeśli nie zgadza się z pinem, przerwij i zwróć BLOCK.
2. Kontynuuj wyłącznie istniejącą diagnostyczną konfigurację hot-seat z host-ui-14. Nie zaczynaj nowej gry. Dokończ w niej Pałac tylko jeśli hostowa sesja ma już właściwą kontynuację. Nie używaj zakupów ani kończenia tury jako skrótu. Jeśli stan źródłowy nie jest dostępny, zatrzymaj próbę: host-ui-14 sam nie dowodzi ukończenia budowy.
3. Po potwierdzeniu ukończenia Pałacu wróć do mapy. Zapisz jeden świeży odczyt mapy z widocznymi etykietami obu graczy/slotów i aktualnym aktywnym graczem. Wymagane są dwie różne, czytelne etykiety, przypisane do fotela 1 i fotela 2. Jeśli HUD nie ujawnia obu nazw albo przypisania slotów, przerwij jako BLOCK bez wnioskowania z nazw miast.
4. Zapisz, który fotel jest aktywny. Wykonaj próbę negatywną: z aktywnego fotela spróbuj otworzyć publiczną audiencję adresowaną do drugiego fotela. Oczekiwany wynik: UI jawnie odmawia/wyłącza błędny fotel; panel audiencji nie otwiera się; adresat i aktywny gracz nie zmieniają się. Zrób odczyt przed/po. Jakakolwiek zmiana aktywnego gracza, wejście do rozmowy albo brak jednoznacznego odmówienia = FAIL/BLOCK zgodnie z obserwacją; nie kontynuuj tej ścieżki.
5. Wróć do mapy bez kończenia tury. Przełącz hot-seat normalną kontrolką na fotel adresata. Potwierdź, że aktywna etykieta odpowiada adresatowi z kroku 4.
6. Z mapy otwórz publiczną dyplomację dla jawnie wskazanej drugiej cywilizacji/gracza (publiczna audiencja, nie prywatne/konfiguracyjne UI). Przed wejściem odczytaj podsumowanie: nadawca = aktywna etykieta, adresat = druga etykieta. Otwórz i potwierdź w nagłówku obu stron, że te same dwie etykiety są zachowane. Nie składaj oferty, nie zmieniaj relacji ani nie kończ tury.
7. Zapisz minimalny zrzut hostowy: build pin i odcisk, timestamp UTC, widok mapy po Pałacu, etykiety obu graczy i foteli, odmowa złego fotela przed/po, nagłówek poprawnie otwartej audiencji. Usuń dane niezwiązane z zakresem. Raportuj tylko stan i SHA artefaktu.

## Kryteria wyniku

- **PASS zakresu planu** można rozważyć dopiero po wszystkich krokach 1–7 z artefaktem hosta zgodnym z pinem oraz czytelnymi labelami obu graczy.
- **BLOCK**: brak kontynuacji stanu po Pałacu, brak ukończenia Pałacu, niezgodny build, niewidoczna/nieprzypisana etykieta drugiego gracza albo niedostępność hosta.
- **FAIL**: błędny fotel może otworzyć audiencję lub odmowa zmienia stan/aktywnego gracza; poprawna ścieżka kieruje rozmowę do innego adresata niż wskazany.

Ten dokument jest wykonywalną instrukcją, nie dowodem testu. Nie wykazuje ukończenia Pałacu, etykiety drugiego gracza na mapie, odmowy fotela ani udanego wejścia do publicznej dyplomacji. Nie kwalifikuje ogólnej dyplomacji, zapisu, kolejnych tur, innych konfiguracji ani P7/P8.
