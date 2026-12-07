# R-WEB-ECON-HIGH-UNIT-COST-END-TURN-BLOCK-AND-SHRINK-DIAG-Q1 — obrona Operatora (runda 2/5)

STATUS: BLOCK (niekompletne: cel pkt 2 i 3 niewykonany; zmiana w tej rundzie to korekta raportu, bez zmian gry)
DOMAIN: GAME (diagnoza; BEZ zmian kodu gry)
TEMAT: R-WEB-ECON-HIGH-UNIT-COST-END-TURN-BLOCK-AND-SHRINK-DIAG-Q1
GOAL: ustalić, czy blokada „Zakończ turę” przy koszcie jednostek „wysoki” oraz kurczenie się miasta 5+ przy 99 żywności to błąd gry, zamierzony skutek, czy artefakt harnessu.
BAZA: origin/main 032cc1cc5084c91d902ad5e943fb74f57e6dbb18 (FALA 969); kod gry identyczny z kandydatem eee8f06f1 (różnica tylko w raporcie).

## Odpowiedź na zarzuty Evaluatora (09024b8b1)

Zarzut 1 (brak pomiaru w grze, GOAL pkt 2): PRZYJMUJĘ.
- Świeży pomiar NIE wykonany. Zarzut „wymaga Chrome” był błędny: `/usr/bin/google-chrome` istnieje, a harness `run3.cjs` z refs/keep/GROWTHDIAG-r3-fc działa na headless Chrome. Realna przeszkoda jest inna: łańcuch poprawek `patch-dump.py` / `patch-extra.py` / `patch-ctrl.py` / `patch-build.py` (rev. a6529ed8a) asertuje dokładne fragmenty `gra/src/main.ts`. W bieżącym `gra/src/main.ts` (eee8f06f1):
  - `o.szczescie = os.szczescie ?? null;` — 0 trafień (wymagane 1),
  - `kosztJednostekPace: 'wysoki',` — 0 trafień (wymagane 1).
  Bez przeportowania poprawek na aktualny kod nie da się odtworzyć blokady na ziarnach 4242/42/123 ani zmierzyć składu wojska gracza. Przeportowanie to osobny temat pomiarowy (kopia gry poza repo, nowe patche).
- Nie wykonano: odtworzenia blokady T18/T22, składu i kosztu wojska gracza testowego, typowego startu z domyślnym składem.
- Stan wiedzy: nadal wyłącznie dane zapisane w refs/keep/GROWTHDIAG-r3-fc (baza a6529ed8a, NIE ZMIERZONO ponownie).

Zarzut 2 (brak tabeli bilansu gracza T15–T22): PRZYJMUJĘ, uzupełniam częściowo z zapisanych surowych danych (§2). Tabela per rodzaj jednostki NIE powstała — pola per jednostka nie są w czytelnej formie w zapisanych zrzutach, a świeży pomiar „wysoki vs normalny” nie został wykonany.

Zarzut 3 (miasto 5+ malejące przy 99 żywności; analiza kodu pominięta): PRZYJMUJĘ — NIE ZBADANO w kodzie także w tej rundzie. Dane z zapisanych zrzutów (§3) pokazują, że spadek nie jest wyłącznie efektem klampu racji (wariant z wyłączonym klampem i przepływem nadal daje −3,36 pp). Czy dotyczy gracza z domyślnym składem: NIE ZMIERZONO.

Zarzut 4 (werdykt „zamierzone/artefakt” nieudowodniony; niespójność docstringu): PRZYJMUJĘ.
- Werdykt „brak softlocku” wynikał z czytania kodu, nie z pomiaru; w tej rundzie oznaczam go jako „zamierzone wg specyfikacji r3; artefakt harnessu NIEPOTWIERDZONY pomiarem”.
- Niespójność potwierdzona w `gra/src/game/no-negative-stocks.ts`: docstring `decideEndTurnGate` (l. 459–464) mówi „Blokada tylko gdy sumy dźwigni pokrywają brak (brak zakleszczenia: gdy nic nie wystarcza, tura nie jest blokowana)”, a kod r3 (l. 503–540: `brakujeZDzwignia` niepusty → `blokada: true`, flaga `niewystarczajace`) blokuje, gdy istnieje dźwignia z zyskiem > 0, także gdy jej suma nie pokrywa braku. Docstring jest nieaktualny. Nie poprawiam (zakaz zmian w `gra/`). Zgłaszam orkiestratorowi jako znalezisko.

Zarzut 5 (pytania w szkicu, bez ABC): PRZYJMUJĘ — przepisano w §4 wg ZASAD PYTAŃ ABC (język skutku, A/B/C z za/przeciw, konsekwencją implementacyjną i testową, rekomendacją). Nowe pytania o grę muszą przejść turniej C-018 przed pokazaniem właścicielowi; tu przygotowano tekst do turnieju.

