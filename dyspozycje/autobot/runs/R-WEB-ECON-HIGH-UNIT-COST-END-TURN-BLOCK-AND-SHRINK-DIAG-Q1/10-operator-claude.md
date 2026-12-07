# R-WEB-ECON-HIGH-UNIT-COST-END-TURN-BLOCK-AND-SHRINK-DIAG-Q1 — raport Operatora (runda 2/5)

STATUS: BLOCK (niekompletne wobec GOAL pkt 2b i 3: skład wojska gracza testowego i tabela bilansu per rodzaj jednostki NIE ZMIERZONO; mechanizm kurczenia się miasta 5+ NIEUSTALONY. Pomiar w grze na świeżym kodzie wykonany i zacommitowany.)
DOMAIN: GAME (diagnoza + pomiar na kopii poza repo; BEZ zmian kodu gry)
TEMAT: R-WEB-ECON-HIGH-UNIT-COST-END-TURN-BLOCK-AND-SHRINK-DIAG-Q1
GOAL: ustalić, czy blokada „Zakończ turę” przy koszcie jednostek „wysoki” oraz kurczenie się miasta 5+ przy dużym zapasie żywności to błąd gry, zamierzony skutek, czy artefakt harnessu.
BAZA: kandydat 80b43ba48e3399539393901b5a147266a82b5cc0 (origin/main 032cc1cc5, FALA 969). Kopia gry: `gra/` z worktree na 80b43ba, poza repo; łańcuch harnessu wg ODTWORZENIE w pkt. „Metoda”.

## Streszczenie skutku dla gracza (bez nazw funkcji)

- Przy najwyższym koszcie utrzymania armii (ustawienie „wysoki”) gracz z jednym miastem, Normalna trudność, mapa mała, Egipt, trzy z czterech zbadanych światów (ziarna 4242, 42, 123) NIE MOŻE zakończyć tury ok. 18.–22. tury: złota nie wystarcza nawet przy maksymalnym podatku. Gra pokazuje komunikat o zmniejszeniu wydatków przez rozwiązanie jednostek. Czwarty świat (ziarno 7) przeszedł 40 tur, bo gracz podniósł podatek do 80%.
- Przy kosztach „normalny” wszystkie cztery światy przeszły 40 tur bez blokady.
- Miasto 5+ w zbadanym przebiegu przechodzi w ujemny wzrost (−2,0 %/turę, racja obniżona do 0,5) od ok. 20. tury, gdy wojsko zaczyna kosztować 16 żywności/turę (przy „normalny”: 8). Liczba mieszkańców w 20 turach nie spadła (5 → 5). Zapas żywności imperium w tym przebiegu wynosił 54–174 i NIE był zużywany, bo gracz ma wyłączone „Korzystaj z zapasów”.

## Metoda (odtwarzalne)

- Kopia: `gra/` z worktree (80b43ba) skopiowana do katalogu poza repo; `npm ci --ignore-scripts`; build `vite build` (≈20 s).
- Łańcuch poprawek (r2, zgodnie z dispatchem: krok po kroku, każda kotwica w KOPII):
  1. `egypt-growth-audit-patch.cjs` (z refs/keep/GROWTHDIAG-r3-fc, gra/tools/) — buduje kopię i dodaje hak `__growthAudit`. Kotwice trafiają (r1 błędnie zgłosił brak trafień, bo nie stosowano kroku 1).
  2. `patch-dump.py` (rozszerzony zrzut miasta i zapasów, rozbicie szczęścia).
  3. `patch-extra.py` (szczęście, koszt jednostek sterowany przez `__growthUnitPace`, tempo wzrostu stałe x1,5).
  4. Snapshot `main.ts.post2` → wariant B (baza): `vite build --outDir ../dist-B`.
  5. Wariant C (kontrola, bez klampu racji i bez bilansu z przepływu dla gracza): `patch-ctrl.py` na snapshot → `dist-C`.
