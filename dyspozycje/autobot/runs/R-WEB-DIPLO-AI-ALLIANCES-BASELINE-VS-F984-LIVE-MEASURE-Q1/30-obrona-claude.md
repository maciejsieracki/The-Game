# R-WEB-DIPLO-AI-ALLIANCES-BASELINE-VS-F984-LIVE-MEASURE-Q1 (ALLIANCEMEAS, #434) — obrona Operatora r2 (Claude)

STATUS: PASS-WITH-NOTES
DOMAIN: GAME (pomiar na żywo, zero zmian w gra/)
TEMAT: R-WEB-DIPLO-AI-ALLIANCES-BASELINE-VS-F984-LIVE-MEASURE-Q1
GOAL: pomiar sojuszy i wojen AI↔AI między bazą 208e3dc387505ff1fc4bd6477eb29a2f3e23d030 (FALA 980) a kandydatem b2317acf574aae5a71c0527bb59efd19083965ab (FALA 984), na MAKSIMUM ustawień (dyplomacja trudna, AI trudny, tempo kosztów wysokie, 8 cywilizacji = maksimum dla Standardowego), 60 tur, ziarna 4242/7/123/1337, plus determinizm.
ZMIANY-COMMIT: tylko `dyspozycje/autobot/runs/R-WEB-DIPLO-AI-ALLIANCES-BASELINE-VS-F984-LIVE-MEASURE-Q1/**` (pomiary/, dane/, ten raport). gra/ bez zmian.
BLOKADY: brak. Ograniczenia pomiaru: patrz „Czego NIE zmierzono".

## Odpowiedzi na zarzuty Evaluatora (af597d99b)

