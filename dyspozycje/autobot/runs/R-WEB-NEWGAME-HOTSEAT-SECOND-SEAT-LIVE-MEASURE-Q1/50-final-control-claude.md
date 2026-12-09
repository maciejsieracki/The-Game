# R-WEB-NEWGAME-HOTSEAT-SECOND-SEAT-LIVE-MEASURE-Q1 — Final Control (runda 2/5)

STATUS: PASS-WITH-NOTES
DOMAIN: GAME (pomiar na żywo; zero zmian w gra/)
TEMAT: R-WEB-NEWGAME-HOTSEAT-SECOND-SEAT-LIVE-MEASURE-Q1
GOAL: ustalić na żywo zachowanie hot-seat dla drugiego fotela (cywilizacja, stolica, tury, widok, zapis/wczytanie).
ZMIANY/COMMIT: kandydat 17af2fa09da0b155ccea0e8583911d69be078c89; tylko ten raport dodany przez FC.
TESTY: patrz niżej.
BLOKADY: brak techniczny; luki pokrycia (pkt 2, 3, 5 dispatchu) zgłoszone jako NIE ZMIERZONO.
RUNDY: 2/5 (FC po rundzie Operatora i obronie)
NASTĘPNY KROK: patrz niżej.
DEPLOY/PUSH: NIE WYKONANO

## Weryfikacje własne

- `git merge-base --is-ancestor 208e3dc38... 17af2fa09`: TAK (kandydat jest potomkiem bazy).
- `git diff --stat 208e3dc38..17af2fa09`: 11 plików, +1135, wyłącznie pod `dyspozycje/autobot/runs/R-WEB-NEWGAME-HOTSEAT-SECOND-SEAT-LIVE-MEASURE-Q1/` (2 raporty, measure.cjs, 3 logi, 1 JSON, 4 PNG). Zero zmian w `gra/` — allowlista zachowana.
- Bramki (tsc, 5 referencyjnych): NIE URUCHOMIONO. Powód: drzewo `gra/` kandydata jest bajt w bajt tym samym co baza (diff pusty dla `gra/`), więc wynik bramek byłby identyczny z bazą i nie niesie informacji o kandydacie. To założenie FC, nie pomiar.
- Niezależna weryfikacja kodu (`git grep` na 17af2fa09):
  - K-HS1: `showHotSeatHandoff` występuje tylko w imporcie i w haku testowym (`gra/src/main.ts:1424, 34531–34532`) oraz definicji (`ui/hotSeatHandoff.ts:107`). Żaden inny moduł nie wywołuje zasłony; `advanceSeat` (okolice l. 50482–50514) jej nie woła. POTWIERDZONE kodem, spójne z `handoffOpen:false` w 12/12 przejść.
  - K-HS2: `seatsFinishedThisRound.clear()` w ścieżce wczytania (main.ts:10597); w main.ts zbiór jest tworzony (l. 15091), dopisywany (l. 50482) i czyszczony (l. 50514), a zapis go nie przechowuje (wg raportu Operatora; zapis nie sprawdzany przez FC osobno).

## Ocena zarzutów Evaluatora (bez etykiet ról)

1. JSON nie dowodzi K-HS2: ZASADNY, naprawiony w obronie (JSON przemianowany na przebieg 2). Dowodem K-HS2 jest `log-przebieg3.txt` (Z1: turn 3, active 49; po wczytaniu T3.2 daje `turn 3, active 0`, dopiero T4.1 daje turn 4). FC to odczytał z surowego logu: potwierdzone. Ograniczenie: surowego JSON przebiegu C nie ma. Raport Operatora `10-operator-claude.md` nadal zawiera błędne odwołanie do JSON i twierdzenie "przebieg C do T6" — pozostaje w repo bez poprawki; korektę niesie `30-obrona-claude.md`. Nota, nie powód FAIL.
2. K-HS3 nie jest "nieodtworzona": ZASADNY, przyjęty w obronie. Logi: przebieg A zablokowany od T5.1/T5.2 (po wczytaniu w turze 4), przebieg C od T4.2 (po wczytaniu w turze 3), przebieg B (też po wczytaniu) bez blokady do T6. Związek z wczytaniem nierozstrzygnięty (B to obala jako warunek wystarczający). Przyczyna nieustalona.
3. Współrzędne startu: ZASADNY, obrona poprawnie ustaliła trzy różne pary (A 122,60/129,66; B 39,34/29,34; C 39,34/28,41) — FC potwierdza z logów. Wartość: ten sam `civSeed=4242` daje różne starty — osobny sygnał o determinizmie, nie wada pomiaru hot-seat.
4. Etykieta Z1: ZASADNY, potwierdzony logami (A, B: turn 4, active 0; C: turn 3, active 49).
5. Niezmierzone punkty 2, 3, 5: ZASADNY, uczciwie oznaczone NIE ZMIERZONO. Zasłonę przekazania zmierzono tylko brakiem overlaya (poparte kodem, patrz wyżej).
6. Brak zrzutów: ZASADNY częściowo; w repo 4 PNG. Brak zrzutu blokady K-HS3. Nota.

## Co jest ustalone, a co nie

Ustalone (z dowodem): druga cywilizacja i stolica na innym heksie, 12/12 przejść tur w przebiegu B, 0 błędów konsoli (B i A), K-HS1 (kodem i pomiarem), K-HS2 (logiem C i kodem).
Nieustalone: przyczyna K-HS3; panel miasta rywala (`configureCityPanel`), mgła i dane per fotel, zapis/wczytanie przez UI zamiast haka — NIE ZMIERZONO. Cel tematu nie jest w pełni spełniony, dlatego PASS-WITH-NOTES, a nie PASS.

Poziom maksymalny: nie dotyczy (hot-seat nie ma suwaka); zmierzono przy domyślnych ustawieniach kreatora.

## NASTĘPNY KROK (do decyzji orkiestratora)

1. Domknąć temat jako PASS-WITH-NOTES i założyć osobne tematy: K-HS2 (kolejność tury po wczytaniu między fotelami — kandydat błędu gry), K-HS3 (diagnostyka: zrzut `endTurnBlockers` i otwartych okien w chwili blokady), pomiar pkt 2/3/5.
2. K-HS1 dotyczy widoku/prywatności gracza — pytanie ABC wg zasad (turniej C-018) przed właścicielem; ten raport go nie zadaje.

UWAGI-DLA-ORKIESTRATORA: różne starty przy tym samym ziarnie 4242 (powiązać z #308 NONDET, #312 WORKERDIFF). Nie integrowano, nie deployowano.
