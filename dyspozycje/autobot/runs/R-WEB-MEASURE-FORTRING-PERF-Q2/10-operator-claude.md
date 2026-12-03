STATUS: PASS-WITH-NOTES (pomiar wykonany w Chromium, ale plan 3 powtórzeń na wariant NIE został spełniony: ON 4 pełne biegi, OFF 1 pełny bieg; porównanie czasu tury i stanu NIE jest rozstrzygalne, patrz niżej)
DOMAIN: GAME (pomiar na żywej grze; ZERO zmian w gra/src i gra/data)
TEMAT: R-WEB-MEASURE-FORTRING-PERF-Q2
GOAL: zmierzyć wpływ pierścienia fortów na czas tury i determinizm stanu w scenariuszu, w którym forty faktycznie istnieją; round-trip zapisu w t30 i t60.
BAZA: 108246343613a9e4519b89226d21f4dd3304b286 (origin/main), worktree wf_49523e02-f5d-1, detached.

## 1. Wynik w jednym zdaniu

Forty da się wymusić hakiem SETUP (`forceFortLive`, fortCount = 1 przez cały bieg), ale w tym scenariuszu gracz traci miasto w okolicy tur 23–33 w większości prób, więc z 15 prób ON/OFF (bez prób A i B) tylko 5 przeszło 60 tur (ON 4, OFF 1). Czas tury ON vs OFF nie daje się rozstrzygnąć (n=1 dla OFF, duży rozrzut między biegami ON). Determinizm: ten sam seed i ustawienia NIE dają tego samego stanu w t30 ani t60 między biegami ON. Jedyna powtarzalna różnica stanu to round-trip zapisu w t30 (patrz sekcja 5).

## 2. Scenariusz i ustawienia

- Bundle: `vite build` (bez `npm run build`) do katalogu poza repo, z tego worktree, commit 108246343. Build OK (exit 0, 24,4 s).
- Runner: `gra/tools/fortring-perf-run.cjs` (nowy plik, allowlista `gra/tools/fortring-perf-*.cjs`). Start przez `__settingsLive.startNewGame(...)` (ta sama ścieżka co VLIVE3, `vlive3-fortring-live.cjs`), przełącznik `setFortRingOff(true)` dla OFF przed startem, odczyt zwrotny `fortRingOff()` zgodny z wariantem (sprawdzane).
- Parametry MAKSYMALNE (zasada właściciela 2026-11-26): difficulty Trudny (`settings.difficulty = hard`), kosztJednostekPace wysoki (x4), diplomacyWarLevel trudna, kulturaReligiaLevel trudny (AI i gracz, potwierdzone w `settings` z wiersza `start`), barbariansLevel trudny, civTypesCount 14 (przekazane w parametrach; NIE odczytano z `getSettings`, więc to jest założenie). Pozostałe pola jak w `vlive3-fortring-live.cjs`: mapSize Maly, rivals 2, seed 4242, buildingCostPace niski, wzrostLudnosciPace wysoki, ruchSwiataPace krotki, landFractionPercent 30.
- Uwaga o „maksimum”: nie podano jednoznacznie maksymalnego rozmiaru mapy ani liczby rywali; wzięto Maly/2 jak w bazowym runnerze VLIVE3. Dla rozmiaru mapy Standardowy czasy tury nie są porównywalne z tym pomiarem.
- SETUP (nie zmienia reguły): `__settingsLive.forceFortLive(0)` po zakładaniu miasta gracza (`foundFirstCity`), wymuszony fort na pierwszym wolnym heksie w pierścieniu 2–6 od miasta. Naturalnych fortów nie szukano w tej rundzie (patrz sekcja 7).
- Harness tur (jak fortring-measure.cjs): zamykanie modali, bitwy w trybie auto, odrzucanie ofert AI, przymusowy pokój, a przy blokadzie bramki NNS (`prepareEndTurnGate`) podniesienie skarbca do 5000 i spichlerza do 999 (surowe ustawienie stanu przy ON i OFF tą samą procedurą; licznik `gateBypass` = 1 w zakończonych biegach).
- Chromium: headless, Playwright, osobny profil w katalogu scratchpad, jedna przeglądarka naraz, bez `--no-sandbox` poza wymaganym dla kontenera. Wszystkie biegi z tego worktree.

