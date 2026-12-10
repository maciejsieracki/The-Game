# R-WEB-DIPLO-AI-ALLIANCES-NONE-FORMED-INSTRUMENTED-DIAG-Q1 (ALLYDIAG) — obrona Operatora, runda 1/5

STATUS: PASS-WITH-NOTES
DOMAIN: GAME (diagnoza pomiarowa; zmian kodu gry w repo: brak)
TEMAT: R-WEB-DIPLO-AI-ALLIANCES-NONE-FORMED-INSTRUMENTED-DIAG-Q1
GOAL: ustalić na żywo, dlaczego zero sojuszy AI↔AI i zero wspólnych wojen, z liczbami; bez rekomendacji zmian reguł.
ZMIANY/COMMIT: tylko katalog `dyspozycje/autobot/runs/R-WEB-DIPLO-AI-ALLIANCES-NONE-FORMED-INSTRUMENTED-DIAG-Q1/` (raport i `pomiary/rozklad-zaufania-tabela.py` + `.txt`). `gra/` bez zmian. Nie ponawiano buildu ani partii (zarzut 4 przyjęty bez ponownego pomiaru, patrz niżej).
BAZA: kandydat 6389d9980 (baza cb96d2799 / origin/main).

## Odpowiedź na zarzuty Evaluatora (61b09fa)