Zarzut 6 (brak streszczenia skutku dla gracza): PRZYJMUJĘ — §5.

Zarzut 7 (PASS-WITH-NOTES zawyżony): PRZYJMUJĘ — status zmieniony na BLOCK.

## 1. KOD (bez zmian względem r1, z korektą)
- Bramka: `gra/src/game/no-negative-stocks.ts`, `decideEndTurnGate` (l. 436–500 wejście, l. 503–540 logika r3); wywołanie gracza: `gra/src/main.ts`, `nnsGateForPlayer`.
- Komunikat „Nawet maksymalny podatek nie wystarczy — zmniejsz wydatki (rozwiąż jednostki)” powstaje, gdy `propozycjaPodatku === null` (podatek nie dochodzi do zera) i zysk z rozwiązania jednostek jest dostępny.
- Żywność nie blokuje gracza (`ignorujZywnosc`, decyzja Q44A); blokuje skarbiec.
- Rozwiązanie jednostek ma zysk > 0; po jego użyciu zysk znika i blokada znika (brak softlocku w sensie kodu).

## 2. BILANS GRACZA — zapisane dane (baza a6529ed8a, NIE ZMIERZONO w tej rundzie)
Źródło: refs/keep/GROWTHDIAG-r3-fc, `pomiary/e3-r3/wyniki/X-wysoki-rozbicie.md`, `X-vs-Cw-ziarno7-wysoki-koszt-jednostek.md`, `X-wysoki-blokada-skarbca.txt`; surowy zrzut `surowe/out-X-wysoki/run-egipt-4242-normalny.json.gz` (nagłówek: racja 6, praca 100%, koszt jednostek „wysoki”, trudność normal).
- Skarbiec, ziarno 4242, T18: po turze zabraknie 13 złota; podatek +6/turę (maksimum), rozwiązanie jednostek +16/turę.
- Ziarno 42 i 123, T22: ta sama blokada skarbca.
- Koszt armii imperium (gracz, ziarno 7, wysoki): T16–20 = 12,4; T21–30 = 16,0; zapas imperium 99.
- Wzrost nominalny gracza (miasta 1–5, wszystkie rozmiary, ziarno 7): T16–20 = 0,27%; T21–30 = −1,50%.
- Pełna tabela wejść per rodzaj jednostki (utrzymanie, dochód, podatek) T15–T22 dla kosztu „wysoki” i „normalny”: NIE ZMIERZONO.

## 3. MIASTO 5+ PRZY 99 ŻYWNOŚCI — zapisane dane (ziarno 7, wysoki; NIE ZMIERZONO w tej rundzie)
- Gracz, miasta 5+ (n=24): racja efektywna 0,50; racje −6,00 pp/turę; produkcja miasta 32,0; koszt racji 10,0; zaopatrzenie −1,00; przyrost −0,075 obywatela/turę; zapas imperium 99; koszt armii 16,0.
- Wariant Cw (klamp racji i przepływ wyłączone dla gracza): racja 0,84, racje −3,36 pp, przyrost +0,042, zapas 4,8.
- AI w tym samym rozmiarze: racje +1,38 do +2,02 pp, przyrost +0,269.
- Wniosek: klamp racji jest jedną z przyczyn, nie jedyną; zapas imperium 99 nie wchodzi do składnika racji w zmierzonych danych. Mechanizm w kodzie: NIE ZBADANO w tej rundzie.

## 4. PYTANIA DO WŁAŚCICIELA — przygotowane do turnieju C-018 (NIE wysłane)
Status: CZEKA NA TURNIEJ C-018 przed pokazaniem właścicielowi.

Pytanie 1 — blokada końca tury przy wysokim koszcie jednostek (temat R-WEB-ECON-HIGH-UNIT-COST-END-TURN-BLOCK-AND-SHRINK-DIAG-Q1).
Sytuacja: przy najwyższym koszcie utrzymania armii gracz w zbadanych partiach (3 z 4 ziaren) nie może zakończyć tury około 18.–22. tury, bo złota nie wystarcza nawet przy maksymalnym podatku. Gra pokazuje komunikat i wymaga rozwiązania części armii.
Cel: ustalić, czy gracz ma dostać wcześniejsze ostrzeżenie i pomoc, czy blokada ma zostać.
Dlaczego teraz: koszt jednostek ustawia właściciel w kreatorze, a pytanie dotyczy tego, co wtedy czuje gracz.
A) Gracz dostaje wcześniejsze ostrzeżenie (np. od 14. tury), zanim blokada nastąpi, z podpowiedzią, ile jednostek trzeba rozwiązać.
  Gracz zobaczy: żółte ostrzeżenie kilka tur wcześniej. Za: gracz nie jest zaskoczony. Za: nie zmienia ekonomii. Przeciw: nowa podpowiedź w interfejsie. Przeciw: przy dużej armii ostrzeżenia mogą pojawiać się często.
  Konsekwencja implementacyjna: nowy warunek prognozy i tekst w panelu końca tury; zmiana bramki końca tury i interfejsu (średnio).
  Konsekwencja testowa: nowe testy progu ostrzeżenia; testy blokady bez zmian logiki.
