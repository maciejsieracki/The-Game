# R-WEB-DIAG-BATTLE-SIEGE-STALL-150-ROUNDS-ON-B7-Q1 — obrona Operatora, runda 3 (odpowiedź na zarzuty Evaluatora)

STATUS: PASS-WITH-NOTES
DOMAIN: GAME (diagnoza; zero zmian w `gra/` w repo; zero zmian w testach gry)
TEMAT: R-WEB-DIAG-BATTLE-SIEGE-STALL-150-ROUNDS-ON-B7-Q1
GOAL: rozstrzygnąć, czy zastój oblężenia na B7 (remis po 150 rundach) jest zamierzony, błędem, czy pułapką dla gracza; po obronie: test czerwony→zielony dla poprawki P1, przepisane pytanie ABC, jawna lista luk.
BAZA: ebfb05805 (B7, zgodnie z dispatchem); kandydat 386eed709 (raport 10-operator).
ZMIANY/COMMIT: wyłącznie `dyspozycje/autobot/runs/R-WEB-DIAG-BATTLE-SIEGE-STALL-150-ROUNDS-ON-B7-Q1/` (ten raport, `pomiary/r3/src/r3-p1-red-green.{cjs,sh}`, `pomiary/r3/json/rg/*.json`). Zero zmian w `gra/`.

## Uwaga o bazie pomiaru

Kandydat 386eed709 nie jest identyczny z B7 w `gra/`: `git diff --stat ebfb05805 386eed709 -- gra` pokazuje 66 plików (227 wstawień, 4534 usunięć). Wszystkie pomiary r3 i obrony zostały wykonane na drzewie `gra/` z **ebfb05805** (wyeksportowanym przez `git archive`, poza repo), zgodnie z BAZĄ dispatchu. Numery linii w raporcie 10-operator odnoszą się do ebfb05805, nie do 386eed709 (tam np. `_rangedFiringStepStaysBehindMelee` jest w l. 8659, nie 8722). Orkiestrator powinien to uwzględnić przy integracji.

## Odpowiedzi na zarzuty

**Zarzut 1 (brak wykonywalnego testu czerwony→zielony): PRZYJĘTY, poprawiony.**
Dodano test: `pomiary/r3/src/r3-p1-red-green.sh` (uruchamia harness na kopii `gra/`, nakłada patch `patch-P1.diff`, cofa go i wywołuje asercje) oraz `r3-p1-red-green.cjs` (asercje). Uruchomiono na kopii ebfb05805 z node_modules i /usr/bin/google-chrome. Wyniki surowe: `pomiary/r3/json/rg/base-seed{1,3,5}.json` (bez patcha) i `p1-seed{1,3,5}.json` (z P1). Wynik testu:

```
RED   A1 base seed3 atakujacy wygrywa przed runda 40: remis, 150 rund, 28/27
GREEN A1 p1   seed3 atakujacy wygrywa przed runda 40: atakujacy, 27 rund, 28/0
RED   A1 base seed5 atakujacy wygrywa przed runda 40: remis, 150 rund, 28/27
GREEN A1 p1   seed5 atakujacy wygrywa przed runda 40: atakujacy, 27 rund, 28/0
RED   A2 base seed1 strzelcy atakujacego: 1 strzelcow, 4 strzalow
GREEN A2 p1   seed1 strzelcy atakujacego: 8 strzelcow, 33 strzalow
RED   A2 base seed3 strzelcy atakujacego: 1 strzelcow, 4 strzalow
GREEN A2 p1   seed3 strzelcy atakujacego: 6 strzelcow, 13 strzalow
RED   A2 base seed5 strzelcy atakujacego: 1 strzelcow, 2 strzalow
GREEN A2 p1   seed5 strzelcy atakujacego: 8 strzelcow, 18 strzalow
```

Skrypt kończy się kodem 1, bo wariant bazowy ma być czerwony (to test czerwony→zielony, nie test przechodzący na bazie). Oczekiwany wynik: wszystkie asercje `base` czerwone, wszystkie `p1` zielone. Asercja wyniku na ziarnie 1 została celowo pominięta (zgodnie z zarzutem; remis na ziarnie 1 wynika z reguły muru).

Odtworzenie wyników z raportu 10-operator: baza B7 bez zmian = remis 150 (28/27) na ziarnach 1, 3, 5; P1 = atakujący wygrywa w 27 rundach na ziarnach 3 i 5, na ziarnie 1 remis 150 (23/25). Zgodne z `MUT_P1-seed*.json` z r3.

**Zarzut 2 (szkic pytania ABC nie spełnia zasad): PRZYJĘTY.** Pytanie przepisane niżej (sekcja „Pytanie ABC”). Turniej C-018 nie został uruchomiony przez Operatora; pytanie wymaga przejścia przez dwa projekty i Sędziego przed pokazaniem właścicielowi.