- Przebieg: `batch.sh` (ziarna 42, 7, 123, 4242; 40 tur; `--diff normal`; egipt). Każdy ziarno to `run3.cjs` w headless Chrome na realnych `doStartGame` i `endTurn`. Ustawienia maksymalne wg zasady testowania: racja 6, praca na ulepszenia 100%, kultura i religia „trudny”, barbarzyńcy „trudny”, tempo wzrostu x1,5 (faktyczne), trudność gry Normalna. Koszt jednostek: „wysoki” (główna seria) i „normalny” (porównanie). Koszt „niski” NIE mierzono.
- Maksimum: uznałem za maksymalne wartości wymienione wyżej; poziom „Trudny” gry NIE mierzono (wymóg GOAL: Normalna).
- Wyniki surowe: `pomiary/surowe/*.json.gz` (po jednym na ziarno i serię), logi `*-log-*.txt`, narzędzia `pomiary/narzedzia/` (run3.cjs, batch.sh, patche, egypt-growth-audit-patch.cjs). Ścieżki względne w repo; kopia gry i `node_modules` usunięte po pracy.

## 1. KOD — co liczy blokada (potwierdzone w kodzie 80b43ba)

- Bramka: `gra/src/game/no-negative-stocks.ts`, `decideEndTurnGate` (l. 467–548). Wywołanie dla gracza: `nnsGateForPlayer` w `gra/src/main.ts`.
- Reguła r3 (l. 503–507): blokada, gdy na minusie jest zasób (skarbiec) i istnieje dźwignia z zyskiem > 0 — także wtedy, gdy jej pełne użycie nie pokrywa braku (flaga `niewystarczajace`, l. 537). Dźwignie skarbca: podatek, rozwiązanie jednostek.
- Komunikat „Nawet maksymalny podatek nie wystarczy — zmniejsz wydatki (rozwiąż jednostki)” powstaje, gdy propozycja podatku do zera nie istnieje (`propozycjaPodatku === null`, l. 534).
- Żywność nie blokuje gracza (opcja `ignorujZywnosc`, l. 488–493).
- Brak softlocku w sensie kodu: po użyciu dźwigni jej zysk spada do 0 i blokada znika. Pomiaru „rozwiązania jednostek” w grze NIE wykonano (harness nie rozwiązuje jednostek), więc to wynik czytania kodu.
- DOCSTRING NIEAKTUALNY (uwaga, nie poprawiam — zakaz zmian w `gra/`): komentarz `decideEndTurnGate` l. 461–466 mówi „Blokada tylko gdy sumy dźwigni pokrywają brak”, a kod r3 (l. 503–540) blokuje także wtedy, gdy suma nie pokrywa braku.

## 2. POMIAR W GRZE (kopia, baza 80b43ba) — wyniki surowe

### 2a. Koszt jednostek „wysoki” (główna seria)

| ziarno | wynik | szczegóły z komunikatów gry |
|---|---|---|
| 4242 | BLOKADA w T18 (tura nie przechodzi, 12 ponowień) | „po zakończeniu tury zabraknie 13” złota; podatek +6/turę (maks.); rozwiązanie jednostek +16/turę; „Nawet maksymalny podatek nie wystarczy — zmniejsz wydatki (rozwiąż jednostki)” |
| 42 | BLOKADA w T22 (13 ponowień) | T21: „zabraknie 8”; podatek +9/turę (przy 60 pkt % więcej); rozwiązanie jednostek +16/turę; harness podniósł podatek do 90% w T21 |
| 123 | BLOKADA w T22 (13 ponowień) | jak ziarno 42 |
| 7 (kontrola) | PRZESZEDŁ 40 tur | zabraknie 1 (T21); podatek +13/turę; harness podnosił podatek 40% → 70% → 80% (T21–T23) |

Uwaga: w blokadzie gracza testowego harness NIE rozwiązuje jednostek ani nie buduje w Memfis (kolejka pusta, wskaźnik „WYMAGA DECYZJI” w panelu). Czy wskaźnik decyzji sam dokłada blokady: NIE ZBADANO (w seriach „normalny” ten sam stan panelu nie blokował).

### 2b. Koszt jednostek „normalny” (porównanie)

| ziarno | wynik |
|---|---|
| 4242, 42, 123, 7 | 40 tur, 0 blokad, 0 podatków ręcznych |

### 2c. Skład wojska i koszt/turę (tabela T15–T22)

- Złoto za utrzymanie jednostek przy „wysoki”: ok. 16 złota/turę (wartość „rozwiązania jednostek” w komunikatach, zgodna na czterech ziarnach).
- Żywność za wojsko (pole `wojsko` w zrzucie imperium, ziarno 7): „wysoki” — 0 do T16, 16 od T20; „normalny” — 0 do T16, 8 od T20.
- Skład wojska per rodzaj jednostki i pełna tabela bilansu per rodzaj (T15–T22, „wysoki” vs „normalny”): NIE ZMIERZONO. Zrzut `dump` nie zawiera listy jednostek gracza; czy harness dodaje wojsko ponad start: NIE SPRAWDZONO. Domyślny skład startowy (ziarno 42 i 4242, 25 tur): NIE ZMIERZONO.