B) Blokada zostaje bez zmian: gracz musi świadomie rozwiązać część armii albo podnieść podatek.
  Gracz zobaczy: ten sam komunikat co dziś. Za: spójne z zasadą, że tura nie przechodzi z ujemnym skarbcem. Za: nie wymaga nowego kodu. Przeciw: w słabo rozwiniętym imperium gracz może czuć się zablokowany. Przeciw: komunikat nie mówi wprost, która część armii jest problemem.
  Konsekwencja implementacyjna: brak zmian kodu.
  Konsekwencja testowa: testy dotychczasowe pozostają.
C) Gracz dostaje darmowe utrzymanie wojska do 40. tury, jak AI.
  Gracz zobaczy: wojsko nie kosztuje złota przez pierwsze 40 tur. Za: wyrównuje start z AI. Za: brak blokady w pierwszych turach. Przeciw: zmienia ekonomię gracza we wszystkich partiach. Przeciw: wymaga decyzji o darmowym utrzymaniu, która nie jest jeszcze podjęta w innym temacie.
  Konsekwencja implementacyjna: zmiana kosztu utrzymania gracza w silniku ekonomii (średnio).
  Konsekwencja testowa: zmiana oczekiwań testów ekonomii gracza.
Rekomendacja: B (Rekomendowane) — brak zmian gry, komunikat już podaje przyczynę; ostrzeżenie (A) można dołożyć później.
Szczegóły (nie dla właściciela): `decideEndTurnGate`, `nnsGateForPlayer`, testy no-negative-stocks.

Pytanie 2 — miasto kurczące się przy dużym zapasie żywności: wariantów nie opracowano (mechanizm nie zbadany). Do dopracowania po analizie kodu.

## 5. STRESZCZENIE SKUTKU DLA GRACZA (bez nazw funkcji)
- Przy najwyższym koszcie jednostek gracz może trafić na blokadę końca tury około 18.–22. tury, jeśli złota nie wystarcza nawet przy maksymalnym podatku. Blokada nie jest zakleszczeniem: rozwiązanie części armii ją zdejmuje. Według zapisanych danych to zachowanie zgodne ze specyfikacją, ale może być dla gracza nieczytelne.
- Duże miasto gracza przy wysokim zapasie żywności nadal może tracić ludność: zapisane dane pokazują, że racja jest ograniczona do połowy, a zapas imperium tego nie zmienia. Przyczyna nie jest jeszcze ustalona.

## TESTY
- Bramki gry: NIE URUCHAMIANO (brak zmian kodu gry).
- Świeży pomiar w grze: NIE ZMIERZONO (kotwice poprawek nieaktualne, §Zarzut 1).
- Weryfikacja cytowanych faktów: `gra/src/game/no-negative-stocks.ts` (eee8f06f1) l. 459–464 i 503–540; kotwice patchy sprawdzone grep-em w `gra/src/main.ts` (0 trafień dla obu).

## BLOKADY
- Brak świeżego pomiaru (GOAL pkt 2 i 3). Przyczyna: poprawki pomiarowe nie pasują do bieżącego kodu gry.
- Brak analizy kodu racji dla miasta 5+ (GOAL pkt 1 częściowo).
- Pytania nie przeszły turnieju C-018.

## RUNDY
2/5. Werdykt rundy: BLOCK (niekompletne). Poprzednia runda: PASS-WITH-NOTES (zakwestionowana przez Evaluatora).

## UWAGI-DLA-ORKIESTRATORA
- Nowy temat pomiarowy: przeportować łańcuch poprawek harnessu z refs/keep/GROWTHDIAG-r3-fc na bieżący `gra/src/main.ts`, potem pomiar ziaren 4242/42/123 przy kosztach „wysoki” i „normalny”, maksimum ustawień (racja 6, praca 100%), 40 tur, przebiegi w tle przez nohup.
- Znalezisko poza zakresem: docstring `decideEndTurnGate` w `gra/src/game/no-negative-stocks.ts` (l. 459–464) jest nieaktualny względem logiki r3 (l. 503–540). Poprawka wymaga zmiany w `gra/`, poza allowlistą tego tematu.
- Dysk: 5,4 GB wolnego przy starcie rundy (minimum 4 GB wg dispatchu).

NASTĘPNY KROK: orkiestrator decyduje — nowy temat pomiarowy (przeportowanie harnessu) oraz turniej C-018 dla pytania 1; pytanie 2 po analizie kodu.
DEPLOY/PUSH: NIE WYKONANO