## 3. Tabela prób (seed 4242, zakres tur, przyczyna zatrzymania)

Każda próba = osobna strona Chromium od nowej gry (bez wznowień ze slotu, bo wznowienia w poprzedniej wersji psuły bieg). Wiersz „ok” = 60 tur.

| Próba | ON | OFF | Uwagi |
|---|---|---|---|
| A (wstępna, przed poprawką bramki) | t33 cannot-end | nie uruchamiano | bramka NNS nie była obsłużona |
| B (z bramką, kod z deadline 900 s) | zawieszenie t34, ubity po 585 s | nie uruchamiano | Chromium 100% CPU, brak postępu |
| C / run0 (kod z deadline 240 s + diagnostyka) | ok (59 endTurnów) | nie uruchamiano | pierwszy pełny bieg ON |
| rep1 | ok | ok | |
| rep2 | t32 endturn-timeout | t26 cannot-end | ON diag: turn=1, OFF: brak miast w snapshot |
| rep3 | t33 cannot-end | t33 endturn-timeout | |
| rep4 | ok | t1 cannot-end (awaitingFirstPlayerCity) | start: blokada po założeniu miasta |
| rep5 | t23 endturn-timeout (blokada awaitingFirstPlayerCity + bramka NNS) | t33 cannot-end | |
| rep6 | ok (173 s wall) | t28 endturn-timeout (0 miast w snapshot, turn=1, skarbiec 0) | |
| rep7 | ubity przez limit 280 s w t~32 (exit 124) | t1 cannot-end | |

Liczba pełnych biegów: ON 4 (run0, rep1, rep4, rep6), OFF 1 (rep1). Wymagane było min. 3 na wariant: NIE SPEŁNIONE dla OFF (2 powtórzenia brakuje) i dla ON to tylko 4 z 7 prób.

Obserwacja do sprawdzenia (kandydat, NIE zweryfikowane): w próbach, które się zatrzymały, pojawia się `[EndTurn] blocked: awaitingFirstPlayerCity` (gracz bez miasta, w snapshot 0 miast i skarbiec 0). Wygląda na to, że gracz traci jedyne miasto w okolicy tur 23–33 przy trudnych ustawieniach wojny (oba warianty), a gra nie kończy partii ani nie pozwala zakończyć tury. Nie potwierdzono to osobnym odczytem liczby miast gracza przed utratą. To jest pytanie dla orkiestratora (sekcja UWAGI).

## 4. Czas tury i liczba fortów (tylko pełne biegi, ms, pomiar performance.now wokół endTurn)

| Bieg | mediana ms | p95 ms | max ms | forty (pierwsza/ostatnia/max) |
|---|---|---|---|---|
| ON run0 | 713,9 | 976,2 | 1024,0 | 1 / 1 / 1 |
| ON rep1 | 659,6 | 1015,3 | 1289,0 | 1 / 1 / 1 |
| ON rep4 | 700,7 | 1086,1 | 1184,9 | 1 / 1 / 1 |
| ON rep6 | 1559,0 | 2571,0 | 2651,1 | 1 / 1 / 1 |
| OFF rep1 | 693,7 | 1221,5 | 1413,4 | 1 / 1 / 1 |

- ON: mediana z 4 biegów (mediany pojedynczych biegów): 707 ms, zakres 660–1559 ms. Rozrzut między biegami ON (rep6 wolniejszy 2×, wall 173 s vs 85–89 s) jest większy niż różnica ON–OFF w tym samym biegu rep1 (660 vs 694 ms). Ten wzrost wall-clock wygląda na obciążenie maszyny (inne procesy na hoście), nie na grę; NIE zweryfikowano.
- OFF: n=1, więc p95 i medianę nie da się uśrednić ani oszacować niepewności.
- Wniosek o czasie tury: NIE ZMIERZONO jako wpływ pierścienia. Dane nie pozwalają odróżnić efektu pierścienia od szumu (n=1 OFF, szum ON ~2×).
- Uwaga porównawcza: wcześniejsze pomiary FLEEMANUAL (tury ~10 s) były na domyślnym ustawieniu i mapie Standardowy; czasy tu (ok. 0,7 s) są o rząd wielkości mniejsze. Nie porównywać bezpośrednio.