**Zarzut 3 (luki pomiarowe): PRZYJĘTY jako luki, bez nowych pomiarów.** Tryb AUTO, kampania AI przy ponawianiu szturmu i pole `rounds` dla commitów pośrednich pozostają NIE ZMIERZONO (patrz „Luki"). Dodatkowo K4 (z machinami): surowe pliki `pomiary/r3/json/BASEk4-seed{1,3,5}.json` i `B7k4-seed{1,3,5}.json` są zgodne z tabelą pkt 4 raportu (baza 48/46/59 rund, B7 62 rundy, atakujący 32–34 na mapie, obrońca 0), ale **nie powtórzyłem K4 w tej rundzie** (wymaga edycji presetu); wynik K4 opiera się na tych plikach, nie na nowym przebiegu.

**Zarzut 4 (ryzyko P1 na ziarnie 1 nie jest ważone w pytaniu): PRZYJĘTY.** Na ziarnie 1 P1 nie przynosi zwycięstwa, za to powoduje stratę łuczników atakującego. Dane z `p1-seed1.json` (pole `dead` w `extra.atk`/`extra.def`, patrz zastrzeżenie w „Luki"): z 10 łuczników atakującego 8 ginie, z obrońców 7 ginie (w tym 4 łuczników muru z 10 przeżywa 6). Odnotowane w wariancie A pytania. Liczby strat z pola `dead` (patrz „Luki"): z 10 łuczników atakującego 8 martwych; z 10 łuczników obrońcy 3 martwych (7 żywych).

**Zarzut 5 (nieścisłość „połowa armii”): PRZYJĘTY.** Poprawny stan z `base-seed1.json` (koniec 150 rund): atakujący 28 jednostek żywych, 0 martwych. Jednostki, które nie ruszyły się z pola startu: 5 Hastati (atk5–atk9 na 10–11,78–81) i 7 łuczników (atk13–atk19 na 11–12,77–81), razem 12 z 28. Dodatkowo 8 jednostek konnicy atakującego stoi związanych zasadą oblężenia (zgodnie z raportem pkt 1.2 i 6). Wniosek o „połowie armii” zastępuje się: **12 z 28 jednostek bez ruchu od rundy 1, wszystkie łuczniki z tylnej grupy**.

## Test czerwony→zielony — wnioski

- Patch P1 zmienia wynik w 2 z 3 ziaren (3 i 5) z remisu 150 na zwycięstwo atakującego w 27 rundach.
- Na ziarnie 1 P1 zamienia remis bez strat w remis ze stratami (8 z 10 łuczników atakującego).
- Test nie zakłada, że P1 jest poprawny w pełnym znaczeniu: to tylko dowód, że zastój zależy od reguły łuczników i że P1 go usuwa na 2 z 3 ziaren. Decyzja o wariancie należy do właściciela (pytanie ABC).

## Pytanie ABC (przepisane wg ZASAD PYTAŃ ABC, pkt 1–4; szkic do turnieju C-018)

**Temat: R-WEB-BATTLE-SIEGE-ARCHERS-IDLE-BEHIND-FROZEN-INFANTRY-Q1**

Sytuacja w grze: atakujesz miasto z murem. Masz piechotę z oszczepami i łuczników, ale nie masz katapult, tarana ani wież oblężniczych. Piechota stoi pod murem, bo tak działa zasada oblężenia. Łucznicy też stoją na miejscu przez cały szturm, więc po 150 rundach bitwa kończy się remisem bez strat. 12 z 28 jednostek w ogóle nie rusza się z pola startu.

Cel: ustalić, czy łucznicy mają iść do przodu i strzelać do obrońców na murze, gdy piechota stoi.

Dlaczego teraz: poprawka bitew oblężniczych czeka na tę decyzję.

**A (Rekomendowane): łucznicy idą naprzód i strzelają do obrońców na murze, nawet gdy piechota stoi.**
- Co zobaczy gracz: szturm bez machin zwykle kończy się zwycięstwem w około 27 rundach zamiast remisu po 150 rundach (na 2 z 3 sprawdzonych układów). Na trzecim układzie remis, ale łucznicy atakującego giną pod ostrzałem łuczników na murze: 8 z 10.
- Za: oblężenie wygląda jak walka, a cała armia bierze udział. Za: bitwa kończy się zwykle wyraźnym wynikiem.
- Przeciw: na części układów gracz traci większość łuczników. Przeciw: bez machin atakujący przegrywa wymianę ostrzału z łucznikami na murze, bo tamci mają dłuższy zasięg.
- Konsekwencja implementacyjna: zmiana jednej reguły ustawiania strzelców w bitwie oblężniczej (w silniku bitwy, jedna funkcja) i jej opis w poradniku.
- Konsekwencja testowa: nowy test czerwony→zielony `r3-p1-red-green` (wynik na ziarnach 3 i 5 oraz liczba strzałów łuczników). Wynik na ziarnie 1 nie jest asercją.

**B: zostawiamy zachowanie łuczników, ale oblężenie bez postępu kończy się remisem po 30 rundach, nie 150.**
- Co zobaczy gracz: remis bez strat po 30 rundach zamiast po 150. Łucznicy dalej stoją.
- Za: krótsze czekanie; nic się nie zmienia w ruchu jednostek; mniejsze ryzyko utraty łuczników.
- Przeciw: łucznicy dalej bezczynni, co gracz może uznać za błąd. Przeciw: remis nadal zdejmuje oblężenie bez wyniku i bez wskazówki, co zrobić dalej.
- Konsekwencja implementacyjna: zmiana jednej wartości limitu rund w danych gry i komunikatu o remisie.
- Konsekwencja testowa: testy wartości limitu rund trzeba przepisać (z 150 na 30); test wyniku remisu po limicie zostaje.

**C: zostawiamy jak jest.**
- Co zobaczy gracz: 150 rund bezczynności połowy armii, bez wskazówki, po czym remis bez strat.
- Za: zero pracy i zero ryzyka; zgodne z zasadą, że piechota nie wchodzi pod mur bez machin.
- Przeciw: wygląda jak błąd i gracz nie wie, dlaczego. Przeciw: 12 z 28 jednostek atakującego nie bierze udziału w całej bitwie.
- Konsekwencja implementacyjna: brak zmian w kodzie.
- Konsekwencja testowa: bez zmian; obecne testy zostają.

Szczegóły (dla orkiestratora, nie do czytania przez właściciela): tematy `R-WEB-DIAG-BATTLE-SIEGE-STALL-150-ROUNDS-ON-B7-Q1`, patch `pomiary/r3/src/patch-P1.diff`, test `pomiary/r3/src/r3-p1-red-green.sh`, dane `pomiary/r3/json/rg/`.

## Klasyfikacja (bez zmian względem raportu 10-operator)

(a) zamierzone wg M1/M2 dla piechoty wręcz bez machin; (b) skutek uboczny: reguła „strzelec czeka za linią piechoty” bierze za linię natarcia piechotę unieruchomioną przez zasadę oblężenia (łucznicy nie są objęci tą zasadą). Ocena: (a)+(b).

## Luki (jawnie)

- **Tryb AUTO: NIE ZMIERZONO** (przebieg dał `timedOut: true` po 1707 s, `AUTOctl-seed1.json`). Wniosek „zastój dotyczy też AUTO” jest argumentem z kodu, nie pomiarem.
- **Kampania AI przy ponawianiu szturmu: NIE ZMIERZONO.** Wniosek „brak twardego zawieszenia kampanii AI” wynika z kodu (`_roundCapVerdict`, `endMapSiege`), nie z pomiaru.
- **Commity pośrednie między bazą a B7 (pole `rounds`): NIE ZMIERZONO** w r3.
- **K4 (machiny): nie powtórzony** w tej rundzie; wynik z plików r3 (zgodny z tabelą raportu).
- **Pole `dead` w zapisie nie zgadza się z liczbą na mapie.** Przykład: `p1-seed3.json` — `extra.atk` ma 10 martwych łuczników, a `r.atkOnMap` = 28. W K4 (`B7k4-seed*.json`) pole `dead` (9–11) też nie zgadza się z `atkOnMap` (34 z 34 jednostek z machinami). **NIE WYJAŚNIONE:** nie wiem, czy `dead` jest flagą z chwili eksportu, czy liczy inną grupę. Liczby strat z pola `dead` w tym raporcie (8 z 10 łuczników w ziarnie 1) są więc do sprawdzenia; wynik testu (A1, A2) opiera się na `r.winner`, `r.rounds` i tablicy `attacks`, nie na `dead`.
- Inne ziarna niż 1, 3, 5 oraz inne układy (mur z bramą, wyłom): nie badane.
- Konnica obrońcy (def20–27): nie badana głębiej.

## BLOKADY

Brak blokad technicznych. Maks. 1 Chromium naraz (kolejne przebiegi szeregowo). Kopie robocze poza repo: `scratchpad/gra` (ebfb05805, z node_modules jako dowiązaniem do worktree) i `scratchpad/rg-out`; do usunięcia po integracji.

## RUNDY

3/5 (obrona w rundzie 3; zostają 2).

## NASTĘPNY KROK

Evaluator/Final Control r4 na tym raporcie (test czerwony→zielony, przepisane pytanie ABC). Pytanie ABC przechodzi przez turniej C-018 przed pokazaniem właścicielowi (nie zadawać bez turnieju).

DEPLOY/PUSH: NIE WYKONANO
