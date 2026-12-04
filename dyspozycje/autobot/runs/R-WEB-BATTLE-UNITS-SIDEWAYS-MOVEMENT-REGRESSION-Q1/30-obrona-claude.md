# R-WEB-BATTLE-UNITS-SIDEWAYS-MOVEMENT-REGRESSION-Q1 — obrona Operatora (runda 2/5, odpowiedź na zarzuty Evaluatora)

STATUS: BLOCK
DOMAIN: GAME
TEMAT: R-WEB-BATTLE-UNITS-SIDEWAYS-MOVEMENT-REGRESSION-Q1
GOAL: (1) zmierzyć ruch boczny/oscylacje na żywo, (2) bisect, (3) przyczyna plik:linia, (4) naprawa z testem czerwony→zielony.
BAZA: 0885f589c (kandydat r2, gałąź detached). Commit z poprawkami r2: `851893d13` (tylko `gra/tools/battle-sideways-entry.ts` i `gra/tools/battle-sideways-probe.cjs`). Kod gry (`gra/src/**`) NIE zmieniony.

## Odpowiedzi na zarzuty (1–8)

1. PRZYJMUJĘ, CZĘŚCIOWO WYKONANE. Bisect wykonany na 7 commitach z listy dispatchu (tabela niżej) w jednej kopii roboczej (`git checkout --detach`, sondy kopiowane do `gra/tools`, bez bundla vite). Pełnego bisectu do pierwszego złego commita NIE wykonano — patrz wniosek przy zarzucie 3.
2. PRZYJMUJĘ, WDROŻONE. Dodano metrykę trajektorii per jednostka (`battle-sideways-entry.ts`, `battle-sideways-probe.cjs`):
   - cel USTALONY na pierwszym ruchu jednostki (najbliższy żywy wróg w tym momencie); po jego śmierci — przeliczenie celu (`przeloz_cel` = liczba przeliczeń po śmierci celu, nie zmiana w żywym marszu);
   - każdy krok klasyfikowany względem tego celu, dystansem manhattan: zbliżenie / brak zmiany / oddalenie (`do_celu`, `flat`, `od_celu`);
   - oscylacja: cel kroku = jeden z 4 poprzednich heksów jednostki (A→B→A w ≤4 krokach) (`osc`);
   - `zmiana_najblizszego` = ile razy najbliższy żywy wróg zmieniał tożsamość między kolejnymi ruchami jednostki (zmiana celu w marszu, w innym sensie niż `przeloz_cel`);
   - czas do kontaktu: liczba własnych kroków do pierwszego ruchu z dystansem ≤1 do wroga (`kontakt_med_kroki`), oraz numer rundy w JSON (`contactRound`).
   Metryka per rodzaj jednostki i stronę (piechota/konnica/łucznik × atk/def). Rodzaj: `konnica` = mounted, `lucznik` = attackRange ≥ 2, reszta = `piechota`.
3. PRZYJMUJĘ. Bisect NIE dał czystego wniosku. Tabela (preset `bitwa_duza_pole`, seed 1, 5 powtórzeń; powtórzenia identyczne, pliki JSON w `scratchpad/bis/`):

| commit | data | kroki | do_celu | od_celu | osc | przeloz_cel | kontakt med (kroki) |
|---|---|---|---|---|---|---|---|
| 7ac79dafb (rodzic 009ffe559) | 2026-11-15 | 9695 | 34,3% | 64,5% | 17,5% | 160 | 3 |
| 009ffe559 (ARBITRAŻ piechota pierwsza) | 2026-11-15 | 9695 | 34,3% | 64,5% | 17,5% | 160 | 3 |
| a52a198c0 (rozkaz ręczny = pełny ruch) | 2026-11-16 | 9695 | 34,3% | 64,5% | 17,5% | 160 | 3 |
| 76e1c5cfe (arbitraż niewybranych) | 2026-11-16 | 9695 | 34,3% | 64,5% | 17,5% | 160 | 3 |
| 1c452ec35 (rodzic 98a26bce6) | 2026-11-17 | 16290 | 33,0% | 66,3% | 14,0% | 145 | 3 |
| 014173a8c (ambush, obrona r2) | 2026-11-17 | 16290 | 33,0% | 66,3% | 14,0% | 145 | 3 |
| 171df12b2 (flee-manual) | 2026-11-19 | 10485 | 41,2% | 57,7% | 20,7% | 210 | 3 |
| 851893d13 (ten kandydat, r2) | 2026-12-04 | 10485 | 41,2% | 57,7% | 20,7% | 210 | 3 |