1. **PRZYJMUJĘ, naprawione.** Partie r1 były na `diplomacyWarLevel=latwa`. Runner ma teraz `--diplo` (domyślnie `trudna` = maksimum), ustawiany w haku startGame. Read-back w każdej z 8 partii: `diplomacyWarLevel = "trudna"` (dane/*/analiza.json → ustawienia.readback.settings). Partie r1 usunięte z dane/ (zostają w historii git).
   Uwaga techniczna: pierwsza próba r2 dla ziaren 123/1337 była błędna (dist zbudowano bez nakładki haku startGame, read-back = „latwa"). Te dwie partie przerobiono po nałożeniu nakładki (`pomiary/overlay-diplo-startgame.py`, stosowana do kopii źródeł poza repo) i ponownym buildzie. Dane z błędnej próby odrzucone.
2. **PRZYJMUJĘ, przyczyna znaleziona i naprawiona.** Read-back był pobierany PRZED `setUnitCostPace`, stąd `niski`. Runner po ustawieniu tempa odczytuje read-back ponownie. Wynik: `kosztJednostekPace = "wysoki"` w 8/8 partiach.
3. **ODRZUCAM z dowodem (częściowo).** Maksimum liczby cywilizacji dla „Standardowy" w epoce Brązu to 8: `gra/data/e-start-params.json` → `skala_mapy.Standardowy.typy_cywilizacji_per_epoka.braz.max = 8` (to samo dla Żelaza). Wartość 15 dotyczy innej skali mapy, nie Standardowego. Partie na 8 cywilizacjach (7 AI) są więc na maksimum dla tej skali i epoki. Pomiar przy 15 cywilizacjach NIE ZMIERZONO (inna skala).
4. **PRZYJMUJĘ jako NIE ZMIERZONO.** Harness nie czyta wspólnych wojen (propozycje/akceptacje) ani wejść sojuszników do wojny z logu gry. `events.log` zawiera tylko zdarzenia końca tury, bez wpisów dyplomatycznych. Dodawanie hooków do gra/ było zakazane. Wejścia sojuszników są wnioskowane z próbek i wyniosły 0 w 8 partiach, ale w tych partiach nie zawarto żadnego sojuszu AI↔AI (tabela), więc warunek wejścia nie wystąpił. Wniosek „zero wejść" jest słabszy niż „zmierzone zero": oznaczam go jako NIE ZMIERZONO.
5. **PRZYJMUJĘ, przyczyna NIEZBADANA.** Porównanie baza vs kandydat w 4 parach: wszystkie zapisane pola (`dipl`, `wars`, `owners`, `terytorium`, `ecoRebalance`, `upkeepGate` itd. z jsonl oraz `seed*.state.json`) są identyczne w 59/59 turach. `stateHash` różni się w 59/59 turach. Hash liczy się z pełnego snapshotu (`__detHarness.snapshotJson`) z normalizacją (runner, funkcja `stateHash`), a snapshot zawiera pola niezapisywane w state.json. Nie zidentyfikowałem tych pól. Wniosek „identyczne" dotyczy tylko zapisanych pól, nie całego stanu. Determinizm: ten sam build, ziarno 4242, dwa przebiegi (`baza-s4242` i `bazarep-s4242`): 0/59 różnic w `stateHash`, 0/59 w `dipl`. PASS.
6. **PRZYJMUJĘ jako ograniczenie.** W r2 (dyplomacja trudna) sojusze AI↔AI nie powstały w żadnej z 8 partii do T60. Wcześniejsza uwaga „sojusze dopiero T56–58" dotyczy r1 (łagodniejsze ustawienia), nie r2. Horyzont 60 tur pozostaje ograniczeniem: późniejsze sojusze (T61+) nie są mierzone.
7. **PRZYJMUJĘ.** Dispatch nakazuje usunięcie `/home/user/ameas-*` po pracy. Po zarchiwizowaniu danych w dane/ usuwam te katalogi i worktree kopii źródeł (ameas-src-*) — patrz sekcja Sprzątanie.

## Parametry partii (read-back)

- Wersje: BAZA 208e3dc387505ff1fc4bd6477eb29a2f3e23d030 (origin/main, FALA 980), KANDYDAT b2317acf574aae5a71c0527bb59efd19083965ab (origin/main, FALA 984). Bundle: vite build poza repo.
- 60 tur, tryb AUTO, pace kosztów jednostek `wysoki` (read-back `wysoki`), AI `trudny` (read-back `hard`), dyplomacja `trudna` (read-back), mapa Standardowy, 8 cywilizacji (7 AI), helper końca tury ON, próbkowanie co turę (59 rekordów T2–T60).
- Ziarna 4242, 7, 123, 1337 — obie wersje (8 partii) + determinizm baza-s4242 ×2.
- Partie 4242 i 7 (r2) wykonano na tej samej nakładce haku co 123/1337 (read-back `trudna` potwierdzony).

## Wyniki (surowe dane: `dane/<wersja>-s<ziarno>/`; analiza: `analiza.json`)

Legenda: sojusze AI↔AI = zawarte (w całej grze); wojny AI↔AI = starty / max jednocześnie; wojny z graczem = starty / max jednocześnie; wojna epoki = (atakujący→cel, tura startu); blok = największy blok sojuszy (cywilizacje / % wszystkich 8).

| Ziarno | Wersja | Sojusze AI↔AI (zawarte) | Sojusze T20/T40/T60 | Wojny AI↔AI: starty / max jedn. | Wojny z graczem: starty / max | Wojna epoki | Blok |
|---|---|---|---|---|---|---|---|
| 4242 | baza | 0 | 0/0/0 | 3 / 2 (1-4 T40–50; 13-19 T40–60; 1-10 T51–) | 1 / 1 (cyw. 10, T40) | 10→0, T40 | 1 / 13% |
| 4242 | kand | 0 | 0/0/0 | 3 / 2 (jak baza) | 1 / 1 | 10→0, T40 | 1 / 13% |
| 7 | baza | 0 | 0/0/0 | 4 / 3 (4-10 T40–58; 1-7; 13-16; 10-19 T59–) | 0 / 0 | brak | 1 / 13% |
| 7 | kand | 0 | 0/0/0 | 4 / 3 (jak baza) | 0 / 0 | brak | 1 / 13% |
| 123 | baza | 0 | 0/0/0 | 6 / 3 (1-19 T40, 4-10 T40, 13-16 T40, 1-19 T51, 4-10 T57, 7-13 T60) | 1 / 1 (cyw. 0-10, T40) | 10→0, T40 | 1 / 13% |
| 123 | kand | 0 | 0/0/0 | 6 / 3 (jak baza) | 1 / 1 | 10→0, T40 | 1 / 13% |
| 1337 | baza | 0 | 0/0/0 | 3 / 3 (1-4, 7-13, 16-19; wszystkie T40) | 1 / 1 (0-1, T40) | 1→0, T40 | 1 / 13% |
| 1337 | kand | 0 | 0/0/0 | 3 / 3 (jak baza) | 1 / 1 | 1→0, T40 | 1 / 13% |

Uwagi do tabeli:
- Kandydat i baza dają identyczne wyniki diplomacji we wszystkich 4 ziarnach (wszystkie zapisane pola, patrz zarzut 5).
- Sojusze AI↔AI: 0 zawartych w 8 partiach (formalny traktat sojuszu nie powstał do T60). Czas trwania sojuszy: nie dotyczy.
- Wspólne wojny i wejścia sojuszników do wojny: 0 wejść wnioskowanych z próbek; zdarzeń z logu nie czytano (NIE ZMIERZONO, zarzut 4).
- Wojny z graczem: w każdej partii najwyżej 1 cywilizacja AI naraz; gracz nie został otoczony.
- Wojny epoki: 3 z 4 ziaren (4242, 123, 1337), start T40, zawsze z udziałem cywilizacji 10 lub 1 przeciw graczowi (cel 0).
- Blok sojuszy: maks. 1 cywilizacja (13%). Próg DECISION_REQUIRED (>50% w ≥2 z 4 ziaren) NIE przekroczony.
- Determinizm (baza s4242 ×2): 59/59 stateHash identyczne, 0/59 dipl różnic. PASS.

## Błędy i blokady

- Blokady końca tury: obsłużone helperem końca tury; partie zakończone do T60 (`stop: null`, exit 0 w 8/8 oraz w przebiegu determinizmu).
- Chromium: `CHROME_PATH=/opt/pw-browsers/chromium-1243/real/chrome-linux64/chrome` (jak w r1).
- Komunikaty proxy w logach (www.google.com / android.clients.google.com, 403) pochodzą od przeglądarki w tle; nie wpływają na wyniki.
- Konsola: pageerror / console.error — nie przeglądano ponownie w r2 (w r1: 0 trafień w 9 logach); NIE ZMIERZONO w r2.

## Czego NIE zmierzono (jawnie)

- Maksimum liczby cywilizacji dla skali innej niż Standardowy (np. 15 cywilizacji): NIE ZMIERZONO.
- Wspólne wojny (propozycje/akceptacje) i wejścia sojuszników do wojny jako zdarzenia z logu gry: NIE ZMIERZONO (brak hooków w gra/).
- Sojusze w trakcie wojny pary (metoda: `resolvePokojTrustTier` zwraca undefined przy wojnie): ograniczenie metody.
- Przyczyna różnicy `stateHash` baza vs kandydat przy identycznych zapisanych polach: NIE ZBADANO.
- Zachowanie po T60: NIE ZMIERZONO.

## Kryterium DECISION_REQUIRED (zasada właściciela)

- Największy blok sojuszy w kandydacie: 1 z 8 (13%) w 8 z 8 partii (sojuszy AI↔AI brak). Próg „> połowy cywilizacji w ≥2 z 4 ziaren" NIE przekroczony. Status NIE jest DECISION_REQUIRED.
- Obserwacja (bez rekomendacji decyzji): przy ustawieniach maksymalnych kandydat FALI 984 nie zawarł w 60 turach żadnego sojuszu AI↔AI w 4 ziarnach, a jego wyniki diplomacji są identyczne z bazą.

## Dane i pliki

- Skrypty: `pomiary/run-alliances.cjs` (runner; poprawki: `--diplo`, ponowny read-back tempa), `pomiary/live-harness-endturn.cjs` (helper końca tury), `pomiary/analiza.cjs` (analiza), `pomiary/run-lane-obrona-r2.sh` (pasy partii obrony r2), `pomiary/overlay-diplo-startgame.py` (nakładka haku startGame, stosowana do kopii źródeł poza repo), `pomiary/run-lane.sh` i `run-lane-r2.sh` (poprzednie), `pomiary/run-base.cjs` i `determinizm.py` (nieużyte w tej rundzie).
- Dane: `dane/<wersja>-s<ziarno>/` — `seed<S>.jsonl.gz`, `seed<S>.summary.json`, `seed<S>.state.json`, `seed<S>.events.log`, `run.log`, `analiza.json`; determinizm: `dane/bazarep-s4242/`.
- Dane r1 (diplomacyWarLevel=latwa) usunięte z dane/ jako nieważne; zostają w historii git.

## Sprzątanie

- Po archiwizacji usunięto `/home/user/ameas-*` (bundle, dist, profile, logi, katalogi wyjściowe) oraz worktree kopii źródeł ameas-src-base i ameas-src-kand, zgodnie z dispatchem.

## Uwagi dla orkiestratora

- Źródłem wyników jest read-back z każdej partii; liczby z surowego wyjścia analiza.cjs.
- Ponowne uruchomienie r2 wymaga: nakładka overlay-diplo-startgame.py na źródłach, vite build do katalogu poza repo, run-lane-obrona-r2.sh.

NASTĘPNY KROK: orkiestrator decyduje, czy zamknąć temat (PASS-WITH-NOTES) i czy zlecić pomiar 15 cywilizacji lub dłuższy horyzont (>60 tur) jako osobny temat.
DEPLOY/PUSH: NIE WYKONANO