1. **PRZYJMUJĘ.** Zdanie „mediana spada do ~0 w 10–13 tur, po T13 pary na 0” było błędne jako ogólne. Z surowych rekordów (tabela poniżej): mediana Zaufania T20 = 2,1 / 9,4 / 7,5 / 7,9 (ziarna 123 / 1337 / 4242 / 7). Mediana spada do 0 dopiero w T30–T50 i tylko w części partii (4242: od T30; 7: od T50; 1337 w T60 = 2,3; 123 w T60 = 0). W T20 liczba par z Zaufaniem >0 wynosi 15/21 (123), 14/21 (1337), 14/21 (4242 — 7 par na 0), 14/21 (7). Prawdziwy wniosek pozostaje: maksimum Zaufania ≤ 33,5 we wszystkich 6 partiach, czyli nigdy bliżej 90 niż ok. 56 pkt.
2. **PRZYJMUJĘ — uzupełniono.** Tabela rozkładu Zaufania/Relacji par AI↔AI (T10…T100: maks., mediana, liczba par ≥90 / ≥130 / obu, liczba par z Zaufaniem = 0) jest w `pomiary/rozklad-zaufania-tabela.txt`, wygenerowana skryptem `pomiary/rozklad-zaufania-tabela.py` z surowych `dane/kand-*/seed*.jsonl.gz` (pole `allyDiag.parZR`). Wszystkie 50 wierszy: ≥90 = 0 i ≥130 = 0 oraz oba = 0 w każdej turze i każdej partii.
3. **PRZYJMUJĘ — policzono z danych i parametrów.** Parametry (`gra/data/diplomacy.json`): `startZaufanie` 20, `progSojuszZaufanie` 90, `progSojuszRelacja` 130, `startRespekt` 30 (Relacja = Zaufanie + Respekt, zakres 0–200), `progSojuszWillingnessMin` 0,54. Zmierzone tempo najwyższej pary (maksimum Zaufania, T10→T60): ziarno 4242: 27,52 → 30,74 = +0,064/turę; ziarno 1337: 23,01 → 33,50 = +0,21/turę; ziarna 7 i 123 maksimum nie rośnie (7: 27,5 → 27,9; 123: 28,6 w T20 → 12,9 w T60). Przy najszybszym zmierzonym tempie (+0,21/turę) dojście z 33,5 do 90 wymaga ok. 270 tur; przy tempie 4242 ok. 900 tur. Maksimum w ziarnie 4242 w T100 spada do 23,5, więc nie jest monotoniczne. Wniosek: próg 90 jest poza horyzontem 60–100 tur przy zmierzonych tempach, a w 2 z 4 ziaren maksimum nie rośnie. Sformułowanie „tempo netto ujemne” dotyczy mediany par i zostaje doprecyzowane jak wyżej. Źródło spadku −3/turę nadal NIE ZIDENTYFIKOWANE (kandydaci w raporcie pierwotnym).
4. **PRZYJMUJĘ — brak pomiaru, raport poprawiony.** Liczniki per powód dla wspólnej wojny (R1, R2, brak wojny A↔X, B w wojnie z A, pakt, państwo-miasto, flaga) i dla toru sojuszu (Zaufanie vs Relacja osobno, limit sojuszy, skarbiec) NIE ZOSTAŁY dodane ani zmierzone w tej rundzie. Nie ponawiano buildu. Jedyny zmierzony powód toru AI→AI to „gotowość poniżej 0,54” (100 % odmów); rozbicia na Zaufanie vs Relacja nie ma, bo bramka gotowości odcina próby przed krokiem rdzenia. Wpisy w sekcji wyników dotyczące innych powodów oznaczono NIE ZMIERZONO.
5. **PRZYJMUJĘ — mechanizm poprawiony.** `warLimitAllows` (`gra/src/game/diplomacy-war-limit.ts:124–135`) odrzuca, gdy atakujący LUB obrońca ma już `maxWojenTypu` wojen tego typu. Obrońca X w wojnie naturalnej z A (warunek wejścia do pętli) ma już ≥1 wojnę naturalną, więc deklaracja B→X jest odrzucana niezależnie od wojen B. NIE ZMIERZONO: typ wojny A↔X (naturalna czy epoki) i która strona zadziałała w każdym odrzuceniu. Poprawny zapis: „blokada przez limit wojen naturalnych po stronie obrońcy X (kod), typ A↔X i udział stron nie zmierzone”. Wniosek „blokuje 100 % deklaracji” zostaje jako fakt z danych (`sw_declare` = 0), mechanizm jako hipoteza z kodu.
6. **PRZYJMUJĘ — zastrzeżenie dodane.** Liczniki `sw_canPropose / sw_accept / sw_declare` i `sw_turn` są sumą wywołań, nie unikalnymi parami-turami: `runAiAiSharedWarProposals` wywoływana ok. 10 razy na turę (`sw_turn` 567–933 w 59–99 turach). Udziały procentowe są poprawne, bezwzględne liczby nie są liczbami propozycji. Przyczyna wielu wywołań na turę NIE ZMIERZONO.
7. **PRZYJMUJĘ — poprawiono.** Pliki `seed*.events.log` i `run.log` NIE są w `dane/kand-*/` (są tylko `.jsonl.gz`, `.state.json`, `.summary.json`); wzmianka usunięta. Partie 100-turowe (4242, 7) powtarzają T1–T60 partii 60-turowych (ziarno 4242 T10–T60 identyczne w obu przebiegach, z tej samej tabeli), więc „6 partii” = 4 niezależne ziarna + 2 przedłużenia; nowa informacja dotyczy tylko T61–T100 (ziarno 4242: maks. 30,74 → 31,75 w T80 → 23,47 w T100; ziarno 7: maks. ok. 27,5–27,9 w T60–T100).

## Tabela rozkładu Zaufania/Relacji par AI↔AI (zarzut 2)

Źródło: `pomiary/rozklad-zaufania-tabela.txt` (zob. skrypt). Każda partia: 21 par. Zaufanie maks / mediana; liczba par ≥90 Zaufania; Relacja maks / mediana; liczba par ≥130 Relacji.

