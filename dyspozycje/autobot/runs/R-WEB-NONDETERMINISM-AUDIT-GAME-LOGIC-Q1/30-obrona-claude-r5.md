STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-NONDETERMINISM-AUDIT-GAME-LOGIC-Q1
GOAL: obrona r5 po zarzutach Evaluatora (commit ef00b33e20b387143855c42f2dcbf52c7a5b810f) wobec kandydata 2e6eebcea3c5708027fc7aad68383deaebbe6562.
ZMIANY-COMMIT: tylko raport (30-obrona-claude.md) i sekcja RUNDA 5 w 10-operator-claude.md. Kod gry bez zmian w tej rundzie.
TESTY: NIE URUCHAMIANO w tej obronie (zmiana dokumentacyjna). Liczby poniżej pochodzą z surowych plików r5-dane/*.out i r5-dane/zegar/clock-*.jsonl.

## Zarzut 1: brak sekcji RUNDA 5 w 10-operator-claude.md -- PRZYJĘTY
Dowód zarzutu: prawidłowy (plik miał tylko sekcje r1/r2). Poprawka: dopisana sekcja "RUNDA 5/5" z wynikami (a), (d) i listą BLOKAD, w 10-operator-claude.md.

## Zarzut 2: pomiar (a) słabo uzasadniony; 2 z 14 przebiegów zdrowe; reset tury nie zdiagnozowany -- PRZYJĘTY
Liczenie z plików CLOCKPROBE (run-*.out):
- Ważne (>=20 tur, bez przerwania): s1337-r1 (20 tur), s4242-r1 (20 tur). Razem 2.
- Przerwane RESET odczytu tury do 1: s1337-r2, r3, r6; s4242-r2, r3 (razem 5).
- Przerwane PORAZKA gracza: s1337-r4, r5, r7 (19 tur każdy); s4242-r4, r5 (19 tur), r6 (20), r7 (23) (razem 7).
- Kryterium ">=6 ważnych" NIE SPEŁNIONE. Przyjmuję zarzut w całości.
- Diagnoza resetu (przyjęte jako NIE ZDIAGNOZOWANO z dodatkiem): CLOCKDUMP RESET w s1337-r2 pokazuje t=10, cities=1, awaitFirst=false przed i t=1, cities=0, awaitFirst=true po. Pole navs zawiera tylko pierwszą nawigację `Gra-LIVE.html?civTest=1`, czyli strona NIE była przeładowywana. Stan gry (odczytany przez sondę) został zastąpiony stanem początkowym bez nawigacji. Źródła (ścieżka gry vs odczyt sondy) nie ustalono; nie podaję tu przyczyny.
- Nie poprawiałem sondy w tej rundzie: poprawka wymagałaby nowej serii przebiegów, a obrona ma tylko zapisać odpowiedzi. Zgłaszam to jako otwarty punkt dla orkiestratora.

## Zarzut 3: scenariusz wymuszony niezinterpretowany; brak wspólnego werdyktu -- PRZYJĘTY
Wniosek z danych r5-dane/wymuszony:
- CONTROL base/fixed: clockA=0; flush-first otwiera bitwę. Zegar nie kasuje, gdy showPreBattle się udaje.
- THROW base: clockA=1, flushThrow=1. Zegar kasuje kolejkę w tym samym kliku, w którym element A rzucił wyjątek; element B ginie. Mechanizm klasy A potwierdzony.
- THROW fixed: clockA=0, pending=true; B przeżywa i pokazuje się po kolejnym kliknięciu.
- Wspólny werdykt z (a): zegar nie uruchamia się w zwykłej grze w zmierzonych próbach (0/14, kolejka nigdy niepusta przy kliknięciu), ale gdy kolejka jest niepusta i pojawi się wyjątek, zegar kasuje żywy element B. Poprawka usuwa kasowanie B w tym kliku; nie chroni elementu A (zob. raport 10-operator-claude.md, RUNDA 5).

## Odpowiedzi na zarzuty zbiorczo
| Zarzut | Decyzja | Dowód |
|---|---|---|
| 1 brak RUNDA 5 | PRZYJĘTY, poprawiony | 10-operator-claude.md, sekcja RUNDA 5/5 |
| 2 (a) n=2, reset niezdiagnozowany | PRZYJĘTY | CLOCKPROBE w r5-dane/zegar/run-*.out; CLOCKDUMP s1337-r2 |
| 3 brak wspólnego werdyktu | PRZYJĘTY | r5-dane/wymuszony/forced-*.out |

## Warunek binarny r5 (stan po obronie)
- (a) >=6 ważnych przebiegów + scenariusz wymuszony + werdykt: CZĘŚCIOWO. Scenariusz wymuszony i werdykt są; ważnych przebiegów 2 z 6 wymaganych.
- (b) scenariusz K czerwony->zielony: dane potwierdzają (THROW base vs fixed); ponowny exec-test NIE wykonany w tej obronie.
- Bramki zielone: NIE POTWIERDZONE w tej obronie.

BLOKADY:
1. Ważne przebiegi (a): 2/6.
2. Reset odczytu tury do 1: przyczyna NIE ZDIAGNOZOWANA.
3. Element A po wyjątku nie wraca do kolejki (świadoma decyzja, nie retry).
4. Bramki i ponowny exec-test nie powtórzone.

RUNDY: 5/5 (ostatnia), Obrona Haiku.
NASTĘPNY KROK: Final Control ocenia na podstawie tego raportu i 10-operator-claude.md; osobne tematy dla: sondy zegara bez resetu i >=6 ważnych przebiegów, diagnozy resetu, #18.
DEPLOY/PUSH: NIE WYKONANO