### 2d. Miasto 5+ (ziarno 7, Memfis, pop 5) — dane zmierzone

| tura | „wysoki” (baza) | „normalny” (baza) | „wysoki” (kontrola C) |
|---|---|---|---|
| T16 | pop 5, racja 1,5, wzrost +7,5 % | pop 5, racja 1,5, wzrost +7,5 % | pop 5, racja 1,5, wzrost +6,0 % |
| T20 | racja 0,5, wzrost −2,0 %, racje −6 pp, produkcja 32, koszt racji 10, wojsko 16 | racja 1,0, wzrost +3,0 %, koszt racji 20, wojsko 8 | racja 0,5, wzrost −2,0 %, koszt racji 10 |
| T30 | pop 5, racja 0,5, wzrost −2,0 % | pop 6, racja 1,0, wzrost 0,0 % | pop 5, racja 0,5, wzrost −2,0 % |
| T40 | pop 5, racja 0,5, wzrost −2,0 % (zapas imperium 174) | pop 6, racja 1,0, wzrost +1,5 % (zapas 182) | pop 6, racja 1,0, wzrost +1,5 % |

Zapas żywności imperium: baza „wysoki” 54 → 174 (T20–T40), NIE używany (stockpileOpt = false). Wariant C: zapas wyczerpany do 3–7 do T16–T20.

## 3. WERDYKTY

### 3a. Blokada końca tury przy koszcie „wysoki” — ZAMIERZONE (zgodne z podstawą r3), z zastrzeżeniem harnessu

- Kod: blokada to decyzja projektowa r3 (DODATEK 6), nie błąd: gracz dostaje konkretną informację (kwota braku, dźwignie, komunikat). Pomiar potwierdza, że blokada wynika z realnego deficytu złota (1–13 złota po turze) przy ok. 16 złota/turę utrzymania armii.
- Artefakt harnessu w części: gracz testowy nie reaguje na komunikat (nie rozwiązuje jednostek), więc blokada trwa do końca limitu ponowień. Realny gracz miałby wyjście (rozwiązać jednostki), którego harness nie wykonuje — tego NIE ZMIERZONO w grze.
- Otwarte pytanie projektowe (nie rozstrzygam): czy przy skrajnym koszcie gracz z jednym miastem ma dostawać ostrzeżenie wcześniej (dyspozycja pyta o to).

### 3b. Kurczenie się miasta 5+ przy dużym zapasie — NIEUSTALONE (mechanizm częściowo zmierzony)

Zmierzone:
- Spadek wzrostu do −2,0 %/turę zaczyna się w turze, w której wojsko zaczyna kosztować żywność (T16–T20), a racja tego miasta spada z 1,5 do 0,5 (w „normalny” do 1,0).
- Wariant C (bez klampu racji i bez bilansu z przepływu dla gracza, patch-ctrl) na tym samym kodzie daje TEN SAM spadek (racja 0,5, wzrost −2,0 % w T20–T35). Wniosek: w tym przebiegu obniżenie racji nie wynika z samego klampu. Wcześniejsze twierdzenie r1 („klamp jedną z przyczyn”) jest częściowo potwierdzone: klamp zmienia ścieżkę (zapas wyczerpuje się przy C), ale nie zmienia wyniku.
- Zapas imperium (54–174 w bazie) nie jest czytany przy racjach gracza, bo flaga „Korzystaj z zapasów” jest wyłączona. W C zapas został zużyty wcześniej i spadek trwał dalej. Zapas 99 z dispatchu nie odtworzono (w pomiarach 54–174).

Nieustalone:
- Dlaczego automat racji wybiera 0,5 przy dodatnim przepływie (nadwyżka 22 w T20 i dalej). Przyczyna leży w funkcjach autowyzywienia (`autoBalanceRationsToSolvency` / `maxSafePoziomRacjiForCity`), których NIE przeczytałem w tej rundzie w całości. Kandydat do sprawdzenia w r3 (kod + test).
- Czy spadek dotyczy gracza z domyślnym składem: NIE ZMIERZONO.
- Czy liczba mieszkańców spada przy dłuższym czasie (w 20 turach pop 5 → 5; wzrost ułamkowy −2 %/turę).