Wnioski z tabeli, bez nadinterpretacji:
- Commity 009ffe559, a52a198c0, 76e1c5cfe i ich rodzic 7ac79dafb dają IDENTYCZNE statystyki (wszystkie pola): w tym scenariuszu nie zmieniają mierzonej trajektorii.
- Zmiany wyniku są między 76e1c5cfe a 1c452ec35 oraz między 014173a8c a 171df12b2. Kierunek NIE jest monotoniczny: od_celu 64,5 → 66,3 → 57,7 (dane z tabeli); osc 17,5 → 14,0 → 20,7.
- Wzorzec „oddalenie od celu” i oscylacje są obecne już w NAJSTARSZYM zmierzonym commicie (7ac79dafb, przed arbitrażem z 2026-11-15). Nie ma więc dowodu, że ostatnie zmiany arbitrażu wprowadziły ten wzorzec. Nie ma też dowodu, że był on obecny „zawsze”: commity przed 2026-11-15 nie były mierzone.
- Dlatego bisect NIE wskazuje pierwszego złego commita. Nie wskazuje też jednoznacznie „zachowanie stare”: brak dowodu regresu w zmierzonym zakresie to nie to samo co dowód, że zachowanie jest zamierzone.
4. PRZYJMUJĘ, NIE WYKONANE w tej rundzie. Log decyzji piechoty atakującej (cel, kandydaci heksów, wybór, powód) NIE został dodany. Dostępne są tylko stosy wywołań (rundy r2, 12 próbek na rodzaj); z tą metryką dla `piechota/atk` w presecie `konnica` wynik to: do_celu 30,0%, od_celu 68,6%, osc 6,4% (2020 kroków, 120 jednostek). Ta liczba jest mocnym sygnałem do zbadania, ale bez logu decyzji nie rozstrzyga przyczyny.
5. PRZYJMUJĘ, CZĘŚCIOWO. Zmierzono w trybie AUTO: presety `bitwa_duza_pole`, `konnica`, `rzym_grecja` (5 powtórzeń, seed 1) oraz `bitwa_duza_pole` seed 2 i 3 (po 5 powtórzeń). NIE zmierzono: trybu ręcznego (`_manualMode` wyłączony w sondzie), scenariuszy `maly`, `duzy`, `oblezenie`, `maciej_playtest`, `oblezenie_duze`, zasadzki. NIE rozróżniono jednostek uciekających (FLEEPURSUER) — flaga ucieczki nie jest w tej metryce, więc część „oddalenia” może być ucieczką.
6. PRZYJMUJĘ. Stara liczba „do tyłu” NIE jest już wynikiem. Nowe `od_celu` (cel stały) to także nie wynik końcowy: 57–69% kroków oddala od celu ustalonego na starcie w każdym presecie. Przy tym liczba oddaleń może być zawyżona przez ucieczkę i przeliczanie celu po śmierci (`przeloz_cel`). Stąd „do tyłu” nie jest liczbą do decyzji.
7. PRZYJMUJĘ. Bramki (tsc, logic, tech-tree, research, unit-replace, combat, unit-power, ai-test, testy bitwy, vite build) NIE URUCHOMIONO. Powód: w tej rundzie zmieniono wyłącznie pliki narzędzia `gra/tools/battle-sideways-*` (poza kodem gry); bisect checkoutował starsze commity w tej samej kopii, ale tylko w celu pomiaru i po pomiarze przywrócono `851893d13` (`git status` czysty). Brak zmian w `gra/src` oznacza, że bramki nie mają czego sprawdzać. Nie jest to dowód zielonych bramek.
8. PRZYJMUJĘ. Wniosek „zachowanie stare, nie regres” NIE jest wystawiony (dane powyżej nie wykazują ani braku pogorszenia w całym zakresie, ani jego obecności w zakresie od 2026-11-05 do 2026-11-19). DECISION_REQUIRED NIE wystawiam: pytanie do właściciela musi wynikać z ustalonego faktu (zamierzone czy nie), a tego jeszcze nie ma. Status: BLOCK.

## Wyniki pomiaru (kandydat 851893d13, tryb AUTO, seed 1, 5 powtórzeń, trudność 1,05/1,05, prędkość 9)

Pliki: `scratchpad/sw-r3b/*.json` (poza repo). Liczby z surowego wyjścia `agg.py`:

| preset | jednostki | kroki | do_celu | flat | od_celu | osc | przeloz_cel | zmiana_najblizszego | kontakt med (kroki) | bez kontaktu |
|---|---|---|---|---|---|---|---|---|---|---|
| bitwa_duza_pole (seed 1) | 540 | 10485 | 41,2% | 1,1% | 57,7% | 20,7% | 210 | 5135 | 3 | 325 |
| konnica (seed 1) | 835 | 32610 | 43,7% | 0,4% | 56,0% | 15,8% | 265 | 11895 | 4 | 495 |
| rzym_grecja (seed 1) | 1735 | 44270 | 42,0% | 1,0% | 57,0% | 20,8% | 510 | 24905 | 3 | 1190 |
| bitwa_duza_pole (seed 2+3) | 1085 | 19790 | 44,0% | 1,1% | 54,8% | 18,2% | 345 | 9285 | 3 | 715 |

Podział per rola (`bitwa_duza_pole` seed 1): `konnica/atk` 20,4% do celu / 78,6% od celu / osc 26,8%; `konnica/def` 40,2% / 59,2% / 22,7%; `lucznik/atk` 40,5% / 59,0% / 9,1%; `lucznik/def` 41,2% / 55,8% / 23,8%; `piechota/def` 60,1% / 39,1% / 20,7%. (Presety `konnica` i `rzym_grecja` — w pliku JSON.)

Uwaga o kontakcie: „bez kontaktu” = jednostki, które nigdy nie zrobiły kroku z dystansem ≤1 do wroga (w tym jednostki, których wróg zszedł do nich). Liczba jest zawyżona przez tę definicję; NIE jest czasem do kontaktu w sensie zgłoszenia.

Zastrzeżenie metodyczne: oscylacja A→B→A może być też efektem blokady przez sojusznika (dispatch r1 pkt 3), a nie błędem sterowania. Nie rozstrzygnięte.

## Co zostaje (runda 3)

1. Dokończyć bisect poza 7 commitami: commity 2026-11-05 … 2026-11-15 (przed 7ac79dafb) — żeby ustalić, czy wzorzec „od celu” pojawia się przed arbitrażem. Metoda gotowa (`scratchpad/bisect.sh`, kopie sond w `scratchpad/sw-entry/`).
2. Log decyzji piechoty atakującej (rola `piechota/atk`, preset `konnica`) — cel, kandydaci, wybór, powód (zamiast samych stosów).
3. Tryb ręczny i dodatkowe presety; rozdzielenie ucieczki (FLEEPURSUER) w metryce (flaga ucieczki z modelu jednostki).
4. Naprawa tylko po wskazaniu commita; test czerwony→zielony przy progu z dobrego commita.

## Zmiany w tej rundzie (pliki)

- `gra/tools/battle-sideways-entry.ts` — metryka trajektorii per jednostka (cel stały, oscylacje, kontakt, zmiany celu).
- `gra/tools/battle-sideways-probe.cjs` — eksport `units`, podsumowanie JSON.
- Commit kodu narzędzia: `851893d13`. Ten plik raportu: osobny commit po nim.
- `gra/node_modules` w tej kopii to dowiązanie tylko do odczytu do `wf_e3e14131-8af-1/gra/node_modules` (poza repo, nie commitowane).

## Uwagi dla orkiestratora

- Bisect wymagał checkoutu starszych commitów w tym worktree. Po pomiarze przywrócono `851893d13`. Nie usuwano cudzych plików.
- Usunięcie katalogu `sw-r3` (stary wynik) nie zostało wykonane — zablokowała je zasada bezpieczeństwa `rm` na zmiennej; pliki z tej rundy leżą w `sw-r3` (stary wariant etykiet ról) i `sw-r3b` (wynik właściwy). Dla rund 3+ używać nowych nazw katalogów.
- Dla decyzji właściciela: przy obecnych danych NIE da się jeszcze sformułować pytania ABC (nie wiadomo, czy zachowanie jest zamierzone). Najbliższy sensowny krok to bisect z commitami sprzed 2026-11-15.

STATUS: BLOCK
RUNDY: 2/5 (ostatni werdykt: BLOCK — bisect niepełny, przyczyna nieustalona; zarzuty 1–8 rozpatrzone)
NASTĘPNY KROK: runda 3 — bisect dla commitów 2026-11-05…2026-11-15, log decyzji piechoty atakującej, tryb ręczny.
DEPLOY/PUSH: NIE WYKONANO