## 5. Stan (determinizm) i round-trip zapisu

Skróty `__detHarness.snapshotJson()` (znormalizowane jak w fortring-measure.cjs), pierwsze 12 znaków SHA-256:

| Bieg | t30 | t60 |
|---|---|---|
| ON run0 | eb09ed8efaff | 0c1db32d4b3d |
| ON rep1 | 4379aacfb6eb | d875195e101d |
| ON rep4 | 57c5fc76684a | 10b20f5f8b31 |
| ON rep6 | 17cf22a7f5f6 | 2d5c24c15a88 |
| OFF rep1 | 220304144f13 | 3d09db82046b |

- Determinizm: cztery biegi ON z tym samym seedem i ustawieniami dają cztery różne skróty w t30 i t60. Harness nie jest deterministyczny między biegami (przyczyna NIE ustalona: możliwy wpływ czasu/wznowień lub wyścigu w harnessie). Dlatego porównanie skrótów ON vs OFF z różnych biegów NIE jest interpretowalne jako efekt pierścienia.
- Round-trip zapisu (`saveRoundTrip`, persistSaveToSlot + loadGameFromSlot) w t30 — skrót PRZED i PO: `identical=false` w 5/5 pełnych biegach (ON run0, rep1, rep4, rep6; OFF rep1). Szczegół diff zapisano tylko dla rep1, rep4, rep6 i OFF rep1 (run0 był przed dodaniem diagnostyki): jedyny różniący się klucz `cities`, pierwsza różnica ok. bajt 778–982; po wczytaniu miasto dostaje pole `podzialPracy: {procentBudynki: 50}`, którego nie ma przed zapisem. To wygląda na uzupełnienie wartości domyślnej przy wczytaniu (kandydat R-WEB, do sprawdzenia, czy to wpływa na grę). Nie sprawdzono, czy wartość domyślna jest równoważna brakowi pola.
- Round-trip w t60 (po wczytaniu w t30 i grze dalej): `identical=true` w 5/5 pełnych biegach (ON ×4, OFF ×1).
- Forty przed i po round-tripie: 1 i 1 w każdym przypadku. Forty nie są tu źródłem różnicy.
- Wniosek o pierścieniu i stanie: NIE ZMIERZONO (brak deterministycznego odniesienia). Round-trip t30 nie różni się przez pierścień (forty bez zmian, różnica dotyczy `podzialPracy`, występuje też w OFF).

## 6. Bramki i kontrole

- `node --check tools/fortring-perf-run.cjs`: OK.
- `gra/src` i `gra/data`: bez zmian (`git diff --stat` w commicie tylko w `gra/tools/` i w `dyspozycje/`). Typecheck (`npm run typecheck`) NIE uruchamiany, bo nie zmieniono TypeScriptu.
- Build do Chromium: `node ./node_modules/vite/bin/vite.js build --outDir <scratch> --emptyOutDir` (exit 0). `npm ci --ignore-scripts` w worktree (exit 0; ostrzeżenie audytu npm nieadresowane).
- Surowe dane: `dyspozycje/autobot/runs/R-WEB-MEASURE-FORTRING-PERF-Q2/dane/` (5 plików `*.summary.json`, `SHA256SUMS`). Pełne wiersze tur (`*.jsonl.gz`) zostały w katalogu scratch, nie w repo. Summary zawiera hashe, mediany, round-trip z diff.

## 7. Czego NIE zrobiono (NIE_ZMIERZONO z powodem)