## 4. PYTANIA DO WŁAŚCICIELA — przygotowane, NIE wysłane (wymagają turnieju C-018)

Status: CZEKA NA TURNIEJ C-018 przed pokazaniem właścicielowi. Język: skutek dla gry; nazwy techniczne w „Szczegóły” poza pytaniem.

Pytanie A — ostrzeżenie przed blokadą końca tury przy wysokim koszcie armii (R-WEB-ECON-HIGH-UNIT-COST-END-TURN-BLOCK-AND-SHRINK-DIAG-Q1).
Sytuacja: przy najwyższym koszcie armii gracz z jednym miastem w 3 z 4 zbadanych światów nie może zakończyć tury ok. 18.–22. tury; złota brakuje nawet przy maksymalnym podatku, a gra wymaga rozwiązania części armii.
Cel: ustalić, czy gracz ma dostać wcześniejsze ostrzeżenie (z liczbą tur do blokady).
A) Ostrzeżenie kilka tur wcześniej (np. od 14. tury), z liczbą jednostek do rozwiązania. Za: gracz nie jest zaskoczony; nie zmienia ekonomii. Za: czytelniejsza informacja przy dużej armii. Przeciw: nowy komunikat w panelu tury. Przeciw: przy dużej armii ostrzeżenia mogą pojawiać się często.
Konsekwencja implementacyjna: nowy warunek prognozy skarbca 3–5 tur naprzód i tekst w panelu końca tury (średnio).
Konsekwencja testowa: nowe testy progu ostrzeżenia; testy blokady bez zmian.
B) Blokada bez zmian (rozwiązanie części armii albo podatek). Za: spójne z zasadą, że tura nie przechodzi z ujemnym skarbcem. Za: bez zmian kodu. Przeciw: w słabo rozwiniętym imperium gracz może czuć się zablokowany. Przeciw: komunikat nie mówi wprost, który rodzaj jednostek kosztuje najwięcej.
Konsekwencja implementacyjna: brak zmian kodu gry.
Konsekwencja testowa: testy dotychczasowe bez zmian.
C) Wojsko kosztuje zero złota do 40. tury (jak u AI). Za: wyrównuje start z AI. Za: brak blokady w pierwszych 40 turach. Przeciw: zmienia ekonomię gracza we wszystkich partiach. Przeciw: decyzja o darmowym utrzymaniu gracza nie została podjęta (dotyka pytania P3 z GROWTHDIAG).
Konsekwencja implementacyjna: zmiana kosztu utrzymania gracza w silniku ekonomii (średnio).
Konsekwencja testowa: zmiana oczekiwań testów ekonomii gracza.
Rekomendacja: B (Rekomendowane) — brak zmian gry; komunikat już podaje przyczynę; A można dołożyć później.
Szczegóły (nie dla właściciela): `decideEndTurnGate`, `nnsGateForPlayer`, testy no-negative-stocks, pomiar `pomiary/surowe/`.

Pytanie B — miasto, które maleje przy wysokim zapasie żywności (R-WEB-ECON-HIGH-UNIT-COST-END-TURN-BLOCK-AND-SHRINK-DIAG-Q1).
Sytuacja: duże miasto gracza przy wysokim zapasie (ponad 100 w magazynie) przestaje rosnąć, a potem rośnie ujemnie, bo jego racja spada do połowy, gdy wojsko zaczyna zużywać żywność. Zapas nie jest używany, bo opcja „Korzystaj z zapasów” jest wyłączona.
Cel: ustalić, czy zapas ma łagodzić spadek dużego miasta domyślnie.
A) Bez zmian: opcja pozostaje wyłączona domyślnie. Za: gracz decyduje, czy zużywa zapas. Za: bez zmian kodu. Przeciw: duże miasto może maleć przy pełnym magazynie. Przeciw: gracz może nie wiedzieć, że może włączyć opcję.
Konsekwencja implementacyjna: brak zmian.
Konsekwencja testowa: brak zmian.
B) Opcja domyślnie włączona: racja może korzystać z zapasu. Za: duże miasto nie maleje przy zapasie. Za: magazyn nie leży bezczynnie. Przeciw: zapas znika szybciej w grze bez zaplanowanego wyjścia. Przeciw: zmiana domyślnego zachowania we wszystkich partiach.
Konsekwencja implementacyjna: zmiana wartości domyślnej przy starcie partii i przy wczytaniu zapisu (mało).
Konsekwencja testowa: testy domyślnego ustawienia i testy zapisu.
C) Miasto przy dodatnim saldzie żywności nie może maleć, nawet przy niskiej racji. Za: spójne z komunikatem „zapas wystarcza”. Za: jasna reguła. Przeciw: zmienia wzrost wszystkich miast, nie tylko dużych. Przeciw: wymaga przepisania logiki wzrostu.
Konsekwencja implementacyjna: duża zmiana w mechanice wzrostu (duża).
Konsekwencja testowa: przepisanie testów wzrostu i bilansu żywności.
Rekomendacja: A (Rekomendowane) — do czasu ustalenia mechanizmu w 3b; B po potwierdzeniu, że zapas ma być domyślnie używany.
Szczegóły (nie dla właściciela): `autoBalanceRationsToSolvency`, `maxSafePoziomRacjiForCity`, flaga `requireFlowBalance`, pomiar ziarna 7.