| Partia | T | Zaufanie maks / mediana | ≥90 | Relacja maks / mediana | ≥130 | Zaufanie = 0 |
|---|---|---|---|---|---|---|
| 123 (60 t) | 20 | 28,58 / 2,13 | 0 | 58,58 / 32,13 | 0 | 6 |
| 123 | 40 | 21,55 / 1,16 | 0 | 51,55 / 31,16 | 0 | 10 |
| 123 | 60 | 12,93 / 0,00 | 0 | 42,93 / 30,00 | 0 | 15 |
| 1337 (60 t) | 20 | 23,64 / 9,43 | 0 | 53,64 / 39,43 | 0 | 7 |
| 1337 | 40 | 28,11 / 8,31 | 0 | 58,11 / 38,31 | 0 | 9 |
| 1337 | 60 | 33,50 / 2,34 | 0 | 63,50 / 32,34 | 0 | 10 |
| 4242 (60 t) | 20 | 27,88 / 7,45 | 0 | 57,88 / 37,45 | 0 | 7 |
| 4242 | 40 | 29,47 / 0,00 | 0 | 59,47 / 30,00 | 0 | 12 |
| 4242 | 60 | 30,74 / 1,92 | 0 | 60,74 / 31,92 | 0 | 7 |
| 4242 (100 t) | 80 | 31,75 / 1,15 | 0 | 61,75 / 31,15 | 0 | 9 |
| 4242 (100 t) | 100 | 23,47 / 0,00 | 0 | 53,47 / 30,00 | 0 | 13 |
| 7 (60 t) | 20 | 27,92 / 7,93 | 0 | 57,92 / 37,93 | 0 | 7 |
| 7 | 40 | 29,33 / 9,39 | 0 | 59,33 / 39,39 | 0 | 9 |
| 7 | 60 | 27,87 / 0,00 | 0 | 57,87 / 30,00 | 0 | 12 |
| 7 (100 t) | 100 | 27,70 / 0,00 | 0 | 57,70 / 30,00 | 0 | 15 |

Pełne T10–T100 dla każdej partii: `pomiary/rozklad-zaufania-tabela.txt`. W tabeli maks. Relacji = maks. Zaufania + 30 we wszystkich wierszach (respekt stały 30 w próbkach toru), co zgadza się z pkt 3 i przyczyną 3 z raportu pierwotnego.

## Wynik (bez zmian względem raportu pierwotnego, po korekcie)

- Zero sojuszy AI↔AI i zero par ≥90 Zaufania / ≥130 Relacji w 6 partiach (zgodnie z surowymi danymi).
- Tor AI→AI: 100 % prób odrzucone z powodem „gotowość poniżej 0,54”; gotowość >0 w 0 z 407–687 próbek.
- Wspólna wojna AI↔AI: propozycje/akceptacje przechodzą, deklaracja 0 z powodu limitu wojen naturalnych (po stronie obrońcy, pkt 5).
- Najsilniejszy zmierzony czynnik: bramka gotowości (wynika z progów Zaufania/Relacji). Drugi: stały respekt 30. Źródło spadku Zaufania NIE ZIDENTYFIKOWANE.

## Ograniczenia (NIE ZMIERZONO)

- Liczniki per powód dla wspólnej wojny i toru sojuszu (pkt 4) — nie dodano.
- Wartości `minAllyZ` / `minAllyScore` po korekcie łatwości — nie odczytano w grze.
- Typ wojny A↔X i strona limitu w odrzuceniach deklaracji (pkt 5).
- Przyczyna wielokrotnych wywołań `runAiAiSharedWarProposals` na turę (pkt 6).
- Przyczyna stałego respektu 30 i źródło spadków Zaufania −3/turę.
- 15 cywilizacji i inne wielkości mapy — poza dispatchem.

## Uwagi dla orkiestratora

- Jeśli właściciel chce rozstrzygnięcia mechanizmu pkt 4–5 przed decyzją o regułach, potrzebny jest osobny temat z licznikami per powód (wymaga ponownego buildu z nakładką i ok. 10 min na partię 60 tur). Ten temat NIE został wykonany w tej rundzie.
- Pomiar nie zmienia kandydata; `gra/` pozostaje bez zmian.

RUNDY: 2/5 (Operator, obrona r1)
NASTĘPNY KROK: Evaluator ponownie ocenia 30-obrona-claude.md i tabelę; decyzja o osobnym temacie liczników — orkiestrator.
DEPLOY/PUSH: NIE WYKONANO
