STATUS: PASS-WITH-NOTES
DOMAIN: GAME (pomiar, bez zmian kodu gry)
TEMAT: R-WEB-DIAG-LASTCITY3-ROUGH-REVOLT-SOLE-CITY-MEASURE-Q1
GOAL: rozstrzygnąć A/B/C dla buntu jedynego miasta gracza.
ZMIANY/COMMIT: Evaluator dodaje tylko ten raport. Oceniany kandydat 7db350e5b21c1331c71e989604a5f6cc9b954497 (baza d1c243e42). Allowlista: `git diff --name-only d1c243e42..7db350e5b` zwraca wyłącznie pliki pod runs/<ID>/ (27 plików); `git diff --stat d1c243e42 HEAD -- gra` puste.
TESTY (własne, z surowych danych):
- an-lc3.js uruchomiony przeze mnie na 16 plikach surowe/*.json.gz odtwarza tabelę-serie.md co do komórki (bunt P5G0 4/4 T10, P5G0L 4/4 T24, P5G2 0/4, K0bN 1/4 T39 ziarno 123; minPor, maxPop, garnizon).
- Spot-check surowych tur K0bN-123: T21-22 garr 2, T23 garr 0, T24 Prawo 82,8 -> 23,7 i Porządek 49,3 -> 19,8, T35 pop 5 Porządek 9,4 revoltWarning + bodyWarn, łaska 3-2-1, utrata miasta T39. Zgodne z raportem.
- settings w surowych danych: P5G*/hard (gameDifficulty hard, praca 100%, koszt jednostek wysoki, barbarzyńcy trudny, civTypesCount 14); K0bN normal.
- tsc: NIE URUCHOMIONO (brak gra/node_modules w worktree; gra/ identyczne z bazą, więc wynik byłby identyczny z bazą). Bramek referencyjnych nie odtwarzano z tego samego powodu. Mutacja dla testów dowodowych: n/d (temat pomiarowy bez testów).
BLOKADY: brak
RUNDY: ocena rundy 1/5

ZARZUTY (numerowane, nieblokujące):
1. 10-operator-claude.md §5 i §3: "garnizon +20 Prawa/jednostka" podane jako reguła ogólna. Surowe dane: na hard garnizon 2 jedn. = +30 (15/jedn., P5G2-123 T8 prawLines), na normal +40 (20/jedn., K0bN-123 T21). Wniosek A dla hard stoi, ale liczba reguły jest błędna dla serii hard.
2. Zasada testowania (maksimum): seria naturalna (bez wymuszeń) mierzona tylko na normal (K0bN); K0bH (hard bez wymuszeń, instrumentowany) pominięty, a uzasadnienie opiera się na nieinstrumentowanym K0bT z LASTCITY2. Próg buntu hard (14%) jest wyższy niż normal (12%): K0bN-4242 miał min Porządek 15,6% (1,6 pkt nad progiem hard), więc częstość naturalnego buntu na hard może być wyższa niż 1/4. Werdykt A nie powinien być czytany jako "rzadkie" dla poziomu maksymalnego. Dispatch pkt 2 jawnie żądał normal, więc to luka pokrycia, nie naruszenie dispatchu.
3. §3: "barbarzyńca obok miasta, T23 obie jednostki garnizonu znikają" - w unitFlow zniknietePrzyczyny = {} (zniknieteBezPrzyczyny 2), czyli przyczyna zniknięcia garnizonu nie jest wykazana pomiarem; to wniosek z sąsiedztwa, nie dowód.
4. §4 widoczność ostrzeżenia: tylko obecność tekstu w DOM (raport to zaznacza); blokowanie "Zakończ turę" i wygląd na ekranie NIE ZMIERZONO, więc kryterium C ("brak ostrzeżenia gracza") rozstrzygnięte częściowo.
5. Niezmierzone: garnizon 1 jednostka przy pop 5 (na hard ok. 15 Prawa, najbardziej informacyjny punkt); podatki nie wariantowane (we wszystkich seriach "Wysokie podatki" -7,8).
Nie stwierdzono: osłabionych testów, zmian logiki gry poza zakresem, plików poza allowlistą, rozbieżności tabeli z surowymi danymi.

SUMMARY: werdykt operatora (A, brak C) zgodny z danymi; do przyjęcia z uwagami 1-3.
NASTĘPNY KROK: Obrona -> Final Control.
DEPLOY/PUSH: NIE WYKONANO