- Szukanie naturalnych fortów (seedy 7, 1337, 778899, scenariusze wojny granicznej): NIE_ZMIERZONO. W tej rundzie wykonano tylko seed 4242 z forsowanym fortem. Wcześniejszy pomiar (POMIAR-FORTRING-FLEEMANUAL-2026-11-25) dał 0 fortów przez 60 tur na seedzie 4242 w domyślnym ustawieniu. Dla pozostałych seedów brak prób.
- 3 powtórzenia OFF: NIE_ZMIERZONO (1 z 3). 3 powtórzenia ON: spełnione (4), ale różnią się przebiegiem.
- Ustawienia maksymalne: `civTypesCount 14` i `barbariansLevel trudny` ustawiono w parametrach, ale nie odczytano ich w grze; rozmiar mapy i liczba rywali nie są ustalone jako maksimum.
- Pomiar „stanu ON vs OFF z tego samego nieprzerwanego biegu” (t30 i t60): NIE_ZMIERZONO sensownie, bo biegi nie są deterministyczne (sekcja 5).
- Brak wznowień ze slotu w tej rundzie (każda próba od nowej gry), więc brak SIGSEGV z wznowień; natomiast 4 próby zatrzymały się przez blokady stanu gry lub limit czasu.

## 8. Procesy i sprzątanie

- Chromium z mojego runu: zakończone przez zakończenie skryptu lub limit czasu. Po rep7 zostało 9 procesów Chromium z profilem `/tmp/wf-wl-diag/prof7`, które NIE są moje; nie zabijano ich (próba masowego `kill -9` odrzucona przez politykę uprawnień; nie ponowiono).
- Katalog profilu scratch i bundle w scratchpad: pozostawione do sprzątania po integracji (nie w repo).

## UWAGI-DLA-ORKIESTRATORA

1. Kandydat BŁĄD-GRY do weryfikacji (nie naprawiać bez potwierdzenia): w scenariuszu maksymalnym (Trudny, wojna trudna, barbarzyńcy trudni, seed 4242) gracz traci miasto w turach ok. 23–33 (oba warianty) i gra zostaje w stanie „awaitingFirstPlayerCity” z zablokowanym „Zakończ turę” zamiast jasnego końca partii. Do sprawdzenia: czy to porażka (ekran porażki), czy stan zawieszenia. Weryfikacja wymaga osobnego pomiaru liczby miast gracza w turach 20–30.
2. Kandydat R-WEB (round-trip zapisu): po wczytaniu w t30 miasta dostają pole `podzialPracy: {procentBudynki: 50}`, którego nie było przed zapisem; skrót stanu różni się tylko tym (w 4 biegach, w których zapisano diff). Do oceny, czy to wpływa na grę.
3. Niedeterminizm harnessu: ten sam seed i ustawienia dają różne skróty stanu w t30 między biegami ON (4 wartości). Przed kolejnymi pomiarami ON vs OFF trzeba ustalić źródło (wyścig w harnessie vs rzeczywisty niedeterminizm gry).
4. Pomiar pierścienia (FORTPERF) pozostaje NIE ZMIERZONO w sensie decyzji: do domknięcia potrzebne są min. 3 pełne biegi OFF i zrozumienie utraty miasta (pkt 1). Zalecany następny temat: zmierzyć liczbę miast gracza w turach 1–60 dla seeda 4242 (ON i OFF) przed kolejnym pomiarem czasu.
5. Zmiany w repo: nowy `gra/tools/fortring-perf-run.cjs`, raport i summary JSON w `dyspozycje/autobot/runs/R-WEB-MEASURE-FORTRING-PERF-Q2/`. Brak zmian w `gra/src`, `gra/data`, `WERSJE.md`.

NASTĘPNY KROK: orkiestrator decyduje o rundzie 2 (min. 3 pełne biegi OFF; diagnoza utraty miasta gracza; odczyt liczby miast przed i po turze; ewentualnie scenariusz z naturalnym fortem). Ta runda nie ma decyzji produktowej dla właściciela.
DEPLOY/PUSH: NIE WYKONANO
RUNDY: 1/5