Uwaga: pytanie B jest NIEGOTOWE do turnieju — mechanizm z 3b nie jest ustalony. Do zadania po r3.

## 5. TESTY
- Bramki gry: NIE URUCHAMIANO (brak zmian kodu gry).
- Pomiar w grze: WYKONANO na kopii (baza 80b43ba): 4 ziarna × 2 serie (wysoki, normalny) × 40 tur + kontrola C na ziarnie 7. Surowe wyniki w `pomiary/surowe/`.
- Weryfikacja cytatów kodu: `gra/src/game/no-negative-stocks.ts` l. 461–466 (docstring) i 467–548 (logika), `gra/src/game/empire-food.ts` l. 976–1000 (maxSafe), `gra/src/main.ts` ok. l. 44597 (`requireFlowBalance`) i 44616 (`requireProductionSurplus`), l. 44653 (klamp racji).

## 6. BLOKADY
- Skład wojska gracza i tabela bilansu per rodzaj jednostki (T15–T22, wysoki vs normalny): NIE ZMIERZONO (brak pola w zrzucie; dodanie wymaga kolejnego haka w kopii).
- Domyślny skład startowy (25 tur): NIE ZMIERZONO.
- Mechanizm autowyzywienia przy dodatnim przepływie (dlaczego 0,5): NIEUSTALONE — wymaga czytania kodu funkcji autowyzywienia i testu jednostkowego.
- Koszt „niski” jednostek: NIE MIERZONO (poza zakresem GOAL).
- Poziom Trudny gry: NIE MIERZONO.

## 7. RUNDY
2/5. Runda 1: PASS-WITH-NOTES (zakwestionowana przez Evaluatora). Runda 2: BLOCK (pomiar wykonany; braki wyżej, do r3).

## 8. UWAGI-DLA-ORKIESTRATORA
- Znalezisko poza allowlistą: docstring `decideEndTurnGate` (`gra/src/game/no-negative-stocks.ts` l. 461–466) niezgodny z logiką r3 (l. 503–540). Poprawka wymaga zmiany w `gra/`.
- Dispatch r2 wskazywał „kotwice patchy nie trafiają” jako błąd rozumienia: potwierdzone, że trafiają po stosowaniu kroków w kolejności (patch-extra i patch-dump wymagają kroku 1 `egypt-growth-audit-patch.cjs`). Rekomendacja: dopisać ten krok do ODTWORZENIE w pomiarach r3.
- Harness NIE stosuje decyzji gracza (rozwiązanie jednostek, wybór budynku). Dla przyszłych pomiarów blokad: dodać wybór rozwiązania jednostek w harnessie (osobny temat).
- Wskaźnik „Kolejka pusta — wybierz budynek” w Memfis pojawia się w stanie blokady; czy wpływa na blokadę: NIE ZBADANO.

NASTĘPNY KROK: r3 tego samego ID: (1) hak zrzutu jednostek gracza i skład startowy (ziarna 42, 4242, 25 tur, wysoki i normalny); (2) tabela bilansu per rodzaj jednostki T15–T22; (3) czytanie `autoBalanceRationsToSolvency` i test mechanizmu racji 0,5 przy dodatnim przepływie; (4) po r3 — turniej C-018 dla pytań A i B.
DEPLOY/PUSH: NIE WYKONANO
